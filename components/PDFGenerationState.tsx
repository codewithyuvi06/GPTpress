import { AlertCircle, CheckCircle2, Download, Loader2, RotateCcw } from "lucide-react";
import type { Conversation } from "@/lib/types";
import { DocumentPreview } from "./DocumentPreview";
import { Button } from "./ui/button";
export type PdfStatus = "generating" | "done" | "error";
export function PDFGenerationState({ status, data, onDownload, onRetry, onReset }: { status: PdfStatus; data: Conversation; onDownload: () => void; onRetry: () => void; onReset: () => void }) {
  return (<section className="mx-auto max-w-3xl px-5 py-12">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5" role="status" aria-live="polite">
      {status === "generating" && <><div className="flex items-center gap-3"><Loader2 className="animate-spin text-accent" /><div><p className="font-bold">Generating your PDF</p><p className="text-sm text-muted">Typesetting headings, code and tables…</p></div></div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-line sm:w-40"><div className="h-full w-1/2 animate-pulse rounded-full bg-accent" /></div></>}
      {status === "done" && <><div className="flex items-center gap-3"><CheckCircle2 className="text-accent" /><div><p className="font-bold">Your PDF is ready</p><p className="text-sm text-muted">{data.title}.pdf</p></div></div>
        <div className="flex gap-2"><Button variant="secondary" onClick={onReset}>Convert another</Button><Button onClick={onDownload}><Download size={16} />Download PDF</Button></div></>}
      {status === "error" && <><div className="flex items-center gap-3"><AlertCircle className="text-accent" /><div><p className="font-bold">The PDF could not be generated</p><p className="text-sm text-muted">Check your connection and try again.</p></div></div>
        <Button onClick={onRetry}><RotateCcw size={16} />Try again</Button></>}
    </div>
    <DocumentPreview data={data} /></section>);
}
