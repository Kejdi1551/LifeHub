import Link from "next/link";
import { AuthCard, AuthNotice } from "@/components/auth-card";
import { requestPasswordReset } from "@/app/auth/actions";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const params = await searchParams;
  return (
    <AuthCard title="Reset your password." description="Enter the email address linked to your LifeHub account."
      notice={params.message ? <AuthNotice kind="success">If an account matches that address, a password reset link is on its way.</AuthNotice> : params.error ? <AuthNotice kind="error">We couldn't process that request. Check the email address and try again.</AuthNotice> : undefined}
      footer={<Link href="/login">Back to sign in</Link>}>
      <form className="auth-form" action={requestPasswordReset}>
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
        <button type="submit" className="auth-submit">Send reset link</button>
      </form>
    </AuthCard>
  );
}
