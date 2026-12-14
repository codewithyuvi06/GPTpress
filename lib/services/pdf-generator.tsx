
import React from "react";
import path from "path";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Link,
  renderToBuffer,
} from "@react-pdf/renderer";

import type {
  Block,
  Conversation,
  ListItem,
  RichText,
} from "@/lib/types";

// --------------------------------------------------
// FONT REGISTRATION
// --------------------------------------------------

Font.register({
  family: "NotoSans",
  fonts: [
    {
      src: path.join(process.cwd(), "public/fonts/NotoSans-Regular.ttf"),
      fontWeight: 400,
    },
    {
      src: path.join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"),
      fontWeight: 700,
    },
  ],
});

Font.register({
  family: "NotoDevanagari",
  fonts: [
    {
      src: path.join(
        process.cwd(),
        "public/fonts/NotoSansDevanagari-Regular.ttf"
      ),
      fontWeight: 400,
    },
    {
      src: path.join(
        process.cwd(),
        "public/fonts/NotoSansDevanagari-Bold.ttf"
      ),
      fontWeight: 700,
    },
  ],
});

Font.registerHyphenationCallback((word) => [word]);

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

const fontFor = (text: string) =>
  /[\u0900-\u097F]/.test(text)
    ? "NotoDevanagari"
    : "NotoSans";

const clean = (text: string) =>
  text.replace(/\t/g, "    ");

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const s = StyleSheet.create({
  page: {
    paddingTop: 52,
    paddingBottom: 65,
    paddingHorizontal: 52,
    fontFamily: "NotoSans",
    fontSize: 10,
    color: C.ink,
    lineHeight: 1.55,
  },

  title: {
    fontSize: 25,
    fontWeight: 700,
    lineHeight: 1.3,
  },

  rule: {
    width: 38,
    height: 3,
    backgroundColor: C.accent,
    marginVertical: 12,
  },

  meta: {
    fontSize: 9,
    color: C.muted,
    marginBottom: 26,
  },

  section: {
    marginBottom: 22,
  },

  label: {
    fontSize: 9,
    fontWeight: 700,
    color: C.muted,
    borderBottomWidth: 0.7,
    borderBottomColor: C.line,
    paddingBottom: 4,
    marginBottom: 10,
  },

  questionLabel: {
    color: C.accent,
  },

  paragraph: {
    marginBottom: 9,
    lineHeight: 1.6,
  },

  heading1: {
    fontSize: 18,
    fontWeight: 700,
    marginTop: 13,
    marginBottom: 7,
    lineHeight: 1.35,
  },

  heading2: {
    fontSize: 15,
    fontWeight: 700,
    marginTop: 11,
    marginBottom: 6,
    lineHeight: 1.4,
  },

  heading3: {
    fontSize: 12,
    fontWeight: 700,
    marginTop: 9,
    marginBottom: 5,
  },

  heading4: {
    fontSize: 11,
    fontWeight: 700,
    marginTop: 8,
    marginBottom: 4,
  },

  heading5: {
    fontSize: 10,
    fontWeight: 700,
    marginTop: 7,
    marginBottom: 4,
  },

  heading6: {
    fontSize: 9.5,
    fontWeight: 700,
    marginTop: 6,
    marginBottom: 3,
  },

  list: {
    marginBottom: 9,
  },

  listItem: {
    flexDirection: "row",
    marginBottom: 4,
  },

  marker: {
    width: 20,
    color: C.accent,
  },

  listContent: {
    flex: 1,
  },

  code: {
    backgroundColor: C.bg,
    borderWidth: 0.7,
    borderColor: C.line,
    borderRadius: 4,
    padding: 9,
    marginBottom: 10,
  },

  codeLang: {
    fontSize: 8,
    color: C.muted,
    marginBottom: 5,
  },

  codeText: {
    fontFamily: "Courier",
    fontSize: 8,
    lineHeight: 1.45,
  },

  inlineCode: {
    backgroundColor: C.bg,
    fontSize: 9,
  },

  table: {
    borderWidth: 0.7,
    borderColor: C.line,
    marginBottom: 12,
  },

  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: C.line,
  },

  tableHeaderCell: {
    backgroundColor: C.surface,
    padding: 6,
    fontSize: 8.5,
    fontWeight: 700,
  },

  tableCell: {
    padding: 6,
    fontSize: 8.5,
    lineHeight: 1.4,
  },

  footer: {
    position: "absolute",
    bottom: 27,
    left: 52,
    right: 52,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: C.muted,
  },
});

// --------------------------------------------------
// RICH TEXT RENDERER
// --------------------------------------------------

function RichTextView({
  content,
}: {
  content: RichText;
}) {
  return (
    <>
      {content.map((run, index) => {
        const style: any = {
          fontFamily: fontFor(run.text),
          fontWeight: run.bold ? 700 : 400,
          fontStyle: run.italic ? "italic" : "normal",
          ...(run.code ? s.inlineCode : {}),
        };

        if (run.link) {
          return (
            <Link
              key={index}
              src={run.link}
              style={{
                ...style,
                color: "#315eaa",
                textDecoration: "underline",
              }}
            >
              {clean(run.text)}
            </Link>
          );
        }

        return (
          <Text key={index} style={style}>
            {clean(run.text)}
          </Text>
        );
      })}
    </>
  );
}

// --------------------------------------------------
// NESTED LIST RENDERER
// --------------------------------------------------

function ListView({
  items,
  ordered,
  depth = 0,
}: {
  items: ListItem[];
  ordered: boolean;
  depth?: number;
}) {
  return (
    <View
      style={[
        s.list,
        { marginLeft: depth * 16 },
      ]}
    >
      {items.map((item, index) => (
        <View key={index} wrap={false}>
          <View style={s.listItem}>
            <Text style={s.marker}>
              {ordered ? `${index + 1}.` : "•"}
            </Text>

            <Text style={s.listContent}>
              <RichTextView content={item.content} />
            </Text>
          </View>

          {item.children?.length ? (
            <ListView
              items={item.children}
              ordered={false}
              depth={depth + 1}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

// --------------------------------------------------
// TABLE RENDERER
// --------------------------------------------------

type TableBlock = Extract<Block, { type: "table" }>;

function TableView({
  head,
  rows,
}: {
  head: TableBlock["head"];
  rows: TableBlock["rows"];
}) {
  const columnCount = Math.max(head.length, 1);
  const width = `${100 / columnCount}%`;

  return (
    <View style={s.table}>
      <View style={s.tableRow} fixed>
        {head.map((cell, index) => (
          <View
            key={index}
            style={{ width }}
          >
            <Text style={s.tableHeaderCell}>
              <RichTextView content={cell} />
            </Text>
          </View>
        ))}
      </View>

      {rows.map((row, rowIndex) => (
        <View
          key={rowIndex}
          style={s.tableRow}
          wrap={false}
        >
          {head.map((_, columnIndex) => (
            <View
              key={columnIndex}
              style={{ width }}
            >
              <Text style={s.tableCell}>
                <RichTextView
                  content={row[columnIndex] ?? []}
                />
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

// --------------------------------------------------
// BLOCK RENDERER
// --------------------------------------------------

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "p":
      return (
        <Text style={s.paragraph}>
          <RichTextView content={block.content} />
        </Text>
      );

    case "h": {
      const headingStyle =
        block.level === 1
          ? s.heading1
          : block.level === 2
            ? s.heading2
            : block.level === 3
              ? s.heading3
              : block.level === 4
                ? s.heading4
                : block.level === 5
                  ? s.heading5
                  : s.heading6;

      return (
        <Text
          style={headingStyle}
          minPresenceAhead={35}
        >
          <RichTextView content={block.content} />
        </Text>
      );
    }

    case "ul":
      return (
        <ListView
          items={block.items}
          ordered={block.ordered}
        />
      );

    case "code":
      return (
        <View style={s.code}>
          <Text style={s.codeLang}>
            {clean(block.lang.toUpperCase())}
          </Text>

          <Text style={s.codeText}>
            {clean(block.text)}
          </Text>
        </View>
      );

    case "table":
      return (
        <TableView
          head={block.head}
          rows={block.rows}
        />
      );
  }
}

// --------------------------------------------------
// PDF GENERATION
// --------------------------------------------------

export async function generatePdf(
  conversation: Conversation
): Promise<Buffer> {
  const doc = (
    <Document
      title={clean(conversation.title)}
      author="GPTpress"
      creator="GPTpress"
    >
      <Page
        size="A4"
        style={s.page}
        wrap
      >
        <Text
          style={{
            ...s.title,
            fontFamily: fontFor(conversation.title),
          }}
        >
          {clean(conversation.title)}
        </Text>

        <View style={s.rule} />

        <Text style={s.meta}>
          {conversation.messages.length} messages | Generated with GPTpress
        </Text>

        {conversation.messages.map((message, index) => (
          <View
            key={index}
            style={s.section}
          >
            <Text
              style={
                message.role === "user"
                  ? [s.label, s.questionLabel]
                  : s.label
              }
              minPresenceAhead={45}
            >
              {message.role === "user" ? "QUESTION" : "ANSWER"}
            </Text>

            {message.blocks.map((block, blockIndex) => (
              <BlockView
                key={blockIndex}
                block={block}
              />
            ))}
          </View>
        ))}

        <View style={s.footer} fixed>
          <Text>GPTpress</Text>

          <Text
            render={({ pageNumber, totalPages }) =>
              `${pageNumber} / ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}
