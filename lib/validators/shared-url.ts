import { AppError } from "@/lib/types";
const HOSTS = new Set(["chatgpt.com", "chat.openai.com"]);
const ID = /^[A-Za-z0-9-]{8,64}$/;
/** Strict allow-list validation. Only returns a canonical https URL on an allowed host. */
export function parseShareUrl(input: unknown): { id: string; url: string } {
  if (typeof input !== "string" || input.length > 300) throw new AppError("INVALID_URL", "Enter a valid ChatGPT shared link.");
  let u: URL;
  try { u = new URL(input.trim()); } catch { throw new AppError("INVALID_URL", "Enter a valid ChatGPT shared link."); }
  if (u.protocol !== "https:" || u.username || u.password || u.port) throw new AppError("INVALID_URL", "Only https ChatGPT share links are supported.");
  if (!HOSTS.has(u.hostname)) throw new AppError("UNSUPPORTED_DOMAIN", "Only chatgpt.com shared links are supported.");
  const m = u.pathname.match(/^\/share\/(?:e\/)?([^/]+)\/?$/);
  if (!m || !ID.test(m[1])) throw new AppError("INVALID_URL", "This does not look like a ChatGPT share link (chatgpt.com/share/...).");
  return { id: m[1], url: `https://${u.hostname}${u.pathname.replace(/\/$/, "")}` };
}
export const isAllowedHost = (h: string) => HOSTS.has(h);
