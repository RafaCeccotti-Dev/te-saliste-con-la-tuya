import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
const rawKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

const normalizedUrl =
  rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;

const isValidHttpUrl = (value: string) => {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

export const isSupabaseConfigured = Boolean(
  normalizedUrl && isValidHttpUrl(normalizedUrl) && rawKey
);

export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? normalizedUrl : "https://placeholder.supabase.co",
  isSupabaseConfigured ? rawKey : "placeholder-key"
);
