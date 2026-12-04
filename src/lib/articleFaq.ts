/**
 * FAQ Q&A lifted from an article body — the single source both the visible
 * section and the FAQPage schema are built from.
 *
 * WHY THIS EXISTS
 * ---------------
 * Guides on this site answer reader questions in prose (`## FAQ`, then one
 * short answer per question) and, until 2026-12-04, published no FAQPage node
 * at all: the crawler saw Article + BreadcrumbList and the reader saw six
 * questions. Adding a FAQPage built from a *separate* list would recreate the
 * defect `src/lib/pageFaq.ts` was written for — a schema question that exists
 * nowhere in the rendered text, or an answer whose wording differs from the
 * paragraph on the page.
 *
 * So the pairs are parsed out of the body the renderer emits. There is no
 * second list to drift: if a question is in the schema it is in the body by
 * construction, and `check:faq-visibility` still re-reads the built HTML to
 * prove the rendering did not lose it.
 *
 * Two authoring shapes are accepted, because both are already in the CMS:
 *
 *   ### What size bike does a 4-year-old need?     (heading form)
 *   Answer paragraph.
 *
 *   **Can a travel stroller be my only stroller?** (inline-bold form)
 *   Answer text on the same line or the next.
 *
 * Anything else inside the FAQ section is ignored rather than guessed at.
 */

/** A heading that opens the FAQ section, in either language. */
const FAQ_HEADING = /^##\s+(faq|frequently asked questions|常见问题|faqs)\s*$/i;

/** Any `##` heading closes the section. */
const H2 = /^##\s+/;

const H3 = /^###\s+(.+)$/;

/** A paragraph that opens with a bold run; only a question mark makes it a Q. */
const BOLD_LEAD = /^\*\*(.+?)\*\*\s*(.*)$/;

export interface ArticleFaq {
  q: string;
  /** Plain text — no markdown — so the schema quotes what a reader reads. */
  a: string;
}

/**
 * Inline markdown to plain text.
 *
 * The rendered page shows the *label* of a link and drops the parentheses, so
 * the schema has to hold the same string or check:faq-visibility reports an
 * answer that is in the schema but not on the page.
 */
export function stripInlineMarkdown(value: string): string {
  return String(value || "")
    .replace(/!\[([^\]]*)\]\([^)\s]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

/** Normalize for comparison (case, curly quotes, dash style, spacing). */
export function normalizeFaqText(value: string): string {
  return String(value || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Every Q&A pair in the body's FAQ section, in document order.
 *
 * Returns an empty array when the article has no FAQ section — an FAQPage node
 * with one question is a liability, and a node with none is a bug, so the
 * caller decides using FAQ_MIN_QUESTIONS.
 */
export function extractArticleFaq(content: string): ArticleFaq[] {
  const lines = String(content || "").replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => FAQ_HEADING.test(line.trim()));
  if (start === -1) return [];

  const pairs: ArticleFaq[] = [];
  let index = start + 1;

  const readAnswer = (from: number): { text: string; next: number } => {
    const collected: string[] = [];
    let cursor = from;
    // Skip the blank line that separates a question from its answer; a
    // separator is not the end of the answer. Stopping on the FIRST blank was
    // the bug that made every `### Q` + blank + answer article parse as zero
    // pairs: the heading form puts a blank line in exactly that place.
    while (cursor < lines.length && !lines[cursor].trim()) cursor += 1;
    while (cursor < lines.length) {
      const line = lines[cursor].trim();
      // A following question ends this answer — in either authoring shape.
      if (H2.test(line) || H3.test(line)) break;
      const next = BOLD_LEAD.exec(line);
      if (next && /\?\s*$/.test(next[1])) break;
      if (line) collected.push(line);
      cursor += 1;
    }
    return { text: stripInlineMarkdown(collected.join(" ")), next: cursor };
  };

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }
    // Any later h2 ends the FAQ; so does running out of lines.
    if (H2.test(line)) break;

    const heading = H3.exec(line);
    if (heading) {
      const question = stripInlineMarkdown(heading[1]);
      const { text, next } = readAnswer(index + 1);
      if (question && text) pairs.push({ q: question, a: text });
      index = next;
      continue;
    }

    // A bullet or a table row inside an FAQ section is not a Q&A.
    const bold = BOLD_LEAD.exec(line);
    if (bold && /\?\s*$/.test(bold[1])) {
      const question = stripInlineMarkdown(bold[1]);
      const inlineAnswer = stripInlineMarkdown(bold[2]);
      const { text, next } = readAnswer(index + 1);
      const answer = stripInlineMarkdown([inlineAnswer, text].filter(Boolean).join(" "));
      if (question && answer) pairs.push({ q: question, a: answer });
      index = next;
      continue;
    }

    index += 1;
  }

  return pairs;
}

/** FAQPage JSON-LD for a set of pairs (caller decides whether to publish). */
export function articleFaqSchema(pairs: ArticleFaq[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: pairs.map((pair) => ({
      "@type": "Question",
      name: pair.q,
      acceptedAnswer: { "@type": "Answer", text: pair.a },
    })),
  };
}