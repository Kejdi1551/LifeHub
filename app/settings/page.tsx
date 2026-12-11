import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SettingsContent } from "@/components/settings-content";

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

  return (
    <SettingsContent
      email={user.email ?? null}
      displayName={profile?.display_name ?? String(user.user_metadata?.display_name ?? user.email?.split("@")[0] ?? "")}
      locale={profile?.locale ?? "en"}
      defaultCurrency={profile?.default_currency ?? "USD"}
      message={params.message}
      error={params.error}
      migrationMissing={migrationMissing}
      profileLoadFailed={profileLoadFailed}
    />
  );
}
