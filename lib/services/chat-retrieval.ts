
/**
 * Retrieves conversations from publicly accessible ChatGPT share pages.
 * Preserves rendered HTML structure instead of flattening messages into text.
 *
 * No login, cookies, private APIs, or fabricated content.
 */

import { chromium as playwrightChromium } from "playwright-core";
import sparticuzChromium from "@sparticuz/chromium";
import {
  AppError,
  type Block,
  type Conversation,
  type ListItem,
  type Message,
  type RichText,
  type TextRun,
} from "@/lib/types";
import {
  isAllowedHost,
  parseShareUrl,
} from "@/lib/validators/shared-url";

const NAVIGATION_TIMEOUT = 30_000;
const TRANSCRIPT_TIMEOUT = 20_000;
const MAX_TEXT_CHARS = 8 * 1024 * 1024;

export async function retrieveConversation(
  shareUrl: unknown
): Promise<Conversation> {
  const { id, url } = parseShareUrl(shareUrl);

  let browser;

  try {
    if (process.env.VERCEL === "1") {
  browser = await playwrightChromium.launch({
    args: sparticuzChromium.args,
    executablePath: await sparticuzChromium.executablePath(),
    headless: true,
  });
} else {
  browser = await playwrightChromium.launch({
    headless: true,
  });
}

    const context = await browser.newContext({
      javaScriptEnabled: true,
      acceptDownloads: false,
      serviceWorkers: "block",
    });

    const page = await context.newPage();

    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT);

    await page.route("**/*", async (route) => {
      const request = route.request();

      try {
        const requestUrl = new URL(request.url());

        if (requestUrl.protocol !== "https:") {
          await route.abort();
          return;
        }

        if (
          request.isNavigationRequest() &&
          !isAllowedHost(requestUrl.hostname)
        ) {
          await route.abort();
          return;
        }

        await route.continue();
      } catch {
        await route.abort();
      }
    });

    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: NAVIGATION_TIMEOUT,
    });

    if (response) {
      const status = response.status();

      if (status === 404 || status === 410) {
        throw new AppError(
          "NOT_FOUND",
          "This conversation was not found. It may have been deleted or unshared.",
          404
        );
      }

      if (status === 401 || status === 403) {
        throw new AppError(
          "RESTRICTED",
          "This conversation is restricted or automated access is blocked. Make sure the link is public.",
          403
        );
      }

      if (status === 429) {
        throw new AppError(
          "RATE_LIMITED",
          "ChatGPT is rate limiting requests. Try again shortly.",
          429
        );
      }

      if (!response.ok()) {
        throw new AppError(
          "UNAVAILABLE",
          "This conversation is unavailable right now.",
          502
        );
      }
    }

    const finalUrl = new URL(page.url());

    if (
      finalUrl.protocol !== "https:" ||
      !isAllowedHost(finalUrl.hostname)
    ) {
      throw new AppError(
        "UNSUPPORTED_DOMAIN",
        "The conversation redirected somewhere unsupported.",
        502
      );
    }

    // Wait for the user's message.
    await page
      .locator(
        'ol[data-conversation-transcript] > li[data-message-role="user"]'
      )
      .first()
      .waitFor({
        state: "attached",
        timeout: TRANSCRIPT_TIMEOUT,
      });

    // Wait for the assistant's rendered response.
    await page
      .locator(
        'ol[data-conversation-transcript] > li[data-message-role="assistant"] div[data-assistant-markdown-root]'
      )
      .first()
      .waitFor({
        state: "visible",
        timeout: TRANSCRIPT_TIMEOUT,
      });

    // Convert the actual rendered DOM into structured content.
    const extracted = await page.evaluate(() => {
      type Run = {
        text: string;
        bold?: boolean;
        italic?: boolean;
        code?: boolean;
        link?: string;
      };

      type Item = {
        content: Run[];
        children?: Item[];
      };

      type ContentBlock =
        | { type: "p"; content: Run[] }
        | { type: "h"; level: number; content: Run[] }
        | { type: "ul"; ordered: boolean; items: Item[] }
        | { type: "code"; lang: string; text: string }
        | {
            type: "table";
            head: Run[][];
            rows: Run[][][];
          };

      const inlineRuns = (
        root: Node,
        options = {
          bold: false,
          italic: false,
          code: false,
          link: undefined as string | undefined,
        }
      ): Run[] => {
        const result: Run[] = [];

        const addText = (text: string, state: typeof options) => {
          if (!text) return;

          const previous = result[result.length - 1];

          if (
            previous &&
            previous.bold === (state.bold || undefined) &&
            previous.italic === (state.italic || undefined) &&
            previous.code === (state.code || undefined) &&
            previous.link === state.link
          ) {
            previous.text += text;
          } else {
            result.push({
              text,
              ...(state.bold ? { bold: true } : {}),
              ...(state.italic ? { italic: true } : {}),
              ...(state.code ? { code: true } : {}),
              ...(state.link ? { link: state.link } : {}),
            });
          }
        };

        const visit = (node: Node, state: typeof options) => {
          if (node.nodeType === Node.TEXT_NODE) {
            addText(node.textContent ?? "", state);
            return;
          }

          if (!(node instanceof HTMLElement)) return;

          const tag = node.tagName;

          if (
            [
              "BUTTON",
              "SCRIPT",
              "STYLE",
              "SVG",
              "NOSCRIPT",
            ].includes(tag)
          ) {
            return;
          }

          if (tag === "BR") {
            addText("\n", state);
            return;
          }

          // Nested lists are handled separately by the list serializer.
          if (tag === "UL" || tag === "OL") return;

          const next = { ...state };

          if (tag === "B" || tag === "STRONG") {
            next.bold = true;
          }

          if (tag === "I" || tag === "EM") {
            next.italic = true;
          }

          if (tag === "CODE") {
            next.code = true;
          }

          if (tag === "A") {
            const href = node.getAttribute("href");

            if (href) {
              try {
                const parsed = new URL(href, window.location.href);

                if (
                  parsed.protocol === "https:" ||
                  parsed.protocol === "http:"
                ) {
                  next.link = parsed.href;
                }
              } catch {
                // Ignore invalid links.
              }
            }
          }

          for (const child of Array.from(node.childNodes)) {
            visit(child, next);
          }
        };

        visit(root, options);

        return result.filter((run) => run.text.length > 0);
      };

      const listItems = (
        list: HTMLElement
      ): Item[] => {
        return Array.from(list.children)
          .filter(
            (child): child is HTMLElement =>
              child instanceof HTMLElement &&
              child.tagName === "LI"
          )
          .map((li) => {
            const content = inlineRuns(li);

            const nested = Array.from(li.children).find(
              (child) =>
                child instanceof HTMLElement &&
                (child.tagName === "UL" ||
                  child.tagName === "OL")
            ) as HTMLElement | undefined;

            return {
              content,
              ...(nested
                ? { children: listItems(nested) }
                : {}),
            };
          });
      };

      const tableBlock = (
        table: HTMLTableElement
      ): ContentBlock | null => {
        const allRows = Array.from(
          table.querySelectorAll("tr")
        );

        if (!allRows.length) return null;

        const headerRow =
          table.querySelector("thead tr") ??
          allRows[0];

        const head = Array.from(
          headerRow.querySelectorAll("th, td")
        ).map((cell) => inlineRuns(cell));

        const bodyRows = allRows.filter(
          (row) => row !== headerRow
        );

        const rows = bodyRows.map((row) =>
          Array.from(row.querySelectorAll("th, td")).map(
            (cell) => inlineRuns(cell)
          )
        );

        return {
          type: "table",
          head,
          rows,
        };
      };

      const blocksFrom = (
        root: HTMLElement
      ): ContentBlock[] => {
        const blocks: ContentBlock[] = [];

        const visit = (element: HTMLElement) => {
          const tag = element.tagName;

          if (
            [
              "SCRIPT",
              "STYLE",
              "BUTTON",
              "SVG",
              "NOSCRIPT",
            ].includes(tag)
          ) {
            return;
          }

          if (/^H[1-6]$/.test(tag)) {
            blocks.push({
              type: "h",
              level: Number(tag.substring(1)),
              content: inlineRuns(element),
            });
            return;
          }

          if (tag === "P") {
            const content = inlineRuns(element);

            if (content.length) {
              blocks.push({ type: "p", content });
            }

            return;
          }

          if (tag === "UL" || tag === "OL") {
            blocks.push({
              type: "ul",
              ordered: tag === "OL",
              items: listItems(element),
            });
            return;
          }

          if (tag === "PRE") {
            const code = element.querySelector("code");
            const className = code?.className ?? "";

            const language =
              className.match(/language-([\w+-]+)/)?.[1] ?? "";

            blocks.push({
              type: "code",
              lang: language,
              text: (code ?? element).textContent ?? "",
            });

            return;
          }

          if (tag === "TABLE") {
            const table = tableBlock(
              element as HTMLTableElement
            );

            if (table) blocks.push(table);
            return;
          }

          if (tag === "HR") return;

          // Generic wrappers may contain several semantic blocks.
          // Process their children without flattening their content.
          let hadBlockChild = false;

          for (const child of Array.from(element.children)) {
            if (child instanceof HTMLElement) {
              hadBlockChild = true;
              visit(child);
            }
          }

          // Preserve meaningful direct text in generic wrappers.
          const directText = Array.from(element.childNodes)
            .filter(
              (node) =>
                node.nodeType === Node.TEXT_NODE &&
                (node.textContent ?? "").trim().length > 0
            )
            .map((node) => inlineRuns(node))
            .flat();

          if (directText.length) {
            blocks.unshift({
              type: "p",
              content: directText,
            });
          }

          // Handle inline-only wrapper elements.
          if (!hadBlockChild && !blocks.length) {
            const content = inlineRuns(element);

            if (content.length) {
              blocks.push({ type: "p", content });
            }
          }
        };

        for (const child of Array.from(root.children)) {
          if (child instanceof HTMLElement) {
            visit(child);
          }
        }

        return blocks;
      };

      const section = document.querySelector(
        "section[data-web-mobile-conversation]"
      );

      const transcript = document.querySelector(
        "ol[data-conversation-transcript]"
      );

      const title = section?.getAttribute("aria-label") ?? "";

      const messages = Array.from(transcript?.children ?? [])
        .filter(
          (element): element is HTMLLIElement =>
            element instanceof HTMLLIElement
        )
        .map((element) => {
          const role = element.getAttribute("data-message-role");

          if (role !== "user" && role !== "assistant") {
            return null;
          }

          const content =
            role === "user"
              ? element.querySelector(
                  "p[data-user-message-copy]"
                )
              : element.querySelector(
                  "div[data-assistant-markdown-root]"
                );

          if (!(content instanceof HTMLElement)) return null;

          const blocks =
            role === "user"
              ? [
                  {
                    type: "p" as const,
                    content: inlineRuns(content),
                  },
                ]
              : blocksFrom(content);

          if (!blocks.length) return null;

          return {
            id: element.id || undefined,
            role,
            blocks,
          };
        })
        .filter((message) => message !== null);

      return { title, messages };
    });

    const messages = extracted.messages as unknown as Message[];

    if (!messages.length) {
      throw new AppError(
        "NO_CONTENT",
        "No readable messages were found in this conversation.",
        422
      );
    }

    // Check serialized size before passing content to the PDF generator.
    const totalChars = JSON.stringify(messages).length;

    if (totalChars > MAX_TEXT_CHARS) {
      throw new AppError(
        "TOO_LARGE",
        "This conversation is too large to process.",
        413
      );
    }

    console.log("GPTpress extraction:", {
      totalMessages: messages.length,
      userMessages: messages.filter(
        (message) => message.role === "user"
      ).length,
      assistantMessages: messages.filter(
        (message) => message.role === "assistant"
      ).length,
      blockTypes: messages.reduce<Record<string, number>>(
        (counts, message) => {
          for (const block of message.blocks) {
            counts[block.type] =
              (counts[block.type] ?? 0) + 1;
          }

          return counts;
        },
        {}
      ),
    });

    return {
      id,
      title: extracted.title || "Untitled Conversation",
      messageCount: messages.length,
      messages,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error(
      "GPTpress browser retrieval failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    throw new AppError(
      "RETRIEVAL_FAILED",
      "Could not read this shared conversation. Please check that the link is public and try again.",
      502
    );
  } finally {
    if (browser) {
      await browser.close().catch(() => undefined);
    }
  }
}
