import { ArrowLeft, FileText } from "lucide-react";
import type { Conversation } from "@/lib/types";
import { Blocks } from "./Blocks";
import { Button } from "./ui/button";
export function ConversationPreview({ data, onGenerate, onReset }: { data: Conversation; onGenerate: () => void; onReset: () => void }) {
  return (<section className="mx-auto max-w-3xl px-5 py-12">
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div><h2 className="text-3xl font-extrabold tracking-tight">{data.title}</h2><p className="mt-1 text-sm text-muted">{data.messages.length} messages</p></div>
      <div className="flex gap-2"><Button variant="secondary" onClick={onReset}><ArrowLeft size={16} />Use Another Link</Button><Button onClick={onGenerate}><FileText size={16} />Generate PDF</Button></div>
    </div>
    <div className="divide-y divide-line">{data.messages.map((m, i) => (
      <article key={i} className="py-6"><p className={m.role === "user" ? "mb-3 text-sm font-bold text-accent" : "mb-3 text-sm font-bold text-muted"}>{m.role === "user" ? "You" : "ChatGPT"}</p>
        <div className={m.role === "user" ? "border-l-2 border-accent pl-4" : ""}><Blocks blocks={m.blocks} /></div></article>))}</div>
  </section>);
}
