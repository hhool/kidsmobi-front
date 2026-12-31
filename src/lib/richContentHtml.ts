/**
 * HTML-string renderer for the site's markdown subset — the prerender half of
 * the shared rich-content pipeline.
 *
 * `src/lib/richContent.tsx` renders the same markdown into React nodes for the
 * hydrated app. The two used to be independent parsers and drifted: the HTML
 * one grew `##` → <h2> and a section-label promotion while the React one never
 * did, so every published guide hydrated into literal "## " paragraphs with
 * zero <h2> headings. Both now call `classifyRichLine()` from
 * src/lib/richContentBlocks.ts, and scripts/check-rich-parity.tsx fails the
 * build if the two ever emit a different tag sequence again.
 */

import { classifyRichLine, mediaUrlDimensions, readRichTable, STANDALONE_IMAGE, type RichTable } from "./richContentBlocks";

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderInline(value: string): string {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, text: string, url: string) => {
      // In-site links (relative URLs) open in the same tab and carry no rel —
      // an internal link is exactly the kind of link a site wants crawled and
      // followed. Off-site links open in a new tab with noopener. Both
      // renderers emit the same markup; the relative case used to fall through
      // this replace entirely and reached the page as the literal string
      // "[text](/path)".
      if (/^https?:\/\//i.test(url)) {
        return `<a href="${url}" target="_blank" rel="nofollow noopener noreferrer">${text}</a>`;
      }
      return `<a href="${url}">${text}</a>`;
    });
}

/**
 * A pipe table, as real table markup.
 *
 * The site's articles carried no tables until 2026-12-04 because this renderer
 * had no case for one: a markdown table reached the page as three paragraphs
 * of pipe characters. Data a reader needs to compare (wheel size by height,
 * seat-height ranges) belongs in a table, so the container scrolls on narrow
 * screens instead of wrapping into unreadable columns.
 */
function renderTable(table: RichTable): string {
  const cellStyle = (index: number) => {
    const align = table.align[index];
    return align ? ` style="text-align: ${align};"` : "";
  };
  const head = `<thead><tr>${table.header
    .map((cell, index) => `<th scope="col"${cellStyle(index)}>${renderInline(cell)}</th>`)
    .join("")}</tr></thead>`;
  const body = `<tbody>${table.rows
    .map(
      (row) =>
        `<tr>${row
          .map((cell, index) => `<td${cellStyle(index)}>${renderInline(cell)}</td>`)
          .join("")}</tr>`,
    )
    .join("")}</tbody>`;
  return `<div class="rich-table-wrap" style="margin: 0 0 18px; overflow-x: auto;"><table style="width: 100%; border-collapse: collapse; font-size: 0.95rem;">${head}${body}</table></div>`;
}

/**
 * A block that is nothing but `![alt](url)` or `@[video](url)`.
 *
 * Inline images (one inside a sentence) are handled by renderInline; this is
 * the standalone figure, which is what an article body actually uses. Before
 * this existed, `![alt](/x.webp)` shipped as the literal text
 * "!<a href="/x.webp">alt</a>" — the alt text became a link and the image
 * vanished, on both renderers.
 */
function renderFigure(alt: string, url: string): string {
  const src = escapeHtml(url);
  const label = renderInline(alt);
  const dims = mediaUrlDimensions(url);
  const sizeAttrs = dims ? ` width="${dims[0]}" height="${dims[1]}"` : "";
  return `<figure style="margin: 0 0 18px;"><img src="${src}"${sizeAttrs} alt="${escapeHtml(alt)}" loading="lazy" decoding="async" style="width: 100%; height: auto; border-radius: 12px; border: 1px solid #e2e8f0; display: block;" />${
    alt ? `<figcaption style="margin-top: 8px; font-size: 0.82rem; color: #475569; text-align: center;">${label}</figcaption>` : ""
  }</figure>`;
}

/**
 * Render the markdown subset to HTML.
 *
 * A single newline is a paragraph break in the app's markdown subset, so each
 * remaining line becomes its own paragraph instead of being soft-wrapped.
 */
export function renderRichContentHtml(markdown: string): string {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let paragraph: string[] = [];
  let listKind: "ul" | "ol" | null = null;
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(`<p style="margin: 0 0 14px;">${renderInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (!listKind || !listItems.length) {
      listKind = null;
      listItems = [];
      return;
    }
    const tag = listKind;
    const items = listItems;
    listKind = null;
    listItems = [];
    blocks.push(
      `<${tag} style="margin: 0 0 14px; padding-left: 1.2rem;">${items
        .map((item) => `<li style="margin-bottom: 6px;">${renderInline(item)}</li>`)
        .join("")}</${tag}>`,
    );
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) {
      flushAll();
      continue;
    }

    // A table owns its lines, so it is read before the single-line classifier
    // — otherwise line one becomes a paragraph of pipes and lines two and
    // three become two more.
    const read = readRichTable(lines, index);
    if (read) {
      flushAll();
      blocks.push(renderTable(read.table));
      index += read.consumed - 1;
      continue;
    }

    const classified = classifyRichLine(line);
    if (classified && (classified.kind === "h2" || classified.kind === "h3" || classified.kind === "h4")) {
      flushAll();
      const level = classified.kind === "h2" ? 2 : classified.kind === "h3" ? 3 : 4;
      const size = level === 2 ? "1.5rem" : level === 3 ? "1.22rem" : "1.06rem";
      blocks.push(
        `<h${level} style="margin: 22px 0 10px; font-size: ${size};">${renderInline(classified.text)}</h${level}>`,
      );
      continue;
    }
    if (classified && classified.kind === "ul") {
      flushParagraph();
      if (listKind !== "ul") {
        flushList();
        listKind = "ul";
      }
      listItems.push(classified.text);
      continue;
    }
    if (classified && classified.kind === "ol") {
      flushParagraph();
      if (listKind !== "ol") {
        flushList();
        listKind = "ol";
      }
      listItems.push(classified.text);
      continue;
    }

    flushList();
    flushParagraph();

    const figure = STANDALONE_IMAGE.exec(line);
    if (figure) {
      flushAll();
      blocks.push(renderFigure(figure[1] || "", figure[2]));
      continue;
    }
    paragraph.push(line);
  }
  flushAll();
  return blocks.join("\n        ");
}
