"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeDisplayName, SUPPORTED_CURRENCIES, SUPPORTED_LOCALES } from "@/lib/profile-preferences.mjs";

export async function saveProfilePreferences(formData: FormData) {
  const displayName = sanitizeDisplayName(String(formData.get("displayName") ?? ""));
  const locale = String(formData.get("locale") ?? "");
  const defaultCurrency = String(formData.get("defaultCurrency") ?? "");

  if (displayName.length > 60 || !SUPPORTED_LOCALES.includes(locale) || !SUPPORTED_CURRENCIES.includes(defaultCurrency)) {
    redirect("/settings?error=invalid-input");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login?error=session-expired");

  const { data: updatedProfile, error } = await supabase
    .from("profiles")
    .update({ display_name: displayName, locale, default_currency: defaultCurrency })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !updatedProfile) redirect("/settings?error=save-failed");
  redirect("/settings?message=saved");
}
