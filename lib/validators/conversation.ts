
import type {
  Block,
  Conversation,
  ListItem,
  Message,
  RichText,
  TextRun,
} from "@/lib/types";

const isString = (value: unknown, max = 100_000): value is string =>
  typeof value === "string" && value.length <= max;

function parseRichText(value: unknown): RichText | null {
  if (!Array.isArray(value) || value.length > 10_000) {
    return null;
  }

  const runs: TextRun[] = [];

  for (const run of value) {
    if (
      !run ||
      typeof run !== "object" ||
      !isString(run.text) ||
      (run.link !== undefined && !isString(run.link, 2_000))
    ) {
      return null;
    }

    runs.push({
      text: run.text,
      ...(run.bold === true && { bold: true }),
      ...(run.italic === true && { italic: true }),
      ...(run.code === true && { code: true }),
      ...(run.link && { link: run.link }),
    });
  }

  return runs;
}

function parseListItem(value: unknown, depth = 0): ListItem | null {
  if (
    !value ||
    typeof value !== "object" ||
    depth > 10
  ) {
    return null;
  }

  const item = value as Record<string, unknown>;
  const content = parseRichText(item.content);

  if (!content) return null;

  let children: ListItem[] | undefined;

  if (item.children !== undefined) {
    if (
      !Array.isArray(item.children) ||
      item.children.length > 500
    ) {
      return null;
    }

    children = [];

    for (const child of item.children) {
      const parsed = parseListItem(child, depth + 1);

      if (!parsed) return null;

      children.push(parsed);
    }
  }

  return {
    content,
    ...(children?.length && { children }),
  };
}

function parseBlock(value: unknown): Block | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const b = value as Record<string, unknown>;

  switch (b.type) {
    case "p": {
      const content = parseRichText(b.content);

      return content
        ? { type: "p", content }
        : null;
    }

    case "h": {
      const content = parseRichText(b.content);

      if (
        !content ||
        typeof b.level !== "number" ||
        !Number.isInteger(b.level) ||
        b.level < 1 ||
        b.level > 6
      ) {
        return null;
      }

      return {
        type: "h",
        level: b.level,
        content,
      };
    }

    case "code":
      return isString(b.text) && isString(b.lang, 40)
        ? {
            type: "code",
            lang: b.lang,
            text: b.text,
          }
        : null;

    case "ul": {
      if (
        !Array.isArray(b.items) ||
        b.items.length > 500
      ) {
        return null;
      }

      const items: ListItem[] = [];

      for (const item of b.items) {
        const parsed = parseListItem(item);

        if (!parsed) return null;

        items.push(parsed);
      }

      return {
        type: "ul",
        ordered: b.ordered === true,
        items,
      };
    }

    case "table": {
      if (
        !Array.isArray(b.head) ||
        !Array.isArray(b.rows) ||
        b.head.length > 30 ||
        b.rows.length > 1_000
      ) {
        return null;
      }

      const head: RichText[] = [];

      for (const cell of b.head) {
        const parsed = parseRichText(cell);

        if (!parsed) return null;

        head.push(parsed);
      }

      const rows: RichText[][] = [];

      for (const row of b.rows) {
        if (
          !Array.isArray(row) ||
          row.length > 30
        ) {
          return null;
        }

        const parsedRow: RichText[] = [];

        for (const cell of row) {
          const parsed = parseRichText(cell);

          if (!parsed) return null;

          parsedRow.push(parsed);
        }

        rows.push(parsedRow);
      }

      return {
        type: "table",
        head,
        rows,
      };
    }

    default:
      return null;
  }
}

export function parseConversation(
  value: unknown
): Conversation | null {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return null;
  }

  const x = value as Record<string, unknown>;

  if (
    !isString(x.title, 500) ||
    !Array.isArray(x.messages) ||
    x.messages.length > 500
  ) {
    return null;
  }

  const messages: Message[] = [];

  for (const message of x.messages) {
    if (
      !message ||
      typeof message !== "object"
    ) {
      return null;
    }

    const m = message as Record<string, unknown>;

    if (
      (m.role !== "user" && m.role !== "assistant") ||
      !Array.isArray(m.blocks) ||
      m.blocks.length > 2_000
    ) {
      return null;
    }

    const blocks: Block[] = [];

    for (const rawBlock of m.blocks) {
      const parsed = parseBlock(rawBlock);

      if (!parsed) return null;

      blocks.push(parsed);
    }

    messages.push({
      id: isString(m.id, 100) ? m.id : undefined,
      role: m.role,
      blocks,
    });
  }

  return {
    id: isString(x.id, 100) ? x.id : "conversation",
    title: x.title,
    messageCount: messages.length,
    messages,
  };
}
