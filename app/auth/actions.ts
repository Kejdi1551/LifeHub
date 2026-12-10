"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return "http://localhost:3000";
  try {
    const url = new URL(configured);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "localhost")) {
      return "http://localhost:3000";
    }
    return url.origin;
  } catch {
    return "http://localhost:3000";
  }
}

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." as const };
  }
  if (password.length < 8 || password.length > 128) {
    return { error: "Password must be between 8 and 128 characters." as const };
  }
  return { email, password };
}

export async function signIn(formData: FormData) {
  const credentials = readCredentials(formData);
  if ("error" in credentials) redirect("/login?error=invalid-input");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) redirect("/login?error=sign-in-failed");
  redirect("/");
}

export async function signUp(formData: FormData) {
  const credentials = readCredentials(formData);
  if ("error" in credentials) redirect("/signup?error=invalid-input");
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 60);
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    ...credentials,
    options: {
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
      data: { display_name: displayName || credentials.email.split("@")[0] },
    },
  });
  if (error) redirect("/signup?error=sign-up-failed");
  redirect("/signup?message=check-email");
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    redirect("/forgot-password?error=invalid-input");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
  });
  if (error) redirect("/forgot-password?error=reset-failed");
  redirect("/forgot-password?message=check-email");
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmPassword") ?? "");
  if (password.length < 8 || password.length > 128 || password !== confirmation) {
    redirect("/reset-password?error=invalid-password");
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=session-expired");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/reset-password?error=update-failed");
  redirect("/login?message=password-updated");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
