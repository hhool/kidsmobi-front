/**
 * Review FAQ builder — the Q&A block appended to every single-product review.
 *
 * Why this exists (2026-12-21, competitor + Reddit review-format analysis):
 * every high-ranking review page for the queries this site already gets
 * impressions for (brand/model review, "is X a good ...", size/age fit)
 * answers buyer questions in a visible FAQ backed by FAQPage JSON-LD. Our
 * single-review pages shipped a verdict, pros and cons and nothing else — 550
 * to 750 words with no schema beyond Review, so the questions people type
 * around a model had nowhere to land.
 *
 * Ground rule: nothing here is invented. Every answer is either
 *   - the CMS-authored verdict (minus a leading question sentence, which would
 *     otherwise be echoed inside its own answer), or
 *   - the evaluation's own numeric scores, or
 *   - a product-level FAQ from the shared `buildProductFaqsFromDisplayFields`
 *     builder that product pages already publish.
 * The same pairs feed the visible block and the FAQPage node in BOTH renderers
 * (scripts/prerender-pages.ts and src/components/EvaluationsSection.tsx), so
 * check:faq-visibility sees an exact match by construction.
 */
import {
  buildProductFaqsFromDisplayFields,
  type ProductFaq,
} from "./productFaq";

export interface ReviewFaqScores {
  safety?: number | null;
  comfort?: number | null;
  portability?: number | null;
  features?: number | null;
  valueForMoney?: number | null;
}

export interface ReviewFaqEvaluation {
  id?: string;
  type?: string;
  scores?: ReviewFaqScores | null;
  en?: { title?: string; verdict?: string } | null;
  zh?: { title?: string; verdict?: string } | null;
  verdict?: string;
}

export interface ReviewFaqProduct {
  id?: string;
  name?: string;
  brand?: string;
  price?: number | string | null;
  overallScore?: number;
  Product_Display_Fields?: Record<string, { value?: unknown } | undefined>;
  Product_Specifications?: {
    Measurements?: Record<string, unknown>;
    Features_Specs?: Record<string, unknown>;
    Item_Details?: Record<string, unknown>;
    User_Guide?: Record<string, unknown>;
  };
  en?: { name?: string };
}

export interface ReviewFaqInput {
  evaluation: ReviewFaqEvaluation;
  product?: ReviewFaqProduct | null;
  /** Overrides the "en" verdict when the caller renders another language. */
  verdictOverride?: string;
}

/**
 * A few listings whose catalogue record names a different product (or a
 * generic brand word) than the review's own verdict does. The verdict is what
 * the page says the review is about, so the FAQ names the product the verdict
 * names; keyed by evaluation id, which is the stable record key.
 */
const REVIEW_SUBJECT_OVERRIDES: Record<string, string> = {
  // CMS brand is "Kids"; verdict reviews the WEIZE Kids Bike Helmet.
  ev_1786424362799: "WEIZE Kids Bike Helmet",
  // No catalogue record resolves for this review; title-only fallback reads badly.
  "eval-single-electric_vehicles-B0G5KD8BTZ": "First Ride 36V 2-seater kids ride-on UTV",
  "eval-single-car_seat-B0BDRKG478": "Graco TurboBooster 2.0 backless booster",
  // Catalogue name is the plural category ("WEIZE Kids Bikes"); the verdict calls it a BMX-style bike.
  "eval-single-kids_bikes-B0GS4QQ8FY": "WEIZE Kids BMX Bike",
};

const clean = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim();

/** Category nouns used to end a truncated product name on a real word. */
const CATEGORY_NOUNS = [
  "travel system",
  "balance bike",
  "jogging stroller",
  "kids bikes",
  "kids bike",
  "ride-on",
  "car seat",
  "stroller",
  "scooter",
  "wagon",
  "helmet",
  "bicycle",
  "tricycle",
  "bike",
  "utv",
];

const stripTrailing = (text: string): string => text.replace(/[\s,:;–—-]+$/, "").trim();

const capAtWord = (text: string, maxChars: number): string => {
  const cleaned = stripTrailing(text);
  if (cleaned.length <= maxChars) return cleaned;
  let out = "";
  for (const word of cleaned.split(" ").filter(Boolean)) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > maxChars) break;
    out = next;
  }
  return stripTrailing(out);
};

/** Cuts a long marketplace title after the first product-type noun it reaches. */
const cutAtCategoryNoun = (text: string): string => {
  const lower = text.toLowerCase();
  const words = text.split(" ").filter(Boolean);
  let bestEnd = -1;
  for (const noun of CATEGORY_NOUNS) {
    const idx = lower.indexOf(noun);
    if (idx < 0) continue;
    // Word boundary before the noun: "bike" must not match inside "bikes" of
    // another phrase or mid-word.
    if (idx > 0 && !/[\s,(\-–]/.test(lower[idx - 1])) continue;
    const before = lower.slice(0, idx).trim();
    const endWord = before ? before.split(" ").length + noun.split(" ").length : noun.split(" ").length;
    if (endWord > 10) continue;
    if (bestEnd < 0 || endWord < bestEnd) bestEnd = endWord;
  }
  return bestEnd > 0 ? words.slice(0, bestEnd).join(" ") : text;
};

/**
 * The short, human name a review FAQ should use.
 *
 * Catalogue names are full marketplace titles ("JOYSTAR Kids Bike for Ages
 * 2-12 Years Old Boys Girls, 12-20 Inch ..."). Dropping the clause after the
 * first comma / "with" / "for" and ending at the product-type noun turns them
 * into the name a parent would say: "JOYSTAR Kids Bike", "Graco Ready2Jet
 * Compact Stroller", "cubsala 12 14 16 18 Inch Kids Bike".
 */
export function reviewSubjectName(
  evaluation: ReviewFaqEvaluation,
  product?: ReviewFaqProduct | null,
): string {
  const id = clean(evaluation?.id);
  if (id && REVIEW_SUBJECT_OVERRIDES[id]) return REVIEW_SUBJECT_OVERRIDES[id];

  const raw = clean(product?.en?.name) || clean(product?.name);
  if (raw) {
    const head = raw.split(/,| – | - | with | for | featuring | \(/i)[0].trim();
    const cut = cutAtCategoryNoun(head);
    const capped = capAtWord(cut, 46);
    if (capped) return capped;
  }

  // No resolvable catalogue record: fall back to the review title minus "Review".
  const title = clean(evaluation?.en?.title) || clean(evaluation?.zh?.title);
  const head = title.split(/\s+reviews?\b/i)[0].replace(/[,:;–—-]+$/, "").trim();
  return head ? capAtWord(head, 46) : "this product";
}

const formatScore = (value: unknown): string => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "";
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

export interface ReviewScoreRow {
  key: keyof ReviewFaqScores;
  label: string;
  score: number;
}

/** The explicitly stored dimension scores (never a heuristic fallback). */
export function reviewScoreRows(scores?: ReviewFaqScores | null): ReviewScoreRow[] {
  if (!scores) return [];
  const rows: ReviewScoreRow[] = [];
  const push = (key: keyof ReviewFaqScores, label: string) => {
    const n = Number(scores[key]);
    if (Number.isFinite(n) && n > 0) rows.push({ key, label, score: Math.round(n * 10) / 10 });
  };
  push("safety", "Safety");
  push("comfort", "Comfort");
  push("portability", "Portability");
  push("features", "Features");
  push("valueForMoney", "Value for money");
  return rows;
}

/** Overall score: the product's stored overall, else the mean of the rows. */
export function reviewOverallScore(
  rows: ReviewScoreRow[],
  product?: ReviewFaqProduct | null,
): number | null {
  const stored = Number(product?.overallScore);
  if (Number.isFinite(stored) && stored > 0) return Math.round(stored * 10) / 10;
  if (!rows.length) return null;
  const mean = rows.reduce((sum, row) => sum + row.score, 0) / rows.length;
  return Math.round(mean * 10) / 10;
}

/**
 * Splits a verdict that opens with a question ("Is cubsala a good bike
 * brand? For an affordable starter BMX, yes: ...") into the question and its
 * answer. The question becomes the FAQ question verbatim — it is already the
 * phrasing searchers use — and the rest answers it. Only when enough of an
 * answer remains; otherwise the caller falls back to its own question.
 */
const splitLeadingQuestion = (verdict: string): { question: string; answer: string } | null => {
  const match = verdict.match(
    /^((?:is|are|does|do|can|should|what|which|how|why)\b[^?]{4,160}\?)\s+(.+)$/i,
  );
  if (!match) return null;
  const answer = match[2].trim();
  if (answer.length < 60) return null;
  return { question: match[1].trim(), answer };
};

const pickProductFaq = (productFaqs: ProductFaq[], prefixes: string[]): ProductFaq | null => {
  for (const prefix of prefixes) {
    const hit = productFaqs.find((faq) => faq.q.toLowerCase().startsWith(prefix));
    if (hit) return hit;
  }
  return null;
};

export function buildReviewFaqs({ evaluation, product, verdictOverride }: ReviewFaqInput): ProductFaq[] {
  if (!evaluation) return [];
  const verdictSource = clean(verdictOverride) || clean(evaluation.en?.verdict) || clean(evaluation.zh?.verdict);
  const subject = reviewSubjectName(evaluation, product);
  const faqs: ProductFaq[] = [];

  // 1. The buyer's headline question, answered by the review's own verdict.
  if (verdictSource && verdictSource.length >= 120) {
    const split = splitLeadingQuestion(verdictSource);
    faqs.push(
      split
        ? { q: split.question, a: split.answer }
        : { q: `Is the ${subject} worth buying?`, a: verdictSource },
    );
  }

  // 2. Score question, from the evaluation's stored dimension scores.
  const rows = reviewScoreRows(evaluation.scores);
  const overall = reviewOverallScore(rows, product);
  if (overall !== null) {
    const parts = rows.map((row) => `${row.label.toLowerCase()} ${formatScore(row.score)}`);
    const joined =
      parts.length > 1
        ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`
        : parts[0] || "";
    faqs.push({
      q: `How is the ${subject} scored in our review?`,
      a: joined
        ? `In our five-category review it scores ${formatScore(overall)} out of 10 overall, with ${joined}.`
        : `In our review it scores ${formatScore(overall)} out of 10 overall.`,
    });
  }

  // 3. Product-level facts from the shared builder (age and price first, then
  //    the rated load). Same wording product pages already carry.
  if (product) {
    const productFaqs = buildProductFaqsFromDisplayFields(
      subject,
      product.Product_Display_Fields,
      product.price,
      product.Product_Specifications,
      // `subject` is the short review name ("Besrey Kick Scooter"); the age
      // range ("Ages 3-10") lives in the full listing title.
      clean(product.en?.name) || clean(product.name) || subject,
    );
    const wanted: ProductFaq[] = [];
    // The age field is a generic word ("Kids", "Toddler", "0-36") on a number
    // of listings. Only keep the age question when the resolved answer carries
    // a concrete number with a time unit, so the FAQ never prints a category
    // noun where an age range belongs.
    const AGE_DETAIL = /\d[^.]{0,24}(?:month|year|yr\b)|age \d/i;
    const ageCandidate = pickProductFaq(productFaqs, ["what age is"]);
    const canAge = ageCandidate && AGE_DETAIL.test(ageCandidate.a) ? ageCandidate : null;
    const canPrice = pickProductFaq(productFaqs, ["how much does"]);
    const canWeight = pickProductFaq(productFaqs, ["how much weight"]);
    // Age and price first; the rated load fills the second slot when age is
    // unavailable. The "easy to carry" entry is deliberately not used here:
    // its wording assumes a light product and would contradict a heavy bike.
    const candidates = [canAge, canPrice, canWeight];
    for (const candidate of candidates) {
      if (candidate && wanted.length < 2) wanted.push(candidate);
    }
    for (const faq of wanted) {
      if (!faqs.some((existing) => existing.q === faq.q)) faqs.push(faq);
    }
  }

  return faqs;
}
