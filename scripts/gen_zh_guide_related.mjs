/**
 * Generates the Chinese guide cross-link index shared by the prerender and the
 * hydrated SPA.
 *
 * Why generated: the static HTML is what crawlers read, but React hydration
 * re-renders the article view. If those two renderers each worked out "related
 * Chinese guides" from their own copy of the CMS list, the two link sets would
 * drift — the exact failure this repo has already paid for seven times (front
 * and worker each having a parser). One typed module, generated from the CMS
 * snapshot, is the only source either side reads.
 *
 * Source: scripts/cms-snapshots/guides.json (the published-guide snapshot the
 * prerender also falls back to). Run before `npm run build`:
 *   npm run data:zh-guide-related
 *
 * Every emitted href is checked against the built dist by check:links, so a
 * retired slug cannot silently become a dead link.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const source = resolve(root, "scripts/cms-snapshots/guides.json");
const outFile = resolve(root, "src/lib/zhGuideRelated.generated.ts");

const guides = JSON.parse(readFileSync(source, "utf8"));
if (!Array.isArray(guides) || guides.length < 10) {
  console.error(JSON.stringify({ ok: false, failed: ["guides snapshot missing or implausibly small"] }, null, 2));
  process.exit(1);
}

const slugify = (input) =>
  String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "item";

// Kept in step with isRetiredGuideSlug() in src/data/balanceBikeStability.ts.
// check:links is the backstop: a slug that becomes retired without this list
// being updated produces a 404 and fails the build.
const RETIRED_GUIDE_SLUGS = new Set(["balance-bike-stability"]);

const hasZhBody = (guide) =>
  Boolean(String(guide?.zh?.title || "").trim() && String(guide?.zh?.content || "").trim());

const CATEGORY_SLUGS = {
  stroller: "stroller",
  balance: "balance-bike",
  bicycle: "kids-bikes",
  scooter: "kids-scooter",
  electric_car: "kids-electric-car",
};
const CATEGORY_LABELS_ZH = {
  stroller: "婴儿推车",
  balance: "平衡车",
  bicycle: "儿童自行车",
  scooter: "儿童滑板车",
  electric_car: "儿童电动车",
};

const entries = guides
  .filter((guide) => hasZhBody(guide) && !RETIRED_GUIDE_SLUGS.has(String(guide.slug || "").trim()))
  .map((guide) => {
    const topic = String(guide.taxonomy?.topicCategory || guide.category || "beginner").trim() || "beginner";
    const slug = String(guide.slug || "").trim() || slugify(guide.en?.title || guide.zh?.title || guide.id);
    const category = String(guide.taxonomy?.productCategory || "").trim();
    const hubSlug = CATEGORY_SLUGS[category];
    return {
      href: `/zh/guides/${topic}/${slug}`,
      title: String(guide.zh.title).trim(),
      topic,
      // Category hub inlink (2027-01-02 audit P0 #27): every zh guide links
      // to its own zh category hub, so the five hubs are not discovered only
      // from /zh/guides.
      ...(hubSlug ? {
        categoryHub: `/zh/guides/${hubSlug}/`,
        categoryHubTitle: `${CATEGORY_LABELS_ZH[category]}中文选购指南`,
      } : {}),
    };
  })
  .filter((entry) => entry.title)
  .sort((a, b) => a.href.localeCompare(b.href));

if (entries.length < 10) {
  console.error(JSON.stringify({ ok: false, failed: ["fewer than 10 Chinese guide entries generated"] }, null, 2));
  process.exit(1);
}

const topics = [...new Set(entries.map((e) => e.topic))].sort();
const body = `/**
 * GENERATED FILE — do not edit by hand.
 * Source: scripts/cms-snapshots/guides.json via scripts/gen_zh_guide_related.mjs.
 * Run: npm run data:zh-guide-related
 *
 * ${entries.length} Chinese guide page(s) across ${topics.length} topic(s): ${topics.join(", ")}.
 * Both the prerender's static article block and the hydrated SPA's article
 * view read this one list via lib/zhGuideRelated.ts.
 */

export interface ZhGuideRelatedEntry {
  /** Absolute Chinese route, e.g. /zh/guides/beginner/balance-bike-by-age. */
  href: string;
  /** Chinese article title, ready to print as link text. */
  title: string;
  /** Topic axis used to group siblings. */
  topic: string;
  /** Optional Chinese category hub this article belongs to. */
  categoryHub?: string;
  categoryHubTitle?: string;
}

export const ZH_GUIDE_RELATED: readonly ZhGuideRelatedEntry[] = [
${entries.map((e) => `  { href: ${JSON.stringify(e.href)}, title: ${JSON.stringify(e.title)}, topic: ${JSON.stringify(e.topic)}${e.categoryHub ? `, categoryHub: ${JSON.stringify(e.categoryHub)}, categoryHubTitle: ${JSON.stringify(e.categoryHubTitle)}` : ""} },`).join("\n")}
];
`;

writeFileSync(outFile, body, "utf8");
console.log(
  JSON.stringify(
    { ok: true, entries: entries.length, topics, outFile: "src/lib/zhGuideRelated.generated.ts" },
    null,
    2,
  ),
);
