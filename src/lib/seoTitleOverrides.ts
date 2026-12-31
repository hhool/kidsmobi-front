/**
 * Editorial <title> overrides the repository owns.
 *
 * The CMS is the editorial source for guide and news titles, but a title
 * that is not unique across the site cannot be repaired downstream: two URLs
 * answering one query with one <title> is the cannibalisation pattern Google
 * settles by ranking neither, and the G4 hard list asks for one unique title
 * per page (repos/wb-seo-teardown/references/technical-baseline-34.md,
 * row 1).
 *
 * The CMS write path needs an admin token the build environment does not
 * carry, so the correction lives here — in the repo, next to the code that
 * publishes it — and both renderers read it:
 *
 *   - scripts/prerender-pages.ts  (the static HTML Google fetches)
 *   - src/components/GuidesSection.tsx (the hydrated tab title)
 *
 * The value is the COMPLETE <title> (brand suffix included), because the
 * prerender injects it as page.fullTitle, which buildDocumentTitle returns
 * untouched. The visible <h1> is NOT overridden: the page keeps the headline
 * the CMS authored, and only the tab/search title changes.
 */
/** CMS record id -> the complete <title> per language. */
export const CMS_SEO_TITLE_OVERRIDES: Record<string, { en?: string; zh?: string }> = {
  /**
   * "Balance Bike vs Training Wheels" (the /guides/special/ guide) and
   * "Balance Bike vs Training Wheels: What Wins" (the /guides/beginner/
   * guide) are two different articles about the same decision — one is about
   * what each method teaches a child, the other is a first-purchase
   * comparison — but at a 60-character budget the beginner title caps down
   * to the special one's exact words, and the site would ship two URLs with
   * one title. The special guide gets the word order its own article uses
   * ("training wheels or balance bike" is one of its own keywords) so the
   * two read as different questions.
   */
  "guide-2026-bike-balance-vs-training": {
    en: "Training Wheels or Balance Bike | KidsTravelLab",
  },

  /**
   * 2026-12-18 GSC gap: "is cubsala a good bike brand" (29 impressions, pos
   * 10.1 in the peak week) and "is cubsala a good bmx brand" (11) land on this
   * review, whose CMS title is the lowercase product name with no question or
   * "review" wording. The override answers the question in the tab title; the
   * visible h1 keeps the CMS title, and the CMS record (en.title) is left
   * untouched because evaluationRoutePath slugs the route from it.
   */
  "ev_1786174940841": {
    // 2026-12-21: "cubsala bmx bike review" (14 impressions, position 2.1 in the
    // last 28 days) and "cubsala bmx bike" landed here with zero clicks while
    // the title never said "BMX bike review"; "is cubsala a good bike brand"
    // (41 impressions) is kept in the same line. The verdict opens with that
    // exact question, so the snippet still answers it word for word.
    en: "Cubsala BMX Bike Review: Is It a Good Brand? | KidsTravelLab",
  },

  /**
   * The CMS title "Coaster vs Hand Brake Kids" spells out none of the words a
   * parent types ("coaster brake", "hand brake"), and the guide answers a
   * question that recurs in parent forums: whether small hands can work a hand
   * brake at all. The override leads with the two brake names; the visible h1
   * and the route (slugs from en.title) stay untouched.
   */
  "guide-2026-bike-brake": {
    en: "Coaster Brake vs Hand Brake for Kids | KidsTravelLab",
  },

  /**
   * 2026-12-21: the Besrey review's CMS title is "Besrey Kick Scooter Reviews
   * for Kids Ages 3-10" (48 chars) — with the 15-char brand suffix it exceeds
   * the 60-char cap, and the cap dropped the age range, shipping "Besrey Kick
   * Scooter Reviews for Kids Ages | KidsTravelLab". The product page that
   * competed with this review for "besrey scooter review" is merged into this
   * URL (src/data/mergedReviewPages.ts), so this is the one page that has to
   * carry the query and the age range in the snippet. The visible H1 keeps
   * the CMS title.
   */
  "ev_1786174856901": {
    en: "Besrey Kick Scooter Review: Ages 3-10 | KidsTravelLab",
  },

  /**
   * 2026-12-31 audit (L8): the Chinese record of this news story stores the
   * article's opening wire lede ("南达科他州拉皮德城（BRAIN）—— …") as its
   * zh.title, so the tab title began with a dateline and a dash and read like
   * a newswire fragment rather than a page name. The override is the story's
   * own subject in Chinese, matching the English title's meaning ("Strider
   * Bikes now selling Kellys juvenile models") without the dateline. The
   * visible h1 keeps the CMS title so the page still quotes the source copy.
   */
  "news-B0CS2ZYKC4:image": {
    zh: "Strider Bikes 在美国独家代理 Kellys 儿童自行车 | KidsTravelLab",
  },
};

/**
 * Editorial meta-description overrides for CMS records the repository owns.
 *
 * Same reason as the title map: a record whose stored description is a
 * dateline fragment (or otherwise unusable as a snippet) cannot be repaired
 * without the admin token. The value is the COMPLETE description.
 */
export const CMS_SEO_DESCRIPTION_OVERRIDES: Record<string, { en?: string; zh?: string }> = {
  /**
   * 2026-12-31 audit (L8): the stored zh.description is the article's wire
   * lede. It answers "what happened" but not "who is this about and since
   * when", which is what the snippet needs. This is written from the story's
   * own first paragraphs (Kellys founded 1991 in Slovakia, Strider selling
   * three Kellys kids models in the US) — no fact the article does not state.
   */
  "news-B0CS2ZYKC4:image": {
    zh: "Strider Bikes 成为 Kellys 儿童自行车在美国的独家授权零售商，将销售三款 Kellys 童车；Kellys 1991 年创立于斯洛伐克，此前在美国很少见到。",
  },
};

/** The description override for a CMS record, or undefined. */
export function cmsSeoDescriptionOverride(
  id: string | undefined | null,
  lang: "en" | "zh",
): string | undefined {
  const entry = CMS_SEO_DESCRIPTION_OVERRIDES[String(id || "")];
  if (!entry) return undefined;
  return entry[lang];
}

/**
 * The override for a CMS record, or undefined when the record has none.
 *
 * The lookup is LANGUAGE-SCOPED on purpose. An earlier version fell back to
 * the English entry when the page's language had no entry of its own, and
 * that put the English title on the Chinese page: the two languages of one
 * URL then shared a <title>, which is the duplicate the override was written
 * to remove — just moved from a pair of English pages to a pair of language
 * variants of the same page.
 *
 * A record that has no override in the page's language keeps the CMS title it
 * would have published anyway, so nothing is lost by not guessing.
 */
export function cmsSeoTitleOverride(
  id: string | undefined | null,
  lang: "en" | "zh",
): string | undefined {
  const entry = CMS_SEO_TITLE_OVERRIDES[String(id || "")];
  if (!entry) return undefined;
  return entry[lang];
}
