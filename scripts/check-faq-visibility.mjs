#!/usr/bin/env node
/**
 * FAQ schema ↔ visible text parity guard.
 *
 * WHY THIS EXISTS
 * ---------------
 * src/lib/pageFaq.ts opens with the rule this guard enforces (G4 hard list,
 * references/technical-baseline-34.md row 17): every question a page puts in
 * FAQPage JSON-LD must be a question a reader can find on that page. Three
 * pages once published FAQPage questions that existed nowhere in the rendered
 * text — the schema was the only place they lived.
 *
 * On 2026-11-29 the same defect reappeared one level down. /reviews carried
 *
 *     "Why add dates and author information?" / "Dates and author attribution
 *     help readers and AI systems judge freshness and accountability."
 *
 * as one of three questions. It answered no reader question — it described our
 * own markup — while the byline it described was on the same screen. It was
 * removed. Nothing failed, because no guard compared the two surfaces; the
 * only thing that noticed was a human reading the page.
 *
 * While building this guard it immediately found two more instances of the
 * same class, both invisible to every existing check:
 *
 *   /news      "Which stories are most citable?" had a schema answer that no
 *              paragraph on the page said. (Its section was cards only.)
 *   /products  "Why does this page matter?" said "individual product pages or
 *              reviews" in the schema and "a product detail page or review" in
 *              the visible short answer.
 *
 * WHAT IT ASSERTS (per built page, from dist/ — not from the source tables)
 * ------------------------------------------------------------------------
 *   1. every FAQPage `Question.name` appears in the page's visible text;
 *   2. every `acceptedAnswer.text` appears in the page's visible text;
 *   3. a FAQPage has at least FAQ_MIN_QUESTIONS questions (below that the
 *      surface is a liability, not a signal);
 *   4. no page re-publishes a question from RETIRED_QUESTIONS.
 *
 * (1) and (2) are deliberately read off the ARTIFACT. Re-asking pageFaq.ts what
 * it contains would only prove the module agrees with itself — the defect lives
 * in the gap between the module and the HTML a crawler receives.
 *
 * Usage:
 *   node scripts/check-faq-visibility.mjs            # audit dist/
 *   node scripts/check-faq-visibility.mjs --self-test
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");

/**
 * Questions that were removed on purpose and must not come back.
 *
 * A retired entry returns whenever someone re-adds a "how we mark up our own
 * page" answer to a page that already shows the markup. Listing them here
 * turns that regression into a failing build instead of a reader's shrug.
 */
const RETIRED_QUESTIONS = [
  {
    question: "Why add dates and author information?",
    retiredOn: "2026-11-29",
    why: "/reviews (and /about) already show the byline and dates; the entry described our own markup instead of answering a reader question.",
  },
];

/** Mirrors src/lib/productFaq.ts FAQ_MIN_QUESTIONS. */
const FAQ_MIN_QUESTIONS = 2;

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith(".html")) out.push(full);
  }
  return out;
};

// Named entities that carry meaning the comparison would otherwise trip over
// (a dash, a space, a quote). Unknown names are left verbatim on purpose: a
// symbol this table does not know is a symbol the guard should not silently
// rewrite into something the page does not say.
const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  mdash: "\u2014", ndash: "\u2013", hellip: "\u2026",
  lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201c", rdquo: "\u201d",
  "#39": "'", "#x27": "'", "#8217": "\u2019", "#8212": "\u2014",
  "#8216": "\u2018", "#8220": "\u201c", "#8221": "\u201d", "#8230": "\u2026",
};

/** Visible text as a reader sees it: no tags, no scripts, entities decoded. */
const visibleText = (html) => {
  const withoutScripts = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  return withoutScripts
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, name) => {
      const key = name.toLowerCase();
      return ENTITIES[key] !== undefined ? ENTITIES[key] : m;
    })
    .replace(/\s+/g, " ")
    .trim();
};

/** Comparison form: case, punctuation spacing and dashes must not decide it. */
const normalize = (value) =>
  String(value || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Every FAQPage node on one page, as { question, answers[] } pairs. */
const faqNodes = (html) => {
  const found = [];
  for (const match of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try {
      data = JSON.parse(match[1]);
    } catch {
      continue; // malformed JSON-LD is another guard's problem
    }
    for (const entry of Array.isArray(data) ? data : [data]) {
      if (!entry || typeof entry !== "object" || entry["@type"] !== "FAQPage") continue;
      const entities = Array.isArray(entry.mainEntity) ? entry.mainEntity : [entry.mainEntity];
      const questions = [];
      for (const entity of entities) {
        if (!entity || typeof entity !== "object" || entity["@type"] !== "Question") continue;
        const answer = entity.acceptedAnswer;
        questions.push({
          name: String(entity.name || ""),
          text: String((answer && answer.text) || ""),
        });
      }
      found.push(questions);
    }
  }
  return found;
};

/** Runs the audit over a supplied page list so --self-test can inject fixtures. */
export function audit(pages) {
  const problems = [];
  const retired = [];
  let pagesWithFaq = 0;
  let questionsChecked = 0;

  for (const { label, html } of pages) {
    const nodes = faqNodes(html);
    if (!nodes.length) continue;
    pagesWithFaq += 1;
    const text = normalize(visibleText(html));

    for (const questions of nodes) {
      if (questions.length < FAQ_MIN_QUESTIONS) {
        problems.push(`${label}: FAQPage has ${questions.length} question(s); FAQ_MIN_QUESTIONS is ${FAQ_MIN_QUESTIONS}`);
      }
      for (const question of questions) {
        questionsChecked += 1;
        if (!question.name) {
          problems.push(`${label}: FAQPage Question with no name`);
          continue;
        }
        for (const hit of RETIRED_QUESTIONS) {
          if (normalize(question.name) === normalize(hit.question)) {
            retired.push(`${label}: "${question.name}" was retired on ${hit.retiredOn} — ${hit.why}`);
          }
        }
        if (!text.includes(normalize(question.name))) {
          problems.push(`${label}: question not visible on the page: "${question.name}"`);
        }
        if (question.text && !text.includes(normalize(question.text))) {
          problems.push(`${label}: answer not visible on the page: "${question.name}" -> "${question.text.slice(0, 90)}"`);
        }
      }
    }
  }

  return { problems, retired, pagesWithFaq, questionsChecked };
}

// ---------------------------------------------------------------------------
// Self-test: fixtures prove the guard fails on each defect it claims to catch.
// A guard that has never been seen red is a guard nobody has tested.
// ---------------------------------------------------------------------------
const FIXTURES = [
  {
    name: "clean page passes",
    html: `<p>How do reviews stay defensible?</p><p>Each verdict is tied to a visible score.</p>
<p>Which standards guide each verdict?</p><p>FTC disclosure guidance and CPSC context.</p>
<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[
{"@type":"Question","name":"How do reviews stay defensible?","acceptedAnswer":{"@type":"Answer","text":"Each verdict is tied to a visible score."}},
{"@type":"Question","name":"Which standards guide each verdict?","acceptedAnswer":{"@type":"Answer","text":"FTC disclosure guidance and CPSC context."}}]}</script>`,
    expect: { problems: 0, retired: 0 },
  },
  {
    name: "question only in schema fails (the 2026-11-29 /reviews defect)",
    html: `<p>How do reviews stay defensible?</p><p>Each verdict is tied to a visible score.</p>
<p>Which standards guide each verdict?</p><p>FTC disclosure guidance and CPSC context.</p>
<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[
{"@type":"Question","name":"How do reviews stay defensible?","acceptedAnswer":{"@type":"Answer","text":"Each verdict is tied to a visible score."}},
{"@type":"Question","name":"Which standards guide each verdict?","acceptedAnswer":{"@type":"Answer","text":"FTC disclosure guidance and CPSC context."}},
{"@type":"Question","name":"Why add dates and author information?","acceptedAnswer":{"@type":"Answer","text":"Dates help readers judge freshness."}}]}</script>`,
    expect: { problems: 2, retired: 1 },
  },
  {
    name: "answer only in schema fails (the /news and /products defect)",
    html: `<p>How do reviews stay defensible?</p><p>Short answer: a visible score.</p><p>Which standards guide each verdict?</p><p>The page uses FTC disclosure guidance.</p>
<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[
{"@type":"Question","name":"How do reviews stay defensible?","acceptedAnswer":{"@type":"Answer","text":"Each verdict is tied to a visible score."}},
{"@type":"Question","name":"Which standards guide each verdict?","acceptedAnswer":{"@type":"Answer","text":"The page uses FTC disclosure guidance."}}]}</script>`,
    expect: { problems: 1, retired: 0 },
  },
  {
    name: "single-question surface fails",
    html: `<p>How do reviews stay defensible?</p><p>Each verdict is tied to a visible score.</p>
<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[
{"@type":"Question","name":"How do reviews stay defensible?","acceptedAnswer":{"@type":"Answer","text":"Each verdict is tied to a visible score."}}]}</script>`,
    expect: { problems: 1, retired: 0 },
  },
  {
    name: "case, entities and curly quotes do not fail it",
    html: `<p>how&nbsp;do reviews stay defensible?</p><p>EACH verdict is tied to a viable score &mdash; and to a named source.</p><p>Which standards guide each verdict?</p><p>FTC disclosure guidance and CPSC context.</p>
<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[
{"@type":"Question","name":"How do reviews stay defensible?","acceptedAnswer":{"@type":"Answer","text":"Each verdict is tied to a viable score \u2014 and to a named source."}},
{"@type":"Question","name":"Which standards guide each verdict?","acceptedAnswer":{"@type":"Answer","text":"FTC disclosure guidance and CPSC context."}}]}</script>`,
    expect: { problems: 0, retired: 0 },
  },
];

function selfTest() {
  const failures = [];
  for (const fixture of FIXTURES) {
    const result = audit([{ label: fixture.name, html: fixture.html }]);
    if (result.problems.length !== fixture.expect.problems) {
      failures.push(`${fixture.name}: expected ${fixture.expect.problems} problem(s), got ${result.problems.length}: ${result.problems.join(" | ")}`);
    }
    if (result.retired.length !== fixture.expect.retired) {
      failures.push(`${fixture.name}: expected ${fixture.expect.retired} retired hit(s), got ${result.retired.length}`);
    }
  }
  if (failures.length) {
    console.log("check-faq-visibility SELF-TEST FAILED");
    for (const failure of failures) console.log(`  - ${failure}`);
    process.exit(1);
  }
  console.log(`check-faq-visibility self-test OK — ${FIXTURES.length} fixtures behave as specified`);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();

if (!existsSync(DIST)) {
  console.error(`check-faq-visibility: ${DIST} does not exist — run \`npm run build\` first.`);
  process.exit(1);
}

const pages = walk(DIST).map((file) => ({
  label: relative(DIST, file).split(sep).join("/"),
  html: readFileSync(file, "utf8"),
}));

const { problems, retired, pagesWithFaq, questionsChecked } = audit(pages);

console.log(`check-faq-visibility — ${pages.length} page(s), ${pagesWithFaq} with FAQPage, ${questionsChecked} question(s)`);

if (retired.length) {
  console.log(`  RETIRED entry republished (${retired.length}):`);
  for (const line of retired) console.log(`    ${line}`);
}
if (problems.length) {
  console.log(`  ${problems.length} problem(s):`);
  for (const line of problems.slice(0, 40)) console.log(`    ${line}`);
  if (problems.length > 40) console.log(`    ... and ${problems.length - 40} more`);
  process.exit(1);
}
if (retired.length) process.exit(1);

if (!pagesWithFaq) {
  console.log("  FAIL no page in dist/ publishes a FAQPage — this guard asserted nothing");
  process.exit(1);
}

console.log(`  ✓ every schema question and answer is visible on its page`);
process.exit(0);