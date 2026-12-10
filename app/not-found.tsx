import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="state-screen">
      <div className="state-card">
        <span className="state-icon"><Compass size={22} /></span>
        <p className="eyebrow">404 · PAGE NOT FOUND</p>
        <h1>This page is off the map.</h1>
        <p className="state-description">The page may have moved, or the address may be incorrect.</p>
        <Link className="primary-button state-link" href="/"><ArrowLeft size={15} /> Back to overview</Link>
      </div>
    </main>
  );
}
