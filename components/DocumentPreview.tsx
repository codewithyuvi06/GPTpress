import type { Conversation } from "@/lib/types";
import { Blocks } from "./Blocks";
export function DocumentPreview({ data }: { data: Conversation }) {
  return (<div className="rounded-2xl border border-line bg-surface p-3 sm:p-8"><div className="mx-auto max-w-[680px] space-y-6">
    <div className="rounded-sm bg-white px-7 py-12 shadow-sm sm:px-16 sm:py-16">
      <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{data.title}</h1><div className="my-5 h-1 w-12 bg-accent" />
      <p className="text-sm text-muted">Generated with GPTpress · {data.messages.length} messages</p>
    </div>
    <div className="rounded-sm bg-white px-7 py-12 shadow-sm sm:px-16 sm:py-16"><div className="space-y-10">{data.messages.map((m, i) => (
      <section key={i}><p className="mb-3 border-b border-line pb-1 text-sm font-bold text-muted">{m.role === "user" ? "Question" : "Answer"}</p><Blocks blocks={m.blocks} doc /></section>))}</div>
      <p className="mt-12 border-t border-line pt-3 text-center text-xs text-muted">GPTpress</p></div>
  </div></div>);
}
