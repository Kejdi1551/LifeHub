import type { Metadata, Viewport } from "next";
import { createClient } from "@/lib/supabase/server";
import { ProfilePreferencesProvider } from "@/components/profile-preferences-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "LifeHub — Your life, in sync",
  description: "A calm, unified space to plan your day, understand your money, and build better routines."
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d100f"
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let preferences: { locale: string; defaultCurrency: string } = { locale: "en", defaultCurrency: "USD" };
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from("profiles").select("locale, default_currency").eq("id", user.id).maybeSingle();
      if (data) preferences = { locale: data.locale, defaultCurrency: data.default_currency };
    }
  } catch {
    // Public auth pages and local-first preview remain available without profile data.
  }

  return <html lang={preferences.locale}><body><ProfilePreferencesProvider initialPreferences={preferences}>{children}</ProfilePreferencesProvider></body></html>;
}
