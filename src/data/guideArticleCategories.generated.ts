// GENERATED FILE — do not edit. Run: npm run seo:guide-categories
// Source: scripts/cms-snapshots/guides.json (published guides only).
// The keyword resolver is path-only; this is its only view of the CMS taxonomy.

export const GUIDE_SLUGS_BY_CATEGORY: Readonly<Record<string, readonly string[]>> = {
  "balance": [
    "balance-bike-by-age",
    "balance-bike-first-two-weeks",
    "balance-bike-frame-and-fastener-checks",
    "balance-bike-indoors-and-small-spaces",
    "balance-bike-maintenance",
    "balance-bike-price-tiers",
    "balance-bike-recalls",
    "balance-bike-resale-and-hand-me-downs",
    "balance-bike-safety-checks",
    "balance-bike-safety-standards",
    "balance-bike-size-chart",
    "balance-bike-stability",
    "balance-bike-tyre-and-wheel-care",
    "balance-bike-under-100",
    "balance-bike-vs-training-wheels",
    "balance-bike-weight",
    "balance-bike-what-buyers-say",
    "balance-bikes-extra-support",
    "balance-bikes-for-tall-and-short-kids",
    "balance-bikes-for-twins-and-siblings",
    "best-balance-bike-2026",
    "best-balance-bike-for-1-year-old",
    "best-balance-bike-for-2-year-olds",
    "best-lightweight-balance-bike",
    "where-to-ride-balance-bike",
  ],
  "bicycle": [
    "best-kids-bike-for-4-year-olds",
    "kids-bike-balance-vs-training-wheels",
    "kids-bike-best-16-inch",
    "kids-bike-best-20-inch",
    "kids-bike-brake-pad-and-cable-service",
    "kids-bike-chain-tire-care",
    "kids-bike-coaster-vs-hand-brake",
    "kids-bike-falls-and-first-response",
    "kids-bike-family-ride-logistics",
    "kids-bike-first-by-age",
    "kids-bike-for-a-child-with-low-tone",
    "kids-bike-helmet-fit",
    "kids-bike-lights-and-visibility",
    "kids-bike-pedal-start-and-stopping",
    "kids-bike-riding-to-school",
    "kids-bike-secondhand-buying",
    "kids-bike-size-chart",
    "kids-bike-storage-and-winter-layup",
    "kids-bike-teach-to-ride",
    "kids-bike-under-100",
    "kids-bike-when-to-spend-more",
  ],
  "electric_car": [
    "best-electric-car-for-kids-2026",
    "kids-ride-on-12v-vs-24v",
    "kids-ride-on-2-seater-vs-single",
    "kids-ride-on-6v-12v-24v",
    "kids-ride-on-battery-care",
    "kids-ride-on-best-24v-2-seater",
    "kids-ride-on-best-3-year",
    "kids-ride-on-best-6-year",
    "kids-ride-on-first-car-toddler",
    "kids-ride-on-gift-prep",
    "kids-ride-on-parental-remote",
    "kids-ride-on-price-tiers",
    "kids-ride-on-speed-control",
    "kids-ride-on-supervision-rules",
    "kids-ride-on-tire-wear",
    "kids-ride-on-tires-grass",
    "kids-ride-on-under-100",
    "kids-ride-on-under-200",
    "kids-ride-on-weight-limit",
    "kids-ride-on-winter-storage",
    "toddler-electric-car",
  ],
  "scooter": [
    "kids-scooter-3-vs-2-wheel",
    "kids-scooter-adjustable-height",
    "kids-scooter-best-3-wheel-toddler",
    "kids-scooter-best-4-year",
    "kids-scooter-best-6-8-school",
    "kids-scooter-brake-reach",
    "kids-scooter-first-three-wheel",
    "kids-scooter-first-year-upkeep",
    "kids-scooter-fix-wobbly-wheel",
    "kids-scooter-foldable-travel",
    "kids-scooter-helmet-pads",
    "kids-scooter-kick-vs-electric",
    "kids-scooter-ride-on-vs-convertible",
    "kids-scooter-riding-surface",
    "kids-scooter-school-run-surface",
    "kids-scooter-steering-column-wobble",
    "kids-scooter-two-wheel-transition",
    "kids-scooter-under-50",
    "kids-scooter-vs-bike-commute",
    "kids-scooter-wet-weather-riding",
    "kids-scooter-winter-storage",
  ],
  "stroller": [
    "best-double-stroller-2026",
    "best-jogger-stroller-2026",
    "best-stroller-travel-systems-2026",
    "best-travel-stroller-2026",
    "best-travel-stroller-for-3-year-old",
    "compact-travel-stroller",
    "graco-modes-pramette-travel-system",
    "how-to-choose-the-perfect-baby-stroller",
    "lightweight-travel-stroller",
    "stroller-all-terrain",
    "stroller-brake-and-restraint-checks",
    "stroller-double-twins",
    "stroller-for-tall-parents-and-children",
    "stroller-how-to-clean",
    "stroller-jogging-guide",
    "stroller-newborn-picks",
    "stroller-price-tiers-what-you-pay-for",
    "stroller-safety-tips",
    "stroller-storage-and-off-season-care",
    "stroller-tip-over-and-loading",
    "stroller-travel-airplane",
    "stroller-travel-system",
    "stroller-umbrella-vs-full",
    "stroller-under-200",
    "stroller-what-cheap-models-skip",
    "stroller-wheel-and-brake-care",
    "travel-stroller-for-2-year-old",
    "travel-stroller-for-cruise",
    "travel-stroller-for-toddler",
  ],
} as const;

/** Set form for O(1) lookup in the path-only keyword resolver. */
export const GUIDE_SLUG_CATEGORY: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(GUIDE_SLUGS_BY_CATEGORY).flatMap(([category, slugs]) =>
    slugs.map((slug) => [slug, category]),
  ),
);

/**
 * Each article's own keywords, as published in the CMS record.
 *
 * The resolver is path-only, so this module is its only view of per-article
 * SEO. Articles absent here have no keywords of their own and fall back to the
 * category default (see guidesArticleKeywords).
 */
export const GUIDE_SLUG_KEYWORDS: Readonly<
  Record<string, { en: readonly string[]; zh: readonly string[] }>
> = {
  "balance-bike-by-age": {
    en: ["balance bike by age","balance bike for 2 year old","balance bike age range","balance bike for 3 year old"],
    zh: ["平衡车年龄","2岁平衡车","平衡车年龄段","3岁平衡车"],
  },
  "balance-bike-first-two-weeks": {
    en: ["first balance bike","balance bike learning stages","teaching balance bike","balance bike first week"],
    zh: ["第一台平衡车","平衡车学习阶段","怎么教平衡车","平衡车第一周"],
  },
  "balance-bike-frame-and-fastener-checks": {
    en: ["balance bike frame check","balance bike bolts","balance bike headset","balance bike safety inspection"],
    zh: ["平衡车车架检查","平衡车螺栓","平衡车头管","平衡车安全检查"],
  },
  "balance-bike-indoors-and-small-spaces": {
    en: ["balance bike indoors","balance bike apartment","riding balance bike inside","small space balance bike"],
    zh: ["平衡车室内","公寓平衡车","室内骑行平衡车","小户型平衡车"],
  },
  "balance-bike-maintenance": {
    en: ["balance bike maintenance","balance bike tires foam air","balance bike bolts"],
    zh: ["平衡车保养","平衡车轮胎","平衡车螺栓"],
  },
  "balance-bike-price-tiers": {
    en: ["balance bike price","cheap balance bike","budget balance bike","is a balance bike worth it"],
    zh: ["平衡车价格","便宜平衡车","预算平衡车","平衡车值得买吗"],
  },
  "balance-bike-recalls": {
    en: ["balance bike recall","CPSC balance bike recall","kids bike recall check","ride-on recall database"],
    zh: ["平衡车召回","CPSC 平衡车召回","童车召回查询","骑乘玩具召回"],
  },
  "balance-bike-resale-and-hand-me-downs": {
    en: ["balance bike resale","used balance bike","hand me down balance bike","second hand balance bike"],
    zh: ["平衡车转卖","二手平衡车","平衡车二手","平衡车回收"],
  },
  "balance-bike-safety-checks": {
    en: ["balance bike safety","balance bike checklist","balance bike helmet age"],
    zh: ["平衡车安全","平衡车检查清单","平衡车头盔"],
  },
  "balance-bike-safety-standards": {
    en: ["balance bike safety standards","EN 71-1 balance bike","balance bike CPC","ASTM F963 balance bike"],
    zh: ["平衡车安全标准","EN 71-1 平衡车","平衡车 CPC","ASTM F963"],
  },
  "balance-bike-size-chart": {
    en: ["balance bike size chart","balance bike inseam","balance bike seat height","balance bike sizing"],
    zh: ["平衡车尺寸","平衡车腿长","平衡车座高","平衡车尺寸表"],
  },
  "balance-bike-stability": {
    en: ["stable track balance bike","balance bike stability","balance bike four wheels","balance bike tire width","balance bike steering limit"],
    zh: ["平衡车稳定性","四轮平衡车","平衡车轮距","平衡车轮胎宽度"],
  },
  "balance-bike-tyre-and-wheel-care": {
    en: ["balance bike tyres","balance bike wheels","balance bike tyre pressure","balance bike wheel bearings"],
    zh: ["平衡车轮胎","平衡车轮组","平衡车胎压","平衡车轴承"],
  },
  "balance-bike-under-100": {
    en: ["balance bike under 100","cheap balance bike","budget balance bike buying","inexpensive balance bike"],
    zh: ["百元平衡车","便宜平衡车","平价平衡车选购","低价平衡车"],
  },
  "balance-bike-vs-training-wheels": {
    en: ["balance bike vs training wheels","do balance bikes work","training wheels age"],
    zh: ["平衡车对比训练轮","平衡车有用吗","训练轮年龄"],
  },
  "balance-bike-weight": {
    en: ["balance bike weight","lightest balance bike","balance bike frame material","how much does a balance bike weigh"],
    zh: ["平衡车重量","最轻平衡车","平衡车车架材质","平衡车有多重"],
  },
  "balance-bike-what-buyers-say": {
    en: ["balance bike reviews","what buyers say balance bike","balance bike customer reviews","balance bike feedback"],
    zh: ["平衡车评价","平衡车买家评价","平衡车用户反馈","平衡车评论"],
  },
  "balance-bikes-extra-support": {
    en: ["balance bike special needs","adaptive balance bike","balance bike inseam fit"],
    zh: ["特殊需求平衡车","适配平衡车","平衡车腿长"],
  },
  "balance-bikes-for-tall-and-short-kids": {
    en: ["balance bike for tall child","balance bike for short child","balance bike seat height range","small balance bike"],
    zh: ["高个孩子平衡车","矮个孩子平衡车","平衡车座高区间","小号平衡车"],
  },
  "balance-bikes-for-twins-and-siblings": {
    en: ["balance bike for twins","two balance bikes","siblings balance bike","balance bike sharing"],
    zh: ["双胞胎平衡车","两台平衡车","兄弟姐妹平衡车","平衡车分享"],
  },
  "best-balance-bike-for-1-year-old": {
    en: ["Balance Bike Toddler"],
    zh: ["Balance Bike Toddler"],
  },
  "best-balance-bike-for-2-year-olds": {
    en: ["best balance bike for 2 year old","balance bike 2 year old","toddler balance bike","2 year old balance bike"],
    zh: ["两岁平衡车","2岁平衡车推荐","幼儿平衡车","两岁宝宝平衡车"],
  },
  "best-kids-bike-for-4-year-olds": {
    en: ["best kids bike for 4 year old","4 year old bike","kids bike age 4","first pedal bike 4 years"],
    zh: ["4 岁儿童自行车","四岁自行车","4岁平衡车还是自行车","第一辆脚踏车"],
  },
  "best-lightweight-balance-bike": {
    en: ["best lightweight balance bike","light balance bike","balance bike weight","lightest balance bike"],
    zh: ["轻量平衡车","最轻平衡车","平衡车重量","轻便平衡车"],
  },
  "best-stroller-travel-systems-2026": {
    en: ["best travel system stroller 2026","travel system stroller","stroller and car seat combo","infant car seat stroller","graco travel system"],
    zh: ["2026 最佳旅行系统推车","旅行系统推车","推车与婴儿提篮套装","婴儿提篮推车","Graco 旅行系统"],
  },
  "graco-modes-pramette-travel-system": {
    en: ["Graco Modes Pramette","travel system","stroller car seat combo"],
    zh: ["Graco Modes Pramette","旅行系统","推车安全座椅组合"],
  },
  "how-to-choose-the-perfect-baby-stroller": {
    en: ["How to Choose a Stroller"],
    zh: ["如何挑选最适合的婴儿推车"],
  },
  "kids-bike-balance-vs-training-wheels": {
    en: ["balance bike vs training wheels","training wheels or balance bike","teach kid balance bike","remove training wheels"],
    zh: ["平衡车还是辅助轮","辅助轮还是平衡车","平衡车教学","拆辅助轮"],
  },
  "kids-bike-best-16-inch": {
    en: ["best 16 inch kids bike","16 inch bike 4 year old","16 inch bike 5 year old","lightweight 16 inch bike"],
    zh: ["最佳16寸儿童车","16寸4岁自行车","16寸5岁自行车","轻便16寸车"],
  },
  "kids-bike-best-20-inch": {
    en: ["best 20 inch kids bike","20 inch bike 7 year old","20 inch bike 8 year old","20 inch bike with gears"],
    zh: ["最佳20寸儿童车","20寸7岁自行车","20寸8岁自行车","带变速20寸车"],
  },
  "kids-bike-brake-pad-and-cable-service": {
    en: ["kids bike brake adjustment","kids bike brake pads","bicycle brake cable replacement","childrens bike brakes"],
    zh: ["儿童自行车刹车调整","儿童车刹车皮","自行车刹车线更换","儿童车刹车保养"],
  },
  "kids-bike-chain-tire-care": {
    en: ["kids bike maintenance","clean bike chain child","kids bike tire pressure","bike chain lube"],
    zh: ["儿童自行车养护","清洁自行车链条","儿童车胎压","自行车链上油"],
  },
  "kids-bike-coaster-vs-hand-brake": {
    en: ["coaster brake vs hand brake","kids bike brake types","hand brake kids bike","coaster brake child"],
    zh: ["脚刹还是手刹","儿童车刹车类型","手刹儿童车","脚刹儿童车"],
  },
  "kids-bike-falls-and-first-response": {
    en: ["child falls off bike","kids bike fall what to do","child bike crash","kids bike safety after fall"],
    zh: ["孩子摔倒","儿童自行车摔车","孩子摔了怎么办","摔车后检查"],
  },
  "kids-bike-family-ride-logistics": {
    en: ["family bike ride","family cycling with kids","group bike ride children","family bike ride planning"],
    zh: ["全家骑车","亲子骑行","带孩子骑行","家庭骑行计划"],
  },
  "kids-bike-first-by-age": {
    en: ["first kids bike","kids bike by age","kids bike by height","best first bicycle for child"],
    zh: ["儿童第一辆自行车","儿童自行车年龄","儿童自行车身高","小孩自行车怎么选"],
  },
  "kids-bike-for-a-child-with-low-tone": {
    en: ["kids bike low muscle tone","bike for hypotonia child","adaptive kids bike","kids bike balance support"],
    zh: ["肌张力低儿童自行车","儿童肌张力低","平衡辅助童车","特殊需求儿童车"],
  },
  "kids-bike-helmet-fit": {
    en: ["kids bike helmet fit","how to fit child bike helmet","bike helmet too big child","when replace kids helmet"],
    zh: ["儿童自行车头盔","头盔怎么戴","儿童头盔太大","头盔何时换"],
  },
  "kids-bike-lights-and-visibility": {
    en: ["kids bike lights","child bike visibility","kids bike reflectors","bike lights for children"],
    zh: ["儿童自行车车灯","儿童车可见度","自行车反光片","儿童车灯"],
  },
  "kids-bike-pedal-start-and-stopping": {
    en: ["teaching child to ride bike","kids bike starting stopping","child pedal bike first ride","kids bike braking practice"],
    zh: ["儿童自行车起步","教孩子骑车","儿童自行车刹车","第一次骑自行车"],
  },
  "kids-bike-riding-to-school": {
    en: ["child cycling to school","kids bike school route","child bike commute safety","when can child bike to school"],
    zh: ["孩子骑车上学","儿童自行车上学路线","骑车上学安全","几岁能骑车上学"],
  },
  "kids-bike-secondhand-buying": {
    en: ["used kids bike","second hand kids bike","buying used childrens bike","kids bike inspection"],
    zh: ["二手儿童自行车","儿童车二手","买二手自行车","二手童车检查"],
  },
  "kids-bike-size-chart": {
    en: ["kids bike size chart","kids bike size by height","16 inch kids bike age","kids bike inseam","minimum seat height kids bike","bike size chart by age","bike sizes by age"],
    zh: ["儿童自行车尺寸表","儿童自行车身高尺寸","16寸儿童自行车年龄","儿童自行车腿内长","儿童自行车最低座高"],
  },
  "kids-bike-storage-and-winter-layup": {
    en: ["kids bike storage","winter bike storage kids","storing childrens bike","bike layup maintenance"],
    zh: ["儿童自行车存放","冬季自行车存放","童车收纳","长期闲置保养"],
  },
  "kids-bike-teach-to-ride": {
    en: ["teach kid ride bike","take off training wheels","teach balance bike to pedal","kid learn ride bicycle"],
    zh: ["教小孩骑车","拆辅助轮","平衡车转脚踏","小孩学自行车"],
  },
  "kids-bike-under-100": {
    en: ["kids bike under 100","cheap kids bike","best budget kids bike","affordable 16 inch bike"],
    zh: ["百元儿童自行车","便宜儿童车","性价比儿童车","平价16寸车"],
  },
  "kids-bike-when-to-spend-more": {
    en: ["kids bike worth the money","expensive kids bike worth it","kids bike upgrade","best value kids bike"],
    zh: ["儿童自行车值得买贵的","儿童车升级","高端儿童自行车","儿童车性价比"],
  },
  "kids-ride-on-12v-vs-24v": {
    en: ["12v vs 24v ride on","ride on car voltage","12v ride on age","24v ride on car"],
    zh: ["12v还是24v电动车","儿童电动车电压","12v电动车年龄","24v电动车"],
  },
  "kids-ride-on-2-seater-vs-single": {
    en: ["2 seater vs single ride on","ride on car for two kids","two seater kids car","single seat ride on"],
    zh: ["双座还是单座电动车","带两个孩子的电动车","双座儿童车","单座电动车"],
  },
  "kids-ride-on-6v-12v-24v": {
    en: ["6v 12v 24v ride on","ride on car voltage","what does 24v mean ride on","ride on battery voltage"],
    zh: ["电动车电压","6V 12V 24V 区别","24V 电动车","儿童电动车电池"],
  },
  "kids-ride-on-battery-care": {
    en: ["ride on car battery care","charge ride on battery","12v ride on battery","ride on battery life"],
    zh: ["电动车电池保养","电动车充电","12v电动车电池","电动车电池寿命"],
  },
  "kids-ride-on-best-24v-2-seater": {
    en: ["24v ride on truck","2 seater ride on car","24v ride on for two kids","kids ride on truck 24v"],
    zh: ["24v儿童电动车","双座儿童电动车","24v双座带两个孩子","儿童电动皮卡"],
  },
  "kids-ride-on-best-3-year": {
    en: ["ride on car for 3 year old","best ride on 3 year old","ride on car toddler age 3","first ride on car"],
    zh: ["3岁儿童电动车","3岁最佳电动车","3岁幼儿电动车","第一辆电动车"],
  },
  "kids-ride-on-best-6-year": {
    en: ["best ride on car for 6 year old","ride on car for big kids","ride on car age 6","24v ride on car"],
    zh: ["六岁电动车","大童电动车","儿童电动车推荐","24V电动车"],
  },
  "kids-ride-on-first-car-toddler": {
    en: ["first ride on car","ride on car for 1 year old","toddler ride on car","ride on car parental remote"],
    zh: ["幼儿电动车","第一辆电动车","一岁电动车","电动车遥控"],
  },
  "kids-ride-on-gift-prep": {
    en: ["ride on car gift","ride on car assembly","ride on car first charge","christmas ride on car"],
    zh: ["电动车礼物","电动车组装","电动车首次充电","圣诞电动车"],
  },
  "kids-ride-on-parental-remote": {
    en: ["ride on car parental remote","kids ride on with remote","remote control ride on car","parent remote ride on"],
    zh: ["儿童电动车遥控","带遥控儿童电动车","遥控儿童电动车","家长遥控电动车"],
  },
  "kids-ride-on-price-tiers": {
    en: ["ride on car price","ride on car value","how much does a ride on car cost","ride on car tiers"],
    zh: ["电动车价格","电动车性价比","电动车多少钱","电动车价位"],
  },
  "kids-ride-on-speed-control": {
    en: ["ride on car speed settings","ride on car lockout","ride on car high low speed","ride on car soft start"],
    zh: ["电动车限速","电动车速度档","电动车高低速","电动车软启动"],
  },
  "kids-ride-on-supervision-rules": {
    en: ["ride on car safety","where to drive ride on car","ride on car driveway","ride on car supervision"],
    zh: ["电动车安全","电动车在哪里开","电动车车道","电动车看护"],
  },
  "kids-ride-on-tire-wear": {
    en: ["ride on car wheels","ride on car tires","replace ride on wheels","ride on car traction"],
    zh: ["电动车轮子","电动车轮胎","更换电动车轮","电动车抓地"],
  },
  "kids-ride-on-tires-grass": {
    en: ["ride on car tires grass","ride on rubber vs plastic wheels","ride on eva foam tires","ride on car off road"],
    zh: ["电动车轮胎草地","电动车橡胶vs塑料轮","电动车eva发泡胎","电动车越野"],
  },
  "kids-ride-on-under-100": {
    en: ["ride on car under 100","cheap ride on car","budget ride on car","affordable electric car kids"],
    zh: ["百元电动车","便宜电动车","入门电动车","儿童电动车预算"],
  },
  "kids-ride-on-under-200": {
    en: ["ride on car under 200","cheap kids ride on","best budget ride on car","affordable ride on 12v"],
    zh: ["200美元电动车","便宜儿童电动车","性价比电动车","平价12v电动车"],
  },
  "kids-ride-on-weight-limit": {
    en: ["ride on car weight limit","ride on weight capacity","kids ride on too heavy","ride on car safety limit"],
    zh: ["儿童电动车承重","电动车载重","儿童电动车太重","电动车安全限重"],
  },
  "kids-ride-on-winter-storage": {
    en: ["ride on car winter storage","store ride on battery winter","ride on car off season","kids car battery winter"],
    zh: ["电动车冬季存放","电动车电池过冬","电动车淡季存放","儿童车电池冬天"],
  },
  "kids-scooter-3-vs-2-wheel": {
    en: ["3 wheel vs 2 wheel scooter","three wheel scooter for toddlers","lean to steer scooter","when 2 wheel scooter"],
    zh: ["三轮还是两轮滑板车","幼儿三轮滑板车","倾斜转向滑板车","何时两轮滑板车"],
  },
  "kids-scooter-adjustable-height": {
    en: ["adjustable height scooter","scooter stem height range","scooter grows with child","scooter handlebar height"],
    zh: ["可调节高度滑板车","滑板车把立高度","滑板车随孩子长","滑板车把横高度"],
  },
  "kids-scooter-best-3-wheel-toddler": {
    en: ["best 3 wheel scooter toddler","best toddler scooter","best scooter for 2 year old","lean to steer toddler scooter"],
    zh: ["幼儿三轮滑板车","两岁滑板车","幼儿滑板车推荐","倾斜转向"],
  },
  "kids-scooter-best-4-year": {
    en: ["best scooter for 4 year old","scooter for 4 year old boy girl","4 year old first scooter","lean to steer 4 year old"],
    zh: ["4岁最佳滑板车","4岁孩子滑板车","4岁第一辆滑板车","倾斜转向4岁"],
  },
  "kids-scooter-best-6-8-school": {
    en: ["scooter to school","kick scooter 6 year old","folding scooter school run","scooter 8 year old"],
    zh: ["上学滑板车","6岁kick滑板车","折叠滑板车通勤","8岁滑板车"],
  },
  "kids-scooter-brake-reach": {
    en: ["scooter brake reach","kids scooter brake","rear foot brake scooter","scooter stopping"],
    zh: ["滑板车刹车","儿童滑板车刹车","后踩刹车","滑板车怎么停"],
  },
  "kids-scooter-first-three-wheel": {
    en: ["first scooter","3 wheel scooter for toddler","lean to steer scooter","toddler scooter"],
    zh: ["第一辆滑板车","幼儿三轮滑板车","倾斜转向滑板车","儿童滑板车"],
  },
  "kids-scooter-first-year-upkeep": {
    en: ["toddler scooter maintenance","first scooter upkeep","kids scooter care","scooter wheel wear"],
    zh: ["幼儿滑板车保养","第一辆滑板车","滑板车维护","滑板车轮子磨损"],
  },
  "kids-scooter-fix-wobbly-wheel": {
    en: ["fix scooter wheel","wobbly scooter wheel repair","scooter folding latch loose","scooter maintenance"],
    zh: ["修滑板车轮子","滑板车轮子晃","滑板车折叠锁扣松","滑板车养护"],
  },
  "kids-scooter-foldable-travel": {
    en: ["foldable kids scooter","travel scooter for kids","lightweight folding scooter","compact scooter travel"],
    zh: ["折叠儿童滑板车","儿童旅行滑板车","轻便折叠滑板车","紧凑旅行滑板车"],
  },
  "kids-scooter-helmet-pads": {
    en: ["scooter helmet","kids scooter pads","wrist guard scooter","scooter safety gear"],
    zh: ["滑板车头盔","儿童滑板车护具","滑板车护腕","滑板车安全装备"],
  },
  "kids-scooter-kick-vs-electric": {
    en: ["kick scooter vs electric scooter","electric scooter for kids age","kids electric scooter safe","powered scooter child"],
    zh: ["kick还是电动滑板车","儿童电动滑板车年龄","儿童电动滑板车安全","动力滑板车"],
  },
  "kids-scooter-ride-on-vs-convertible": {
    en: ["ride on scooter","convertible scooter","toddler scooter","scooter for 2 year old"],
    zh: ["骑乘式滑板车","可转换滑板车","幼儿滑板车","两岁滑板车"],
  },
  "kids-scooter-riding-surface": {
    en: ["where to ride scooter","scooter on gravel","kids scooter surface","scooter sidewalk safety"],
    zh: ["滑板车地面","滑板车碎石","儿童滑板车路面","滑板车人行道"],
  },
  "kids-scooter-school-run-surface": {
    en: ["scooter to school","school run scooter","kids scooter commute","scooter route safety"],
    zh: ["滑板车上學","滑板车上学路","儿童滑板车通勤","滑板车路线"],
  },
  "kids-scooter-steering-column-wobble": {
    en: ["scooter steering column","scooter headset wobble","kids scooter loose handlebar","scooter stem play"],
    zh: ["滑板车转向柱","滑板车碗组松动","儿童滑板车车把松","滑板车立杆晃动"],
  },
  "kids-scooter-two-wheel-transition": {
    en: ["3 wheel to 2 wheel scooter","when two wheel scooter","kids scooter transition","two wheel scooter for kids"],
    zh: ["三轮换两轮","几岁换两轮滑板车","滑板车过渡","儿童两轮滑板车"],
  },
  "kids-scooter-under-50": {
    en: ["scooter under 50","cheap kids scooter","best budget scooter","affordable kick scooter"],
    zh: ["50美元滑板车","便宜儿童滑板车","性价比滑板车","平价kick滑板车"],
  },
  "kids-scooter-vs-bike-commute": {
    en: ["scooter vs bike","kids scooter or bike short distance","scooter commute vs bike","which is safer scooter bike"],
    zh: ["滑板车还是自行车","短途儿童滑板车或自行车","滑板车通勤vs自行车","哪个更安全"],
  },
  "kids-scooter-wet-weather-riding": {
    en: ["scooter wet weather","kids scooter rain","scooter slippery pavement","scooter after rain"],
    zh: ["滑板车雨天","儿童滑板车湿滑路面","雨后骑行","滑板车防滑"],
  },
  "kids-scooter-winter-storage": {
    en: ["scooter winter storage","store kids scooter","scooter rust prevention","scooter off season"],
    zh: ["滑板车冬季存放","儿童滑板车收纳","滑板车防锈","滑板车过季保养"],
  },
  "stroller-all-terrain": {
    en: ["all terrain stroller","stroller for grass","rough terrain stroller","stroller for cobblestones"],
    zh: ["全地形推车","草地推车","石子路推车","越野婴儿车"],
  },
  "stroller-brake-and-restraint-checks": {
    en: ["stroller brake check","stroller harness check","stroller safety inspection","stroller brake not holding"],
    zh: ["推车刹车检查","推车安全带检查","推车安全检查","推车刹车停不住"],
  },
  "stroller-double-twins": {
    en: ["double stroller twins","side by side stroller","tandem stroller","stroller for two kids"],
    zh: ["双胞胎推车","并排推车","前后推车","双人婴儿车"],
  },
  "stroller-for-tall-parents-and-children": {
    en: ["stroller for tall parents","adjustable handle stroller","tall toddler stroller","stroller seat back height"],
    zh: ["高个子家长推车","可调扶手推车","高个子幼儿推车","推车座背高度"],
  },
  "stroller-how-to-clean": {
    en: ["clean stroller","wash stroller fabric","stroller maintenance","how to clean baby stroller"],
    zh: ["清洗推车","洗婴儿车布料","推车保养","婴儿车怎么洗"],
  },
  "stroller-jogging-guide": {
    en: ["jogging stroller","running stroller","best jogging stroller","jogging stroller safety"],
    zh: ["慢跑推车","跑步推车","运动推车","婴儿推车安全"],
  },
  "stroller-newborn-picks": {
    en: ["newborn stroller","stroller for newborn","flat recline stroller","best stroller for infant"],
    zh: ["新生儿推车","婴儿推车","可平躺推车","婴儿车选购"],
  },
  "stroller-price-tiers-what-you-pay-for": {
    en: ["stroller price tiers","stroller budget guide","what does a stroller price include","cheap vs expensive stroller"],
    zh: ["推车价格分档","婴儿推车预算","推车价格构成","便宜与昂贵推车区别"],
  },
  "stroller-safety-tips": {
    en: ["stroller safety","stroller tips","stroller recall","stroller tip over"],
    zh: ["婴儿车安全","推车使用技巧","推车召回","推车后翻"],
  },
  "stroller-storage-and-off-season-care": {
    en: ["stroller storage","storing stroller long term","stroller off season care","stroller flat spot tyre"],
    zh: ["推车存放","推车长期存放","推车换季养护","推车轮胎平点"],
  },
  "stroller-tip-over-and-loading": {
    en: ["stroller tip over","stroller stability","stroller basket weight","stroller handle bag safety"],
    zh: ["推车倾翻","推车稳定性","推车篮筐承重","推车扶手挂包"],
  },
  "stroller-travel-airplane": {
    en: ["travel stroller airplane","foldable stroller for travel","gate check stroller","lightweight travel stroller"],
    zh: ["旅行婴儿车","可登机推车","轻便旅行推车","婴儿车登机"],
  },
  "stroller-travel-system": {
    en: ["travel system stroller","stroller car seat combo","travel system vs separate","infant car seat stroller"],
    zh: ["遛娃组合","推车安全座椅","组合 vs 分开","婴儿安全座椅推车"],
  },
  "stroller-umbrella-vs-full": {
    en: ["umbrella stroller vs full size","lightweight stroller","full size stroller","compact stroller"],
    zh: ["伞车","全尺寸推车","轻便推车","婴儿车怎么选"],
  },
  "stroller-under-200": {
    en: ["stroller under 200","cheap stroller","affordable stroller","budget baby stroller"],
    zh: ["200美元推车","便宜推车","平价婴儿车","预算推车"],
  },
  "stroller-what-cheap-models-skip": {
    en: ["what cheap strollers skip","budget stroller tradeoffs","stroller cost cutting","inexpensive stroller safety"],
    zh: ["低价推车省略","推车成本取舍","便宜推车安全","推车减配"],
  },
  "stroller-wheel-and-brake-care": {
    en: ["stroller wheel care","stroller brake maintenance","stroller wheel bearing","stroller maintenance schedule"],
    zh: ["推车轮子养护","推车刹车保养","推车轴承","推车保养周期"],
  },
  "where-to-ride-balance-bike": {
    en: ["where to ride balance bike","balance bike terrain","balance bike tires pavement grass"],
    zh: ["平衡车在哪里骑","平衡车地形","平衡车轮胎"],
  },
};
