import {
  BackendConfigurationError,
  readSupabasePublicConfig,
} from "../supabase-public-config.mjs";

export function getSupabasePublicConfig() {
  const config = readSupabasePublicConfig(process.env);

  if (!config.configured) {
    throw new BackendConfigurationError(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart the development server."
    );
  }

  return config;
}

export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  );
}
