/**
 * The zones a Worker route must be installed on.
 *
 * Why this exists
 * ---------------
 * Every `[[routes]]` block in wrangler.toml is scoped to a zone by
 * `zone_name`, and Cloudflare only runs the Worker for requests that arrive on
 * a hostname inside that zone. Before this module existed, both generators
 * (`sync_redirects_to_worker.mjs`, `sync_prune_map_to_worker.mjs`) hardcoded
 * `balancebiketoddler.com` in 200 route blocks.
 *
 * That was correct while the site lived there. After the 2026-11-27 domain
 * migration it silently became a hole in the migration: the old domain 301s
 * every request to the new domain, so requests for retired product URLs never
 * reach this Worker any more — they arrive on kidstravellab.com, where no route
 * existed, and Pages answered 404. The whole retired-URL family stopped
 * redirecting, including `/products/balance_bike`, which had 109 impressions in
 * Search Console over the previous 15 months.
 *
 * Nothing caught it because every guard reads `dist/`, and this defect only
 * exists in the deployed routing table. It surfaced during the Change of Address
 * rehearsal, where a redirect that lands on a 404 is exactly what the tool
 * refuses to accept.
 *
 * Keeping BOTH zones is deliberate: the old zone must keep serving its 301s (and
 * any /api traffic) for at least 180 days after the change of address, and the
 * new zone needs the same retired-URL rules or the migration loses them.
 *
 * Cloudflare limits, verified 2026-11-29: 1,000 routes per zone and 1,000 routed
 * zones per Worker. 200 patterns x 2 zones = 400 route blocks, well inside both.
 */
export const WORKER_ROUTE_ZONES = [
  "kidstravellab.com", // current site
  "balancebiketoddler.com", // pre-migration site; 301s to the current one, kept for URL retirement history
];

/**
 * Expand one route pattern onto every zone.
 *
 * Returns the `pattern` / `zone_name` pairs in the exact order they must appear
 * in wrangler.toml. Pattern stays bare (no scheme) — Cloudflare route patterns
 * are `host/path`, not URLs, and a scheme there is rejected at deploy time.
 */
export function routeBlocksFor(pattern) {
  return WORKER_ROUTE_ZONES.map((zone) => ({
    pattern: `${zone}${pattern}`,
    zoneName: zone,
  }));
}