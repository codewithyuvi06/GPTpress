
import type {
  Block,
  Conversation,
  ListItem,
  Message,
  RichText,
  TextRun,
} from "@/lib/types";

import { AppError } from "@/lib/types";

const clean = (value: string) =>
  value
    .replace(/\ue200[^\ue201]*\ue201?/g, "")
    .replace(/[\ue000-\uf8ff]/g, "");

function parseInline(input: string): RichText {
  const text = clean(input);
  const runs: TextRun[] = [];

  const tokenRegex =
    /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|~~[\s\S]+?~~|`[^`]+`|\*[^*\n]+\*|_[^_\n]+_|!? \[[^\]]+\]\([^)]+\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push({ text: text.slice(lastIndex, match.index) });
    }

    const token = match[0];

    if (token.startsWith("**") || token.startsWith("__")) {
      runs.push({
        text: token.slice(2, -2),
        bold: true,
      });
    } else if (token.startsWith("~~")) {
      runs.push({
        text: token.slice(2, -2),
      });
    } else if (token.startsWith("`")) {
      runs.push({
        text: token.slice(1, -1),
        code: true,
      });
    } else if (token.startsWith("*") || token.startsWith("_")) {
      runs.push({
        text: token.slice(1, -1),
        italic: true,
      });
    } else {
      const link = token.match(
        /^!? \[([^\]]+)\]\(([^)]+)\)$/ 
      );

      if (link) {
        runs.push({
          text: link[1],
          link: link[2],
        });
      } else {
        runs.push({ text: token });
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    runs.push({ text: text.slice(lastIndex) });
  }

  return runs.length ? runs : [{ text }];
}

function parseTableRow(line: string): RichText[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => parseInline(cell.trim()));
}

function getIndent(line: string): number {
  return line.match(/^\s*/)?.[0].replace(/\t/g, "  ").length ?? 0;
}

function parseList(
  lines: string[],
  start: number
): { items: ListItem[]; ordered: boolean; end: number } {
  const first = lines[start].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);

  if (!first) {
    return { items: [], ordered: false, end: start };
  }

  const baseIndent = getIndent(lines[start]);
  const ordered = /^\d/.test(first[2]);

  const items: ListItem[] = [];

  let current: ListItem | null = null;
  let i = start;

  while (i < lines.length) {
    const match = lines[i].match(
      /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
    );

    if (!match) {
      if (
        current &&
        lines[i].trim() &&
        getIndent(lines[i]) > baseIndent
      ) {
        current.content.push({
          text: " " + lines[i].trim(),
        });
        i++;
        continue;
      }

      break;
    }

    const indent = getIndent(lines[i]);

    if (indent < baseIndent) break;

    if (indent === baseIndent) {
      current = {
        content: parseInline(match[3]),
      };

      items.push(current);
      i++;
      continue;
    }

    if (current) {
      const nested = parseList(lines, i);

      if (nested.items.length) {
        current.children = nested.items;
        i = nested.end;
        continue;
      }
    }

    break;
  }

  return { items, ordered, end: i };
}

export function markdownToBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r/g, "").split("\n");

  const blocks: Block[] = [];

  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code blocks
    const fence = line.match(/^\s*(```|~~~)(\w*)/);

    if (fence) {
      const closing = fence[1];
      const lang = fence[2] || "text";

      const code: string[] = [];

      i++;

      while (
        i < lines.length &&
        !new RegExp(`^\\s*${closing}`).test(lines[i])
      ) {
        code.push(lines[i]);
        i++;
      }

      if (i < lines.length) i++;

      blocks.push({
        type: "code",
        lang,
        text: code.join("\n"),
      });

      continue;
    }

    // Headings
    const heading = line.match(/^(#{1,6})\s+(.*)$/);

    if (heading) {
      blocks.push({
        type: "h",
        level: heading[1].length,
        content: parseInline(heading[2]),
      });

      i++;
      continue;
    }

    // Markdown tables
    if (
      /^\s*\|.*\|\s*$/.test(line) &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const head = parseTableRow(line);

      i += 2;

      const rows: RichText[][] = [];

      while (
        i < lines.length &&
        /^\s*\|/.test(lines[i])
      ) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }

      blocks.push({
        type: "table",
        head,
        rows,
      });

      continue;
    }

    // Lists
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const result = parseList(lines, i);

      if (result.items.length) {
        blocks.push({
          type: "ul",
          ordered: result.ordered,
          items: result.items,
        });

        i = result.end;
        continue;
      }
    }

    // Paragraph
    const paragraph = [line];

    i++;

    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*(```|~~~|#{1,6}\s|\|.*\||([-*+]|\d+[.)])\s)/.test(
        lines[i]
      )
    ) {
      paragraph.push(lines[i]);
      i++;
    }

    blocks.push({
      type: "p",
      content: parseInline(paragraph.join(" ")),
    });
  }

  return blocks;
}

export type RawMessage = {
  id?: string;
  role: string;
  text: string;
  code?: boolean;
};

export function buildConversation(
  id: string,
  title: string,
  raw: RawMessage[]
): Conversation {
  const messages: Message[] = [];

  raw.forEach((message, index) => {
    if (
      message.role !== "user" &&
      message.role !== "assistant"
    ) {
      return;
    }

    const text = clean(message.text).trim();

    if (!text) return;

    const blocks: Block[] = message.code
      ? [
          {
            type: "code",
            lang: "text",
            text,
          },
        ]
      : markdownToBlocks(text);

    if (blocks.length) {
      messages.push({
        id: message.id ?? `message-${index + 1}`,
        role: message.role,
        blocks,
      });
    }
  });

  if (!messages.length) {
    throw new AppError(
      "NO_CONTENT",
      "No readable messages were found in this conversation.",
      422
    );
  }

  return {
    id,
    title: clean(title).trim() || "ChatGPT conversation",
    messageCount: messages.length,
    messages,
  };
}
