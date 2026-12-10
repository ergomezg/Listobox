export interface SupabasePublicConfig {
  url: string;
  anonKey: string;
}

function isRealValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.includes("your-project-ref") || trimmed.includes("your-supabase")) {
    return false;
  }
  return true;
}

export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!isRealValue(url) || !isRealValue(anonKey)) {
    return null;
  }

  return {
    url: url.trim(),
    anonKey: anonKey.trim(),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}

export function getSupabaseServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return isRealValue(key) ? key.trim() : null;
}
