import {
  DEFAULT_REFERENCE_CLUSTER,
  clusterGroupOfHref,
  type ClusterGroup,
  type ReferenceClusterCard,
} from "./referenceCluster";

/**
 * Category-hub editorial content (single source, P1 SEO round).
 *
 * Used by BOTH:
 *  - scripts/prerender-pages.ts  (static hub HTML)
 *  - src/App.tsx                 (hydrated hub route parity)
 *
 * Every hub page (7 kebab-case directories) renders this intro + FAQ so the
 * hydrated DOM matches what the crawler first saw, and no hub ships thin.
 * Copy is category-level buying guidance — no invented test data, no brand
 * claims we cannot back from published data.
 */

export interface HubFaq {
  q: string;
  a: string;
}

/** A titled prose block inside a hub's buying guide. */
export interface HubSection {
  heading: string;
  paragraphs: string[];
}

export interface HubContent {
  intro: string[];
  faqs: HubFaq[];
  /**
   * Optional titled prose sections (S8 migration). A retired pillar's buying
   * guidance is moved here rather than deleted with its URL, so the hub that
   * inherits the 301 also inherits the content that justified the query.
   */
  sections?: HubSection[];
  /**
   * Simplified-Chinese copy. The SPA language toggle switches hub chrome to
   * Chinese on the same /products/<slug>/ route, so the editorial block below
   * the cards must switch with it — English prose under a Chinese heading was
   * the 2026-12-27 report. Same shape, same claims; the English fields above
   * stay the prerender/SEO source of truth.
   */
  zh?: HubContentLang;
}

/** Localized editorial payload: identical shape to the English fields. */
export interface HubContentLang {
  intro: string[];
  faqs: HubFaq[];
  sections?: HubSection[];
}

export const CATEGORY_HUB_CONTENT: Record<string, HubContent> = {
  strollers: {
    intro: [
      "A stroller is the piece of kid mobility gear you will touch every single day, so the differences that matter are the unglamorous ones: how it folds one-handed with a child on your hip, whether the handlebar height survives two caregivers of different heights, and how the suspension soaks up cracked sidewalks instead of shaking the nap out of a sleeping toddler. Our checklist scores every model below on those daily-use dimensions first, with styling and brand story deliberately last.",
      "The right category depends on your routine. Jogging strollers earn their larger footprint with three-wheel stability and real tire suspension for park and trail pace; travel strollers win on cabin gates and trunk space when the frame folds under umbrella size; double configurations trade width or length for keeping twins or siblings in one push. Weight limits, fold dimensions, and brake style are listed on every card so you can filter by the constraints that actually bind your day.",
    ],
    sections: [
      {
        heading: "The brands in this group, by what they actually stock",
        paragraphs: [
          "Seven brand names cover most of the 68 strollers on this page, and they are not interchangeable — each brand's range leans toward a different way of pushing. Baby Trend has the deepest bench (15 of the 68, the most of any brand), and it leans hard into jogging: 7 of its models are typed Jogging Stroller in the published specs, including the Expedition line our four-model jogging comparison covers, at prices from roughly $97 to $328. Graco (10 listed, $144 to $750) takes the opposite bet: its strength is modular travel systems — car-seat-compatible frames and the Ready2Grow double line — rather than pure running strollers.",
          "Chicco (4 listed, $110 to $360) plays the same travel-system game one tier up in price, while Evenflo (5 listed, $150 to $297) concentrates on converting and rotating frames such as the Revolve360 line. Delta Children and Jeep are one story, not two: the Jeep-branded strollers here (the Classic and Cross-Country jogging frames) are built by Delta Children under license, so \"Jeep\" and \"Delta\" products share a manufacturer across a combined $80 to $250 price band. At the budget end, Dream On Me stocks 6 models between $34 and $126, mostly umbrella and lightweight-travel formats — a fit for short trips and backup duty rather than all-terrain miles. Every claim above is a count or a price band read off the published specs on the model cards below; nothing here is a lab verdict.",
        ],
      },
    ],
    faqs: [
      {
        q: "Jogging, travel, or full-size stroller — which should I buy first?",
        a: "Buy for the route you push most. If your week is sidewalks, transit, and car trunks, start with a compact travel or full-size model; add a jogging stroller only when you actually run or walk rough terrain with it. One well-matched stroller beats two compromises.",
      },
      {
        q: "How much should a daily-use stroller weigh?",
        a: "Most caregivers are comfortable lifting 15-20 lb into a trunk. Below ~13 lb you are in travel-stroller territory with lighter frames and smaller wheels; above ~25 lb you are buying suspension and seat comfort at the cost of every staircase between you and the door.",
      },
      {
        q: "When does a stroller need a newborn-compatible recline?",
        a: "If you will push a baby under roughly six months, the seat needs a near-flat recline or a car-seat adapter, because young infants do not have the trunk control to sit upright over bumps. Models without a flat recline list a minimum age — check it before, not after, checkout.",
      },
    ],
    zh: {
      intro: [
        "婴儿推车是儿童出行装备里你每天都会碰到的那一件，真正拉开差距的往往是那些不显眼的细节：一手抱娃时另一只手能不能把它折起来、推把高度能不能同时迁就身高不同的两位照护者，以及悬挂能不能吸收开裂人行道的震动，而不是把睡着的幼儿颠醒。下面每一款都先按这些日常使用维度打分，外观和品牌故事刻意排在最后。",
        "选对细分类型要看你的日常路线。慢跑推车用更大的占地换来三轮稳定性和真正的轮胎悬挂，适合公园与步道配速；旅行推车的优势在登机口和后备厢空间，车架能折到雨伞大小；双人配置则用宽度或长度换取一次推两个（双胞胎或兄弟姐妹）。每张卡片都列出承重上限、折叠尺寸和刹车形式，方便你按真正约束你一天的硬条件来筛。",
      ],
      sections: [
        {
          heading: "这一类的品牌，按它们实际在售的货来分",
          paragraphs: [
            "这个页面的 68 款推车主要由 7 个品牌覆盖，它们并不可以互换——每个品牌的产品线偏向不同的推行方式。Baby Trend 铺得最宽（68 款里占 15 款，是各品牌中最多的），而且明显偏向慢跑：已公布规格中有 7 款类型为慢跑推车，包括我们四款慢跑推车对比里覆盖的 Expedition 系列，价格约从 $97 到 $328。Graco（在列 10 款，$144 到 $750）走的是相反路线：它的强项是模块化旅行系统——可接安全座椅的车架和 Ready2Grow 双人系列——而不是纯慢跑推车。",
            "Chicco（在列 4 款，$110 到 $360）在价格高一级的位置做同样的旅行系统；Evenflo（在列 5 款，$150 到 $297）则集中在可转换和可旋转车架上，比如 Revolve360 系列。Delta Children 和 Jeep 其实是一个故事而不是两个：这里的 Jeep 品牌推车（Classic 和 Cross-Country 慢跑车架）由 Delta Children 授权生产，所以 \"Jeep\" 和 \"Delta\" 产品共享同一个制造商，合并价格带为 $80 到 $250。在预算端，Dream On Me 有 6 款，价格 $34 到 $126，以伞车和轻便旅行款为主——适合短途出行和备用，而不是全地形长途。以上每一条都是下面型号卡片已公布规格里读出的数量或价格带；这里没有任何实验室结论。",
          ],
        },
      ],
      faqs: [
        {
          q: "慢跑、旅行还是全尺寸推车——先买哪种？",
          a: "按你推得最多的路线来买。如果你的一周是人行道、公共交通和后备厢，先买一台紧凑的旅行款或全尺寸款；只有当你真的会推着它跑或走烂路时，再加一台慢跑推车。一台合用的推车胜过两台的将就。",
        },
        {
          q: "日常用的推车多重比较合适？",
          a: "大多数照护者能接受把 15–20 lb 搬进后备厢。低于约 13 lb 属于旅行推车范畴，车架更轻、轮子更小；高于约 25 lb 你买到的是悬挂和座椅舒适，代价是从你家门到楼梯的每一次搬运。",
        },
        {
          q: "推车什么时候需要适配新生儿的躺平靠背？",
          a: "如果你要推不到约六个月大的宝宝，座椅需要接近平躺的靠背或安全座椅转接，因为小婴儿还控制不了躯干，路面一颠就坐不稳。没有平躺功能的型号会标出最低年龄——买之前就核对，而不是结账后才发现。",
        },
      ],
    },
  },
  "balance-bikes": {
    intro: [
      "A balance bike teaches the skill that actually matters — balancing — by removing the part that slows learning down: pedals. Kids scoot, glide, and catch themselves with their own feet, so the bike's job is to disappear underneath them. That is why our checklist weighs seat height range, bike weight, and steering geometry far above accessory lists: a child who can plant both feet flat and lift the bike alone learns in weeks what training wheels often drag out over a season.",
      "Fit beats features at this age. Measure your child's inseam and match it against the minimum seat height on each card; a 12-inch wheel bike with a low seat suits most 2-year-olds, while longer legs need an adjustable post that keeps up. Weight is the other silent deal-breaker — a bike near a third of the child's body weight gets abandoned in the grass, while a sub-7 lb frame gets ridden daily.",
    ],
    faqs: [
      {
        q: "What age should a child start on a balance bike?",
        a: "Most children are ready between 18 months and 2 years, once they walk steadily. The reliable signal is inseam, not birthday: if your child can stand flat-footed over the lowest seat setting, they can ride. Starting earlier with a light, low-seat model is easier than unlearning training wheels later.",
      },
      {
        q: "Do balance bikes need brakes?",
        a: "At gliding speeds on flat ground, a child's shoes are the most effective brake they have, and most 12-inch models skip hand brakes for good reason. If you choose a model with a rear brake for hills or faster riders, make sure the lever is small enough for a toddler's hand to actually reach and pull.",
      },
      {
        q: "How does a balance bike transition to a pedal bike?",
        a: "Usually directly, and often by age 3-4 with no training wheels. A child who has mastered gliding already owns the balance skill; adding pedals is a small step. Many families fit pedals to the same frame or move up once the child outgrows the seat height range.",
      },
    ],
    zh: {
      intro: [
        "平衡车教的是真正重要的本事——保持平衡——方法是拿掉最拖慢学习的部件：脚踏。孩子用双脚蹬地、滑行，并用自己的脚把自己接住，所以车子的任务是从他们身下消失。这也是为什么我们的清单把座高范围、车重和转向几何放在远高于配件清单的位置：能把双脚平踩在地、能自己把车扶起来的孩子，几周就能学会很多辅助轮往往要拖上一整个赛季才学会的东西。",
        "这个年龄，合身胜过功能。量一下孩子的腿内长，对照每张卡片上的最低座高；带低座位的 12 寸轮平衡车适合大多数 2 岁孩子，腿更长的则需要一根跟得上的可调座管。重量是另一个不声不响的决定因素——接近孩子体重三分之一的平衡车会被丢在草地上，而 7 lb 以下的车架会被每天骑。",
      ],
      faqs: [
        {
          q: "孩子几岁可以开始骑平衡车？",
          a: "大多数孩子在 18 个月到 2 岁之间、能够稳稳走路后就准备好了。可靠的信号是腿内长，而不是生日：如果孩子能以双脚平踩的姿势跨在最低座位上方，就可以骑。用轻量、低座位的车早一点开始，比以后再纠正辅助轮习惯要容易。",
        },
        {
          q: "平衡车需要刹车吗？",
          a: "在平地滑行的速度下，孩子的鞋底就是最有效的刹车，大多数 12 寸车型不配手刹是有道理的。如果你为上下坡或骑得更快的孩子选了带后刹的型号，确认刹把小到学步期孩子的手能够到并捏得动。",
        },
        {
          q: "平衡车怎么过渡到脚踏自行车？",
          a: "通常是直接过渡，很多孩子 3–4 岁就无辅助轮地骑上脚踏车。已经掌握滑行的孩子本身就拥有了平衡能力，加上脚踏只是一小步。很多家庭把脚踏装在同一副车架上，或者等孩子超出座高范围后再换车。",
        },
      ],
    },
  },
  "kids-bikes": {
    intro: [
      "First pedal bikes fail for mechanical reasons long before kids lose interest: brakes a small hand cannot modulate, geometry that puts the rider over the bars, frames heavy enough to make every hill a defeat. Our scoring leans on the measurable side of those failures — brake setup (coaster, hand, or both where the frame carries two), wheel size, and total weight — because a bike that fits is the single strongest predictor a child rides often and safely.",
      "Age labels on kids bikes are notoriously loose, so size from rider height instead: the minimum height a listing states is the number that actually decides whether a child can reach the ground and the pedals. Wheel size tracks it closely here — 12-inch wheels sit at the low end of the range and 20- and 24-inch wheels at the school-age end — and every card below lists the wheel size, brake setup and weight the manufacturer publishes, plus training-wheel compatibility where the frame supports it.",
    ],
    faqs: [
      {
        q: "What size kids bike does my child need?",
        a: "Size by inseam and standover height, not age. Your child should straddle the top tube with feet flat and 1-2 inches of clearance, and reach the pedals with a slight knee bend. Wheel sizes (14, 16, 18, 20, 24 inch) are a rough proxy — the fit numbers on each card are the real test.",
      },
      {
        q: "Are training wheels a good idea?",
        a: "They solve stability but teach leaning the wrong way, which is why many riders who mastered a balance bike skip them entirely. If your child is moving straight from no-bike experience, short-term training wheels on a correctly sized bike are fine — plan to remove them within a season rather than letting them become permanent.",
      },
      {
        q: "Hand brakes or coaster brakes for a first pedal bike?",
        a: "Prefer a bike with both. Coaster (back-pedal) brakes work instinctively but cost the rider the ability to reposition pedals, while a properly reached hand brake builds the skill every later bike assumes. US safety rules cap the lever reach for young children — all specs on the card note which braking setup the frame carries.",
      },
    ],
    zh: {
      intro: [
        "第一辆脚踏自行车在败兴之前，往往先因为机械问题让人放弃：小手捏不动、控制不好的刹车，把孩子甩到车把上方的几何设计，重到让每个上坡都变成挫败的车架。我们的评分偏重这些故障里可量化的部分——刹车配置（抱刹、手刹，车架同时承载两者时记为两者）、轮径和整车重量——因为一辆合身的车，是孩子会经常且安全地骑车这一结果最强的预测因素。",
        "儿童自行车上的年龄标注出了名地宽松，所以请按身高而不是年龄来选：商品信息标注的最低身高，才是决定孩子能否脚够地、够到脚踏的那个数字。轮径在这里与之紧密对应——12 寸轮位于区间低端，20 寸和 24 寸轮位于学龄端——下面每张卡片都列出制造商公布的轮径、刹车配置和重量，以及车架支持的情况下是否兼容辅助轮。",
      ],
      faqs: [
        {
          q: "我家孩子需要多大尺寸的儿童自行车？",
          a: "按腿内长和跨立高度选，不要按年龄。孩子跨在车架上应双脚平踩、裆部与上管留 1–2 英寸间隙，并能在膝盖微屈的姿势下够到脚踏。轮径（14、16、18、20、24 寸）只是粗略参考——每张卡片上的合身数字才是真正的检验。",
        },
        {
          q: "辅助轮是个好主意吗？",
          a: "它们解决的是稳定问题，却教错了倾斜方式，所以很多先学会平衡车的孩子干脆跳过辅助轮。如果你的孩子是从零骑行经验直接开始，在尺寸合适的车上短暂使用辅助轮没问题——计划在一个赛季内拆掉，而不是让它们变成永久配置。",
        },
        {
          q: "第一辆脚踏车选手刹还是抱刹？",
          a: "优先选两者都有的车。抱刹（倒踩刹车）凭本能就会用，却让孩子失去了重新摆放脚踏位置的能力；而位置合适的刹把能练出之后每一辆自行车都默认你会的手刹技能。美国安全规则对低龄儿童限制刹把的够距——卡片上的规格都注明了车架采用哪种刹车配置。",
        },
      ],
      sections: [
        {
          heading: "按轮径与跨立高度选尺寸",
          paragraphs: [
            "轮径随孩子成长逐步加大（大致 12、14、16、20 寸及以上）。真正的检验是跨立高度：孩子跨在车架上双脚平踩，且能离开上管。只按年龄选的车，往往谁都不合身。",
          ],
        },
        {
          heading: "小手够得到的刹车",
          paragraphs: [
            "小手能捏动的儿童尺寸刹把，胜过他们够不到的大人刹车。抱刹简单，但在平衡车之后会教出错误的刹车反射；很多父母更愿意选两个手刹，让孩子能边骑边学。要检查刹把的够距，而不只是有没有刹车。",
          ],
        },
        {
          heading: "重量，以及变速何时登场",
          paragraphs: [
            "更轻的车更容易平衡、抬起，摔车后也更容易扶正。变速器在上坡时有用，但增加重量和复杂度；大多数第一辆脚踏车都不带变速。辅助轮是备选方案而不是必经步骤——有过平衡车基础的孩子往往根本用不上。",
          ],
        },
      ],
    },
    // S8 migration (2026-11-13): the three buying sections that used to live on
    // the retired /kids-bike/ pillar. They were the only place on the site that
    // explained standover, lever reach and the gear/stabiliser decision in one
    // narrative, so the guidance moves here with the 301 instead of vanishing.
    // Copy is the original pillar prose, lightly re-based from "below are the
    // three things" to the hub's own voice.
    sections: [
      {
        heading: "Size by wheel and standover",
        paragraphs: [
          "Wheel sizes step up as the child grows (roughly 12, 14, 16, 20 inches and beyond). The real test is standover: the child should straddle the frame with feet flat and clear the top tube. A bike sized by age alone often fits no one well.",
        ],
      },
      {
        heading: "Brakes a small hand can reach",
        paragraphs: [
          "Child-sized levers that a small hand can pull beat a strong adult brake they cannot reach. Coaster brakes are simple but teach the wrong reflex after a balance bike; many parents prefer two hand brakes they can learn on. Check the lever reach, not just the presence of a brake.",
        ],
      },
      {
        heading: "Weight and when gears arrive",
        paragraphs: [
          "A lighter bike is easier to balance, lift, and right after a fall. Gears help on hills but add weight and complexity; most first pedal bikes skip them. Stabilisers are a fallback, not a step — a balance-bike background often makes them unnecessary.",
        ],
      },
    ],
  },
  "kids-scooters": {
    intro: [
      "Scooters are the easiest win in kid mobility: near-zero learning curve, light enough to carry when enthusiasm runs out, and small enough to live by the front door. The trade-offs hide in the details — deck height (lower is steadier for beginners), wheel size and material (bigger polyurethane wheels swallow sidewalk cracks that stop small plastic ones dead), and whether the frame folds small enough to be carried once enthusiasm does run out.",
      "Choose the format by rider age and route. Three-wheel kick scooters with lean-to-steer front ends suit ages 2-5 and hallway storage; two-wheel folding kick scooters take over from roughly age 6 and survive school-run duty for years. Every scooter published here is a kick scooter — we do not publish powered models, so the specs below cover deck, wheel, fold and rider-age fit rather than motor output.",
    ],
    faqs: [
      {
        q: "Three-wheel or two-wheel scooter for a beginner?",
        a: "Under age 5, start three-wheel: the wide front axle and lean-to-steer geometry let a small child balance at walking speed without thinking about it. Move to two wheels when they outgrow the deck weight limit — usually the same year their coordination makes the switch boring rather than scary.",
      },
      {
        q: "Do you cover electric scooters for kids?",
        a: "Not on this page. Every scooter published here is a kick scooter, so the comparison stays on things we can verify from the listing — deck height, wheel size and material, fold, and the rider age the manufacturer states. If you are weighing a powered model instead, take the minimum age, top speed and brake type from the manufacturer directly rather than from a review, and treat helmet rules as non-negotiable from the first ride.",
      },
      {
        q: "What scooter wheel size rolls best on rough sidewalks?",
        a: "Bigger and polyurethane. Wheels around 120 mm or larger glide over expansion joints and brick edges that stop 80 mm plastic wheels, and quality PU compound dampens the buzz instead of passing it to small wrists. If your routes are rough, wheel size is the spec to spend on.",
      },
    ],
    zh: {
      intro: [
        "滑板车是儿童出行里最容易上手的一项：几乎没有学习门槛、轻到热情消退时能拎着走、小到能放在家门口。取舍藏在细节里——踏板高度（更低对初学者更稳）、轮径和材质（更大的聚氨酯轮能吞下卡住小塑料轮的人行道裂缝），以及车身能不能折得足够小，好在热情用完时拎着走。",
        "按骑行年龄和路线选形态。带倾斜转向前桥的三轮滑板车适合 2–5 岁和门厅收纳；两轮折叠滑板车大约从 6 岁起接手，能撑过好几年上学路上的通勤。这里上架的每一款都是脚蹬滑板车——我们不发布电动款，所以下面的规格覆盖踏板、轮子、折叠和适用年龄，而不是电机输出。",
      ],
      faqs: [
        {
          q: "初学者选三轮还是两轮滑板车？",
          a: "5 岁以下先选三轮：宽前轴和倾斜转向的几何设计，让孩子在步行速度下不用刻意平衡。什么时候换两轮，就看孩子超出踏板的承重上限——通常也是在同一年，他们的协调性让这个转换变得无聊而不是可怕。",
        },
        {
          q: "你们有儿童电动滑板车吗？",
          a: "本页没有。这里上架的每一款都是脚蹬滑板车，所以对比只停留在我们能在商品信息里核实的东西——踏板高度、轮径和材质、折叠方式，以及制造商标注的骑行年龄。如果你在考虑电动款，请直接从制造商处获取最低年龄、最高速度和刹车类型，而不是从评测里找，并且从第一次骑行起就把头盔规则当作不可商量的事。",
        },
        {
          q: "多长的轮径在粗糙人行道上最顺？",
          a: "越大、越偏聚氨酯越好。120 mm 左右及以上的轮子能碾过让 80 mm 塑料轮停住的伸缩缝和砖边，好的 PU 材质还能吸收震动而不是把它传给小手腕。如果你的路线比较粗糙，轮径就是值得花钱的规格。",
        },
      ],
    },
  },
  "electric-cars": {
    intro: [
      "Kids electric ride-ons are the heaviest purchase in this category and the one with the most safety-critical engineering hidden under the body shell. Our checklist scores what matters and is easy to get wrong: battery and charger certification (look for UL-listed charging electronics, not just a CE mark on the sticker), remote-control override for parents, seatbelts that actually latch, and realistic runtime — because a 12V car that dies after 20 minutes is a toy that gets wheeled to the garage by week two.",
      "Voltage maps to age and terrain. 6V suits smooth indoor floors and the youngest drivers; 12V handles grass, gentle slopes, and most 3-5 year olds; 24V machines are for older kids on larger yards and carry speeds that deserve the same helmet discipline as a bicycle. Every card lists the drivetrain voltage, tested runtime factors, weight limit, and whether the model offers the two-speed and remote lockout features that make the first month of driving manageable for parents.",
    ],
    faqs: [
      {
        q: "12V or 24V — which ride-on car do I need?",
        a: "For ages 2-5 on pavement and level lawn, 12V is the sweet spot: enough torque for grass and gentle slopes without speeds that outrun a preschooler's judgment. Step up to 24V only for older children, bigger yards, or hilly terrain — and expect the extra speed to demand closer supervision.",
      },
      {
        q: "How long does a kids electric car run per charge?",
        a: "Realistic runtime at typical usage is 40-90 minutes depending on voltage, rider weight, and how much of the session is full-throttle on grass. Treat manufacturer maximums as manufacturer best-case; the runtime notes on each card reflect the factors that actually drain the pack.",
      },
      {
        q: "What safety features matter most on a ride-on car?",
        a: "In order: a parental remote with override (so you can stop the car regardless of what the steering wheel is doing), a working seatbelt, certified charging electronics, and a seatbelt-lockable two-speed setting for beginners. Style and sound effects are what kids notice; these four are what keep the first year uneventful.",
      },
    ],
    zh: {
      intro: [
        "儿童电动车是这个品类里单价最重的一笔，也是外壳下藏着最多安全关键工程的一类。我们的清单给重要的、又容易被搞错的地方打分：电池和充电器的认证（看充电电子件是否通过 UL 认证，而不只是贴纸上的 CE 标志）、家长可用的遥控接管、真的能扣上的安全带，以及真实的续航——因为一辆 12V 的车如果 20 分钟就没电，到第二周就会被推到车库角落。",
        "电压对应年龄和地形。6V 适合室内平整地板和最小的驾驶者；12V 应付草地、缓坡和大多数 3–5 岁孩子；24V 机型面向更大的孩子、更大的院子，车速需要和自行车一样重视头盔。每张卡片都列出驱动电压、影响续航的因素、承重上限，以及是否具备让头一个月更好管的两档速度和遥控锁功能。",
      ],
      faqs: [
        {
          q: "12V 还是 24V——我该选哪种童车？",
          a: "对 2–5 岁、在铺装路和缓草地上玩的孩子，12V 是甜蜜点：有足够的扭矩上草地和缓坡，又不会快到超出学龄前孩子的判断力。只有更大的孩子、更大的院子或坡地才升到 24V——同时要预期更高的速度需要更近距离的看护。",
        },
        {
          q: "儿童电动车充一次电能跑多久？",
          a: "按典型用法，实际续航是 40–90 分钟，取决于电压、乘坐体重，以及一次玩下来有多少时间是在草地上全油门。把制造商标注的最大值当作厂商最好情况；每张卡片上的续航说明反映的是真正耗电的那些因素。",
        },
        {
          q: "童车最该看哪些安全配置？",
          a: "按优先级：带接管的家长遥控（不管方向盘怎么打你都能让车停下）、能扣好的安全带、通过认证的充电电子件，以及供初学者使用的可锁两档速度。外观和音效是孩子注意到的；这四样才是让第一年平安无事的东西。",
        },
      ],
    },
  },
  "safety-seats": {
    intro: [
      "A car seat is the one product in this entire store where the purchase decision is genuinely safety-critical every single ride, which is why our scoring here is the strictest: crash-test performance records, side-impact protection structure, harness systems that adjust without re-threading, and installation hardware that survives real-world use — because a correctly chosen seat installed loosely protects far less than its test score implies.",
      "Fit runs the decision, in two directions at once. The seat must match the child today (height and weight limits define how long it lasts) and the vehicle it rides in (belt geometry, ISOFIX/LATCH anchor spacing, and the seat's footprint versus your back seat). Convertible seats span rear-facing toddlerhood into forward-facing preschool years; boosters finish the job by positioning the adult belt across strong hip and shoulder bones. The card specs split those limits out explicitly so you can buy for the years you actually need.",
    ],
    faqs: [
      {
        q: "How long should my child ride rear-facing?",
        a: "As long as the seat's rear-facing height and weight limits allow — most modern convertibles accommodate children well past age 2, and riding rear-facing keeps the crash loads on the shell instead of a young child's neck. Switch to forward-facing when your child's head or weight approaches the listed rear-facing maximum, not before.",
      },
      {
        q: "What is the difference between a convertible seat and a booster?",
        a: "A convertible seat has its own five-point harness and works rear- then forward-facing for toddlers and preschoolers. A booster has no harness — it lifts and guides the vehicle's adult belt to fit a bigger child's body. Children move to a booster only after outgrowing the harness seat's forward-facing limits, and stay in some form of booster until the adult belt alone fits correctly, typically around 4'9\" tall.",
      },
      {
        q: "ISOFIX/LATCH or seat-belt installation — which is safer?",
        a: "Installed correctly, both perform the same; installed incorrectly — which is common — the anchor systems differ. ISOFIX/LATCH connectors reduce the most common mistakes on seats that stay put, while belt installs win for tight three-across fits and older vehicles. Whichever you choose, pull the slack out until the seat moves less than an inch at the belt path, and re-check after every cleaning or seat swap.",
      },
    ],
    zh: {
      intro: [
        "安全座椅是整个店里真正每一次乘坐都关乎安全的产品，所以这里的评分最严格：碰撞测试表现记录、侧面防护结构、不必重新穿带就能调节的约束系统，以及经得起日常使用的安装硬件——因为选对了却装得松的安全座椅，起到的保护远低于它的测试分数。",
        "合身程度同时从两个方向决定选择。座椅必须匹配今天的孩子（身高和体重上限决定它可用多久），也匹配它所在的车（安全带几何、ISOFIX/LATCH 锚点间距，以及座椅尺寸与你的后排是否相称）。可转换座椅从后向的幼儿期一路跨到前向的学龄前；增高座则通过把成人安全带定位在结实的髋骨和肩部来收尾。卡片规格把这些上限单独列出，方便你为实际需要的年限购买。",
      ],
      faqs: [
        {
          q: "孩子应该后向乘坐到什么时候？",
          a: "在座椅的后向身高和体重上限允许范围内越久越好——大多数现代可转换座椅能容纳远超 2 岁的孩子后向乘坐，后向时碰撞载荷由外壳承受，而不是落在幼儿脆弱的颈部。当孩子的头部或体重接近标注的后向上限时再转前向，不要提前。",
        },
        {
          q: "可转换座椅和增高座有什么区别？",
          a: "可转换座椅自带五点式安全带，可在幼儿和学龄前阶段先后用于后向和前向。增高座没有安全带——它抬高孩子并引导车上成人的三点式安全带贴合更大孩子的身体。孩子只有在超出安全带座椅的前向上限后才换增高座，并且要一直用某种增高座，直到成人安全带单独就能正确贴合，通常是身高约 4'9\" 时。",
        },
        {
          q: "ISOFIX/LATCH 还是安全带安装——哪个更安全？",
          a: "正确安装的情况下，两者表现相同；安装错误——这很常见——时，不同锚固系统的差别就出现了。对于固定不换位置的座椅，ISOFIX/LATCH 连接件能减少最常见的错误；而安全带安装在三并排的紧凑布局和老车上更有优势。无论选哪种，都要把松弛量拉掉，直到在安全带路径处座椅移动小于一英寸，并在每次清洁或换位置后重新检查。",
        },
      ],
    },
  },
  "kids-tricycles": {
    intro: [
      "This directory gathers the in-between machines of early riding: tricycles that teach pedaling before balance, push-handle converts that let parents steer the toddler years, and 4-in-1 trikes that stretch one purchase across several stages. What they share is a stability-first geometry — three or four contact points instead of two — which is why they are usually the first independent ride a child masters, often before age two.",
      "Because the formats vary so much, our cards emphasize the conversion path and the exit age: how many stages a 4-in-1 trike actually converts through, the push-handle's height range for the adult doing the steering, the stated rider weight and wheel size that decide how long the trike fits, and the footprint that decides whether it fits a balcony or a trunk. The goal is buying once: a machine that starts as a parent-pushed stroller substitute and ends as the child's own pedals, instead of three purchases chasing the same two years.",
    ],
    faqs: [
      {
        q: "Tricycle or balance bike first?",
        a: "They train different skills, so order matters less than sequencing both before a pedal bike. Trikes teach the pedaling motion and steering from about age 2; balance bikes teach coasting balance. Many families run both in the same season — pedals at the playground, glider on the sidewalk — and the two skills combine naturally on the first pedal bike.",
      },
      {
        q: "Are push-handle trikes worth it over a plain tricycle?",
        a: "If the trike will double as your stroller for park loops, yes: the parent handle with steering override turns the same purchase into eighteen months of daily use, then removes for the child's independent stage. For a child who already pedals confidently, the plain trike is cheaper and lighter — the handle would just be dead weight by the second summer.",
      },
      {
        q: "What weight limit and age range should I check on a tricycle?",
        a: "Read the stated rider weight limit, not the headline age range: most toddler trikes are rated around 40-50 lb (roughly 18-25 kg), and a trike outgrown by weight will buckle at the rear axle before the child looks too tall for it. Then check seat-to-pedal reach and wheel size (10-12 inch wheels are the common toddler size) so the child can actually turn the cranks, and confirm the push-handle height adjusts for the adult who steers. A 4-in-1 that converts to a balance bike or a two-wheel pedal stage stretches the same purchase across more years.",
      },
    ],
    zh: {
      intro: [
        "这个目录汇集的是早期骑行的过渡机器：在平衡之前先教踩踏的三轮车、让父母在幼儿期掌握方向的可推把手转换款，以及把同一次购买拉长到多个阶段的 4 合 1 三轮车。它们的共同点是稳定优先的几何——三个或四个接触点而不是两个——这也是为什么它们通常是孩子最早独立掌握的座驾，往往在两岁之前。",
        "因为形态差异很大，我们的卡片强调转换路径和退出年龄：一辆 4 合 1 三轮车实际能转换几个阶段、负责推行的成人所用推把的高度范围、决定它能用多久的标称承重与车轮尺寸，以及决定它能否放进阳台或后备厢的占地。目标是只买一次：一台从父母推行的推车替代品开始，最后变成孩子自己踩踏的机器，而不是在同样的两年里追着买三件。",
      ],
      faqs: [
        {
          q: "先三轮车还是先平衡车？",
          a: "它们练的是不同技能，所以先后顺序不如在脚踏车之前两样都经历来得重要。三轮车大约从 2 岁起教踩踏动作和转向；平衡车教滑行时的平衡。很多家庭在同一季里两样都用——游乐场踩三轮，人行道滑平衡车——两种技能会在第一辆脚踏车上自然合流。",
        },
        {
          q: "带推把的三轮车比普通三轮车更值吗？",
          a: "如果这辆三轮车还要兼任你去公园遛弯的推车，那就值：带转向接管的家长推把让同一次购买变成十八个月的日常使用，然后等孩子能独立时再拆掉。如果孩子已经能自信地踩踏，普通三轮车更便宜也更轻——推把到第二个夏天就只是多余的重量。",
        },
        {
          q: "三轮车该看多大的承重上限和适用年龄？",
          a: "看标称的骑乘承重，而不是醒目的年龄范围：多数幼儿三轮车标称约 40–50 lb（约 18–25 kg），而一辆按承重已经超限的三轮车，在后轴出问题的时候孩子看上去还没“太高”。再看座垫到脚踏的距离与车轮尺寸（10–12 英寸是常见的幼儿尺寸），确认孩子真的踩得动曲柄，并确认推把高度能为负责转向的成人调节。如果一辆 4 合 1 能转换成平衡车或两轮脚踏阶段，同一次购买就能跨过更多年头。",
        },
      ],
    },
  },
  "kids-wagons": {
    intro: [
      "Wagons split into two very different purchases. A stroll-and-pull wagon is a stroller substitute — a seat, a harness and a parent handle, often with a fold and a 30 lb-plus frame — while a small toy wagon is a 3-5 lb pull-along for the yard and the sidewalk. This directory currently lists both: a 31.3 lb Stroll 'N Wagon at $229.99 at one end, and 3.3-4.5 lb Radio Flyer and Green Toys wagons between roughly $28 and $30 at the other. Decide which one your week needs before comparing scores.",
      "Our scoring here reads the published specification sheet: stated load limit, handle type (fixed, folding, or locking), seat and harness for the stroller-style models, and the folded footprint that decides whether it fits a car trunk or a hallway closet. Kids' wagons are rarely safety-certified as child restraints, so on any moving model check the listed weight capacity against your heaviest realistic outing — child, snacks, water and a second rider — rather than the headline age range.",
    ],
    faqs: [
      {
        q: "What is the difference between a stroll-and-pull wagon and a toy wagon?",
        a: "A stroll-and-pull wagon carries seated children behind a parent handle and folds like a stroller; a toy wagon is a small open bed a child pulls or pushes with a short handle. If you need a stroller replacement for daily walks, you want the first; if you want a yard and sidewalk toy for a toddler, a 3-5 lb toy wagon costs a fraction of the price and is far easier to carry.",
      },
      {
        q: "What load limit should I look for in a kids wagon?",
        a: "Rate it by total load, not just the child: wagons fill up fast with bags, water bottles and a second sibling. Check the listed capacity against your heaviest realistic outing, and remember that capacity is stated per model — a full-size stroll-and-pull wagon and a toy wagon are not comparable numbers.",
      },
      {
        q: "Do kids wagons need brakes or harnesses?",
        a: "Toy wagons generally have neither — they are pulled at walking pace on level ground. Stroll-and-pull wagons should list a seat harness and a parent brake or wrist strap on the handle, because a loaded wagon on a slope is hard to hold back. If those fields are missing from a listing, treat it as a warning sign rather than a gap to fill in later.",
      },
    ],
    zh: {
      intro: [
        "拖车其实是两种完全不同的购买。可躺可拉的推车式拖车是推车的替代品——有座椅、安全带和家长推把，通常还能折叠，车架往往超过 30 lb；而小玩具拖车是 3–5 lb 的拉行小车，用在院子和人行道上。这个目录目前两种都有：一端是 $229.99、31.3 lb 的 Stroll 'N Wagon，另一端是 $28 到 $30 左右、3.3–4.5 lb 的 Radio Flyer 和 Green Toys 拖车。对比得分之前，先想清楚你一周的出行更需要哪一种。",
        "这里的评分读的是已公布的规格表：标称承重上限、把手类型（固定、可折叠或可锁定）、推车式车型的座椅与安全带，以及决定它能否放进后备厢或门厅柜子的折叠尺寸。儿童拖车很少按儿童约束装置做安全认证，所以任何可移动的车型都要把标称承重和你最重的一次实际出行对照——孩子、零食、水再加第二个乘坐的孩子——而不是只看醒目的年龄范围。",
      ],
      faqs: [
        {
          q: "推车式拖车和玩具拖车有什么区别？",
          a: "推车式拖车让孩子坐在车里、由家长在后推把推行，能像推车一样折叠；玩具拖车是一个小车斗，孩子用短把手自己拉或推。如果你需要的是日常散步时替代推车，选前者；如果是给幼儿在院子或人行道上玩的玩具，3–5 lb 的玩具拖车价格只是零头，拎起来也轻得多。",
        },
        {
          q: "儿童拖车该看多大的承重上限？",
          a: "按总载重来定，而不只是孩子：拖车很快会被包、水壶和第二个孩子塞满。把标称承重和你最重的一次实际出行对照，并记住承重是按车型标注的——全尺寸推车式拖车和玩具拖车的数字不能直接比较。",
        },
        {
          q: "儿童拖车需要刹车或安全带吗？",
          a: "玩具拖车通常两样都没有——它们只是在平地上以步行速度被拉着走。推车式拖车则应标注座椅安全带以及推把上的家长刹车或腕带，因为满载的拖车在坡上很难拉住。如果商品页缺少这些字段，把它当作警示信号，而不是以后再补的空白。",
        },
      ],
    },
  },
  "kids-playards": {
    intro: [
      "A playard is a portable enclosed space for a baby who cannot yet walk — a safe pen for a few minutes while you cook, answer the door, or pack the car. The models in this directory are nursery centres and lightweight travel playards: a bassinet insert, a full mesh side wall, and a fold that fits a carry bag. Because a playard is only as good as its mattress and mesh, our cards concentrate on those two plus the stated weight and height limits and the folded size.",
      "Buy for the job you have. A nursery centre with a bassinet and changing table earns its footprint in the first six months at home; a 15 lb travel playard is the one that goes to grandparents and hotels. Whatever the format, check the listing: a firm, snug mattress that leaves no gap at the sides, mesh that a hand cannot pass through, and a floor and top rail that lock open before a child goes in.",
    ],
    faqs: [
      {
        q: "When can a baby sleep in a playard?",
        a: "Only when the model lists a bassinet or sleep-approved insert for that age and the baby is within the stated weight and height limits. Not every playard is rated for overnight sleep; if the listing does not state a sleep rating with limits, treat it as a supervised play space rather than a bed.",
      },
      {
        q: "Do I need a bassinet insert in a playard?",
        a: "For a newborn, yes — a bassinet insert raises the sleeping surface to a reachable height and keeps the baby off the lower floor. Most models list a bassinet weight limit of around 15 lb, after which the insert comes out and the child uses the main floor. If you want the playard to cover the first year, look for a model whose insert is included rather than sold separately.",
      },
      {
        q: "What should I check before buying a travel playard?",
        a: "Three fields on the listing: the folded size and weight (carry-bag models usually run 15-20 lb), the weight and height limits for the floor level, and whether a mattress and carry bag are included. On arrival, set it up once before the trip: the top rails should lock open and the mattress should sit flat with no more than a finger-width gap at the edges.",
      },
    ],
    zh: {
      intro: [
        "游戏床是给还不会走路的宝宝准备的便携围合空间——你做饭、开门或往车上装行李时，能把他安顿几分钟的安全小天地。这个目录里的型号是婴儿床中心和轻便旅行游戏床：带摇篮内垫、四面全网纱侧墙，折叠后能收进收纳袋。游戏床好不好，几乎全看床垫和网纱，所以我们的卡片集中在这两样，再加上标称的承重与身高上限和折叠后的尺寸。",
        "按你实际要干的活来买。带摇篮和换尿布台的婴儿床中心在家里头六个月用得上它占的地方；15 lb 的旅行游戏床才是能带去爷爷奶奶家和酒店的那一只。不管哪种形态，都去核对商品页：床垫要硬挺贴合、侧边不留缝隙，网纱要连手都伸不过去，地板和顶部横杆要在把孩子放进去之前就锁成打开状态。",
      ],
      faqs: [
        {
          q: "宝宝什么时候可以在游戏床里睡觉？",
          a: "只有在型号为相应年龄列出了摇篮或可睡眠内垫、并且宝宝在标称的承重和身高上限之内时才可以。并不是每种游戏床都允许过夜睡眠；如果商品页没有给出带上限的睡眠标注，就把它当作有人看护时的玩耍空间，而不是床。",
        },
        {
          q: "游戏床需要摇篮内垫吗？",
          a: "新生儿需要——摇篮内垫把睡面抬高到手能够到的高度，让宝宝离开底层床面。大多数型号的摇篮标称承重在 15 lb 左右，超过之后就要拆掉内垫、让孩子用主床面。如果你希望一张游戏床覆盖第一年，就看内垫是随附还是需要另购。",
        },
        {
          q: "买旅行游戏床之前该核对什么？",
          a: "商品页上的三个字段：折叠后的尺寸和重量（能装收纳袋的型号通常 15–20 lb）、底层床面的承重和身高上限，以及床垫和收纳袋是否随附。到手后出门前先撑开试一次：顶部横杆要锁成打开状态，床垫要平贴，边缘缝隙不超过一根手指宽。",
        },
      ],
    },
  },
  "kids-ride-ons": {
    intro: [
      "Ride-on toys are the first machines a child sits on and moves with their own feet — a push car with a parent handle for the toddler who cannot steer yet, or a foot-to-floor trike or tractor for the child who can push along on their own. They bridge the gap between a stroller and a first balance bike: low to the ground, quiet, and small enough to live indoors. What separates one from another on the specification sheet is the seat height and footrest, the handle steering set-up, and the listed weight limit.",
      "This directory currently lists three very different formats: a push car with a seat belt and horn at $75.05, a foot-to-floor tractor and cart for ages 1-5 at $51.99, and an up-and-down roller coaster toy at $139.99. Read the card specs for the format you are buying rather than comparing scores across them, and take the age range on any ride-on as a ceiling: a push car is for the child who still needs the parent handle, a foot-to-floor toy for the one who already walks steadily.",
    ],
    faqs: [
      {
        q: "Push car or foot-to-floor ride-on for a toddler?",
        a: "A push car with a parent handle is for the child who cannot yet propel or steer themselves — the handle does the steering and the seat belt keeps them in. A foot-to-floor trike or tractor is for a walker who can push it along themselves; the handle, if there is one, is a safety grip rather than the steering. If you are unsure, start with the push car and hand over control as they grow.",
      },
      {
        q: "What weight limit should a kids ride-on toy carry?",
        a: "Check the listed limit against the child you are buying for today plus the next season, because a ride-on outgrown at 2 is an expensive toy. Most push cars and foot-to-floor models state a per-child weight limit and a seat height; if a listing omits both, take the stated age range only as a rough guide and look at a different model.",
      },
      {
        q: "Should a ride-on toy have a seat belt and footrests?",
        a: "For a push car, yes: a seat belt or harness keeps a toddler seated while the parent pushes, and footrests stop their feet dragging on the ground. Foot-to-floor models usually have neither, because the child's own feet are the propulsion and the brake. A seat belt on a foot-to-floor toy is a seat belt the child cannot undo safely — check what the model is actually designed to do.",
      },
    ],
    zh: {
      intro: [
        "推行车是孩子第一辆能坐上去、用自己的脚带着走的座驾——还不会自己转向的幼儿适合带家长推把的推行小汽车，已经能自己推着走的则适合脚蹬地滑行的三轮车或小拖拉机。它们站在推车和第一辆平衡车之间：离地低、安静，小到能放在室内。在规格表上拉开差距的是座高和脚托、推把的转向方式，以及标称的承重上限。",
        "这个目录目前列着三种完全不同的形态：$75.05、带安全带和喇叭的推行小汽车，$51.99、适合 1–5 岁的脚蹬拖拉机带拖斗，以及 $139.99 的上下起伏过山车玩具。读卡片规格时请按你真正要买的那个形态去看，而不是跨形态比较分数；任何推行车的年龄范围都当作上限来读：推行小汽车给还需要家长推把的孩子，脚蹬地玩具给已经走得很稳的孩子。",
      ],
      faqs: [
        {
          q: "幼儿选推行小汽车还是脚蹬地推行车？",
          a: "带家长推把的推行小汽车是给还不能自己驱动、也不懂转向的孩子——推把负责转向，安全带负责把孩子固定在座位上。脚蹬地的三轮车或小拖拉机是给已经能自己推着走的学步儿；即便有把手，那也只是安全握把，而不是转向机构。拿不准时，先从推行小汽车开始，等孩子长大再把控制权交出去。",
        },
        {
          q: "儿童推行玩具该看多大的承重上限？",
          a: "把标称上限对照你今天要买给的孩子，再加上下一个季度，因为 2 岁就被淘汰的推行车是笔很贵的玩具。大多数推行小汽车和脚蹬地型号都会标出每个孩子的承重上限和座高；如果商品页两样都没写，就只把年龄范围当作粗略参考，去看别的型号。",
        },
        {
          q: "推行玩具应该有安全带和脚托吗？",
          a: "推行小汽车应该有：安全带或束缚带能在家长推行时让孩子坐稳，脚托则避免双脚拖到地面。脚蹬地型号通常两样都没有，因为孩子的双脚本身就是动力和刹车。给脚蹬地玩具配一根孩子无法安全解开的安全带，反而会带来问题——先弄清这个型号本来是为哪种玩法设计的。",
        },
      ],
    },
  },
};

/**
 * Hub intro paragraphs + FAQ for a slug (empty arrays when unknown).
 * `lang` selects the Simplified-Chinese copy when the record carries one;
 * missing translations fall back to English rather than rendering blank.
 */
export function getHubContent(slug: string, lang: "en" | "zh" = "en"): HubContent {
  const entry = CATEGORY_HUB_CONTENT[slug];
  if (!entry) return { intro: [], faqs: [] };
  if (lang === "zh" && entry.zh) {
    return { intro: entry.zh.intro, faqs: entry.zh.faqs, sections: entry.zh.sections };
  }
  return entry;
}

/**
 * Editorial reference pages (size charts, by-age, safety, recalls, …) surfaced
 * from each category hub so a shopper browsing /products/strollers/ can reach
 * the deep guides. Single source for BOTH the prerendered hub and the hydrated
 * SPA hub (mirrors how getHubContent keeps intro/FAQ in parity).
 *
 * The map is category → reference cluster; safety-seats has no editorial
 * reference cluster of its own, so it is absent and the helpers return [].
 */
const HUB_SLUG_TO_CLUSTER: Record<string, ClusterGroup> = {
  "balance-bikes": "balance-bike",
  "kids-bikes": "kids-bike",
  "kids-scooters": "kids-scooter",
  "electric-cars": "kids-ride-on",
  strollers: "kids-stroller",
  "kids-tricycles": "kids-tricycle",
};

/** The reference cluster a hub should link to, or null when none. */
export function hubClusterGroup(slug: string): ClusterGroup | null {
  return HUB_SLUG_TO_CLUSTER[slug] ?? null;
}

/**
 * Asset reference pages for a hub's cluster (empty for hubs with none).
 *
 * Guide cards are deliberately excluded. DEFAULT_REFERENCE_CLUSTER still holds
 * five balance-bike guide entries, and clusterGroupOfHref() derives a card's
 * family from its href prefix — "/guides/..." matches none of the prefix
 * patterns, so all five fall through to the balance-bike bucket. That used to
 * be the only way a hub linked a guide, which is why six of the seven hubs had
 * none. S9 replaced it with hubGuideCards() (src/lib/hubGuideLinks.ts), which
 * reads the CMS taxonomy and covers all 67 active guides. Keeping both lists
 * would ship the same five titles twice on the balance-bikes hub.
 *
 * Filtering here — rather than in each renderer — keeps the prerender and the
 * hydrated SPA identical, since both call this one helper.
 */
export function hubReferenceCards(slug: string): ReferenceClusterCard[] {
  const group = HUB_SLUG_TO_CLUSTER[slug];
  if (!group) return [];
  return DEFAULT_REFERENCE_CLUSTER.filter(
    (card) =>
      clusterGroupOfHref(card.href) === group &&
      !/^\/(?:zh\/)?guides\//i.test(card.href),
  );
}
