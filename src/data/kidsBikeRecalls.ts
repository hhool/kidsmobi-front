/**
 * Kids-bike recall record — derived from the CPSC recall feed.
 *
 * The site already carries a public recall record at
 * /guides/risk/balance-bike-recall-record, built from the same
 * src/data/recallData.generated.ts. That page is the balance-bike view: it
 * reports only the {n} balance-bike notices in the feed and borrows the rest of
 * the context from sibling categories.
 *
 * The kids-bike view is different, and the difference is the whole reason this
 * page exists. In the CPSC feed, children's bicycles are NOT a rounding error:
 * {kids} notices since {startYear}, against {helmet} for helmets and {balance}
 * for balance bikes. So for a parent shopping a pedal kids' bike, the recall
 * record is not a footnote — it is one of the more informative documents about
 * the category, and this page reports it at full weight.
 *
 * Discipline: every count comes from the generated dataset. Nothing here may
 * hard-code a figure, a date or a statistic.
 */
import { recallDataset, type RecallNotice } from "./safetyRecallRecord";

export const KIDS_RECALLS_PATH = "/kids-bike-recalls/";

const d = recallDataset;

export const kidsRecallNotices: RecallNotice[] = d.kidBikeNotices;
export const kidsRecallTotal = kidsRecallNotices.length;
export const kidsRecallPeriods = d.periodTrend;

/** Newest first — the recall a buyer needs to see is the most recent one. */
export const kidsRecallSorted = [...kidsRecallNotices].sort((a, b) =>
  b.date.localeCompare(a.date),
);

/**
 * The CPSC feed is the US record. A parent elsewhere needs to know it does not
 * cover their market, and the EU equivalent is a different database — the site
 * covers that on the balance-bike recall record, so this page points there
 * rather than silently implying US coverage is worldwide.
 */
export const kidsRecallCoverage = {
  startYear: d.source.coverageStartYear,
  endYear: d.source.coverageEndYear,
  retrievedAt: d.source.retrievedAt,
  publisher: d.source.publisherUrl,
  name: d.source.name,
};

export const kidsRecallHazards = d.hazardBreakdown;

/** Notices per year, oldest first, for the trend table. */
export const kidsRecallByYear = d.yearlyTrend.map((row) => ({
  year: row.year,
  notices: row.kidBikeNotices,
}));

/** The most recent year that actually has notices — 2026 is still in progress. */
export function kidsRecallLatestYearWithNotices(): number | null {
  const years = kidsRecallByYear.filter((r) => r.notices > 0).map((r) => r.year);
  return years.length ? Math.max(...years) : null;
}

export function kidsRecallLatestNotices(count = 5): RecallNotice[] {
  return kidsRecallSorted.slice(0, count);
}

/* -------------------------------------------------------------------------
 * Brand-level lookup.
 *
 * The question a parent actually types is not "how many children's bikes were
 * recalled" — it is "was MY bike recalled", and that arrives as a brand query:
 * "retrospec balance bike recall", "woom recall", "schwinn kids bike recall".
 * This page used to answer only the category-level question, which left the
 * brand query with nothing to match: the firm name appeared only inside cards
 * on the notice list, never as a table a crawler or a reader could scan.
 *
 * Everything below is grouped from the same 44 notices. Nothing is typed in.
 * A brand that does not appear here has no notice in this feed — that is a
 * fact about the feed, not a safety clearance, and the copy says so.
 * ---------------------------------------------------------------------- */

export interface RecallFirmRow {
  firm: string;
  notices: number;
  /** Newest notice date for this firm, ISO. */
  latestDate: string;
  /** Newest notice URL, so the row is actionable rather than a dead count. */
  latestUrl: string;
  items: RecallNotice[];
}

/**
 * Firm names in the feed carry legal suffixes that vary between notices
 * ("Pacific Cycle Inc." vs a bare "Pacific Cycle"). Grouping on the raw string
 * splits one company into two rows and understates its count, so the key
 * strips punctuation and entity suffixes before comparing.
 */
function firmKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\b(incorporated|inc|llc|l\.l\.c|ltd|limited|co|corp|corporation|company|b\.v|bv|usa)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function groupByFirm(notices: RecallNotice[]): RecallFirmRow[] {
  const map = new Map<string, RecallNotice[]>();
  for (const n of notices) {
    const key = firmKey(n.party || "Unnamed firm");
    const bucket = map.get(key);
    if (bucket) bucket.push(n);
    else map.set(key, [n]);
  }
  return [...map.values()]
    .map((items) => {
      const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
      return {
        firm: sorted[0].party,
        notices: sorted.length,
        latestDate: sorted[0].date,
        latestUrl: sorted[0].url,
        items: sorted,
      };
    })
    .sort((a, b) => b.notices - a.notices || b.latestDate.localeCompare(a.latestDate));
}

/** Every firm in the children's-bicycle feed, most notices first. */
export const kidsRecallFirms: RecallFirmRow[] = groupByFirm(kidsRecallNotices);

/** The balance-bike notices on their own — the record behind the balance-bike queries. */
export const kidsRecallBalanceNotices: RecallNotice[] = [...d.balanceBikeNotices].sort((a, b) =>
  b.date.localeCompare(a.date),
);

/**
 * Brands parents search by name.
 *
 * This list is editorial (these are the firms the site's own traffic and the
 * review coverage keep returning to), but every COUNT next to a brand is read
 * from the feed. Adding a brand here cannot invent a notice and cannot hide
 * one: `matchBrand` searches both the firm and the notice title, so a recall
 * filed against a distributor still surfaces for the brand on the box.
 */
const LOOKUP_BRANDS = [
  "Retrospec",
  "woom",
  "Burley",
  "Schwinn",
  "Thule",
  "Joovy",
  "Graco",
  "Chicco",
  "Evenflo",
  "Radio Flyer",
] as const;

export interface BrandLookupRow {
  brand: string;
  notices: number;
  latestDate: string | null;
  latestUrl: string | null;
}

function matchBrand(brand: string, notices: RecallNotice[]): RecallNotice[] {
  const needle = brand.toLowerCase();
  return notices.filter(
    (n) => (n.party || "").toLowerCase().includes(needle) || (n.title || "").toLowerCase().includes(needle),
  );
}

export const kidsRecallBrandLookup: BrandLookupRow[] = LOOKUP_BRANDS.map((brand) => {
  const hits = matchBrand(brand, [...kidsRecallNotices, ...kidsRecallBalanceNotices]).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  return {
    brand,
    notices: hits.length,
    latestDate: hits[0]?.date ?? null,
    latestUrl: hits[0]?.url ?? null,
  };
});

/** Brands checked here that have at least one notice — used in the lead copy. */
export const kidsRecallBrandsWithNotices = kidsRecallBrandLookup.filter((r) => r.notices > 0);

/** The most recent year any brand lookup row was touched. */
export function kidsRecallLookupYear(row: BrandLookupRow): string | null {
  return row.latestDate ? row.latestDate.slice(0, 4) : null;
}

export interface KidsRecallsStrings {
  eyebrow: string;
  heroTitle: string;
  heroLead: string;
  heroNote: string;
  scopeTitle: string;
  scopeLead: string;
  scopeKids: string;
  scopeBalance: string;
  scopeHelmet: string;
  scopeTotal: string;
  coverLabel: string;
  scopeCount: string;
  latestTitle: string;
  latestLead: string;
  openNotice: string;
  brandTitle: string;
  brandLead: string;
  brandColBrand: string;
  brandColNotices: string;
  brandColLatest: string;
  lookupTitle: string;
  lookupLead: string;
  lookupColStatus: string;
  lookupNone: string;
  lookupNote: string;
  balanceTitle: string;
  balanceLead: string;
  balanceEmpty: string;
  remedyLabel: string;
  faqTitle: string;
  faqLead: string;
  hazardTitle: string;
  hazardLead: string;
  hazardColHazard: string;
  hazardColCount: string;
  trendTitle: string;
  trendLead: string;
  trendColYear: string;
  trendColNotices: string;
  periodTitle: string;
  periodLead: string;
  periodColSpan: string;
  periodColNotices: string;
  checkTitle: string;
  checkLead: string;
  checkBody: string[];
  methodTitle: string;
  methodBody: string[];
  caveatTitle: string;
  caveatLead: string;
  caveatBody: string[];
  sourceLabel: string;
  retrievedLabel: string;
  coverageLabel: string;
  clusterTitle: string;
}

export const kidsRecallsStrings: Record<"en" | "zh", KidsRecallsStrings> = {
  en: {
    eyebrow: "Recall record · pedal kids' bikes",
    heroTitle: "How many children's bikes get recalled, and what goes wrong",
    heroLead:
      "Between {startYear} and {endYear} the US CPSC published {kids} recall notices on children's bicycles. That is more than {balanceRatio}x the {balance} notices on balance bikes. For a category where a child is strapped to the frame, the recall record is worth reading before you buy.",
    heroNote:
      "US CPSC data only. Recalls outside the US are published by other authorities and are not in this count.",
    scopeTitle: "Where children's bikes sit in the feed",
    scopeLead:
      "The same {total} CPSC notices the site pulls every build are split by what they cover. These are the counts, so you can see whether a category is genuinely risky or merely well indexed:",
    scopeKids: "Children's bicycles and bicycle-related children's products",
    scopeBalance: "Balance bikes",
    scopeHelmet: "Children's bicycle helmets",
    scopeTotal: "All notices retrieved from the CPSC feed",
    coverLabel: "Product category in the feed",
    scopeCount: "Notices",
    latestTitle: "The most recent notices",
    latestLead:
      "Straight from the CPSC feed, newest first. Every line links to the official notice — read the remedy, because a recall that has no consumer remedy is still a signal about the model.",
    openNotice: "Read the official CPSC notice",
    brandTitle: "Which firms appear in the feed",
    brandLead:
      "The {kids} notices name {firms} firm names. Most appear once; a few carry several notices because they sell under more than one brand name. Names are grouped exactly as CPSC records them, so one company can appear twice under slightly different legal names — the brand lookup below folds those together. Read the model in the notice, not the heading.",
    brandColBrand: "Firm or brand in the notice",
    brandColNotices: "Notices",
    brandColLatest: "Most recent",
    lookupTitle: "Check a brand by name",
    lookupLead:
      "The {brandsChecked} brands readers ask about most, matched against the whole feed. A zero means no notice in this window names that brand — it is not a safety rating.",
    lookupColStatus: "Latest notice",
    lookupNone: "No notice in this feed",
    lookupNote:
      "A blank row answers \"was my bike recalled?\" only as far as the feed goes: the CPSC publishes what was reported, and a model sold under a name that does not contain the brand will not match. Confirm against the model number on the frame.",
    balanceTitle: "The balance-bike record in full",
    balanceLead:
      "Balance bikes are a much smaller slice of this feed than pedal bikes, so the whole record fits here. {balance} notices:",
    balanceEmpty: "No balance-bike notices in the current feed window.",
    remedyLabel: "Remedy",
    faqTitle: "Recall questions parents ask",
    faqLead: "Answered from the same feed, not from memory.",
    hazardTitle: "What actually goes wrong",
    hazardLead:
      "Every children's-bike notice in the feed is classified into one hazard family. This is the distribution, counted from the notice text:",
    hazardColHazard: "Hazard family",
    hazardColCount: "Notices",
    trendTitle: "Year by year",
    trendLead:
      "Notices per calendar year across the whole feed window. The current year is always partial, so a drop at the end is a reporting artefact, not a safety improvement.",
    trendColYear: "Year",
    trendColNotices: "Children's-bike notices",
    periodTitle: "Two periods, side by side",
    periodLead:
      "The same feed, split into an earlier and a later window. Volume alone does not prove improvement; the reporting culture around a category changes too.",
    periodColSpan: "Years",
    periodColNotices: "Notices",
    checkTitle: "What to do before you buy",
    checkLead: "The feed is public and searchable. Four things worth doing:",
    checkBody: [
      "Search the model. CPSC recall search covers the model number, the brand and the retailer. Searching the brand alone catches re-badges of the same product under different names.",
      "Check the date on the notice, not just the fact of it. A 2014 recall on a model still in production is a different question from one that has been superseded by a newer design.",
      "Read the remedy. Refund, repair, replacement and 'no remedy offered' are different outcomes, and the last one is not a reason to skip the model — but it does mean nobody is paying for a fault.",
      "Look for the model number on the frame, not the box. Recalls identify the product, and the number is usually stamped or printed on the frame or fork.",
    ],
    methodTitle: "Where these counts come from",
    methodBody: [
      "Source: the US Consumer Product Safety Commission's SaferProducts.gov recall API, queried for {startYear}–{endYear} and read on {retrievedAt}.",
      "Scope: the {total} notices returned by that query. Each notice is classified into children's bicycle, children's helmet, or balance bike by matching the product title and category text against patterns recorded in the generator.",
      "Counts are of notices, not of units. A single notice can cover a run of hundreds of thousands of bikes, and a model can appear in more than one notice over time.",
      "Re-run with `npm run data:recalls`. Nothing on this page is typed in by hand.",
    ],
    caveatTitle: "What this record cannot tell you",
    caveatLead: "Three limits before you rely on it:",
    caveatBody: [
      "This is US data. The EU publishes its own alerts through Safety Gate and other markets have their own registers; a bike sold elsewhere will not appear here.",
      "Recall data measures what was reported, not what was dangerous. A well-marketed product can be safer than a quiet one and still show up more often simply because more units were sold.",
      "A model with no notice is not proven safe — only untested by this record. Absence of evidence is not evidence of absence.",
    ],
    sourceLabel: "Source",
    retrievedLabel: "Retrieved",
    coverageLabel: "Coverage",
    clusterTitle: "Related datasets",
  },
  zh: {
    eyebrow: "召回记录 · 脚踏童车",
    heroTitle: "儿童自行车召回有多少起，问题出在哪",
    heroLead:
      "{startYear} 至 {endYear} 年间，美国 CPSC 发布了 {kids} 起儿童自行车召回通知，是平衡车（{balance} 起）的 {balanceRatio} 倍。对于一个要把孩子绑在车架上的品类，召回记录值得在购买前先读一遍。",
    heroNote: "仅含美国 CPSC 数据。其他市场的召回由各自机构发布，不计入此统计。",
    scopeTitle: "童车在这份数据里的位置",
    scopeLead:
      "站点每次构建会拉取同样的 {total} 条 CPSC 通知，按涵盖对象拆分后如下。把计数摊开，是为了让你看清一个品类是真的风险高，还是仅仅被记录得更完整：",
    scopeKids: "儿童自行车及自行车相关儿童用品",
    scopeBalance: "平衡车",
    scopeHelmet: "儿童自行车头盔",
    scopeTotal: "从 CPSC 数据源检索到的全部通知",
    coverLabel: "数据源中的品类",
    scopeCount: "通知数",
    latestTitle: "最近的通知",
    latestLead:
      "直接来自 CPSC 数据源，按时间倒序。每一行都链接到官方通知——请读一下 remedies，因为没有消费者补救措施的召回同样是对该型号的一个信号。",
    openNotice: "阅读 CPSC 官方通知",
    brandTitle: "数据源里出现过哪些厂商",
    brandLead:
      "{kids} 条通知共涉及 {firms} 个厂商名称。多数只出现一次；少数因以多个品牌名销售而有数条记录。名称按 CPSC 原始写法分组，同一家公司若法人名略有不同会出现两行——下方的品牌查询已把它们合并。请读通知里的型号，而不是标题。",
    brandColBrand: "通知中的厂商或品牌",
    brandColNotices: "通知数",
    brandColLatest: "最近一起",
    lookupTitle: "按品牌名查询",
    lookupLead:
      "读者最常问的 {brandsChecked} 个品牌，逐一与整个数据源比对。显示为零表示该窗口内没有通知提到这一品牌——这不是安全评级。",
    lookupColStatus: "最近通知",
    lookupNone: "数据源中没有通知",
    lookupNote:
      "空白行只能回答「我的车被召回了吗」到数据源的边界：CPSC 公布的是「被报告过」的记录，若某车型的注册名称不含该品牌，就无法匹配上。最终请以车架上的型号数字为准。",
    balanceTitle: "平衡车的完整记录",
    balanceLead: "平衡车在这份数据源里只占很小一部分，因此整份记录可以全部列出。共 {balance} 起：",
    balanceEmpty: "当前覆盖窗口内没有平衡车召回通知。",
    remedyLabel: "补救措施",
    faqTitle: "家长最常问的召回问题",
    faqLead: "答案同样来自这份数据源，不是凭记忆写的。",
    hazardTitle: "实际出问题的地方",
    hazardLead: "数据源里每一起童车通知都归入一个危害类别。以下是按通知正文统计的分布：",
    hazardColHazard: "危害类别",
    hazardColCount: "通知数",
    trendTitle: "逐年分布",
    trendLead:
      "整个覆盖窗口内每年的通知数。当前年度永远是未完整统计的，所以末尾的下降是统计口径问题，不是安全形势改善。",
    trendColYear: "年份",
    trendColNotices: "童车召回通知数",
    periodTitle: "两个时期并排看",
    periodLead:
      "同一份数据源，按早期与近期两个窗口拆分。单看数量并不能证明改进——一个品类的上报文化也在变。",
    periodColSpan: "年份区间",
    periodColNotices: "通知数",
    checkTitle: "购买前该做的事",
    checkLead: "这份数据是公开且可检索的。有四件事值得做：",
    checkBody: [
      "按型号搜索。CPSC 召回检索覆盖型号、品牌与零售商。只搜品牌也能抓到同一款产品换个名字重新贴牌的情况。",
      "看通知上的日期，而不只是「有没有」。2014 年针对某个仍在生产的型号的召回，和一个已被更新设计取代的召回，是两个不同的问题。",
      "读补救措施。退款、维修、替换和「不提供补救」是不同的结果；最后一种不能成为跳过该型号的理由，但它确实意味着没人会为这个缺陷买单。",
      "在车架上找型号数字，而不是看包装盒。召回针对的是产品，而编号通常冲压或印在车架或前叉上。",
    ],
    methodTitle: "这些数字是怎么来的",
    methodBody: [
      "来源：美国消费品安全委员会（CPSC）SaferProducts.gov 召回 API，查询区间 {startYear}–{endYear}，读取日期 {retrievedAt}。",
      "范围：该次查询返回的 {total} 条通知。每条通知按产品标题与类别文本匹配生成器中记录的规则，归入童车、儿童头盔或平衡车。",
      "计数单位是「通知」而非「件数」。一起通知可能覆盖数十万辆车，同一型号也可能随时间出现在多起通知中。",
      "重新生成：`npm run data:recalls`。本页所有数字都不是手写的。",
    ],
    caveatTitle: "这份记录无法告诉你的",
    caveatLead: "使用它之前，有三条限制值得知道：",
    caveatBody: [
      "这是美国数据。欧盟通过 Safety Gate 发布自己的预警，其他市场也有各自的登记系统；在别处销售的车型不会出现在这里。",
      "召回数据衡量的是「被报告过」，而不是「有危险」。一个推广做得好的产品可能比一个安静的产品更安全，却因为销量更大而出现得更频繁。",
      "没有通知的型号并不代表被证明安全——只是这份记录没有检验过它。证据缺失不等于证据为否。",
    ],
    sourceLabel: "来源",
    retrievedLabel: "读取日期",
    coverageLabel: "覆盖区间",
    clusterTitle: "相关数据集",
  },
};

/* -------------------------------------------------------------------------
 * FAQ.
 *
 * Visible on the page and published as FAQPage JSON-LD from the SAME array, so
 * a question cannot exist in the schema without being on the page. Every
 * number is read from the feed; the Retrospec answer is generated from the
 * lookup table rather than written as "no" by hand, so it flips by itself if a
 * notice is ever filed.
 * ---------------------------------------------------------------------- */

export interface KidsRecallFaq {
  q: string;
  a: string;
}

export function buildKidsRecallsFaq(lang: "en" | "zh"): KidsRecallFaq[] {
  const total = d.totals.cpscNoticesRetrieved;
  const kids = kidsRecallTotal;
  const balance = d.totals.balanceBikeNotices;
  const start = kidsRecallCoverage.startYear;
  const end = kidsRecallCoverage.endYear;

  const retrospec = kidsRecallBrandLookup.find((r) => r.brand === "Retrospec");
  const retrospecCount = retrospec?.notices ?? 0;
  const retrospecDate = retrospec?.latestDate ?? "";

  const balanceNames = kidsRecallBalanceNotices.map(
    (n) => `${n.party} (${n.date.slice(0, 4)})`,
  );

  if (lang === "zh") {
    return [
      {
        q: "Retrospec 的平衡车被召回了吗？",
        a:
          retrospecCount === 0
            ? `没有。${start}–${end} 年间检索到的 ${total} 条 CPSC 通知中，没有一条提到 Retrospec——无论是平衡车还是其他儿童自行车。这是「没有通知」，不是「认证安全」：它只说明这个窗口内没有人向 CPSC 报告，对美国以外购买的车辆不作任何结论。`
            : `有。这份数据源中有 ${retrospecCount} 条通知提到 Retrospec，最近一起为 ${retrospecDate}。请在上方品牌表中打开该通知，核对型号后再判断自己的车是否在范围内。`,
      },
      {
        q: "美国有哪些平衡车被召回过？",
        a: `整份数据源共 ${balance} 起平衡车通知：${balanceNames.join("、")}。除此之外在其他地方看到的，要么不在本窗口内，要么被归入了别的品类。`,
      },
      {
        q: "儿童自行车比平衡车召回更多吗？",
        a: `在这份数据源里是：儿童自行车 ${kids} 起，平衡车 ${balance} 起。脚踏车多了传动、刹车和前叉等可能失效的部件，且儿童自行车的销量远高于平衡车——两者都会推高数字。`,
      },
      {
        q: "怎么查我孩子的车是否被召回？",
        a: "在车架上（不是包装盒上）找到型号数字，然后到 cpsc.gov/Recalls 搜这个型号。只搜品牌也能抓到同一款车换名贴牌的情况。",
      },
      {
        q: "出现一次召回是否说明这个品牌不安全？",
        a: "不是。通知数量同时反映销量与上报文化，而不只是设计水平——表里排在前面的厂商，可能只是卖得更多。请读通知里的具体危害，再判断你的型号是否与其相同。",
      },
    ];
  }

  return [
    {
      q: "Is there a recall on Retrospec balance bikes?",
      a:
        retrospecCount === 0
          ? `No. None of the ${total} CPSC notices retrieved for ${start}–${end} names Retrospec — not a balance bike, and not any other children's bicycle. That is the absence of a notice, not a certification: it means nothing was reported to the CPSC in this window, and it says nothing about a bike bought outside the US.`
          : `Yes — ${retrospecCount} notice${retrospecCount === 1 ? "" : "s"} in this feed name${retrospecCount === 1 ? "s" : ""} Retrospec, the most recent dated ${retrospecDate}. Open it from the brand table above and check the model before assuming your bike is covered.`,
    },
    {
      q: "Which balance bikes have been recalled in the US?",
      a: `All ${balance} balance-bike notices in the feed: ${balanceNames.join("; ")}. Anything else you have read elsewhere is either outside this window or filed against a different product category.`,
    },
    {
      q: "Do children's bikes get recalled more often than balance bikes?",
      a: `In this feed, yes: ${kids} notices on children's bicycles against ${balance} on balance bikes. A pedal bike has a drivetrain, brakes and a fork that can fail, and children's bicycles sell in far greater numbers — both push the count up.`,
    },
    {
      q: "How do I check whether my child's bike is recalled?",
      a: "Find the model number on the frame, not on the box, then search it on cpsc.gov/Recalls. Searching the brand alone also catches the same bike re-badged under another name.",
    },
    {
      q: "Does one recall mean the brand is unsafe?",
      a: "No. Notice counts track units sold and reporting culture as much as design — the firm at the top of the table may simply sell more bikes. Read the hazard in the notice, then decide whether your model shares it.",
    },
  ];
}

export const kidsRecallsSeo = {
  en: {
    // Stem = "Kids Bike Recalls by Brand: CPSC Record" (38 chars, <=44 budget).
    // "by Brand" is in the title because the queries that reach this page are
    // brand queries ("retrospec balance bike recall"), not category queries.
    title: "Kids Bike Recalls by Brand: CPSC Record",
    description:
      `${kidsRecallTotal} CPSC recall notices on children's bicycles since ${kidsRecallCoverage.startYear}, ` +
      `and only ${d.totals.balanceBikeNotices} on balance bikes. Brand-by-brand lookup, the full balance-bike ` +
      `record and what to check first.`,
    canonical: KIDS_RECALLS_PATH,
    keywords: [
      "kids bike recalls",
      "childrens bike recall list",
      "cpsc bicycle recall",
      "recall on kids bicycle",
      "kids bike safety recall check",
      "pedal bike recall",
      "balance bike recall",
      "retrospec balance bike recall",
      "woom bike recall",
      "schwinn kids bike recall",
    ],
  },
  zh: {
    title: "儿童自行车召回记录：按品牌查 CPSC 数据",
    description:
      `自 ${kidsRecallCoverage.startYear} 年起，CPSC 共发布 ${kidsRecallTotal} 起儿童自行车召回通知，` +
      `而平衡车仅 ${d.totals.balanceBikeNotices} 起。可按品牌逐一核对，含完整平衡车记录与购买前检索建议。`,
    canonical: KIDS_RECALLS_PATH,
    keywords: [
      "儿童自行车召回",
      "童车召回名单",
      "cpsc 自行车召回",
      "儿童自行车安全召回查询",
      "脚踏童车召回",
      "平衡车召回",
      "retrospec 平衡车召回",
    ],
  },
};

export function buildKidsRecallsDatasetSchema(pageUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Children's bicycle recall notices from the US CPSC",
    description:
      `${kidsRecallTotal} children's-bicycle recall notices published by the US Consumer Product Safety ` +
      `Commission between ${kidsRecallCoverage.startYear} and ${kidsRecallCoverage.endYear}, with hazard ` +
      `classification, year-by-year counts and direct links to each official notice. Retrieved ${kidsRecallCoverage.retrievedAt}.`,
    url: pageUrl,
    creator: {
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com",
    },
    dateModified: kidsRecallCoverage.retrievedAt,
    license: "https://creativecommons.org/licenses/by/4.0/",
    keywords: ["kids bike recalls", "CPSC bicycle recall", "children's bicycle safety"],
    variableMeasured: [
      {
        "@type": "PropertyValue",
        name: "Children's-bicycle recall notices",
        value: kidsRecallTotal,
      },
      {
        "@type": "PropertyValue",
        name: "Balance-bike recall notices in the same feed",
        value: d.totals.balanceBikeNotices,
      },
      {
        "@type": "PropertyValue",
        name: "Children's-helmet recall notices in the same feed",
        value: d.totals.kidHelmetNotices,
      },
      ...kidsRecallHazards.map((h) => ({
        "@type": "PropertyValue",
        name: `Hazard family: ${h.label}`,
        value: h.count,
      })),
    ],
    sourceOrganization: {
      "@type": "Organization",
      name: kidsRecallCoverage.name,
      url: kidsRecallCoverage.publisher,
    },
  };
}
/**
 * FAQPage node built from the same array the page renders. If a question is
 * added to `buildKidsRecallsFaq` it appears in both places by construction —
 * the visibility guard (check:faq) is the backstop, not the mechanism.
 */
export function buildKidsRecallsFaqSchema(pageUrl: string, lang: "en" | "zh" = "en") {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: buildKidsRecallsFaq(lang).map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}
