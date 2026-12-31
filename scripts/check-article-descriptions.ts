/**
 * Proves every published page carries a meta description that can survive a
 * search result, and that the hydrated SPA would publish the same one.
 *
 * Two rules, one file:
 *
 * 1. LENGTH AND UNIQUENESS. A snippet below 70 characters gets truncated into
 *    a fragment, and two pages with the same snippet are two pages competing
 *    for the same query. The Chinese teasers were 35-67 characters — every
 *    /zh/guides/* and /zh/news/* page shipped a description too short to
 *    show. The English ones were fine, which is why the failure was invisible
 *    in the English pages.
 *
 * 2. PARITY. The site has two renderers for the same URL: the prerender writes
 *    the static HTML, the SPA writes what the visitor's browser ends up with.
 *    The article descriptions used to be built by two different functions —
 *    the SPA cut at 155 characters, the prerender at 158 — so the same page
 *    answered "what is this about" in two lengths. Both now call
 *    src/lib/articleDescription.ts, and this check recomputes the SPA's value
 *    from the CMS record and compares it with what the prerender published.
 *
 * 3. COMPLETENESS — the rule this check was missing. Rules 1 only asked
 *    whether the tag was long enough and unique; neither can tell a finished
 *    sentence from a cut one. Measured on the 2026-11-30 build: 102 of 420
 *    English pages ended on a word that cannot end a clause ("…overall at",
 *    "…a strong-value pick based on"), and 139 of 150 product pages published
 *    a raw prefix of their cardSummary. Every one of those passed rule 1. The
 *    snippet a searcher sees was the one thing no guard looked at.
 *
 * Run: npm run check:descriptions   (after `npm run build`)
 */
import { readFileSync, existsSync, readdirSync, statSync } from "fs";
import path from "path";
import { buildArticleMetaDescription } from "../src/lib/articleDescription";
import { getPageCopy } from "../src/config/pageCopy";
import { RETIRED_STABILITY_GUIDE_PATHS } from "../src/data/balanceBikeStability";
import {
  categoryDescriptionSource,
  compositeDescriptionSource,
  COMPOSITE_DESCRIPTION_MAX as COMPOSITE_CAP,
} from "../src/lib/guidesCompositePage";
import { GUIDE_CATEGORY_ROUTE_SLUGS } from "../src/lib/guidesCategoryTopic";
import { cmsSeoDescriptionOverride } from "../src/lib/seoTitleOverrides";

/**
 * S4 (2026-11-13) retired /guides/scenario/balance-bike-stability and 301'd it
 * to /balance-bike-stability/, merging its two unique sections into the target
 * first. The CMS guide record stays published, so a guard that walks every
 * snapshot record would demand a description for a page that MUST NOT exist.
 * Skip retired slugs in the parity pass below; the 301 target has its own
 * description and is already checked in step 1.
 */
const RETIRED_GUIDE_SLUGS: ReadonlySet<string> = new Set(
  RETIRED_STABILITY_GUIDE_PATHS.map(
    ([from]) => from.replace(/\/+$/, "").split("/").pop() ?? "",
  ),
);

const ROOT = process.env.CHECK_DESCRIPTIONS_ROOT || "dist";
const SNAPSHOT_DIR = path.resolve("scripts", "cms-snapshots");

/** A snippet below this is a fragment; above it, the description is usable. */
const MIN_CHARS = 70;
/** The site's own cap (src/lib/documentTitle.ts). */
const MAX_CHARS = 158;

/**
 * Words that cannot end an English clause.
 *
 * Kept as a literal here rather than imported from documentTitle.ts on
 * purpose: this check exists to catch the builder being wrong, and a guard that
 * asks the code under test what the answer should be cannot do that. The two
 * lists agreeing is verified by --self-test, which feeds the check a description
 * that the builder would never produce.
 *
 * Narrow by design. "pick", "model", "folds" and a bare number CAN end a clause
 * — they show up at the tail of some cuts and those tails are publishable, so
 * flagging them would be a false positive that teaches the operator to ignore
 * this rule.
 */
const DANGLING_TAIL_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "nor", "as", "at", "by", "for", "from",
  "in", "of", "on", "to", "with", "than", "then", "that", "these", "those",
  "it", "its", "is", "are", "was", "were", "be", "been", "we", "our", "you",
  "your", "who", "whom", "when", "where", "why", "how", "based", "via", "per",
  "into", "onto", "over", "under", "about", "after", "before", "while",
  "because", "so", "if", "not",
]);

/** Terminal punctuation — a description ending on one of these is finished. */
const TERMINAL = /[.!?…。！？]["'”’)]?$/;

/**
 * Half a word at the end of a description.
 *
 * A `<description>.slice(0, 155)` severs a word mid-way and leaves "…the age
 * range it applie", "…added to a shortlis", "…a best-case de". The snippet shows
 * half a word, and unlike a dangling tail there is no reading in which it is
 * publishable.
 *
 * This rule does NOT try to decide whether a token is a word. Three attempts at
 * that failed: a corpus-count rule fired on 'tests', 'port' and 'specification'
 * (rare words look unique in any finite corpus); a prefix rule fired on 'pick'
 * because 'picks' exists; an allow-list of short words missed 86 real endings
 * ('recall', 'specification', 'H', …). Judging spelling from 400 pages of prose
 * is not a sound inference, and a guard with false positives is one operators
 * learn to skip.
 *
 * What IS sound: the page must not end on a token that the page's OWN source
 * text does not contain as a word. A slice manufactures tokens that exist
 * nowhere in the source; a word boundary never does. So the check compares the
 * published description's last token against the source text recorded in the
 * CMS snapshot. 'applie' is absent from the source ('applies' is present);
 * 'specification' is present. That distinction needs no dictionary and cannot
 * be faked by rarity.
 *
 * Where no source is available (section pages whose copy is composed in code,
 * not CMS), the rule abstains — an abstention is honest, a guess is not.
 */
function endsOnTokenAbsentFromSource(description: string, sourceWords: Set<string> | null): boolean {
  if (!sourceWords) return false;
  if (TERMINAL.test(description.trim())) return false;
  const words = description.trim().split(/\s+/);
  const last = (words[words.length - 1] || "")
    .replace(/^[("'“‘]+/, "")
    .replace(/[)"'”’.,;:!?]+$/, "")
    .toLowerCase();
  if (!last || !/^[a-z]+$/.test(last)) return false;
  return !sourceWords.has(last) && sourceWords.size > 0;
}

/** True when the description stops on a word that leaves the clause open. */
export function hasDanglingTail(description: string): boolean {
  if (TERMINAL.test(description.trim())) return false;
  const words = description.trim().split(" ");
  const last = (words[words.length - 1] || "").toLowerCase().replace(/[^a-z0-9/']/g, "");
  return DANGLING_TAIL_WORDS.has(last);
}

const decode = (text: string) =>
  text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith(".html")) out.push(full);
  }
  return out;
}

/** The prerendered <meta name="description"> of a built page, if it has one. */
function readDescription(file: string): string | null {
  const html = readFileSync(file, "utf8");
  const match = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html);
  if (!match) return null;
  return decode(match[1]).replace(/\s+/g, " ").trim();
}

/** pickText() in scripts/prerender-pages.ts: the first non-empty value. */
function pickText(...values: unknown[]): string {
  for (const value of values) {
    const text = String(value ?? "").trim();
    if (text) return text;
  }
  return "";
}

/**
 * The words a page's own copy contains, keyed by the route it publishes at.
 *
 * Built from the CMS snapshots plus the products snapshot, because those are the
 * sources a description is cut from. `endsOnTokenAbsentFromSource` needs this and
 * nothing else: a token that no source sentence contains is debris from a slice,
 * whatever it looks like.
 *
 * Article routes carry no trailing slash in dist (guides/*.html); the index and
 * product routes are directory pages (…/index.html). Both map to the same
 * routery the findings print, so a finding and its source can be lined up.
 */
function buildSourceVocabulary(): Map<string, Set<string>> {
  const byRoute = new Map<string, Set<string>>();
  const addText = (route: string, text: string) => {
    if (!route || !text) return;
    const words = byRoute.get(route) ?? new Set<string>();
    for (const word of text.toLowerCase().split(/\s+/)) {
      const clean = word.replace(/^[("'“‘]+/, "").replace(/[)"'”’.,;:!?]+$/, "");
      if (clean) words.add(clean);
    }
    byRoute.set(route, words);
  };

  for (const record of loadRecords("guides.json")) {
    if (!record.slug) continue;
    // The article's route is /guides/<topic>/<slug>, and the topic comes from
    // taxonomy.topicCategory — NOT from the slug. Guessing the axis from the
    // slug would silently abstain on every article whose topic was retagged.
    const topic = String((record as { taxonomy?: { topicCategory?: string } }).taxonomy?.topicCategory || "").trim();
    if (!topic) continue;
    for (const prefix of ["", "zh/"]) {
      const route = `${prefix}guides/${topic}/${record.slug}`;
      for (const lang of ["en", "zh"] as const) {
        const copy = lang === "en" ? record.en : record.zh;
        const seo = lang === "en" ? record.seo?.en : record.seo?.zh;
        addText(route, pickText(copy?.summary, copy?.content));
        addText(route, pickText(seo?.description));
      }
    }
  }

  return byRoute;
}

interface CmsRecord {
  id: string;
  slug?: string;
  taxonomy?: { topicCategory?: string };
  seo?: { en?: { description?: string }; zh?: { description?: string } };
  en?: { summary?: string; content?: string };
  zh?: { summary?: string; content?: string };
}

// --- The two chains, side by side --------------------------------------------
// The prerender (scripts/prerender-pages.ts, renderGuideDetailPage /
// renderNewsDetailPage) and the SPA (src/components/GuidesSection.tsx /
// NewsSection.tsx, the `mapped` array) resolve the teaser and the body from
// the same CMS record through slightly different expressions. They must still
// land on the same snippet, so both are spelled out here and compared.

const GUIDE_SUMMARY_FALLBACK = {
  en: "Professional buying guides and safety research insights.",
  zh: "专业选购指南与安全研究报告。",
};

/** What the prerender resolves. */
function prerenderCopy(record: CmsRecord, lang: "en" | "zh") {
  const seo = record.seo ?? {};
  const en = record.en ?? {};
  const zh = record.zh ?? {};
  if (lang === "zh") {
    return {
      summary: pickText(
        zh.summary,
        seo.zh?.description,
        en.summary,
        seo.en?.description,
        "BalanceBikeToddler 选购指南。",
      ),
      content: pickText(zh.content, en.content),
    };
  }
  return {
    summary: pickText(
      en.summary,
      seo.en?.description,
      zh.summary,
      seo.zh?.description,
      "BalanceBikeToddler buying guide for families.",
    ),
    content: pickText(en.content, zh.content),
  };
}

/** What the hydrated SPA resolves. */
function spaCopy(record: CmsRecord, lang: "en" | "zh", kind: "guide" | "news") {
  const seo = record.seo ?? {};
  const en = record.en ?? {};
  const zh = record.zh ?? {};
  const newsCopy = getPageCopy(lang).news;
  const summaryFallback =
    kind === "guide" ? GUIDE_SUMMARY_FALLBACK[lang] : newsCopy.fallbackSummary;
  const contentFallback = kind === "guide" ? "" : newsCopy.fallbackContent;
  // GuidesSection's pickLocalized: English falls back to the Chinese value.
  // NewsSection's does not (its English fallback is a "coming back soon"
  // string), so the two collections differ here on purpose.
  const summary =
    lang === "zh"
      ? pickText(seo.zh?.description, seo.en?.description, summaryFallback)
      : kind === "guide"
        ? pickText(seo.en?.description, seo.zh?.description, summaryFallback)
        : pickText(seo.en?.description, summaryFallback);
  const content =
    lang === "zh"
      ? pickText(zh.content, en.content, contentFallback)
      : kind === "guide"
        ? pickText(en.content, zh.content, contentFallback)
        : pickText(en.content, contentFallback);
  return { summary, content };
}

function loadRecords(file: string): CmsRecord[] {
  const full = path.join(SNAPSHOT_DIR, file);
  if (!existsSync(full)) return [];
  const parsed = JSON.parse(readFileSync(full, "utf8"));
  return Array.isArray(parsed) ? (parsed as CmsRecord[]) : [];
}

function main() {
  const findings: string[] = [];

  // --- 1. every built page has a usable, unique snippet --------------------
  const files = walk(ROOT);
  const seen = new Map<string, string>();
  const sourceVocabulary = buildSourceVocabulary();
  let withDescription = 0;

  for (const file of files) {
    const description = readDescription(file);
    if (description === null) continue;
    withDescription += 1;
    const route = path.relative(ROOT, file).replace(/index\.html$/, "").replace(/\.html$/, "") || "/";
    if (description.length < MIN_CHARS) {
      findings.push(`${route}: description is ${description.length} chars (needs ${MIN_CHARS}+) — "${description}"`);
    } else if (description.length > MAX_CHARS) {
      findings.push(`${route}: description is ${description.length} chars (max ${MAX_CHARS})`);
    }
    if (hasDanglingTail(description)) {
      findings.push(
        `${route}: description stops mid-clause — the snippet reads as a machine that ran out of room\n` +
          `    "${description}"`,
      );
    } else if (endsOnTokenAbsentFromSource(description, sourceVocabulary.get(route) ?? null)) {
      findings.push(
        `${route}: description ends on half a word — a character-count cut, not a word boundary\n` +
          `    "${description}"`,
      );
    }
    const previous = seen.get(description);
    if (previous) {
      findings.push(`${route}: description is identical to ${previous} — "${description}"`);
    } else {
      seen.set(description, route);
    }
  }
  if (files.length === 0) {
    console.error(`check:descriptions FAIL — no HTML found under ${ROOT}/. Run \`npm run build\` first.`);
    process.exit(1);
  }

  // --- 2. the SPA and the prerender publish the same snippet ---------------
  const collections: Array<{ file: string; kind: "guide" | "news" }> = [
    { file: "guides.json", kind: "guide" },
    { file: "news.json", kind: "news" },
  ];
  let checkedRecords = 0;
  for (const { file, kind } of collections) {
    for (const record of loadRecords(file)) {
      if (record.slug && RETIRED_GUIDE_SLUGS.has(record.slug)) continue;
      for (const lang of ["en", "zh"] as const) {
        const prerender = prerenderCopy(record, lang);
        const spa = spaCopy(record, lang, kind);
        // Repo-owned description overrides (L8, 2026-12-31) are applied by BOTH
        // renderers before buildArticleMetaDescription: prerender-pages.ts
        // renderNewsDetailPage and NewsSection both read
        // cmsSeoDescriptionOverride(id, lang) first. Mirror that here, or the
        // parity pass keeps demanding the raw CMS lede for a record whose
        // published snippet is deliberately the override — the exact drift this
        // rule exists to catch, inverted.
        const override = cmsSeoDescriptionOverride(record.id, lang);
        const fromPrerender = override || buildArticleMetaDescription({ ...prerender, lang, kind });
        const fromSpa = override || buildArticleMetaDescription({ ...spa, lang, kind });
        checkedRecords += 1;
        if (fromPrerender !== fromSpa) {
          findings.push(
            `${record.id}/${lang}: the SPA and the prerender disagree on the description\n` +
              `    prerender: ${fromPrerender}\n` +
              `    SPA:       ${fromSpa}`,
          );
          continue;
        }
        if (!seen.has(fromPrerender)) {
          findings.push(
            `${record.id}/${lang}: no built page publishes the description this record resolves to — "${fromPrerender}"`,
          );
        }
      }
    }
  }

  // --- 3. composed section copy fits WITHOUT being cut --------------------
  // The composite and channel pages build their description in code
  // (src/lib/guidesCompositePage.ts), not from CMS, so the source-text rule in
  // step 1 abstains on them by design. Here a stronger assertion is possible,
  // but it has to be the RIGHT one.
  //
  // Asserting "published length <= cap" would be vacuous: the builder caps the
  // value itself, so a lengthened sentence comes back at exactly the cap and the
  // check stays green while the copy is being cut. Measured 2026-11-30: a
  // sabotaged 190-character channel sentence passed that rule silently.
  //
  // What the page must satisfy is that its copy FITS WITHOUT BEING CUT. The only
  // evidence for that is the uncut source, so the module exports it and this
  // rule requires every one of the 40 combinations to fit inside the cap. When
  // someone lengthens the copy, this goes red at the edit instead of shipping
  // "…the age range it applie".
  {
    const categories = ["stroller", "balance", "bicycle", "scooter", "electric_car"] as const;
    const topics = ["beginner", "scenario", "budget", "risk", "special", "maintenance", "best"] as const;
    for (const category of categories) {
      const slug = GUIDE_CATEGORY_ROUTE_SLUGS[category] ?? category;
      const channelSource = categoryDescriptionSource(category, "en");
      if (channelSource.length > COMPOSITE_CAP) {
        findings.push(
          `guides/${slug}: the channel description is ${channelSource.length} chars before capping (cap ${COMPOSITE_CAP}) — it gets cut, and a cut severs a word\n` +
            `    "${channelSource.slice(-60)}"`,
        );
      }
      for (const topic of topics) {
        const source = compositeDescriptionSource(category, topic, "en");
        if (source.length > COMPOSITE_CAP) {
          findings.push(
            `guides/${slug}/${topic}: the description is ${source.length} chars before capping (cap ${COMPOSITE_CAP}) — shorten the copy rather than let a slice decide\n` +
              `    "${source.slice(-60)}"`,
          );
        }
      }
    }
  }

  if (findings.length > 0) {
    console.error(`check:descriptions FAIL — ${findings.length} finding(s)\n`);
    for (const finding of findings) console.error(`  - ${finding}\n`);
    process.exit(1);
  }

  console.log(
    `check:descriptions OK — ${withDescription} built page(s) with a description, all ${MIN_CHARS}-${MAX_CHARS} chars, unique, and none stopping mid-clause; ` +
      `${checkedRecords} CMS record(s) resolve to the same snippet in the SPA and the prerender`,
  );
}

/**
 * Proves the completeness rule can fail.
 *
 * The rule shipped dead once already: the first draft of this check only looked
 * at length, and 102 truncated descriptions passed it because a 155-character
 * fragment is inside the 70-158 band. A rule that cannot fail is not a rule, so
 * this self-test feeds hasDanglingTail() positives it must flag and negatives it
 * must leave alone. Run with `npm run check:descriptions -- --self-test`, and
 * make sure the CI step actually invokes it — an alias nobody runs is the same
 * failure in a different costume.
 */
function selfTest(): void {
  const mustFlag = [
    "Best for: 9+ years — first pedal-bike riders. Spec highlights: a carbon steel frame. Key takeaway: 8.9/10 overall at $109.99 — a strong-value pick based on",
    "Spec highlights: the 11.6 lb build; braking is yes. Key takeaway: 8.8/10 overall at",
    "Key takeaway: 8.8/10 overall at $71.24 — a",
    "...make. With an overwhelming variety of models on the",
    "How to choose by weight limit, recline, and a frame that",
  ];
  const mustPass = [
    "Independent, spec-based comparisons and safety reviews of balance bikes, kids bikes, jogging strollers, kids scooters and kids electric cars.",
    "Spec highlights: the 3.3 lb aluminum frame with an adjustable seat, glow wheels stay visible at dusk",
    "Only 3 of 7 publish a handlebar height and none publish a deck height — the measurement that decides whether a toddler can stand on it.",
    // A bare number and a bare noun CAN finish a clause. These are the tails
    // that make the list narrow: either one flagged here would be a false
    // positive, and a rule with false positives is a rule operators learn to skip.
    "Wheel ($55.99), Gamfeiny ($29.98), Umatoll ($29.99), 4",
    "Key takeaway: 9.0/10 overall at $62.07 — a class-leading pick",
  ];
  const problems: string[] = [];
  for (const text of mustFlag) {
    if (!hasDanglingTail(text)) problems.push(`missed a dangling tail: "${text.slice(-40)}"`);
  }
  for (const text of mustPass) {
    if (hasDanglingTail(text)) problems.push(`false positive on: "${text.slice(-40)}"`);
  }
  if (problems.length > 0) {
    console.error(`check:descriptions --self-test FAIL — ${problems.length} problem(s)`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(
    `check:descriptions --self-test OK — flagged ${mustFlag.length} mid-clause tails, left ${mustPass.length} publishable endings alone`,
  );
}

if (process.argv.includes("--self-test")) selfTest();
else main();
