/**
 * Shared "related Chinese guides" resolver.
 *
 * A Chinese article whose only in-content links point at English pages is not
 * really the Chinese edition of anything: measured on a 2026-12 build, 109 of
 * 127 /zh pages had exactly one inbound source (/zh/guides) while the same
 * English article had 93. This module gives each Chinese guide a fixed set of
 * Chinese siblings.
 *
 * The resolver is pure and data-driven, and both renderers import it — the
 * prerender for the crawlable static HTML and GuidesSection for the hydrated
 * view. Two copies of "pick four siblings" is the drift this repo has already
 * paid for repeatedly (MEMORY §2).
 */
import { ZH_GUIDE_RELATED, type ZhGuideRelatedEntry } from "./zhGuideRelated.generated";

const normalize = (href: string): string => String(href || "").replace(/\/+$/, "");

/**
 * Up to `limit` sibling guides in the same topic axis, walking forward through
 * the generated list and wrapping around.
 *
 * The ring matters: a "top N by similarity" cut would leave the tail of every
 * topic with no inbound link at all, which is the orphan problem in a new
 * costume. With a ring and group size >= limit+1, every guide both emits and
 * receives exactly `limit` sibling links. Groups here are 15-21 pages each.
 *
 * Only Chinese hrefs and Chinese titles are returned. Passing an English
 * route returns nothing on purpose: the block must never make an English page
 * claim a Chinese edition it does not have.
 */
export function relatedZhGuides(href: string, limit = 4): readonly ZhGuideRelatedEntry[] {
  const key = normalize(href);
  const list = ZH_GUIDE_RELATED;
  const start = list.findIndex((entry) => normalize(entry.href) === key);
  if (start < 0) return [];
  const topic = list[start].topic;
  const group = list.filter((entry) => entry.topic === topic);
  if (group.length < 2) return [];
  const index = group.findIndex((entry) => normalize(entry.href) === key);
  const out: ZhGuideRelatedEntry[] = [];
  for (let step = 1; step <= limit && out.length < group.length - 1; step += 1) {
    out.push(group[(index + step) % group.length]);
  }
  // One in-content link to the article's Chinese category hub, from both
  // renderers (prerender static HTML + hydrated SPA), so all five
  // /zh/guides/<category>/ hubs receive inlinks from their own articles.
  const own = list[start];
  if (own.categoryHub && own.categoryHubTitle && normalize(own.categoryHub) !== key) {
    out.push({ href: own.categoryHub, title: own.categoryHubTitle, topic: own.topic });
  }
  return out;
}
