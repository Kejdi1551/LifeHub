import test from "node:test";
import assert from "node:assert/strict";
import { BackendConfigurationError, readSupabasePublicConfig } from "./supabase-public-config.mjs";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "https://lifehub-example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example_key",
};

test("reports an unconfigured backend without crashing local-first mode", () => {
  assert.deepEqual(readSupabasePublicConfig({}), {
    configured: false,
    missing: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"],
  });
});

test("accepts a complete public configuration and normalizes its origin", () => {
  assert.deepEqual(readSupabasePublicConfig({
    ...valid,
    NEXT_PUBLIC_SUPABASE_URL: "https://lifehub-example.supabase.co/",
  }), {
    configured: true,
    url: "https://lifehub-example.supabase.co",
    publishableKey: valid.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
});

test("rejects partial, malformed, insecure, and path-scoped project URLs", () => {
  assert.throws(() => readSupabasePublicConfig({
    NEXT_PUBLIC_SUPABASE_URL: valid.NEXT_PUBLIC_SUPABASE_URL,
  }), BackendConfigurationError);
  for (const url of [
    "not-a-url",
    "http://lifehub-example.supabase.co",
    "https://lifehub-example.supabase.co/project",
    "https://user:password@lifehub-example.supabase.co",
    "https://lifehub-example.supabase.co/?token=secret",
  ]) {
    assert.throws(() => readSupabasePublicConfig({
      ...valid,
      NEXT_PUBLIC_SUPABASE_URL: url,
    }), BackendConfigurationError);
  }
  assert.doesNotThrow(() => readSupabasePublicConfig({
    ...valid,
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
  }));
});

test("rejects service-role-like keys and oversized public keys", () => {
  assert.throws(() => readSupabasePublicConfig({
    ...valid,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "service_role_secret",
  }), BackendConfigurationError);
  assert.throws(() => readSupabasePublicConfig({
    ...valid,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "x".repeat(4097),
  }), BackendConfigurationError);
});
