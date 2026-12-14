
"use client";

import { useRef, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { ConverterSection } from "@/components/ConverterSection";
import { ConversationPreview } from "@/components/ConversationPreview";
import {
  PDFGenerationState,
  type PdfStatus,
} from "@/components/PDFGenerationState";
import { Footer } from "@/components/Footer";
import type { Conversation } from "@/lib/types";

type Stage = "input" | "conversation" | "pdf";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export default function Home() {
  const [stage, setStage] = useState<Stage>("input");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [data, setData] = useState<Conversation>();
  const [pdf, setPdf] = useState<PdfStatus>("generating");

  const file = useRef<{ url: string; name: string } | null>(null);

  const read = async (shareUrl: string) => {
    setLoading(true);
    setError(undefined);

    try {
      const res = await fetch(`${API}/api/conversations/read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareUrl }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        throw new Error(
          json?.error?.message ?? "This link could not be read."
        );
      }

      setData(json.conversation);
      setStage("conversation");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "This link could not be read."
      );
    } finally {
      setLoading(false);
    }
  };

  const clearFile = () => {
    if (file.current) {
      URL.revokeObjectURL(file.current.url);
    }

    file.current = null;
  };

  const generate = async () => {
    if (!data) return;

    clearFile();
    setPdf("generating");
    setStage("pdf");

    try {
      const res = await fetch(`${API}/api/pdf/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation: data }),
      });

      if (!res.ok) {
        throw new Error("PDF generation failed.");
      }

      const name =
        /filename="([^"]+)"/.exec(
          res.headers.get("Content-Disposition") ?? ""
        )?.[1] ?? "GPTpress-document.pdf";

      file.current = {
        url: URL.createObjectURL(await res.blob()),
        name,
      };

      setPdf("done");
    } catch {
      setPdf("error");
    }
  };

  const download = () => {
    if (!file.current) return;

    const a = document.createElement("a");
    a.href = file.current.url;
    a.download = file.current.name;
    a.click();
  };

  const reset = () => {
    clearFile();
    setStage("input");
    setData(undefined);
    setError(undefined);
  };

  return (
    <>
      <Navbar />

      <main>
        {stage === "input" && (
          <>
            <HeroSection
              onStart={() =>
                document
                  .getElementById("convert")
                  ?.scrollIntoView()
              }
            />

            <ConverterSection
              loading={loading}
              error={error}
              onSubmit={read}
            />
          </>
        )}

        {stage === "conversation" && data && (
          <ConversationPreview
            data={data}
            onGenerate={generate}
            onReset={reset}
          />
        )}

        {stage === "pdf" && data && (
          <PDFGenerationState
            status={pdf}
            data={data}
            onDownload={download}
            onRetry={generate}
            onReset={reset}
          />
        )}
      </main>

      <Footer />
    </>
  );
}
