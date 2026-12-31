/**
 * Shared line classifier for the site's markdown subset.
 *
 * The same article body is rendered twice: `scripts/prerender-pages.ts` emits
 * HTML strings for the static build, and `src/lib/richContent.tsx` emits React
 * nodes for the hydrated app. Two independent parsers drifted — the prerender
 * one grew `##` → <h2> and a plain-text section-label promotion ("I. Foo" →
 * <h2>, "1. Foo" → <h3>) while the app one never did, so every published guide
 * hydrated into literal "## " paragraphs with zero <h2> headings.
 *
 * This module is the single classifier both sides call, so a new syntax level
 * has exactly one place to be added. It is deliberately React-free (the
 * prerender script runs under tsx and must not pull in JSX).
 */

export type RichLineKind = "h2" | "h3" | "h4" | "ul" | "ol" | "table" | "p";

export interface RichLine {
  kind: RichLineKind;
  /** Line text with the leading marker already stripped. */
  text: string;
}

/**
 * CMS plain-text sections ("I. Four Key Buying Factors", "1. Multi-Wheel
 * Support & High Stability") otherwise ship as bare paragraphs, leaving the
 * whole article without a single heading. Only lines that look exactly like a
 * label — short, no sentence-ending punctuation — are promoted.
 *
 * The excluded trailing punctuation has to be the punctuation the copy actually
 * uses. It was ASCII-only (`.,;:`), which is a complete rule for English and no
 * rule at all for Chinese: `1. 商品页…，就自己称一下。` ends on a full stop, but
 * `。` is not in that class, so an ordinary numbered STEP matched the section
 * label, was promoted to <h3>, and lost its number. The list it belonged to
 * disappeared with it — `<ol>` counts on the Chinese pages were 0 — and the
 * steps became headings at the same level as the FAQ questions.
 *
 * Measured on the CMS snapshot: 111 such lines in 23 published Chinese guides,
 * 99 of which end on `。！？`. So a step is still a step even when it ends on
 * Chinese terminal punctuation; only the label forms (which stop on `）` or a
 * word) keep getting promoted. English is unaffected — `.,;:` are still
 * excluded, and no English step line was ever being promoted.
 */
const SECTION_LABEL = /^(?:[IVX]{1,4}|\d{1,2})\.\s+(\S.{2,88}[^\s.,;:。！？])$/;
const HEADING = /^(#{2,4})\s+(.*)$/;
const BULLET = /^[*•-]\s+(.*)$/;
const ORDERED = /^\d+[.、)]\s+(.*)$/;

/**
 * A table needs three lines to exist (header, delimiter, at least one row), so
 * it cannot be classified one line at a time like every other block. This is
 * the shared reader: both renderers call it at the same index and emit the
 * same <table> structure, which is what keeps check:richparity honest.
 *
 * The delimiter is what makes it a table rather than a paragraph full of pipes
 * — "| 12 in | 2–4 yr |" on its own is prose, and prose containing a pipe must
 * stay prose.
 */
const TABLE_DELIMITER_CELL = /^:?-{3,}:?$/;

/**
 * A line that is nothing but one image or one video.
 *
 * Shared because both renderers must agree on this: a standalone image becomes
 * a <figure>, an image inside a sentence stays inline. They disagreed for
 * months — the React side had the case, the prerender did not, so `![alt](url)`
 * reached the static page as the literal text "!<a href=...>alt</a>".
 */
export const STANDALONE_IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
export const STANDALONE_VIDEO = /^@\[video(?:\s+[^\]]*)?\]\(([^)\s]+)\)$/;

export type RichTableAlign = "left" | "center" | "right";

export interface RichTable {
  header: string[];
  rows: string[][];
  align: Array<RichTableAlign | null>;
}

/** Split one pipe-table row into trimmed cells, tolerating optional edge pipes. */
export function splitTableCells(line: string): string[] {
  let text = String(line ?? "").trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|")) text = text.slice(0, -1);
  return text.split("|").map((cell) => cell.trim());
}

/** Read a pipe table starting at `start`, or null when the lines there are not
 * a table. `consumed` counts the lines the caller must skip.
 */
export function readRichTable(
  lines: string[],
  start: number,
): { table: RichTable; consumed: number } | null {
  const headerLine = String(lines[start] ?? "").trim();
  const delimiterLine = String(lines[start + 1] ?? "").trim();
  if (!headerLine.includes("|") || !delimiterLine.includes("|")) return null;

  const delimiterCells = splitTableCells(delimiterLine);
  if (!delimiterCells.length || !delimiterCells.every((cell) => TABLE_DELIMITER_CELL.test(cell))) {
    return null;
  }

  const header = splitTableCells(headerLine);
  // A one-column "table" is a mangled paragraph, not a table.
  if (header.length < 2) return null;

  const align = delimiterCells.map((cell): RichTableAlign | null => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    if (left) return "left";
    return null;
  });

  const rows: string[][] = [];
  let index = start + 2;
  while (index < lines.length) {
    const line = String(lines[index] ?? "").trim();
    // A blank line ends the table; so does a line with no pipe at all. Ragged
    // rows are padded rather than rejected — a missing trailing pipe is the
    // most common hand-authoring slip and dropping the row would hide data.
    if (!line || !line.includes("|")) break;
    const cells = splitTableCells(line);
    const padded = header.map((_, column) => cells[column] ?? "");
    rows.push(padded);
    index += 1;
  }
  if (!rows.length) return null;

  return { table: { header, rows, align }, consumed: index - start };
}

/**
 * Order matters and is shared: a line can look like both a heading and a list
 * item, and both renderers must resolve the tie the same way.
 */
export function classifyRichLine(rawLine: string): RichLine | null {
  const line = String(rawLine ?? "").trim();
  if (!line) return null;

  const sectionLabel = SECTION_LABEL.exec(line);
  if (sectionLabel) {
    return { kind: /^[IVX]{1,4}\./.test(line) ? "h2" : "h3", text: sectionLabel[1] };
  }
  const heading = HEADING.exec(line);
  if (heading) {
    return { kind: heading[1].length === 2 ? "h2" : heading[1].length === 3 ? "h3" : "h4", text: heading[2] };
  }
  const bullet = BULLET.exec(line);
  if (bullet) return { kind: "ul", text: bullet[1] };
  const ordered = ORDERED.exec(line);
  if (ordered) return { kind: "ol", text: ordered[1] };
  return { kind: "p", text: line };
}

/**
 * Intrinsic size embedded in a local media filename (`foo-1200x675.webp`).
 *
 * Rich-content figures are static files under /images/guides/ with the pixel
 * dimensions baked into the name, so the renderers can emit width/height
 * without a lookup table. Returns null for URLs that do not follow the
 * convention (fixtures, remote images), which simply keep no attributes.
 */
export function mediaUrlDimensions(url: string): [number, number] | null {
  const match = /-(\d{2,5})x(\d{2,5})\.webp(?:\?.*)?$/i.exec(String(url || ""));
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!width || !height) return null;
  return [width, height];
}
