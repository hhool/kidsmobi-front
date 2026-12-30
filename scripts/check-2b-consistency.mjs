#!/usr/bin/env node
/**
 * Workflow 5 — site-wide evaluation consistency guard (2B authority traffic).
 *
 * Single canonical implementation driven by scripts/2b-consistency-rules.json.
 * It checks that policy surfaces (FAQ / Methodology / Certification & Standards
 * Notes) agree with homepage rankings, category featured picks, product card
 * fields, and public-spec wording across dist HTML, text assets, and src/.
 *
 * Design constraints (see .workbuddy/memory/INVARIANTS.md §3):
 *   - every verdict is { ok: boolean, detail } — never `ok: new Error(...)`;
 *   - coverage is asserted by files/artifact types traversed + positive counters;
 *   - deleting a policy rule to make the guard green fails via policyAnchors;
 *   - allowlist is small, reason-bearing, and prints hit counts;
 *   - default is strict (blocking); --report-only is an explicit triage override;
 *   - --self-test injects defects into the REAL detector functions used below.
 *
 * Usage:
 *   node scripts/check-2b-consistency.mjs                # strict, exit 1 on conflicts
 *   node scripts/check-2b-consistency.mjs --report-only  # triage, exit 0 on conflicts
 *   node scripts/check-2b-consistency.mjs --self-test    # detector firing test
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = process.cwd();
const RULES_PATH = resolve(ROOT, "scripts/2b-consistency-rules.json");
const argv = process.argv.slice(2);
const REPORT_ONLY = argv.includes("--report-only");
const SELF_TEST = argv.includes("--self-test");

const rules = JSON.parse(readFileSync(RULES_PATH, "utf8"));
const DIST = resolve(ROOT, "dist");
const SRC = resolve(ROOT, rules.coverage.srcDir);

function walk(dir, exts) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return walk(full, exts);
    return exts.some((e) => entry.name.endsWith(e)) ? [full] : [];
  });
}

const stripTags = (s) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const snippetAround = (text, index, len = 90) =>
  text.slice(Math.max(0, index - 70), index + len).replace(/\s+/g, " ").trim();

function isAllowed(ruleId, file) {
  return (rules.allowlist || []).find(
    (a) => (a.ruleId === "*" || a.ruleId === ruleId) && a.file.test(file),
  );
}

// ---------------------------------------------------------------------------
// Pure detectors — used both by the main audit and by --self-test.
// ---------------------------------------------------------------------------

/** Scan arbitrary (file, text) inputs against wording rules. */
function detectWording(documents, wordingRules = rules.wordingRules, allowlistFn = isAllowed) {
  const findings = [];
  const allowlistHits = [];
  for (const { file, text } of documents) {
    for (const rule of wordingRules) {
      const allow = allowlistFn(rule.id, file);
      const regex = new RegExp(rule.regex, rule.flags ?? "gi");
      let m;
      while ((m = regex.exec(text)) !== null) {
        if (allow) {
          allowlistHits.push({ file, ruleId: rule.id, reason: allow.reason });
          continue;
        }
        findings.push({
          ruleId: rule.id,
          class: "wording-conflict",
          file,
          at: m.index,
          match: m[0],
          quote: snippetAround(text, m.index),
          fix: rule.fix,
        });
        if (findings.length > 300) return { findings, allowlistHits };
      }
    }
  }
  return { findings, allowlistHits };
}

/** Extract <h3> product cards inside a section delimited by <h2> headings. */
function extractCards(html, sectionHeading) {
  const headingRegex = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
  const headings = [];
  let hm;
  while ((hm = headingRegex.exec(html)) !== null) {
    headings.push({ start: hm.index, end: headingRegex.lastIndex, text: stripTags(hm[1]) });
  }
  const section = headings.find((h) => h.text.toLowerCase() === sectionHeading.toLowerCase());
  if (!section) return { ok: false, detail: `section heading not found: ${sectionHeading}`, cards: [] };
  const nextHeading = headings.find((h) => h.start > section.end);
  const sectionEnd = nextHeading ? nextHeading.start : html.length;
  const sectionHtml = html.slice(section.start, sectionEnd);
  const h3Regex = /<h3\b[^>]*>([\s\S]*?)<\/h3>/gi;
  const h3s = [];
  let m;
  while ((m = h3Regex.exec(sectionHtml)) !== null) {
    h3s.push({ start: m.index, end: h3Regex.lastIndex, title: stripTags(m[1]) });
  }
  const cards = h3s.map((h3, i) => {
    const preStart = i === 0 ? 0 : h3s[i - 1].end;
    const pre = sectionHtml.slice(preStart, h3.start);
    const body = sectionHtml.slice(h3.end, i + 1 < h3s.length ? h3s[i + 1].start : sectionHtml.length);
    const asin = (pre.match(/ASIN_(B0[A-Z0-9]+)/i) || [])[1]?.toLowerCase() || null;
    return {
      rank: i + 1,
      title: h3.title,
      asin,
      pre,
      body: stripTags(body),
    };
  });
  return { ok: true, detail: `${sectionHeading}: ${cards.length} cards`, cards };
}

/** Look up coaster-brake evidence in the published CMS product fields. */
function cmsCoasterEvidence(product) {
  if (!product) return null;
  const fields = {
    name: product.name || "",
    features: product.features || [],
    Product_Specifications: product.Product_Specifications || {},
    specs: product.specs || {},
  };
  const text = JSON.stringify(fields);
  const m = text.match(/.{0,50}coaster.{0,50}/i);
  return m ? m[0].replace(/\s+/g, " ") : null;
}

/** Detect FAQ policy vs ranking/featured-card brake conflicts. */
function detectRankingConflicts(html, cmsByAsin, rule = rules.rankingRules[0]) {
  const findings = [];
  const sections = [rule.sectionHeading, rule.featuredSectionHeading].filter(Boolean);
  let cardsScanned = 0;
  for (const sectionHeading of sections) {
    const extracted = extractCards(html, sectionHeading);
    if (!extracted.ok) {
      findings.push({ class: "coverage-failure", file: "dist/index.html", detail: extracted.detail });
      continue;
    }
    cardsScanned += extracted.cards.length;
    for (const card of extracted.cards) {
      const product = card.asin ? cmsByAsin.get(card.asin) : null;
      const cmsEvidence = cmsCoasterEvidence(product);
      const textEvidence = `${card.title} ${card.body}`.match(new RegExp(`.{0,70}${rule.forbiddenToken}.{0,70}`, "i"))?.[0];
      if (!cmsEvidence && !textEvidence) continue;
      findings.push({
        ruleId: rule.id,
        class: "rule-conflict",
        file: "dist/index.html",
        section: sectionHeading,
        rank: card.rank,
        title: card.title,
        asin: card.asin,
        cmsId: product?.id || null,
        evidence: [
          cmsEvidence ? `CMS published brake field: ${cmsEvidence}` : null,
          textEvidence ? `card text: ${textEvidence.replace(/\s+/g, " ")}` : null,
        ].filter(Boolean),
        fix: rule.fix,
      });
    }
  }
  return { findings, cardsScanned };
}

/** Detect category shelf membership conflicts (e.g. travel system under Jogging Stroller). */
function detectCategoryConflicts(html, cmsByAsin, rule = rules.categoryRules[0]) {
  const findings = [];
  const markerAt = html.toLowerCase().indexOf(rule.shelfMarker.toLowerCase());
  if (markerAt < 0) {
    return {
      findings: [{ class: "coverage-failure", file: "dist/index.html", detail: `shelf marker not found: ${rule.shelfMarker}` }],
      shelvesScanned: 0,
    };
  }
  const windowStart = Math.max(0, markerAt - 1800);
  const windowHtml = html.slice(windowStart, markerAt);
  const titleMatches = [...windowHtml.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)];
  const titleMatch = titleMatches[titleMatches.length - 1];
  if (!titleMatch) {
    return {
      findings: [{ class: "coverage-failure", file: "dist/index.html", detail: "featured card <h3> before shelf marker not found" }],
      shelvesScanned: 0,
    };
  }
  const title = stripTags(titleMatch[1]);
  const asin = (windowHtml.slice(titleMatch.index).match(/ASIN_(B0[A-Z0-9]+)/i) || [])[1]?.toLowerCase()
    || (windowHtml.match(/ASIN_(B0[A-Z0-9]+)/gi)?.pop()?.replace("ASIN_", "").toLowerCase() || null);
  const product = asin ? cmsByAsin.get(asin) : null;
  const forbidden = new RegExp(rule.forbiddenTitleRegex, "i");
  if (forbidden.test(title)) {
    findings.push({
      ruleId: rule.id,
      class: "classification-conflict",
      file: "dist/index.html",
      shelf: rule.shelfMarker,
      title,
      asin,
      cmsId: product?.id || null,
      cmsCategoryId: product?.categoryId || null,
      quote: snippetAround(html, markerAt, 160),
      fix: rule.fix,
    });
  }
  return { findings, shelvesScanned: 1 };
}

/** Verify policy anchors still exist (prevents deleting a rule to turn the guard green). */
function checkPolicyAnchors(docByFile, anchors = rules.policyAnchors) {
  const findings = [];
  let matched = 0;
  for (const anchor of anchors) {
    const text = docByFile.get(anchor.file);
    if (text === undefined) {
      findings.push({ class: "coverage-failure", file: anchor.file, detail: `policy anchor file missing: ${anchor.id}` });
      continue;
    }
    if (!new RegExp(anchor.regex, "i").test(text)) {
      findings.push({ class: "policy-anchor-missing", file: anchor.file, ruleId: anchor.id, detail: anchor.note });
      continue;
    }
    matched += 1;
  }
  return { ok: matched === anchors.length, matched, total: anchors.length, findings };
}

// ---------------------------------------------------------------------------
// Self-test: inject defects into the real detectors, assert they fire.
// ---------------------------------------------------------------------------
function selfTest() {
  const checks = [];
  const assert = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });

  const cleanWordingDocs = [{ file: "src/config/pageCopy.ts", text: "We compare published specifications and public recall records." }];
  const badWordingDocs = [
    ...cleanWordingDocs,
    { file: "dist/index.html", text: "See side-by-side test weights and rigorously evidence-based picks." },
  ];
  const cleanW = detectWording(cleanWordingDocs);
  const badW = detectWording(badWordingDocs);
  assert("wording detector fires on injected lab-test wording", badW.findings.length === 2, badW.findings.map((f) => f.ruleId));
  assert("wording detector stays quiet on clean copy", cleanW.findings.length === 0, cleanW.findings.length);

  const fakeHtml = `<h2>Best Kids Bikes</h2>
    <img data-fallback="https://store.example/bike/ASIN_B0TEST1234/img.jpg">
    <h3>Test Coaster Bike</h3><p>8.5</p>
    <h2>Find the right fit</h2>
    <img data-fallback="https://store.example/stroller/ASIN_B0TRAVEL99/img.jpg">
    <h3>Travel System 3-in-1</h3>
    <p>Discover our top-rated jogging stroller picks</p>`;
  const cmsMap = new Map([
    ["b0test1234", { id: "kids_bikes-b0test1234", name: "Test Coaster Bike", Product_Specifications: { "Brake Style": "Coaster" } }],
    ["b0travel99", { id: "stroller-b0travel99", name: "Travel System 3-in-1", categoryId: "stroller" }],
  ]);
  const rank = detectRankingConflicts(fakeHtml, cmsMap);
  const cat = detectCategoryConflicts(fakeHtml, cmsMap);
  assert("ranking detector fires on coaster brake card", rank.findings.length >= 1 && rank.cardsScanned >= 1, rank.findings.length);
  assert("category detector fires on travel system in jogging shelf", cat.findings.length === 1 && cat.shelvesScanned === 1, cat.findings.length);

  const anchorClean = checkPolicyAnchors(new Map([["src/config/pageCopy.ts", "discourage pedal-back coaster brakes"]]), [
    { id: "A-TEST", file: "src/config/pageCopy.ts", regex: "discourage pedal-back coaster brakes", note: "test" },
  ]);
  const anchorBroken = checkPolicyAnchors(new Map([["src/config/pageCopy.ts", "no policy here"]]), [
    { id: "A-TEST", file: "src/config/pageCopy.ts", regex: "discourage pedal-back coaster brakes", note: "test" },
  ]);
  assert("policy anchor detector fires when rule is deleted", anchorClean.ok && !anchorBroken.ok && anchorBroken.findings.length === 1, anchorBroken.findings.length);

  const failed = checks.filter((c) => !c.ok);
  console.log(JSON.stringify({ ok: failed.length === 0, mode: "self-test", checks }, null, 2));
  process.exit(failed.length ? 1 : 0);
}

if (SELF_TEST) selfTest();

// ---------------------------------------------------------------------------
// Main audit
// ---------------------------------------------------------------------------
if (!existsSync(DIST)) {
  console.error(JSON.stringify({ ok: false, detail: "dist/ not found — run npm run build first" }, null, 2));
  process.exit(1);
}

const distHtmlFiles = walk(DIST, [".html"]);
const srcFiles = walk(SRC, [".ts", ".tsx"]);
const distTextFiles = rules.coverage.distText
  .map((p) => resolve(ROOT, p))
  .filter((p) => existsSync(p));
const cmsPath = resolve(ROOT, rules.coverage.cmsProducts);
const cmsProducts = existsSync(cmsPath) ? JSON.parse(readFileSync(cmsPath, "utf8")) : [];

const coverage = {
  distHtmlFiles: distHtmlFiles.length,
  distTextFiles: distTextFiles.length,
  srcFiles: srcFiles.length,
  cmsProducts: cmsProducts.length,
  thresholds: rules.declaredThresholds.length,
};
if (coverage.distHtmlFiles === 0 || coverage.srcFiles === 0 || coverage.cmsProducts === 0) {
  console.error(JSON.stringify({ ok: false, detail: "coverage failure — cannot audit empty inputs", coverage }, null, 2));
  process.exit(2);
}

const documents = [
  ...distHtmlFiles.map((file) => ({ file: file.slice(ROOT.length + 1), text: readFileSync(file, "utf8") })),
  ...distTextFiles.map((file) => ({ file: file.slice(ROOT.length + 1), text: readFileSync(file, "utf8") })),
  ...srcFiles.map((file) => ({ file: file.slice(ROOT.length + 1), text: readFileSync(file, "utf8") })),
];

const docByFile = new Map(documents.map((d) => [d.file, d.text]));
const findings = [];

// 1. Policy anchors must survive.
const anchors = checkPolicyAnchors(docByFile);
findings.push(...anchors.findings);

// 2. Wording conflicts across dist HTML, text assets, and src/.
const wording = detectWording(documents);
findings.push(...wording.findings);

// 3. Ranking rule conflict (FAQ brake policy vs ranked/featured cards).
const cmsByAsin = new Map();
for (const p of cmsProducts) {
  if (typeof p?.id === "string") {
    const asin = p.id.split("-").pop()?.toLowerCase();
    if (asin) cmsByAsin.set(asin, p);
  }
}
const homepage = readFileSync(resolve(ROOT, rules.coverage.homepage), "utf8");
const ranking = detectRankingConflicts(homepage, cmsByAsin);
findings.push(...ranking.findings);
if (ranking.cardsScanned < (rules.rankingRules[0]?.minCardCount ?? 1)) {
  findings.push({
    class: "coverage-failure",
    file: "dist/index.html",
    detail: `ranking card extraction too small (${ranking.cardsScanned}) — detector may be blind`,
  });
}

// 4. Category shelf membership conflict.
const category = detectCategoryConflicts(homepage, cmsByAsin);
findings.push(...category.findings);

// 5. Declared thresholds must remain present in their policy anchors.
for (const t of rules.declaredThresholds) {
  const anchor = rules.policyAnchors.find((a) => a.id === t.anchor);
  const text = anchor ? docByFile.get(anchor.file) : undefined;
  if (!text || !text.includes(t.value)) {
    findings.push({
      class: "threshold-drift",
      ruleId: t.id,
      file: anchor?.file || "unknown",
      detail: `declared threshold ${t.value} (${t.context}) missing from ${t.anchor}`,
    });
  }
}

// 6. Evidence boundary for 2B decision pages (honest not-applicable when none exist).
const b2bDirs = rules.coverage.b2bDirs || [];
let b2bPages = 0;
let b2bMissingBoundary = 0;
for (const dir of b2bDirs) {
  for (const file of walk(resolve(ROOT, dir), [".html"])) {
    b2bPages += 1;
    const text = readFileSync(file, "utf8").toLowerCase();
    if (!rules.b2bEvidencePhrases.some((p) => text.includes(p.toLowerCase()))) {
      b2bMissingBoundary += 1;
      findings.push({
        class: "wording-conflict",
        ruleId: "B-01",
        file: file.slice(ROOT.length + 1),
        detail: "2B decision page has no published-spec / public-record evidence boundary",
        fix: "Add the evidence boundary statement from the rules table.",
      });
    }
  }
}
coverage.b2bPages = b2bPages;
coverage.rankingCards = ranking.cardsScanned;
coverage.categoryShelves = category.shelvesScanned;
coverage.policyAnchorsMatched = anchors.matched;
coverage.allowlistHits = wording.allowlistHits.length;

const blocking = findings.filter((f) => f.class !== "coverage-failure");
const structural = findings.filter((f) => f.class === "coverage-failure");
const report = {
  ok: structural.length === 0 && blocking.length === 0,
  mode: REPORT_ONLY ? "report-only" : "strict",
  evidenceBoundary: rules.evidenceBoundary,
  coverage,
  counts: {
    findings: findings.length,
    blocking: blocking.length,
    structural: structural.length,
    byClass: findings.reduce((acc, f) => {
      acc[f.class] = (acc[f.class] || 0) + 1;
      return acc;
    }, {}),
  },
  allowlistHits: wording.allowlistHits,
  findings,
};
console.log(JSON.stringify(report, null, 2));
if (structural.length > 0) process.exit(2);
if (!REPORT_ONLY && blocking.length > 0) process.exit(1);
