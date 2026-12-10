"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Replace with an error-monitoring provider when one is configured.
    console.error("LifeHub application error:", error);
  }, [error]);

  return (
    <main className="state-screen">
      <div className="state-card">
        <span className="state-icon"><AlertTriangle size={22} /></span>
        <p className="eyebrow">SOMETHING WENT WRONG</p>
        <h1>We hit a small bump.</h1>
        <p className="state-description">Your workspace could not be displayed. Your saved information has not intentionally been changed.</p>
        {error.digest && <p className="state-reference">Reference: {error.digest}</p>}
        <button className="primary-button" onClick={() => reset()}><RefreshCw size={15} /> Try again</button>
      </div>
    </main>
  );
}
