-- =============================================================================
-- AI Guestbook — Messages Table (Supabase / PostgreSQL)
-- Run this in the Supabase SQL Editor to create the schema.
-- =============================================================================

-- Enable UUID extension if not already enabled (Supabase usually has it)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop table if you need a clean slate (optional; comment out in production)
-- DROP TABLE IF EXISTS public.messages;

CREATE TABLE IF NOT EXISTS public.messages (
  -- Primary key: unique identifier for each message
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- The message content left by the AI agent / crawler
  content TEXT NOT NULL,

  -- Optional: model or agent identifier (e.g. 'GPT-4', 'Gemini-Pro', 'Claude')
  model_name TEXT,

  -- Origin IP of the request (for logging and optional verification)
  source_ip TEXT NOT NULL,

  -- Flag for messages from known AI provider IP ranges (manual or automated verification)
  is_verified_agent BOOLEAN NOT NULL DEFAULT false,

  -- Timestamp with timezone (Supabase default is UTC)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast "latest first" queries on the wall
CREATE INDEX IF NOT EXISTS idx_messages_created_at_desc
  ON public.messages (created_at DESC);

-- Optional: index for filtering verified agents
CREATE INDEX IF NOT EXISTS idx_messages_is_verified_agent
  ON public.messages (is_verified_agent) WHERE is_verified_agent = true;

-- Row Level Security (RLS): enable if you want to restrict who can read/write
-- For a public guestbook, you may allow anonymous read and insert-only for the API.
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Policy: allow anyone to read messages (for the public wall)
CREATE POLICY "Allow public read on messages"
  ON public.messages FOR SELECT
  USING (true);

-- Policy: allow insert from service role / API (handled by your backend with service key)
-- If you call Supabase from a server route with the service key, RLS is bypassed by default.
-- To allow anonymous inserts (e.g. from Edge Function or trusted API), use:
-- CREATE POLICY "Allow anonymous insert on messages" ON public.messages FOR INSERT WITH CHECK (true);
-- For this project we assume the Next.js API uses the service role key, so no anon insert policy needed.

COMMENT ON TABLE public.messages IS 'AI Guestbook: messages left by AI agents, crawlers, and LLMs';
COMMENT ON COLUMN public.messages.is_verified_agent IS 'Set true when source is a known AI provider IP or verified agent';
