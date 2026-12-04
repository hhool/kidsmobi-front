/**
 * Rich-content parity guard: the prerender's HTML renderer and the app's React
 * renderer must emit the same block structure for the same markdown.
 *
 * The two renderers are separate because one produces HTML strings for the
 * static build and the other produces React nodes for the hydrated app, and the
 * site's entry point is createRoot (not hydrateRoot) — so whatever the React
 * side emits is what a reader actually sees. When they drifted, every published
 * guide hydrated into literal "## " paragraphs with zero <h2> headings while
 * the static HTML looked perfect: the build passed, every dist guard passed,
 * and tsc passed. Only a browser saw it.
 *
 * This guard renders a fixture through both sides and compares the tag
 * sequence, so the next drift fails the build instead of the browser.
 *
 * Usage: npx tsx scripts/check-rich-parity.tsx
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderRichContent } from "../src/lib/richContent";
import { renderRichContentHtml } from "../src/lib/richContentHtml";

/** Covers every syntax level both renderers claim to support. */
const FIXTURE = [
  "## H2 heading",
  "",
  "A paragraph with **bold**, *italic* and a [link](https://example.com/page).",
  "",
  "A paragraph with a [relative link](/guides/beginner/balance-bike-size-chart) too.",
  "",
  "### H3 heading",
  "",
  "1. Multi-Wheel Support & High Stability",
  "",
  "- A bullet",
  "- Another bullet",
  "",
  "1. First ordered step",
  "2. Second ordered step",
  "",
  // A Chinese NUMBERED STEP that ends on Chinese terminal punctuation. This is
  // the case that was misclassified: SECTION_LABEL excluded ASCII `.,;:` but
  // not `。`, so `1. …。` matched the section-label rule, was promoted to <h3>,
  // and lost its number — the Chinese pages rendered their steps as headings
  // at the same level as the FAQ questions, with zero <ol> on the whole site.
  // Measured before the fix: 111 such lines across 23 published Chinese guides.
  "1. 商品页写得不够清楚时，自己称一下折起来的推车。",
  "2. 量车尾箱最窄处的开口，不是量箱底。",
  "",
  // A Chinese section LABEL, which must STILL be promoted — the fix has to
  // separate the two, not stop promoting Chinese labels altogether.
  "1. 安全性（首要原则）",
  "",
  "#### H4 heading",
  "",
  "I. Roman Section Label",
  "",
  "| Wheel | Typical height | Age |",
  "| --- | :--- | ---: |",
  "| 12 in | 2 ft 10 in | 2-3 |",
  "| 16 in | 3 ft 7 in | 4-6 |",
  "",
  "![A standalone image](/images/guides/fixture.webp)",
  "",
  "Final paragraph.",
].join("\n");

const BLOCK_TAGS = new Set(["h2", "h3", "h4", "p", "ul", "ol", "li", "figure", "table", "thead", "tbody", "tr", "th", "td"]);

/** Ordered tag sequence of the block structure, ignoring inline markup. */
function tagSequence(html: string): string[] {
  const tags: string[] = [];
  const pattern = /<\/?([a-z0-9]+)\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    if (!BLOCK_TAGS.has(tag)) continue;
    if (match[0].startsWith("</")) continue;
    tags.push(tag);
  }
  return tags;
}

const problems: string[] = [];

const htmlSide = tagSequence(renderRichContentHtml(FIXTURE));
const reactSide = tagSequence(renderToStaticMarkup(React.createElement(React.Fragment, null, renderRichContent(FIXTURE))));

if (htmlSide.join(">") !== reactSide.join(">")) {
  problems.push(
    `block structure diverged\n    prerender: ${htmlSide.join(" ")}\n    hydrated : ${reactSide.join(" ")}`,
  );
}

// The specific regression this guard exists for: a markdown heading that
// survives as literal text in the hydrated DOM.
const reactText = renderToStaticMarkup(React.createElement(React.Fragment, null, renderRichContent(FIXTURE)));
for (const line of FIXTURE.split("\n")) {
  if (!/^#{2,4}\s/.test(line)) continue;
  if (reactText.includes(`>${line}<`)) {
    problems.push(`hydrated DOM leaks the literal markdown marker: "${line}"`);
  }
}

// The second regression class: a markdown LINK that survives as literal
// "[text](/path)" text. The prerender's inline renderer once only converted
// absolute URLs, so every relative link in every article body reached the
// static page — 320 of them across 59 pages — as literal markdown.
const htmlText = renderRichContentHtml(FIXTURE);
const REL = "/guides/beginner/balance-bike-size-chart";
const anchorRe = new RegExp(`<a href="${REL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>relative link</a>`);
for (const [side, text] of [["prerender", htmlText], ["hydrated", reactText]] as const) {
  if (!anchorRe.test(text)) {
    problems.push(`${side} did not render the relative markdown link as an anchor (literal "[text](/path)" leak)`);
  }
  if (text.includes(`](${REL})`)) {
    problems.push(`${side} leaks the literal markdown link syntax "](${REL})"`);
  }
}

// The third regression class: a pipe TABLE that is not a table. Every article
// body on this site shipped zero tables until 2026-12-04 because neither
// renderer had a case for one — three rows of pipes became three paragraphs,
// which looks like content in a review and is invisible to a reader looking
// for the numbers.
for (const [side, text] of [["prerender", htmlText], ["hydrated", reactText]] as const) {
  if (!/<table\b/.test(text)) {
    problems.push(`${side} did not render the pipe table as a <table>`);
  }
  if (!/<th\b[^>]*>\s*Wheel/.test(text)) {
    problems.push(`${side} lost the table header row ("Wheel")`);
  }
  if ((text.match(/<td\b/g) || []).length !== 6) {
    problems.push(`${side} did not emit one <td> per table cell (expected 6, got ${(text.match(/<td\b/g) || []).length})`);
  }
  if (text.includes("| --- |") || text.includes("| 12 in |")) {
    problems.push(`${side} leaks the markdown table as literal pipe text`);
  }
  // Right-alignment declared in the delimiter must reach the cell, or a
  // numeric column renders ragged and the fixture said nothing about it.
  if (!/text-align:\s*right/.test(text)) {
    problems.push(`${side} dropped the "---:" column alignment`);
  }
}

// The fourth: a standalone `![alt](url)` becoming literal "!<a …>". The React
// side always handled it; the prerender did not, so the static HTML a crawler
// fetched carried the alt text as a link and no image at all.
for (const [side, text] of [["prerender", htmlText], ["hydrated", reactText]] as const) {
  if (!/<figure\b/.test(text)) {
    problems.push(`${side} did not render the standalone image as a <figure>`);
  }
  if (!/<img[^>]+src="\/images\/guides\/fixture\.webp"/.test(text)) {
    problems.push(`${side} did not emit the image with its URL`);
  }
  if (text.includes("!<a")) {
    problems.push(`${side} leaks the literal "!<a href" image marker`);
  }
}

// The fifth: a Chinese numbered STEP promoted to a heading. Distinct from the
// parity comparison above — both renderers would agree, and both would be
// wrong — so this asserts on the OUTCOME the reader gets, not on agreement.
// The two step lines must be list items (inside an <ol>), the label line must
// still be an <h3>, and the step text must not appear inside a heading.
const CJK_STEP_1 = "商品页写得不够清楚时，自己称一下折起来的推车。";
const CJK_STEP_2 = "量车尾箱最窄处的开口，不是量箱底。";
const CJK_LABEL = "安全性（首要原则）";
for (const [side, text] of [["prerender", htmlText], ["hydrated", reactText]] as const) {
  const listItems = [...text.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  const headings = [...text.matchAll(/<h[234]\b[^>]*>([\s\S]*?)<\/h[234]>/g)].map((m) => m[1]);
  for (const step of [CJK_STEP_1, CJK_STEP_2]) {
    if (!listItems.some((item) => item.includes(step))) {
      problems.push(`${side} did not render the Chinese numbered step as a list item: "${step}"`);
    }
    if (headings.some((h) => h.includes(step))) {
      problems.push(`${side} promoted a Chinese numbered step to a heading: "${step}"`);
    }
  }
  if (!headings.some((h) => h.includes(CJK_LABEL))) {
    problems.push(`${side} stopped promoting a genuine Chinese section label: "${CJK_LABEL}"`);
  }
}

if (problems.length > 0) {
  console.error(`check:richparity FAILED (${problems.length})`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`check:richparity OK — ${htmlSide.length} blocks, identical on both sides (${new Set(htmlSide).size} distinct tags)`);
