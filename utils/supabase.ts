/**
 * Supabase client utilities for the AI Guestbook.
 * - Server client: uses service role key for API routes (bypasses RLS, can insert).
 * - Browser client: optional, for client-side reads with anon key if you enable anon read.
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** Type for a row in the `messages` table */
export interface MessageRow {
  id: string;
  content: string;
  model_name: string | null;
  source_ip: string;
  is_verified_agent: boolean;
  created_at: string;
}

/**
 * Server-side Supabase client using the service role key.
 * Use this in API routes and Server Components only.
 * Never expose the service role key to the client.
 */
function getServerSupabase(): SupabaseClient {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Check .env.local."
    );
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });
}

/**
 * Singleton server client to avoid creating multiple instances per request.
 * In serverless environments each invocation may get a new instance anyway;
 * this still helps within the same request when called multiple times.
 */
let serverClient: SupabaseClient | null = null;

export function createServerSupabaseClient(): SupabaseClient {
  if (serverClient) return serverClient;
  serverClient = getServerSupabase();
  return serverClient;
}

/**
 * For use in Server Components / server-side code that only needs to read.
 * Uses the same server client (service role) so we can read all messages.
 * If Supabase is not configured, returns [] so the page still loads.
 */
export async function fetchLatestMessages(limit: number = 50): Promise<MessageRow[]> {
  if (!supabaseUrl || !supabaseServiceKey) {
    console.warn("[Supabase] Missing env. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local");
    return [];
  }
  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("messages")
      .select("id, content, model_name, source_ip, is_verified_agent, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("[Supabase] fetchLatestMessages error:", error);
      throw new Error(error.message);
    }
    return (data ?? []) as MessageRow[];
  } catch (e) {
    console.error("[Supabase] fetchLatestMessages error:", e);
    throw e;
  }
}
