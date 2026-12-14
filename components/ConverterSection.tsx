import { ChatLinkInput } from "./ChatLinkInput";
export function ConverterSection(p: { loading: boolean; error?: string; onSubmit: (u: string) => void }) {
  return (<section id="convert" className="mx-auto max-w-3xl px-5 py-12">
    <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8"><ChatLinkInput {...p} /></div></section>);
}
