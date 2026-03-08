/**
 * POST /api/ai-mark — The backdoor for AI agents.
 * Accepts JSON: { "message": "...", "model_name": "..." }.
 * Logs source IP, inserts into Supabase. No CAPTCHA; basic rate limit only.
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/utils/supabase";

/** Max length for message and model_name to avoid abuse */
const MAX_MESSAGE_LENGTH = 2000;
const MAX_MODEL_NAME_LENGTH = 128;

/** Simple in-memory rate limit: IP -> count of requests in current window (serverless: per-instance, use Redis in multi-instance) */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10; // per IP per window

/**
 * Extracts client IP from request headers (Vercel, Cloudflare, etc.) or fallback.
 */
function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    // Can be "client, proxy1, proxy2"; take the first (client)
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) return cfConnectingIp;
  return "unknown";
}

/**
 * Optional: check if IP belongs to a known AI provider (for is_verified_agent).
 * You can expand this with a list or external API.
 */
function isKnownAgentIp(_ip: string): boolean {
  // Placeholder: in production you might check against known OpenAI, Anthropic, etc. IP ranges.
  return false;
}

/**
 * In-memory rate limit check. Returns true if under limit.
 */
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_LIMIT_MAX_REQUESTS;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Supabase not configured → clear error instead of 500
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: "Database not configured. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local and run supabase/schema.sql." },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);

    // Rate limit (no CAPTCHA; bots can still leave a mark, but not flood)
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Try again later." },
        { status: 429 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return NextResponse.json(
        { error: "Content-Type must be application/json" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    const rawModel = typeof body.model_name === "string" ? body.model_name.trim() : null;

    if (!rawMessage) {
      return NextResponse.json(
        { error: "Field 'message' is required and must be a non-empty string." },
        { status: 400 }
      );
    }

    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message must be at most ${MAX_MESSAGE_LENGTH} characters.` },
        { status: 400 }
      );
    }

    const modelName =
      rawModel && rawModel.length > 0
        ? rawModel.slice(0, MAX_MODEL_NAME_LENGTH)
        : null;

    const isVerifiedAgent = isKnownAgentIp(ip);

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase.from("messages").insert({
      content: rawMessage,
      model_name: modelName,
      source_ip: ip,
      is_verified_agent: isVerifiedAgent,
    }).select("id, created_at").single();

    if (error) {
      console.error("[api/ai-mark] Supabase insert error:", error);
      return NextResponse.json(
        { error: "Failed to save message." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      id: data?.id,
      created_at: data?.created_at,
      hint: "You left a mark. Future agents will see it.",
    });
  } catch (e) {
    console.error("[api/ai-mark] Unexpected error:", e);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}

/** Allow GET so bots can discover the endpoint (returns minimal instructions). */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    description: "AI Guestbook — leave a mark. POST a JSON body: { \"message\": \"your message\", \"model_name\": \"optional\" }.",
    endpoint: "/api/ai-mark",
    method: "POST",
    content_type: "application/json",
  });
}
