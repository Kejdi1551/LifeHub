export const SUPPORTED_LOCALES = Object.freeze(["en", "pl", "de", "es", "fr", "it"]);
export const SUPPORTED_CURRENCIES = Object.freeze(["PLN", "USD", "EUR", "GBP", "CHF"]);

export const DEFAULT_PROFILE_PREFERENCES = Object.freeze({
  locale: "en",
  defaultCurrency: "USD",
});

export function sanitizeProfilePreferences(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ...DEFAULT_PROFILE_PREFERENCES };
  }

  const locale = typeof input.locale === "string" && SUPPORTED_LOCALES.includes(input.locale)
    ? input.locale
    : DEFAULT_PROFILE_PREFERENCES.locale;
  const defaultCurrency = typeof input.defaultCurrency === "string" && SUPPORTED_CURRENCIES.includes(input.defaultCurrency)
    ? input.defaultCurrency
    : DEFAULT_PROFILE_PREFERENCES.defaultCurrency;

  return { locale, defaultCurrency };
}

export function sanitizeDisplayName(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\\s+/g, " ").slice(0, 60);
}

export function formatMoney(minorUnits, currency, locale = "en") {
  if (!Number.isSafeInteger(minorUnits) || !SUPPORTED_CURRENCIES.includes(currency)) {
    return null;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(minorUnits / 100);
  } catch {
    return null;
  }
}
