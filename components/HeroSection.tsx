import { Button } from "./ui/button";
export function HeroSection({ onStart }: { onStart: () => void }) {
  return (<section id="top" className="mx-auto max-w-6xl px-5 pb-6 pt-16 sm:pt-24">
    <div className="max-w-3xl">
      <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">Turn your ChatGPT conversations into beautiful PDFs.</h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">Transform lengthy AI conversations into beautifully structured, easy-to-understand documents in seconds.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Button size="lg" onClick={onStart}>Get Started</Button><a href="#how"><Button size="lg" variant="secondary">How It Works</Button></a></div>
    </div>
    <div id="how" className="mt-16 grid items-center gap-5 md:grid-cols-[1fr_auto_1fr]">
      <div className="rounded-2xl border border-line bg-surface p-5 text-sm">
        <p className="mb-3 font-semibold text-muted">Shared conversation</p>
        <div className="space-y-3 leading-relaxed">
          <p className="rounded-lg bg-bg p-3">How do I build a weekly review habit?</p>
          <p className="rounded-lg bg-white p-3 text-muted">Start small and fix the time. Ten minutes every Friday beats an ambitious hour you skip…</p>
          <p className="rounded-lg bg-white p-3 font-mono text-xs text-muted">| Step | Time |<br/>|---|---|<br/>| Look back | 3 min |</p>
        </div></div>
      <div className="mx-auto h-10 w-10 rotate-90 text-accent md:rotate-0" aria-hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg></div>
      <div className="rounded-2xl border border-line bg-surface p-5"><div className="rounded-md bg-white p-6 shadow-sm">
        <p className="text-base font-extrabold tracking-tight">Planning a weekly review habit</p><div className="my-2 h-0.5 w-8 bg-accent" />
        <p className="text-[13px] font-bold">Start small and fix the time</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">A weekly review sticks when it is short, scheduled and attached to something you already do.</p>
        <table className="mt-3 w-full text-[11px]"><tbody><tr className="border-b border-line font-semibold"><td className="py-1">Step</td><td>Time</td></tr><tr><td className="py-1">Look back</td><td>3 min</td></tr></tbody></table>
      </div></div>
    </div></section>);
}
