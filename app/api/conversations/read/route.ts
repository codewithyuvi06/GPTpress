
import { NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { AppError } from "@/lib/types";
import { retrieveConversation } from "@/lib/services/chat-retrieval";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    if (Number(req.headers.get("content-length") ?? 0) > 2_000) {
      throw new AppError("BAD_REQUEST", "Request too large.", 413);
    }

    const body = await req.json().catch(() => null);

    const conversation = await retrieveConversation(body?.shareUrl);

    return NextResponse.json({
      success: true,
      conversation,
    });
  } catch (e) {
    return fail(e);
  }
}
