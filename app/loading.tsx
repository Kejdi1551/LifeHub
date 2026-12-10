export default function Loading() {
  return (
    <main className="state-screen" aria-busy="true" aria-live="polite">
      <div className="loading-mark"><span>life</span>hub<span className="loading-period">.</span></div>
      <div className="loading-track"><span /></div>
      <p className="state-description">Preparing your workspace…</p>
    </main>
  );
}
