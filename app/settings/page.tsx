import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthNotice } from "@/components/auth-card";
import { signOut } from "@/app/auth/actions";
import { saveProfilePreferences } from "./actions";
import { SUPPORTED_CURRENCIES, SUPPORTED_LOCALES } from "@/lib/profile-preferences.mjs";

const localeLabels: Record<string, string> = {
  en: "English", pl: "Polski", de: "Deutsch", es: "Español", fr: "Français", it: "Italiano",
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name, locale, default_currency")
    .eq("id", user.id)
    .maybeSingle();

  const migrationMissing = error?.code === "42P01";
  const profileLoadFailed = Boolean(error) && !migrationMissing;
  const settingsUnavailable = migrationMissing || profileLoadFailed;
  const displayName = profile?.display_name ?? String(user.user_metadata?.display_name ?? user.email?.split("@")[0] ?? "");
  const locale = profile?.locale ?? "en";
  const defaultCurrency = profile?.default_currency ?? "USD";

  return (
    <main className="settings-page">
      <div className="settings-shell">
        <header className="settings-top">
          <Link className="settings-brand" href="/">life<span>hub</span><i>.</i></Link>
          <Link className="settings-back" href="/">← Back to overview</Link>
        </header>
        <section className="settings-heading">
          <div className="settings-eyebrow">YOUR ACCOUNT</div>
          <h1>Settings</h1>
          <p>Manage your profile and the way LifeHub displays information.</p>
        </section>

        {params.message === "saved" && <AuthNotice kind="success">Your profile preferences have been saved.</AuthNotice>}
        {params.error === "save-failed" && <AuthNotice kind="error">We couldn't save your changes. Please try again.</AuthNotice>}
        {params.error === "invalid-input" && <AuthNotice kind="error">Some settings were invalid. Please review the fields.</AuthNotice>}
        {migrationMissing && <AuthNotice kind="error">Profile storage is not ready yet. Apply the LifeHub profiles migration in Supabase before saving these settings.</AuthNotice>}
        {profileLoadFailed && <AuthNotice kind="error">We couldn't load your profile preferences. Please refresh the page or try again later.</AuthNotice>}

        <section className="settings-card">
          <div className="settings-card-heading"><div><h2>Personal profile</h2><p>Your name and regional preferences.</p></div><span className="settings-avatar">{displayName.trim().charAt(0).toUpperCase() || "L"}</span></div>
          <form action={saveProfilePreferences} className="settings-form">
            <label htmlFor="settings-display-name">Display name</label>
            <input id="settings-display-name" name="displayName" type="text" defaultValue={displayName} maxLength={60} autoComplete="name" disabled={settingsUnavailable} />
            <label htmlFor="settings-locale">Language</label>
            <select id="settings-locale" name="locale" defaultValue={locale} disabled={settingsUnavailable}>
              {SUPPORTED_LOCALES.map((value) => <option key={value} value={value}>{localeLabels[value]}</option>)}
            </select>
            <label htmlFor="settings-currency">Default currency</label>
            <select id="settings-currency" name="defaultCurrency" defaultValue={defaultCurrency} disabled={settingsUnavailable}>
              {SUPPORTED_CURRENCIES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <button type="submit" className="settings-save" disabled={settingsUnavailable}>Save preferences</button>
          </form>
          <p className="settings-note">These preferences are saved to your LifeHub account. Language and currency conversion will be applied across modules in a later integration step.</p>
        </section>

        <section className="settings-card settings-account">
          <div><h2>Account</h2><p>{user.email ?? "Signed-in account"}</p></div>
          <form action={signOut}><button className="settings-signout" type="submit">Sign out</button></form>
        </section>
        <p className="settings-footnote">Your profile is private and can only be read or changed by your signed-in account.</p>
      </div>
    </main>
  );
}
