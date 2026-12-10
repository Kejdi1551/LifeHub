/**
 * Public Supabase connection configuration.
 *
 * This module validates only the browser-safe project URL and publishable key.
 * It deliberately does not read or expose service-role credentials.
 */
export class BackendConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "BackendConfigurationError";
  }
}

/**
 * @param {Record<string, string | undefined>} env
 * @returns {{configured:false, missing:string[]} | {configured:true, url:string, publishableKey:string}}
 */
export function readSupabasePublicConfig(env = {}) {
  const url = typeof env.NEXT_PUBLIC_SUPABASE_URL === "string"
    ? env.NEXT_PUBLIC_SUPABASE_URL.trim()
    : "";
  const publishableKey = typeof env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === "string"
    ? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.trim()
    : "";

  const missing = [];
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!publishableKey) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (missing.length === 2) return { configured: false, missing };
  if (missing.length > 0) {
    throw new BackendConfigurationError(
      `Incomplete Supabase configuration. Missing: ${missing.join(", ")}.`
    );
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new BackendConfigurationError("NEXT_PUBLIC_SUPABASE_URL must be a valid absolute URL.");
  }

  const localHost = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if ((parsed.protocol !== "https:" && !(localHost && parsed.protocol === "http:")) ||
      parsed.username || parsed.password || parsed.search || parsed.hash ||
      (parsed.pathname !== "/" && parsed.pathname !== "")) {
    throw new BackendConfigurationError(
      "NEXT_PUBLIC_SUPABASE_URL must be an HTTPS project origin (HTTP is allowed only for localhost)."
    );
  }

  if (publishableKey.length > 4096 || /service[_-]?role/i.test(publishableKey)) {
    throw new BackendConfigurationError(
      "A browser-safe publishable key is required; service-role credentials must never be used here."
    );
  }

  return { configured: true, url: parsed.origin, publishableKey };
}
