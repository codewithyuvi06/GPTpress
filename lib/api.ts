import { NextResponse } from "next/server";
import { AppError } from "@/lib/types";
export const fail = (e: unknown) => {
  if (e instanceof AppError) return NextResponse.json({ success: false, error: { code: e.code, message: e.message } }, { status: e.status });
  console.error("Unhandled API error"); // no user data logged
  return NextResponse.json({ success: false, error: { code: "INTERNAL", message: "Something went wrong. Please try again." } }, { status: 500 });
};
export const unauthorized = () => NextResponse.json({ success: false, error: { code: "UNAUTHENTICATED", message: "Your session has expired. Sign in again." } }, { status: 401 });
