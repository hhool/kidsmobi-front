// Shared configuration for the live SEO / GEO ops scripts.
// All scripts live in scripts/seo/ and run against the live production site,
// which moved from balancebiketoddler.com to kidstravellab.com on 2026-11-27.
// The env var still wins so a staging build can be audited before cutover.

export const SITE_BASE =
  (process.env.SEO_SITE_BASE_URL || process.env.SITE_ORIGIN || 'https://kidstravellab.com').replace(/\/+$/, '');

export const SITEMAP_URL = `${SITE_BASE}/sitemap.xml`;
export const ROBOTS_URL = `${SITE_BASE}/robots.txt`;
export const LLMS_URL = `${SITE_BASE}/llms.txt`;

// IndexNow — the key file is publicly hosted at public/<KEY>.txt (deployed to
// the site root). The key value equals the filename; IndexNow keys are meant to
// be public, so committing it is standard and safe.
export const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'dfb12ac97ad4a34c75ccf6cc4b783c7f';
export const INDEXNOW_KEY_LOCATION = `${SITE_BASE}/${INDEXNOW_KEY}.txt`;

// IndexNow endpoints.
//
// The protocol specification is explicit that one submission propagates: search
// engines adopting IndexNow "agree that submitted URLs will be automatically
// shared with all other participating search engines". The FAQ is equally
// explicit — "You may submit your request to only one of the following
// participating endpoints."
//
// This list used to hold four hubs and the submitter posted the identical
// payload to every one of them. That sends each URL four times, and a per-host
// anomaly on any single hub could report a failure for a submission the
// protocol had already accepted everywhere. One submission, one answer.
//
// api.indexnow.org is the global hub; it fans out to the participants. Keep
// this a single entry. If a specific engine ever needs a direct ping, add it
// through INDEXNOW_ENDPOINTS_EXTRA and expect the run to be counted twice.
export const INDEXNOW_ENDPOINTS = ['https://api.indexnow.org/indexnow'];

// IndexNow accepts at most 10,000 URLs per POST. Exceeding it returns 422.
export const INDEXNOW_MAX_URLS_PER_POST = 10000;

// -- probing / drift guard
//
// SITEMAP_BASELINE_COUNT is a human memory of "roughly how many URLs the site
// has", and it has drifted stale before — the health check went from a useful
// signal to a permanent warning (441 baseline against 405 live = -36), which is
// the failure mode where a guard that always warns gets ignored. A number that
// must be hand-edited on every content batch is not a guard.
//
// What actually matters is not the absolute count but that the count has not
// moved in a way nobody expected. The health check now compares against the
// last observed count when it is known (INDEXNOW snapshot), and only treats a
// large unexplained jump as a warning. The constant below is retained for
// backward compatibility and as a documented anchor, not as the pass criterion.
export const SITEMAP_BASELINE_COUNT = 441;

// High-value balance-bike query clusters for opportunity gap analysis.
// Derived from the GSC intent study: age is the single biggest intent;
// the "electric" cluster is a trap (electric cars != electric balance bikes); brand
// long-tail is not worth a dedicated page. Keep these as plain English signals.
export const QUERY_CLUSTERS = [
  { id: 'by-age', label: 'By age (2 year old, 3 year old, 18 months, toddler)', signals: ['year old', 'months', 'age', 'toddler'] },
  { id: 'best', label: 'Best / top picks', signals: ['best', 'top', 'recommend'] },
  { id: 'training', label: 'Learning to ride / first bike', signals: ['learn', 'first', 'training', 'start'] },
  { id: 'size-fit', label: 'Size, fit, height', signals: ['size', 'fit', 'height', 'inch', 'cm'] },
  { id: 'safety', label: 'Safety / standards', signals: ['safety', 'standard', 'certif', 'helmet'] },
  { id: 'vs', label: 'Comparisons (balance bike vs ...)', signals: ['vs', 'versus', 'compare', 'difference'] },
  { id: 'weight', label: 'Lightweight / weight', signals: ['light', 'weight', 'heavy'] },
  { id: 'tire', label: 'Tire / wheel type (air vs foam)', signals: ['tire', 'tyre', 'wheel', 'air', 'foam', 'pneumatic'] },
  { id: 'budget', label: 'Budget / cheap', signals: ['cheap', 'budget', 'affordable', 'under'] },
  { id: 'strider', label: 'Brand long-tail (Strider, woom, kidvelo)', signals: ['strider', 'woom', 'kidvelo', 'kazam'] },
];

export const note = (level, name, detail) => ({ level, name, detail });

export function summarize(results) {
  const fail = results.filter((r) => r.level === 'fail').length;
  const warn = results.filter((r) => r.level === 'warn').length;
  const pass = results.filter((r) => r.level === 'pass').length;
  const total = results.length;
  const score = total ? Math.round(((pass + warn * 0.5) / total) * 100) : 0;
  return { score, pass, warn, fail, total };
}
