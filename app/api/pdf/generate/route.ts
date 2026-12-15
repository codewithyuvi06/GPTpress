
import { fail } from "@/lib/api";
import { AppError } from "@/lib/types";
import { parseConversation } from "@/lib/validators/conversation";
import { generatePdf } from "@/lib/services/html-pdf-generator";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    // Check request size
    if (Number(req.headers.get("content-length") ?? 0) > 4_000_000) {
      throw new AppError(
        "TOO_LARGE",
        "This conversation is too large to convert.",
        413
      );
    }

    // Read request body
    const body = await req.json().catch(() => null);
    const raw = body?.conversation;

    // Validate conversation
    const conversation = parseConversation(raw);

    if (!conversation) {
      throw new AppError(
        "BAD_REQUEST",
        "The conversation data is not valid.",
        400
      );
    }

    // Generate the actual conversation PDF
    const pdf = await generatePdf(conversation);

    // Generate filename
    const slug =
      conversation.title
        .normalize("NFKD")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .slice(0, 60) || "document";

    // Return PDF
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
