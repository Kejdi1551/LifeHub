import Link from "next/link";
import { AuthCard, AuthNotice } from "@/components/auth-card";
import { updatePassword } from "@/app/auth/actions";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <AuthCard title="Choose a new password." description="Set a new password for your LifeHub account."
      notice={params.error ? <AuthNotice kind="error">The reset link may have expired, or the passwords did not match. Request a new link if needed.</AuthNotice> : undefined}
      footer={<Link href="/login">Back to sign in</Link>}>
      <form className="auth-form" action={updatePassword}>
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        <label htmlFor="confirmPassword">Confirm new password</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        <button type="submit" className="auth-submit">Update password</button>
      </form>
    </AuthCard>
  );
}
