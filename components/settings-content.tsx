"use client";

import Link from "next/link";
import { AuthNotice } from "@/components/auth-card";
import { signOut } from "@/app/auth/actions";
import { saveProfilePreferences } from "@/app/settings/actions";
import { useProfilePreferences } from "@/components/profile-preferences-provider";
import { SUPPORTED_CURRENCIES, SUPPORTED_LOCALES } from "@/lib/profile-preferences.mjs";

const localeLabels: Record<string, string> = {
  en: "English", pl: "Polski", de: "Deutsch", es: "Español", fr: "Français", it: "Italiano",
};

type SettingsContentProps = {
  email: string | null;
  displayName: string;
  locale: string;
  defaultCurrency: string;
  message?: string;
  error?: string;
  migrationMissing: boolean;
  profileLoadFailed: boolean;
};

export function SettingsContent({
  email, displayName, locale, defaultCurrency, message, error, migrationMissing, profileLoadFailed,
}: SettingsContentProps) {
  const { t } = useProfilePreferences();
  const settingsUnavailable = migrationMissing || profileLoadFailed;

  return (
    <main className="settings-page">
      <div className="settings-shell">
        <header className="settings-top">
          <Link className="settings-brand" href="/">life<span>hub</span><i>.</i></Link>
          <Link className="settings-back" href="/">← {t("settings.back")}</Link>
        </header>
        <section className="settings-heading">
          <div className="settings-eyebrow">{t("settings.eyebrow")}</div>
          <h1>{t("settings.title")}</h1>
          <p>{t("settings.description")}</p>
        </section>

        {message === "saved" && <AuthNotice kind="success">{t("settings.saved")}</AuthNotice>}
        {error === "save-failed" && <AuthNotice kind="error">{t("settings.saveFailed")}</AuthNotice>}
        {error === "invalid-input" && <AuthNotice kind="error">{t("settings.invalid")}</AuthNotice>}
        {migrationMissing && <AuthNotice kind="error">{t("settings.migrationMissing")}</AuthNotice>}
        {profileLoadFailed && <AuthNotice kind="error">{t("settings.loadFailed")}</AuthNotice>}

        <section className="settings-card">
          <div className="settings-card-heading"><div><h2>{t("settings.profile")}</h2><p>{t("settings.profileDescription")}</p></div><span className="settings-avatar">{displayName.trim().charAt(0).toUpperCase() || "L"}</span></div>
          <form action={saveProfilePreferences} className="settings-form">
            <label htmlFor="settings-display-name">{t("settings.displayName")}</label>
            <input id="settings-display-name" name="displayName" type="text" defaultValue={displayName} maxLength={60} autoComplete="name" disabled={settingsUnavailable} />
            <label htmlFor="settings-locale">{t("settings.language")}</label>
            <select id="settings-locale" name="locale" defaultValue={locale} disabled={settingsUnavailable}>
              {SUPPORTED_LOCALES.map((value) => <option key={value} value={value}>{localeLabels[value]}</option>)}
            </select>
            <label htmlFor="settings-currency">{t("settings.currency")}</label>
            <select id="settings-currency" name="defaultCurrency" defaultValue={defaultCurrency} disabled={settingsUnavailable}>
              {SUPPORTED_CURRENCIES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <button type="submit" className="settings-save" disabled={settingsUnavailable}>{t("settings.save")}</button>
          </form>
          <p className="settings-note">{t("settings.note")}</p>
        </section>

        <section className="settings-card settings-account">
          <div><h2>{t("settings.account")}</h2><p>{email ?? t("settings.signedIn")}</p></div>
          <form action={signOut}><button className="settings-signout" type="submit">{t("settings.signOut")}</button></form>
        </section>
        <p className="settings-footnote">{t("settings.privacy")}</p>
      </div>
    </main>
  );
}
