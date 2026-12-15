
import { fail } from "@/lib/api";
import { AppError } from "@/lib/types";
import { parseConversation } from "@/lib/validators/conversation";
import { generatePdf } from "@/lib/services/pdf-generator";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    if (Number(req.headers.get("content-length") ?? 0) > 4_000_000) {
      throw new AppError(
        "TOO_LARGE",
        "This conversation is too large to convert.",
        413
      );
    }

    const body = await req.json().catch(() => null);

    const raw = body?.conversation;

console.log("GPTpress PDF validation diagnostic:", {
  bodyExists: !!body,
  conversationExists: !!raw,
  conversationKeys: raw ? Object.keys(raw) : [],
  titleLength: raw?.title?.length,
  messageCount: raw?.messages?.length,
  messages: raw?.messages?.map((m: any, index: number) => ({
    index,
    role: m?.role,
    blockCount: m?.blocks?.length,
    blockTypes: m?.blocks?.map((b: any) => b?.type),
    invalidBlocks: m?.blocks
      ?.map((b: any, i: number) => ({
        index: i,
        type: b?.type,
        validText: typeof b?.text === "string",
        textLength: b?.text?.length,
        itemsCount: b?.items?.length,
        rowsCount: b?.rows?.length,
      }))
      .filter((b: any) =>
        b.type === undefined ||
        !["p", "h", "code", "ul", "table"].includes(b.type)
      ),
  })),
});

const conversation = parseConversation(raw);

    if (!conversation) {
      throw new AppError(
        "BAD_REQUEST",
        "The conversation data is not valid.",
        400
      );
    }

    const pdf = await generatePdf(conversation);

    const slug = conversation.title
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60) || "document";

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="GPTpress-${slug}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
  console.error("GPTpress PDF GENERATION FAILED:", {
    name: e instanceof Error ? e.name : "Unknown",
    message: e instanceof Error ? e.message : String(e),
    stack: e instanceof Error ? e.stack : undefined,
  });

  return fail(e);
}
}
