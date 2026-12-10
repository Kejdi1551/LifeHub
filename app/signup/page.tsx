import Link from "next/link";
import { AuthCard, AuthNotice } from "@/components/auth-card";
import { signUp } from "@/app/auth/actions";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const params = await searchParams;
  return (
    <AuthCard title="Make life feel lighter." description="Create your account and bring your plans into one place."
      notice={params.message ? <AuthNotice kind="success">Check your inbox for a confirmation link to activate your account.</AuthNotice> : params.error ? <AuthNotice kind="error">We couldn't create your account. Check the details or try another email address.</AuthNotice> : undefined}
      footer={<>Already have an account? <Link href="/login">Sign in</Link></>}>
      <form className="auth-form" action={signUp}>
        <label htmlFor="displayName">Your name <span>(optional)</span></label>
        <input id="displayName" name="displayName" type="text" autoComplete="name" maxLength={60} />
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        <p className="auth-hint">Use at least 8 characters.</p>
        <button type="submit" className="auth-submit">Create account</button>
      </form>
    </AuthCard>
  );
}
