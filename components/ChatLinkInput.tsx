"use client";
import { useState } from "react";
import { Link2, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
export function ChatLinkInput({ loading, error, onSubmit }: { loading: boolean; error?: string; onSubmit: (url: string) => void }) {
  const [url, setUrl] = useState("");
  const valid = /^https?:\/\/(chatgpt\.com|chat\.openai\.com)\/share\/.+/i.test(url.trim());
  return (<form onSubmit={(e) => { e.preventDefault(); if (valid) onSubmit(url.trim()); }} className="w-full">
    <label htmlFor="link" className="mb-2 block text-sm font-semibold">Paste your ChatGPT shared link</label>
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1"><Link2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input id="link" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://chatgpt.com/share/..." inputMode="url" autoComplete="off"
          className="h-12 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-[15px] placeholder:text-muted/60" /></div>
      <Button size="lg" type="submit" disabled={!valid || loading}>{loading && <Loader2 size={16} className="animate-spin" />}Read Conversation</Button>
    </div>
    {error ? <p role="alert" className="mt-2 text-sm text-accent">{error}</p> : <p className="mt-2 text-sm text-muted">Paste a publicly accessible ChatGPT shared conversation link to get started.</p>}
  </form>);
}
