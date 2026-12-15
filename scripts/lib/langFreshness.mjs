/**
 * Per-language freshness stamps.
 *
 * WHY THIS EXISTS (2026-12-15). A guide/news record carries ONE record-level
 * `updatedAt`, but it holds TWO bodies (`en` and `zh`). Every write stamps the
 * record, so a batch that edits only `en.content` also advances the Chinese
 * page's `dateModified` and sitemap `<lastmod>` — the page claims it changed
 * when its body did not. Measured on 2026-12-15: 9 of 117 zh guide pages
 * declared a date later than the last real change of their zh body, by up to
 * 42 days, across three unrelated batches. It is structural, not a one-off:
 * by construction every zh page inherits the en side's write time.
 *
 * The fix is a per-language stamp inside each language object
 * (`record.en.updatedAt`, `record.zh.updatedAt`), written by the CMS save
 * handler and read here. The record-level `updatedAt` stays as the fallback
 * for records written before the stamps existed.
 *
 * Both callers must agree on which body a page actually renders, or a page
 * could be dated by a body it does not show:
 *   - a /zh page is only emitted for records that HAVE a zh body, so it always
 *     renders `zh`;
 *   - an en page renders `en`, except for a record that has no en body at all,
 *     where the builder falls back to the zh text — that page is the zh body
 *     and must carry the zh stamp.
 * `renderedBodyLang` encodes exactly that, so the rule cannot drift between
 * the page builder, the sitemap builder and the guard.
 */

/** The language whose body the page for `zh` actually renders. */
export function renderedBodyLang(record, zh) {
  const has = (lang) => Boolean(String(record?.[lang]?.content || "").trim());
  if (zh) return has("zh") ? "zh" : "en";
  return has("en") ? "en" : "zh";
}

/**
 * The stamp for the body a page renders, falling back to the record-level
 * `updatedAt` when the language object has no stamp of its own.
 *
 * Returns a raw string (possibly ""), never a Date: the callers normalise
 * differently — the page builder slices to a day, the sitemap builder
 * normalises to millisecond ISO — and normalising here would silently change
 * one of them.
 */
export function languageModifiedStamp(record, zh) {
  const lang = renderedBodyLang(record, zh);
  const own = String(record?.[lang]?.updatedAt || "").trim();
  if (own) return own;
  return String(record?.updatedAt || "").trim();
}

/** True when the record carries at least one per-language stamp. */
export function hasLanguageStamps(record) {
  return Boolean(
    String(record?.en?.updatedAt || "").trim() || String(record?.zh?.updatedAt || "").trim(),
  );
}
