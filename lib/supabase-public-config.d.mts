export class BackendConfigurationError extends Error {
  constructor(message: string);
}
export type SupabasePublicConfig =
  | { configured: false; missing: string[] }
  | { configured: true; url: string; publishableKey: string };
export function readSupabasePublicConfig(
  env?: Record<string, string | undefined>
): SupabasePublicConfig;
