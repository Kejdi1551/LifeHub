import type { ReactNode } from "react";

export function AuthCard({
  eyebrow = "LIFEHUB ACCOUNT",
  title,
  description,
  children,
  footer,
  notice,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  notice?: ReactNode;
}) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <a className="auth-brand" href="/">life<span>hub</span><i>.</i></a>
        <p className="auth-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {notice}
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
        <p className="auth-privacy">Your account is protected with secure, encrypted authentication.</p>
      </section>
    </main>
  );
}

export function AuthNotice({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return <p className={`auth-notice ${kind}`} role="status">{children}</p>;
}
