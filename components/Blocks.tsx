
import React from "react";
import type { Block, RichText, ListItem } from "@/lib/types";
import { cn } from "@/lib/utils";

// Render formatted text runs
function RichTextView({ content }: { content: RichText }) {
  return (
    <>
      {content.map((run, index) => {
        let element: React.ReactNode = run.text;

        if (run.code) {
          element = (
            <code className="rounded bg-[#F4F4F6] px-1 py-0.5 text-sm">
              {run.text}
            </code>
          );
        }

        if (run.bold) {
          element = <strong>{element}</strong>;
        }

        if (run.italic) {
          element = <em>{element}</em>;
        }

        if (run.link) {
          element = (
            <a
              href={run.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline"
            >
              {element}
            </a>
          );
        }

        return <React.Fragment key={index}>{element}</React.Fragment>;
      })}
    </>
  );
}

// Render nested lists
function ListView({
  items,
  ordered,
}: {
  items: ListItem[];
  ordered: boolean;
}) {
  const ListTag = ordered ? "ol" : "ul";

  return (
    <ListTag
      className={cn(
        "space-y-1.5 pl-5 marker:text-accent",
        ordered ? "list-decimal" : "list-disc"
      )}
    >
      {items.map((item, index) => (
        <li key={index}>
          <RichTextView content={item.content} />

          {item.children?.length ? (
            <ListView items={item.children} ordered={false} />
          ) : null}
        </li>
      ))}
    </ListTag>
  );
}

// Render individual blocks
export function Blocks({
  blocks,
  doc = false,
}: {
  blocks: Block[];
  doc?: boolean;
}) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => {
        if (b.type === "h") {
          const HeadingTag = `h${b.level}` as
            | "h1"
            | "h2"
            | "h3"
            | "h4"
            | "h5"
            | "h6";

          return (
            <HeadingTag
              key={i}
              className={cn(
                "font-bold tracking-tight",
                doc ? "pt-3 text-xl" : "pt-1 text-base"
              )}
            >
              <RichTextView content={b.content} />
            </HeadingTag>
          );
        }

        if (b.type === "p") {
          return (
            <p key={i}>
              <RichTextView content={b.content} />
            </p>
          );
        }

        if (b.type === "ul") {
          return (
            <div key={i}>
              <ListView items={b.items} ordered={b.ordered} />
            </div>
          );
        }

        if (b.type === "code") {
          return (
            <div
              key={i}
              className="overflow-x-auto rounded-md border border-line bg-[#F4F4F6] p-3"
            >
              {b.lang && (
                <div className="mb-2 text-xs font-semibold text-gray-500">
                  {b.lang.toUpperCase()}
                </div>
              )}

              <pre className="text-sm">
                <code>{b.text}</code>
              </pre>
            </div>
          );
        }

        if (b.type === "table") {
          return (
            <div key={i} className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr>
                    {b.head.map((cell, j) => (
                      <th
                        key={j}
                        className="border-b-2 border-accent px-3 py-2 font-bold"
                      >
                        <RichTextView content={cell} />
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {b.rows.map((row, j) => (
                    <tr key={j}>
                      {row.map((cell, k) => (
                        <td
                          key={k}
                          className="border-b border-line px-3 py-2"
                        >
                          <RichTextView content={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
