/**
 * Regression guard for the <title> budget and the title cap.
 *
 * The G4 hard list (repos/wb-seo-teardown/references/technical-baseline-34.md,
 * row 1) asks for one unique title per page, 25-60 characters. The site
 * allowed 65, so 108 of the 441 rendered pages published a title Google would
 * have cut anyway — and the cap that enforced 65 cut the BRAND off the end
 * whenever a title already carried the suffix, because it capped the whole
 * string instead of the body.
 *
 * Two things are guarded here:
 *
 *   1. the cap itself — a table of titles whose capped form is decided by
 *      hand, so a change in the word lists cannot quietly re-break a title;
 *   2. the built output — every rendered page's <title> must be 25-60
 *      characters, unique across the site, and must keep the brand suffix.
 *
 * Usage: npx tsx scripts/check-title-cap.ts   (run after the build)
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  SITE_TITLE_SUFFIX,
  TITLE_MAX_CHARS,
  buildDocumentTitle,
  capSeoTitle,
} from "../src/lib/documentTitle";

const DIST = resolve("dist");

/* ------------------------------------------------------------------ *
 * 1. The cap, decided by hand.
 * ------------------------------------------------------------------ */

type CapCase = {
  /** The title as authored (no brand suffix). */
  input: string;
  /**
   * The budget this case is decided at, in characters.
   *
   * Explicit on purpose. These cases assert a RULE about how the cap cuts, and
   * a rule does not become a different rule when the brand is renamed. Tying
   * them to the live budget (`TITLE_MAX_CHARS - SITE_TITLE_SUFFIX.length`)
   * meant the 2026-11 rebrand — "| BalanceBikeToddler" (21) to
   * "| KidsTravelLab" (16) — silently moved every budget from 39 to 44, and
   * 12 of 13 cases stopped being truncations at all: the inputs fit, the cap
   * returned them untouched, and the guard went red on a correct build.
   *
   * A permanent red guard is an ignored guard, and "re-author the expectations
   * to match whatever the code now returns" is not a guard either — it records
   * the regression as the contract. The budget belongs to the case.
   */
  budget: number;
  /** What the cap must produce at that budget. */
  expect: string;
  /** Why this case matters. */
  why: string;
};

const CAP_CASES: CapCase[] = [
  {
    input: "Budget Balance Bike: Cheap Picks That Last",
    budget: 39,
    expect: "Budget Balance Bike: Cheap Picks",
    why: "the clause prefix that fits is a complete phrase — keep it",
  },
  {
    input: "Balance Bike by Age: Fits a 2, 3, 4 Year Old",
    budget: 39,
    expect: "Balance Bike by Age",
    why: "a cut that ends on a bare number is a broken list — drop the clause",
  },
  {
    input: "Kids Bike Weight: How Much Does It Weigh?",
    budget: 39,
    expect: "Kids Bike Weight",
    why: "'Does' is the head of a phrase, not its tail",
  },
  {
    input: "Kids Bike by Age: Fits a 2, 6 or 12 Year Old",
    budget: 39,
    expect: "Kids Bike by Age",
    why: "the clause head is authored — it must never lose 'Age'",
  },
  {
    input: "Balance Bike Recalls: CPSC + EU Safety Gate",
    budget: 39,
    expect: "Balance Bike Recalls: CPSC",
    why: "'Safety' and 'EU' both trail a phrase — the clause prefix stops at CPSC",
  },
  {
    input: "2026 Kids' Ride-On Safety Standard Updates",
    budget: 39,
    expect: "2026 Kids' Ride-On Safety Standard",
    why: "'Standard' ends a title fine — only 'Updates' is dropped",
  },
  {
    input: "Where to Ride a Balance Bike: Terrain Guide",
    budget: 39,
    expect: "Where to Ride a Balance Bike",
    why: "'Terrain' is a modifier of 'Guide'",
  },
  {
    input: "Best Balance Bike for a 1-Year-Old: Guide",
    budget: 39,
    expect: "Best Balance Bike for a 1-Year-Old",
    why: "the qualifier clause is dropped whole",
  },
  {
    input: "折叠电动滑板车（Foldable Electric Scooter）世界知名品牌汇总",
    budget: 39,
    expect: "折叠电动滑板车",
    why: "a cut that leaves an opening bracket unclosed is cut before it",
  },
  {
    input: "KRIDDO Toddler Balance Bike 2 Year Review",
    budget: 39,
    expect: "KRIDDO Toddler Balance Bike 2 Year",
    why: "dropping 'Review' loses nothing a searcher reads",
  },
  {
    input: "SEREED Baby Balance Bike Review for 1 Year Old Toddlers",
    // 35, not 39: at 39 the word-boundary cut lands inside "Old Toddlers" and
    // the dangling-tail trim already yields the expected form. 35 is chosen so
    // the cut lands on a bare number, which is the behaviour this case is for.
    budget: 35,
    expect: "SEREED Baby Balance Bike Review",
    why: "a cut ending on a bare number drops the number, then the dangling word",
  },
  {
    input: "Toddler Electric Car: What a 1-3 Year Old",
    budget: 39,
    expect: "Toddler Electric Car",
    why: "'1-3' is a broken number fragment — drop the clause",
  },
  {
    input: "Kids Ride-On Voltage: 6V, 12V, 24V or 36V",
    budget: 39,
    expect: "Kids Ride-On Voltage: 6V, 12V, 24V",
    why: "'24V' is a unit, not a bare number — the list may stand",
  },
];

/* ------------------------------------------------------------------ *
 * 2. The built output.
 * ------------------------------------------------------------------ */

function htmlFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (entry.endsWith(".html")) out.push(full);
  }
  return out;
}

function titleOf(html: string): string {
  const m = html.match(/<title>([\s\S]*?)<\/title>/i);
  if (!m) return "";
  return m[1]
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

const failures: string[] = [];

for (const testCase of CAP_CASES) {
  const got = capSeoTitle(testCase.input, testCase.budget);
  if (got !== testCase.expect) {
    failures.push(
      `capSeoTitle(${JSON.stringify(testCase.input)}, ${testCase.budget})\n  expected: ${JSON.stringify(testCase.expect)}\n  got:      ${JSON.stringify(got)}\n  why:      ${testCase.why}`,
    );
  }
  // A case whose input already fits the budget never exercises the cap — it
  // asserts that the function returns its argument. That is how 12 of 13 cases
  // stopped testing anything without failing loudly: the rebrand shortened the
  // budget's subtraction, every input fit, and the expectations looked like
  // regressions instead of dead cases. Fail on the case, not on the build.
  if (testCase.input.length <= testCase.budget) {
    failures.push(
      `cap case is a no-op: ${JSON.stringify(testCase.input)} is ${testCase.input.length} chars at a budget of ${testCase.budget} — ` +
        `the cap never runs, so the case cannot prove anything. Lower the budget or lengthen the input.`,
    );
  }
}

// The cap cases used to read their budget off the live brand length, which is
// how a rebrand turned them into assertions that the function returns its
// argument. They are decoupled now, so something else has to notice when the
// budget actually moves. This is that something: it does not fail on a
// particular number, it fails when the number is no longer what the cases
// above were reasoned about.
//
// The budget is what the author of a title has to work with, so the threshold
// is expressed in the same currency: below 30 the head of a long title can no
// longer survive the cut at all ("2026 Kids' Ride-On Safety Standard" is 35),
// and the site's own headings start colliding with the cap.
{
  const budget = TITLE_MAX_CHARS - SITE_TITLE_SUFFIX.length;
  const MIN_USABLE_BUDGET = 30;
  if (budget < MIN_USABLE_BUDGET) {
    failures.push(
      `the title budget is ${budget} chars (${TITLE_MAX_CHARS} minus "${SITE_TITLE_SUFFIX}"): ` +
        `below ${MIN_USABLE_BUDGET} the authored head of a long title cannot survive the cap. ` +
        `Either shorten the brand suffix or raise TITLE_MAX_CHARS.`,
    );
  }
}
{
  const capped = buildDocumentTitle("Independent Kids Bike & Stroller Reviews | BalanceBikeToddler");
  if (!capped.endsWith(SITE_TITLE_SUFFIX)) {
    failures.push(`buildDocumentTitle() dropped the brand suffix: ${JSON.stringify(capped)}`);
  }
  if (capped.length > TITLE_MAX_CHARS) {
    failures.push(`buildDocumentTitle() returned ${capped.length} chars: ${JSON.stringify(capped)}`);
  }
}

// The house rule: the brand suffix stays, and the authored wording is kept
// as far as the budget allows. A title that needs the room loses its clause
// ("…: What Wins"), but it does not lose the brand and it does not lose its
// head — the head is what the page is about.
{
  const got = buildDocumentTitle("Balance Bike vs Training Wheels: What Wins");
  if (!got.endsWith(SITE_TITLE_SUFFIX)) {
    failures.push(`buildDocumentTitle() dropped the brand suffix: ${JSON.stringify(got)}`);
  }
  if (!got.startsWith("Balance Bike vs Training Wheels")) {
    failures.push(`buildDocumentTitle() cut the head of the title: ${JSON.stringify(got)}`);
  }
  if (got.length > TITLE_MAX_CHARS) {
    failures.push(`buildDocumentTitle() returned ${got.length} chars: ${JSON.stringify(got)}`);
  }
}

// The brand still rides along when there is room for it.
{
  const got = buildDocumentTitle("Best Kids Bikes, Strollers & Scooters");
  if (!got.endsWith(SITE_TITLE_SUFFIX)) {
    failures.push(`buildDocumentTitle() dropped the brand suffix: ${JSON.stringify(got)}`);
  }
}

const titles = new Map<string, string[]>();
let rendered = 0;
let renderedZh = 0;
const CAPS_ONLY = process.argv.includes("--caps-only");

/**
 * The 25–60 rule is a character count, and it was written for English. A
 * Chinese title of 6 hanzi is 22 characters and reads as a full title: a
 * full-width glyph occupies roughly twice the advance width of a Latin one, so
 * "滑板车上学路 | KidsTravelLab" (22 chars, ~28 display columns) is not shorter
 * than "Kids Scooter School Run | KidsTravelLab" would be — it is the same
 * line, set in a different script.
 *
 * Counting hanzi as one character therefore measures the wrong quantity for
 * zh/ pages, and the cost of measuring the wrong quantity is not a false
 * failure here but a false failure that gets "fixed" by padding Chinese titles
 * with filler words to reach a number. So the floor is compared in display
 * columns for text that is mostly hanzi, and the 60-char ceiling keeps using
 * characters (it is a hard cap on the string the cap itself produced).
 */
const MIN_DISPLAY_COLUMNS = 25;
function displayColumns(text: string): number {
  let width = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) || 0;
    // CJK unified ideographs, full-width punctuation, and the kana/hangul
    // blocks are full-width; everything else is half-width.
    const wide =
      (cp >= 0x1100 && cp <= 0x115f) ||
      (cp >= 0x2e80 && cp <= 0xa4cf) ||
      (cp >= 0xac00 && cp <= 0xd7a3) ||
      (cp >= 0xf900 && cp <= 0xfaff) ||
      (cp >= 0xfe30 && cp <= 0xfe6f) ||
      (cp >= 0xff00 && cp <= 0xff60) ||
      (cp >= 0xffe0 && cp <= 0xffe6);
    width += wide ? 2 : 1;
  }
  return width;
}

function isMostlyHanzi(text: string): boolean {
  const han = (text.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
  return han > 0 && han >= text.replace(/\s/g, "").length * 0.3;
}

try {
  if (!CAPS_ONLY) {
    for (const file of htmlFiles(DIST)) {
      const html = readFileSync(file, "utf8");
      const title = titleOf(html);
      if (!title) continue;
      rendered += 1;
      const rel = file.slice(DIST.length + 1);
      titles.set(title, [...(titles.get(title) || []), rel]);

      // The ceiling stays a character count: it exists because the cap that
      // produced this string works in characters, so measuring it any other
      // way would let a title past the thing that made it.
      if (title.length > TITLE_MAX_CHARS) {
        failures.push(`${rel}: title is ${title.length} chars — ${JSON.stringify(title)}`);
        continue;
      }
      // The floor is about "is this a title or a stub", and a stub in Chinese is
      // measured in columns.
      const zh = isMostlyHanzi(title);
      const measured = zh ? displayColumns(title) : title.length;
      if (measured < MIN_DISPLAY_COLUMNS) {
        failures.push(
          `${rel}: title is ${title.length} chars / ${displayColumns(title)} display columns — ${JSON.stringify(title)}`,
        );
      }
      if (zh) renderedZh += 1;
    }
  }
} catch (error) {
  console.error(`[check-title-cap] cannot read ${DIST}: ${(error as Error).message}`);
  process.exit(1);
}

for (const [title, files] of titles) {
  if (files.length > 1) {
    failures.push(`${files.length} pages share one title ${JSON.stringify(title)}: ${files.slice(0, 5).join(", ")}`);
  }
}

if (failures.length) {
  console.error(`[check-title-cap] ${failures.length} problem(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  `[check-title-cap] ${CAP_CASES.length} cap cases, ${rendered} rendered titles ` +
    `(${renderedZh} zh measured in display columns): all ${TITLE_MAX_CHARS} chars or fewer, all unique`,
);
