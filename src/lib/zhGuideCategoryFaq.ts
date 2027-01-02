import type { PageFaq } from "./pageFaq";
import type { GuideCategoryId } from "./guidesCategoryTopic";

/**
 * Chinese category-hub FAQs (2027-01-02 audit P2: zh FAQ).
 *
 * The five /zh/guides/<category>/ hubs previously carried only an intro, a
 * card grid and navigation — 173–229 words, no conclusion block and no Q&A.
 * These questions are published as visible text AND as FAQPage JSON-LD by the
 * prerender, and the SPA renders the identical objects through SectionFaq so
 * the hydrated document answers every question its schema declares.
 *
 * All answers stay inside the site's evidence boundary: published specs,
 * published standards frameworks and public recall records. No laboratory or
 * hands-on test claims.
 */
export const ZH_CATEGORY_FAQS: Record<GuideCategoryId, PageFaq[]> = {
  stroller: [
    {
      q: "婴儿推车怎么按出行场景选？",
      a: "日常散步优先看折叠体积与座椅 recline；长途旅行看登机尺寸和自重；越野或慢跑看轮径、前轮锁定与手刹。先确定最常出现的场景，再在同一场景内比较公开规格。",
    },
    {
      q: "新生儿推车需要多大的靠背角度？",
      a: "新生儿安全带躺姿，通常建议靠背约 170 度或更大，并配合平躺睡篮或可平放座椅；具体仍以产品说明书的月龄与体重限制为准。",
    },
    {
      q: "轻量旅行推车为什么更轻，取舍是什么？",
      a: "15 磅以下的旅行推车通常通过简化避震、遮阳篷和靠背结构减重；换来的取舍是路面适应性、收纳容量与长时间推行舒适度下降。按航班和行李限制权衡即可。",
    },
  ],
  balance: [
    {
      q: "平衡车第一步该量什么尺寸？",
      a: "先量孩子内侧腿长（inseam），再对照车型的座高调节范围，确保双脚能平踩地面、膝盖略弯。座高比年龄标签更能判断能不能骑。",
    },
    {
      q: "平衡车重量重要吗？",
      a: "重要，但要看与孩子体重的比例而不是只看绝对数字。过重的车在抬车、上坡和转弯时更费力，也更容易让孩子失去信心；同价位优先比较公开车重与座高范围。",
    },
    {
      q: "平衡车和辅助轮自行车怎么选？",
      a: "平衡车让儿童先用双脚掌握平衡，再过渡到踏板车；辅助轮则保留踏板与链条。公开资料普遍认为平衡车常能更早独立骑行，但个体差异较大，证据仍有限。",
    },
  ],
  bicycle: [
    {
      q: "儿童自行车按什么挑尺寸？",
      a: "以轮径和内腿长为主，而不是只按年龄。孩子应能双脚平踩地面、膝盖略弯，并在刹车握把处保持自然伸直的手臂；座垫高度至少应低于内腿长 2.5 厘米以便紧急落脚。",
    },
    {
      q: "刹车握距有什么参考标准？",
      a: "公开安全框架常以 42 毫米作为儿童刹车握把触及距离的参考上限，并强烈不建议给低龄儿童使用倒踩脚刹（coaster brake）；仍须以车型说明和儿童手型适配为准。",
    },
    {
      q: "儿童自行车重量怎么看？",
      a: "同轮径车型之间，车重直接影响抬车、上坡和操控。部分指南以孩子体重的 30% 作为参考线，但公开规格中的车重与适用体重范围应一起读，不能只看单一数字。",
    },
  ],
  scooter: [
    {
      q: "两轮和三轮儿童滑板车有什么区别？",
      a: "两轮车更接近传统转向与压弯，需要更好的平衡；三轮车（前置双轮或后置双轮）静止站立更稳，适合初学阶段。先按平衡能力选结构，再比较把高与轮径。",
    },
    {
      q: "滑板车把高怎么量？",
      a: "孩子自然站立时，车把大致齐腰到胸口之间、手臂略弯即可操控；多数儿童滑板车把高可调，公开规格往往会列出最低与最高把高，比年龄区间更有用。",
    },
    {
      q: "滑板车需要哪些刹车与轮胎配置？",
      a: "常见有后轮脚刹与手刹两种，轮胎分 PU 实心轮和充气轮。实心轮免维护、适合平整路面；充气轮缓冲更好但需打气。量力选择并配齐头盔等护具。",
    },
  ],
  electric_car: [
    {
      q: "儿童电动车主要看哪些规格？",
      a: "先看电池电压与续航、电机与最高速度、额定载重、座椅与安全带，以及 parental remote（家长遥控）是否具备；这些参数决定使用场景与监护方式。",
    },
    {
      q: "儿童电动车能在公路上开吗？",
      a: "不能。此类产品是场地娱乐用品，应在封闭、平坦、无机动车通行的区域由成人陪同使用，并遵守产品说明书的年龄、体重与场地限制。",
    },
    {
      q: "电池和充电有哪些注意事项？",
      a: "按说明书使用配套充电器，在成人监督下充电，避免过度放电与长时间无人看管充电；长期不用时按说明存放，并检查电池与线材是否鼓包或破损。",
    },
  ],
};

export function zhCategoryFaqs(category: GuideCategoryId): PageFaq[] {
  return ZH_CATEGORY_FAQS[category] || [];
}
