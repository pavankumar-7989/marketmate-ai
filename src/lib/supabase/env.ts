export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return false;
  if (url.includes("your-project-ref") || anonKey.includes("your-supabase-anon-key")) {
    return false;
  }
  return url.startsWith("https://") || url.startsWith("http://");
}

export function isOpenAiConfigured(): boolean {
  const key = process.env.OPENAI_API_KEY;
  return Boolean(key && !key.includes("your-openai-api-key") && key.startsWith("sk-"));
}

export function isPageSpeedKeyConfigured(): boolean {
  const key = process.env.PAGESPEED_API_KEY;
  return Boolean(key && !key.includes("your-google-pagespeed-api-key"));
}
