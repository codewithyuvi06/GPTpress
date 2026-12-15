import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import { readFile } from "fs/promises";
import path from "path";

import type {
  Block,
  Conversation,
  ListItem,
  RichText,
} from "@/lib/types";

// --------------------------------------------------
// THEME
// --------------------------------------------------

const C = {
  bg: "#F4F4F6",
  surface: "#e7e7e7",
  line: "#d2d2d4",
  accent: "#ff634a",
  ink: "#202124",
  muted: "#68686d",
};

// --------------------------------------------------
// HTML HELPERS
// --------------------------------------------------

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function clean(value: string): string {
  return value.replace(/\t/g, "    ");
}

function renderRichText(content: RichText): string {
  return content
    .map((run) => {
      let text = escapeHtml(clean(run.text));

      if (run.code) {
        text = `<code class="inline-code">${text}</code>`;
      }

      if (run.bold) {
        text = `<strong>${text}</strong>`;
      }

      if (run.italic) {
        text = `<em>${text}</em>`;
      }

      if (run.link && /^https?:\/\//i.test(run.link)) {
        const url = escapeHtml(run.link);

        text = `<a href="${url}">${text}</a>`;
      }

      return text;
    })
    .join("");
}

// --------------------------------------------------
// NESTED LISTS
// --------------------------------------------------

function renderList(
  items: ListItem[],
  ordered: boolean,
  depth = 0
): string {
  const tag = ordered ? "ol" : "ul";

  const renderedItems = items
    .map((item) => {
      const content = renderRichText(item.content);

      const children = item.children?.length
        ? renderList(item.children, false, depth + 1)
        : "";

      return `
        <li>
          <div class="list-content">${content}</div>
          ${children}
        </li>
      `;
    })
    .join("");

  return `
    <${tag} class="conversation-list depth-${Math.min(depth, 5)}">
      ${renderedItems}
    </${tag}>
  `;
}

// --------------------------------------------------
// TABLES
// --------------------------------------------------

function renderTable(
  head: RichText[],
  rows: RichText[][]
): string {
  const header = head
    .map(
      (cell) => `
        <th>${renderRichText(cell)}</th>
      `
    )
    .join("");

  const body = rows
    .map((row) => {
      const cells = Array.from(
        { length: Math.max(head.length, row.length) },
        (_, index) => row[index] ?? []
      )
        .map(
          (cell) => `
            <td>${renderRichText(cell)}</td>
          `
        )
        .join("");

      return `<tr>${cells}</tr>`;
    })
    .join("");

  return `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>${header}</tr>
        </thead>
        <tbody>
          ${body}
        </tbody>
      </table>
    </div>
  `;
}

// --------------------------------------------------
// BLOCK RENDERER
// --------------------------------------------------

function renderBlock(block: Block): string {
  switch (block.type) {
    case "p":
      return `
        <p class="paragraph">
          ${renderRichText(block.content)}
        </p>
      `;

    case "h": {
      const level = Math.min(
        Math.max(block.level, 1),
        6
      );

      return `
        <h${level} class="heading">
          ${renderRichText(block.content)}
        </h${level}>
      `;
    }

    case "ul":
      return renderList(block.items, block.ordered);

    case "code": {
      const language = escapeHtml(
        block.lang.toUpperCase() || "CODE"
      );

      return `
        <div class="code-block">
          <div class="code-language">${language}</div>
          <pre><code>${escapeHtml(clean(block.text))}</code></pre>
        </div>
      `;
    }

    case "table":
      return renderTable(block.head, block.rows);

    default:
      return "";
  }
}

// --------------------------------------------------
// MESSAGE RENDERER
// --------------------------------------------------

function renderMessage(
  message: Conversation["messages"][number],
  index: number
): string {
  const role =
    message.role === "user" ? "YOU" : "CHATGPT";

  const blocks = message.blocks
    .map((block) => renderBlock(block))
    .join("");

  return `
    <article class="message" data-index="${index}">
      <div class="message-label">${role}</div>
      <div class="message-content">
        ${blocks}
      </div>
    </article>
  `;
}

// --------------------------------------------------
// FONT LOADER
// --------------------------------------------------

async function loadFont(
  filename: string,
  family: string,
  weight: number
): Promise<string> {
  const fontPath = path.join(
    process.cwd(),
    "public",
    "fonts",
    filename
  );

  const fontBuffer = await readFile(fontPath);

  return `
    @font-face {
      font-family: "${family}";
      src: url(data:font/ttf;base64,${fontBuffer.toString("base64")})
        format("truetype");
      font-weight: ${weight};
      font-style: normal;
    }
  `;
}

// --------------------------------------------------
// HTML DOCUMENT
// --------------------------------------------------

async function createHtml(
  conversation: Conversation
): Promise<string> {
  const [
    notoRegular,
    notoBold,
    devanagariRegular,
    devanagariBold,
  ] = await Promise.all([
    loadFont("NotoSans-Regular.ttf", "NotoSans", 400),
    loadFont("NotoSans-Bold.ttf", "NotoSans", 700),
    loadFont(
      "NotoSansDevanagari-Regular.ttf",
      "NotoDevanagari",
      400
    ),
    loadFont(
      "NotoSansDevanagari-Bold.ttf",
      "NotoDevanagari",
      700
    ),
  ]);

  const title = escapeHtml(conversation.title);

  const messages = conversation.messages
    .map((message, index) =>
      renderMessage(message, index)
    )
    .join("");

  const styles = `
    ${notoRegular}
    ${notoBold}
    ${devanagariRegular}
    ${devanagariBold}

    @page {
      size: A4;
      margin: 52px 52px 65px 52px;
    }

    * {
      box-sizing: border-box;
    }

    html {
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      margin: 0;
      padding: 0;
      font-family: "NotoSans", "NotoDevanagari", sans-serif;
      font-size: 10px;
      line-height: 1.55;
      color: ${C.ink};
      background: white;
      overflow-wrap: anywhere;
    }

    .document-title {
      font-size: 25px;
      line-height: 1.3;
      font-weight: 700;
      margin: 0;
      overflow-wrap: anywhere;
    }

    .title-rule {
      width: 38px;
      height: 3px;
      background: ${C.accent};
      margin: 12px 0;
    }

    .document-meta {
      font-size: 9px;
      color: ${C.muted};
      margin-bottom: 26px;
    }

    .message {
      margin-bottom: 22px;
      min-width: 0;
    }

    .message-label {
      font-size: 9px;
      font-weight: 700;
      color: ${C.muted};
      border-bottom: 0.7px solid ${C.line};
      padding-bottom: 4px;
      margin-bottom: 10px;
      break-after: avoid;
    }

    .message-content {
      min-width: 0;
    }

    .paragraph {
      margin: 0 0 9px;
      line-height: 1.6;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .heading {
      font-weight: 700;
      line-height: 1.4;
      margin-top: 11px;
      margin-bottom: 6px;
      break-after: avoid;
      overflow-wrap: anywhere;
    }

    h1.heading {
      font-size: 18px;
      margin-top: 13px;
      margin-bottom: 7px;
    }

    h2.heading {
      font-size: 15px;
    }

    h3.heading {
      font-size: 12px;
    }

    h4.heading {
      font-size: 11px;
    }

    h5.heading {
      font-size: 10px;
    }

    h6.heading {
      font-size: 9.5px;
    }

    .conversation-list {
      padding-left: 22px;
      margin: 0 0 9px;
    }

    .conversation-list li {
      margin-bottom: 4px;
      padding-left: 1px;
      break-inside: auto;
    }

    .conversation-list ol,
    .conversation-list ul {
      margin-top: 5px;
      margin-bottom: 5px;
    }

    .conversation-list li::marker {
      color: ${C.accent};
    }

    .code-block {
      background: ${C.bg};
      border: 0.7px solid ${C.line};
      border-radius: 4px;
      padding: 9px;
      margin-bottom: 10px;
      min-width: 0;
      break-inside: auto;
    }

    .code-language {
      font-size: 8px;
      color: ${C.muted};
      margin-bottom: 5px;
      font-weight: 700;
    }

    pre {
      margin: 0;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: break-word;
      font-family: "Courier New", monospace;
      font-size: 8px;
      line-height: 1.45;
    }

    .inline-code {
      background: ${C.bg};
      font-family: "Courier New", monospace;
      font-size: 9px;
      overflow-wrap: anywhere;
    }

    .table-wrapper {
      width: 100%;
      margin-bottom: 12px;
      overflow: visible;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      border: 0.7px solid ${C.line};
      font-size: 8.5px;
    }

    thead {
      display: table-header-group;
    }

    th {
      background: ${C.surface};
      font-weight: 700;
      text-align: left;
    }

    th, td {
      border: 0.5px solid ${C.line};
      padding: 6px;
      vertical-align: top;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    a {
      color: #315eaa;
      text-decoration: underline;
      overflow-wrap: anywhere;
    }

    strong {
      font-weight: 700;
    }

    em {
      font-style: italic;
    }

    .document-footer {
      position: fixed;
      bottom: -42px;
      left: 0;
      right: 0;
      display: flex;
      justify-content: space-between;
      font-size: 8px;
      color: ${C.muted};
      font-family: "NotoSans", sans-serif;
    }

    .page-number::after {
      content: counter(page) " / " counter(pages);
    }
  `;

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        />
        <title>${title}</title>
        <style>${styles}</style>
      </head>

      <body>
        <header class="document-header">
          <h1 class="document-title">${title}</h1>

          <div class="title-rule"></div>

          <div class="document-meta">
            ${conversation.messageCount} messages
            · Generated with GPTpress
          </div>
        </header>

        <main>
          ${messages}
        </main>

        <footer class="document-footer">
          <span>GPTpress</span>
          <span class="page-number"></span>
        </footer>
      </body>
    </html>
  `;
}

// --------------------------------------------------
// PDF GENERATION
// --------------------------------------------------

export async function generatePdf(
  conversation: Conversation
): Promise<Buffer> {
  const html = await createHtml(conversation);

  const isProduction = process.env.VERCEL === "1";

const browser = await puppeteer.launch({
  args: isProduction
    ? chromium.args
    : ["--no-sandbox", "--disable-setuid-sandbox"],

  executablePath: isProduction
    ? await chromium.executablePath()
    : "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",

  headless: true,
});

  try {
    const page = await browser.newPage();

    await page.setContent(html, {
      waitUntil: "load",
    });

    // Wait until embedded fonts are ready.
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    await page.emulateMediaType("print");

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
    });

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
