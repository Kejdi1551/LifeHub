import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROFILE_PREFERENCES,
  formatMoney,
  sanitizeDisplayName,
  sanitizeProfilePreferences,
} from "./profile-preferences.mjs";

test("uses safe defaults for missing or malformed profile preferences", () => {
  assert.deepEqual(sanitizeProfilePreferences(null), DEFAULT_PROFILE_PREFERENCES);
  assert.deepEqual(sanitizeProfilePreferences([]), DEFAULT_PROFILE_PREFERENCES);
  assert.deepEqual(sanitizeProfilePreferences({ locale: "xx", defaultCurrency: "XYZ" }), DEFAULT_PROFILE_PREFERENCES);
});

test("accepts supported locale and currency independently", () => {
  assert.deepEqual(sanitizeProfilePreferences({ locale: "pl", defaultCurrency: "EUR" }), {
    locale: "pl",
    defaultCurrency: "EUR",
  });
  assert.deepEqual(sanitizeProfilePreferences({ locale: "de", defaultCurrency: "PLN" }), {
    locale: "de",
    defaultCurrency: "PLN",
  });
});

test("normalizes display names and enforces the 60 character limit", () => {
  assert.equal(sanitizeDisplayName("  Alex   Smith  "), "Alex Smith");
  assert.equal(sanitizeDisplayName("x".repeat(80)).length, 60);
  assert.equal(sanitizeDisplayName(null), "");
});

test("formats minor units using the requested currency and locale", () => {
  assert.equal(formatMoney(12345, "PLN", "pl"), "123,45 zł");
  assert.equal(formatMoney(12345, "EUR", "en"), "€123.45");
});

test("rejects unsafe amounts and unsupported currencies", () => {
  assert.equal(formatMoney(Number.NaN, "PLN"), null);
  assert.equal(formatMoney(Number.MAX_SAFE_INTEGER + 1, "PLN"), null);
  assert.equal(formatMoney(100, "XYZ"), null);
});
