import Link from "next/link";
import { AuthCard, AuthNotice } from "@/components/auth-card";
import { signIn } from "@/app/auth/actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const params = await searchParams;
  return (
    <AuthCard title="Welcome back." description="Sign in to pick up where you left off."
      notice={params.error ? <AuthNotice kind="error">{params.error === "session-expired" ? "Your recovery session expired. Please sign in again." : "We couldn't sign you in. Check your details and try again."}</AuthNotice> : params.message ? <AuthNotice kind="success">Your password has been updated. You can sign in now.</AuthNotice> : undefined}
      footer={<>New to LifeHub? <Link href="/signup">Create an account</Link></>}>
      <form className="auth-form" action={signIn}>
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" minLength={8} maxLength={128} required />
        <div className="auth-inline"><span>Use your LifeHub account</span><Link href="/forgot-password">Forgot password?</Link></div>
        <button type="submit" className="auth-submit">Sign in</button>
      </form>
    </AuthCard>
  );
}
