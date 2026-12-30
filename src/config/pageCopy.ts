export type Locale = "zh" | "en";

type PageCopy = {
  home: {
    overviewLabel: string;
    bannerBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    quickCategories: {
      kidsBike: string;
      balanceBike: string;
      kidsScooter: string;
      joggingStroller: string;
    };
    categoryHighlights: {
      eyebrow: string;
      title: string;
      description: string;
      openProductCenter: string;
      featuredTag: string;
    };
    categoryCards: {
      strollerLabel: string;
      strollerDesc: string;
      balanceLabel: string;
      balanceDesc: string;
      kidsBikeLabel: string;
      kidsBikeDesc: string;
      scooterLabel: string;
      scooterDesc: string;
      electricCarLabel: string;
      electricCarDesc: string;
      carSeatLabel: string;
      carSeatDesc: string;
    };
    safetyAudits: {
      badge: string;
      title: string;
      description: string;
      viewAudits: string;
      morePicks: string;
      noElectricData: string;
      sections: {
        joggingTitle: string;
        joggingDesc: string;
        balanceTitle: string;
        balanceDesc: string;
        kidsBikeTitle: string;
        kidsBikeDesc: string;
        scooterTitle: string;
        scooterDesc: string;
        electricCarTitle: string;
        electricCarDesc: string;
      };
    };
    quickScenarios: {
      title: string;
      description: string;
      cards: {
        newbornLabel: string;
        newbornDesc: string;
        outdoorLabel: string;
        outdoorDesc: string;
        commuteLabel: string;
        commuteDesc: string;
      };
    };
    faq: {
      badge: string;
      title: string;
      description: string;
      items: Array<{
        question: string;
        answer: string;
      }>;
    };
    runtimeLabels: {
      categoryNames: {
        joggingStroller: string;
        balanceBike: string;
        kidsBike: string;
        kidsElectricCar: string;
        kidsScooter: string;
        stroller: string;
        featuredProduct: string;
      };
      evaluating: string;
      fallbackActive: string;
      jsonLdHomeName: string;
    };
  };
  products: {
    breadcrumbsProducts: string;
    heroTitle: string;
    heroSubtitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    sortLabel: string;
    sortAria: string;
    sortOptions: {
      topRated: string;
      lightweight: string;
      luxuryFirst: string;
      bestValue: string;
    };
    categoriesLabel: string;
    ageLabel: string;
    ageOptions: { all: string; baby: string; toddler: string; child: string };
    priceLabel: string;
    priceOptions: { all: string; budget: string; mid: string; premium: string };
    noMatches: string;
    resetFilters: string;
    expertPicks: string;
    metricsHint: string;
    allProductsLabel: string;
    filterFacets: {
      brandLabel: string;
      selectBrand: string;
      frameLabel: string;
      selectFrame: string;
      tireLabel: string;
      selectTire: string;
      brakeLabel: string;
      selectBrake: string;
      wheelCountLabel: string;
      selectWheelCount: string;
      wheelLabel: string;
      selectWheel: string;
      certificationLabel: string;
      selectCertification: string;
      allOption: string;
    };
    topBadge: string;
    seoPills: {
      balanceBikeToddler: string;
      twinStroller: string;
      toddlerBike: string;
      kidsScooter: string;
    };
    compareLimitTip: string;
    saveTips: {
      loginRequired: string;
      removed: string;
      saved: string;
    };
    productCard: {
      viewMetricsAriaPrefix: string;
      scoreTitle: string;
      capacityTitle: string;
      adminEditTitle: string;
      adminEditLabel: string;
      compareAria: string;
      saveAria: string;
    };
    pagination: {
      prevPageAria: string;
      nextPageAria: string;
      pageAriaPrefix: string;
      pageAriaTemplate: string;
    };
    history: {
      title: string;
      subtitle: string;
    };
    businessCopy: {
      descriptionTemplates: {
        kidsBikeZh: string;
        kidsBikeEn: string;
        balanceBikeZh: string;
        balanceBikeEn: string;
        twinStrollerZh: string;
        twinStrollerEn: string;
        electricScooterZh: string;
        electricScooterEn: string;
      };
      generatedSummary: {
        travelZh: string;
        travelSystemZh: string;
        joggerZh: string;
        twinZh: string;
        balanceZh: string;
        scooterZh: string;
        carSeatZh: string;
        defaultZh: string;
        travelEn: string;
        travelSystemEn: string;
        joggerEn: string;
        twinEn: string;
        balanceEn: string;
        scooterEn: string;
        carSeatEn: string;
        defaultEn: string;
      };
      capacity: {
        formattedZh: string;
        formattedEn: string;
        defaults: {
          wagonDouble: { value: string; duty: string };
          stroller: { value: string; duty: string };
          bike: { value: string; duty: string };
          fallback: { value: string; duty: string };
        };
      };
      auditLabels: {
        sideImpactZh: string;
        sideImpactEn: string;
        allTerrainStableZh: string;
        allTerrainStableEn: string;
        allTerrainSafeZh: string;
        allTerrainSafeEn: string;
        lowCogZh: string;
        lowCogEn: string;
      };
      logicTokens: {
        keywordPresence: {
          kidsBike: string;
          balanceBike: string;
          twinStroller: string;
          electricScooter: string;
        };
        categorySignals: {
          stroller: string[];
          balance: string[];
          bike: string[];
          bicycle: string[];
          wagonOrDouble: string[];
          carSeatOrSafetySeat: string[];
          scooter: string[];
        };
        electricSignals: string[];
        twinSignals: string[];
        travelSignals: string[];
        heavySignals: string[];
        balanceSignals: string[];
        generatedSummarySignals: {
          travel: string[];
          travelSystem: string[];
          jogger: string[];
          twin: string[];
          balance: string[];
          scooter: string[];
          carSeat: string[];
        };
        auditSignals: {
          suspension: string[];
        };
      };
    };
  };
  reviews: {
    breadcrumb: string;
    badge: string;
    heroTitle: string;
    heroDescription: string;
    smartFinderTitle: string;
    smartFinderDescription: string;
    smartFinderCta: string;
    sections: {
      strollerTitle: string;
      strollerDesc: string;
      bikeTitle: string;
      bikeDesc: string;
      balanceTitle: string;
      balanceDesc: string;
      scooterTitle: string;
      scooterDesc: string;
      electricTitle: string;
      electricDesc: string;
      noElectricData: string;
    };
    cta: {
      stroller: string;
      bike: string;
      balance: string;
      scooter: string;
      product: string;
    };
    standardsTitle: string;
    standardsSubtitle: string;
    standardsDesc: string;
    radarAriaLabel: string;
    reviewTypes: {
      single: string;
      compare: string;
      value: string;
      ranking: string;
      safety: string;
    };
    reportBadges: {
      report: string;
      comparison: string;
      valuePick: string;
      topRanking: string;
      safetySpecs: string;
      expertReport: string;
    };
    detailTitleSuffix: string;
    summaryTitle: string;
    prosTitle: string;
    consTitle: string;
    keywordPills: {
      travelStroller: string;
      joggingStroller: string;
      balanceBike: string;
      kidsBike: string;
      kidsScooter: string;
      kidsElectricCar: string;
    };
    businessCopy: {
      fallbackBrandZh: string;
      verdictTemplates: {
        strollerZh: string;
        balanceZh: string;
        bikeZh: string;
        defaultZh: string;
        strollerEn: string;
        balanceEn: string;
        bikeEn: string;
        defaultEn: string;
      };
      dynamicCta: {
        strollerZh: string;
        balanceZh: string;
        scooterZh: string;
        bikeZh: string;
        defaultZh: string;
        strollerEn: string;
        balanceEn: string;
        scooterEn: string;
        bikeEn: string;
        defaultEn: string;
      };
      logicTokens: {
        verdictCategorySignals: {
          stroller: string[];
          balance: string[];
          bikeOrBicycle: string[];
        };
        ctaSignals: {
          stroller: string[];
          balance: string[];
          scooter: string[];
          bikeOrBicycle: string[];
        };
        focusSignals: {
          exclude: string[];
          include: string[];
        };
        categoryBucketSignals: {
          stroller: string[];
          strollerExclude: string[];
          balance: string[];
          scooter: string[];
          bikeExact: string[];
          bikeExclude: string[];
        };
        commercialSeedSignals: {
          travel: string[];
          jogger: string[];
          chiccoBravo: string[];
        };
        floorSignals: {
          strollerLike: string[];
          balanceLike: string[];
          bikeLike: string[];
          bikeExclude: string[];
          scooterLike: string[];
          travel: string[];
          jogging: string[];
          electricCarLike: string[];
        };
      };
    };
  };
  news: {
    breadcrumbGlobal: string;
    detailBack: string;
    detailSummary: string;
    detailReadPrefix: string;
    detailViewsPrefix: string;
    guidesTitle: string;
    guideBadge: string;
    guideRead: string;
    closeReading: string;
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    categoryTabs: {
      all: string;
      newProduct: string;
      science: string;
      brandNews: string;
      industry: string;
    };
    noMatches: string;
    latestTitle: string;
    latestDesc: string;
    readMore: string;
    globalNewsSeoName: string;
    fallbackSummary: string;
    fallbackContent: string;
    fallbackAuthor: string;
    fallbackReadTime: string;
    likeAria: string;
    shareAria: string;
    prevPageAria: string;
    nextPageAria: string;
  };
  about: {
    breadcrumb: string;
    heroBadge: string;
    heroTitle: string;
    heroDesc: string;
    partnershipTitle: string;
    partnershipDesc: string;
    contactCta: string;
  };
};

const PAGE_COPY: Record<Locale, PageCopy> = {
  zh: {
    home: {
      overviewLabel: "首页概览",
      bannerBadge: "BBT 官方安全数据",
      heroTitle: "BalanceBikeToddler 用真实评测帮助家长选择更适合孩子的出行装备",
      heroSubtitle: "从第一台平衡车、儿童自行车，到慢跑手推车、儿童滑板车与儿童电动汽车，我们持续更新基于公开规格、召回记录与用户反馈的对比结果与选购建议，覆盖孩子出行的每个成长阶段。",
      heroCta: "3 步找到最适合孩子的出行方案",
      quickCategories: {
        kidsBike: "儿童自行车",
        balanceBike: "平衡车",
        kidsScooter: "儿童滑板车",
        joggingStroller: "慢跑手推车",
      },
      categoryHighlights: {
        eyebrow: "精选品类",
        title: "按成长阶段与使用场景，找到更适合孩子的出行装备",
        description: "我们围绕儿童出行的每个阶段对比车架人体工学与结构耐受——从平衡车、儿童自行车、慢跑手推车、儿童滑板车到儿童电动汽车，帮助家庭把合适的车型匹配到孩子的每个成长阶段。",
        openProductCenter: "进入产品中心",
        featuredTag: "精选",
      },
      categoryCards: {
        strollerLabel: "慢跑手推车",
        strollerDesc: "发现评分领先的慢跑婴儿推车，重点对比全地形悬挂、安全刹车及日常推行舒适度。",
        balanceLabel: "儿童平衡车",
        balanceDesc: "为孩子寻找更安全的平衡车。我们评估车架重量、轮胎抓地力和人体工学，帮助 2-3 岁孩子自信起步。",
        kidsBikeLabel: "儿童自行车",
        kidsBikeDesc: "比较优秀的儿童自行车与 12 英寸至 16 英寸车型，聚焦制动力学、车架几何与脚踏稳定性。",
        scooterLabel: "儿童滑板车",
        scooterDesc: "探索我们经专业评测的儿童滑板车系列，覆盖脚滑与电动两类，重点看车架强度、转向安全和低速稳定性。",
        electricCarLabel: "四轮儿童电动车",
        electricCarDesc: "评测领先的儿童电动汽车与电池驱动玩具车，专项验证电池保护、遥控限速与减震表现。",
        carSeatLabel: "儿童安全座椅",
        carSeatDesc: "全面深度评测儿童汽车安全座椅。我们聚焦于抗侧撞缓冲吸能、防位移五点式束带系统与卡扣牢固度指标。",
      },
      safetyAudits: {
        badge: "安全数据专区",
        title: "安全数据：购买前务必双重核验",
        description: "下方每一款产品均对照公开规格、召回记录与已知风险信号筛选，覆盖各品类儿童骑行产品的不同使用场景。",
        viewAudits: "查看安全数据",
        morePicks: "更多精选推荐",
        noElectricData: "暂无电动车评测数据，敬请期待",
        sections: {
          joggingTitle: "最佳慢跑婴儿推车",
          joggingDesc: "精选适合旅行与日常步行场景的慢跑婴儿推车，深度测评悬挂避震、轮胎稳定性与收纳便利度。",
          balanceTitle: "最佳平衡车",
          balanceDesc: "专为幼童打造的平衡车测评，聚焦轮胎防滑、防侧翻限位、脚踏高度和 2 岁入门体验。",
          kidsBikeTitle: "最佳儿童自行车",
          kidsBikeDesc: "精选 12-16 英寸儿童自行车，对比制动配置、车架几何与日常通勤耐用性。",
          scooterTitle: "最佳儿童滑板车（脚滑与电动）",
          scooterDesc: "覆盖脚滑与电动两类儿童滑板车评测，重点聚焦车架强度、转向方式与低速稳定性。",
          electricCarTitle: "最佳儿童电动汽车",
          electricCarDesc: "全方位对比儿童电动汽车，着重查看双向避震、缓启控制、电池管理与安全限速。",
        },
      },
      quickScenarios: {
        title: "智能选购场景",
        description: "从平衡车入门到儿童电动汽车进阶，我们按成长阶段和使用场景帮助您快速匹配最佳方案。",
        cards: {
          newbornLabel: "新生儿(0-12月) · 出行安全",
          newbornDesc: "侧重减震与中轴枢纽强度",
          outdoorLabel: "户外郊游 · 越野专家",
          outdoorDesc: "轮组抓地力与通过性专项评测",
          commuteLabel: "日常通勤 · 轻便首选",
          commuteDesc: "折叠速度与整备质量极限对比",
        },
      },
      faq: {
        badge: "常见问题",
        title: "常见问题与解答",
        description: "为您解答关于各年龄段儿童骑行产品的选择、旅行场景与安全标准问题。",
        items: [
          {
            question: "2 岁宝宝适合哪种平衡车？",
            answer: "优先选择低坐高、轻车架、轮距稳定的平衡车。对于刚开始接触骑行的 2-3 岁孩子，入门款更重要的是容易上手、容易停稳，而不是复杂配置。",
          },
          {
            question: "旅行时怎么选轻便慢跑婴儿推车？",
            answer: "优先看可单手折叠、重量更轻、前轮锁定稳定的慢跑婴儿推车，并确认收纳尺寸适合车尾箱或短途旅行使用。",
          },
          {
            question: "BalanceBikeToddler 是如何比较不同慢跑手推车的避震与制动设计的？",
            answer: "我们从厂商公开的规格与配置开始，而不是自己上仪器：一是前轮的追踪定位与转向锁定机构（高速推行时能否锁定前轮、防止剧烈抖动）；二是轮胎类型与避震结构（充气橡胶轮胎对震动的吸收远好于实心发泡胎）；三是刹车形式（是否为手刹并带驻车锁，能否在坡道上停稳）。此外我们还会核对是否存在公开召回或安全通报。",
          },
          {
            question: "如何为不同年龄的幼童精准选配儿童自行车以及规避不安全的刹车系统？",
            answer: "初学者鞍座高度应比脱鞋腿部跨高低 2.5 厘米，以确保双脚平足全落地。在制动系统上，BalanceBikeToddler 强烈反对低端童车配备倒踩脚刹，此类刹车缺乏线性无级阻尼，容易打滑，紧急时刻还会锁死曲柄使车辆失控侧倾。应优选专门针对儿童手掌骨化周期定制、握距不超过 42 毫米的双手短行程闸把系统。",
          },
          {
            question: "三轮滑板车的重力倾斜转向系统真的比普通的双轮滑板车更安全吗？",
            answer: "是的。三轮滑板车采用的重力倾斜转向不仅可以防止幼童在高速转向时发生骤急侧翻或甩飞，还能积极训练孩子脑部前庭系统的本体平衡感知。对于 3 岁以下刚入门的学龄前儿童，宽大低矮的踏板设计与超平稳的三角形分布三轮滑板车是安全性极高的首选，而两轮滑板车则适合平衡能力完备的学龄大童。",
          },
          {
            question: "我们如何比较四轮电动童车的动力与防倾覆安全性？",
            answer: "我们核对厂商公布的信息与监管机构的公开记录：标称的电池保护（过充与短路保护）、产品标称的最高时速、是否配备父母遥控优先接管、轮距宽度与重心设计，以及该型号是否出现在任何公开的召回或安全通报中。",
          },
          {
            question: "劣质、不合规的童车和童车结构，容易对正在快速发育的儿童骨骼与前庭系统造成哪些慢性损伤？",
            answer: "低价劣质童车为节省开模费用，常粗暴套用成人五通中轴总成：偏宽的脚踏左右偏距会让孩子踩踏时膝关节被迫向内扣折（形成内八或 X 型腿趋势），长期会增加髌骨关节面的磨损风险。此外，实心发泡轮胎缺少空气腔的渐进缓冲，路面的高频震动几乎原样传到孩子的手腕、脊椎、大脑与前庭，长时间骑行容易引起疲劳与抗拒骑车。",
          },
        ],
      },
      runtimeLabels: {
        categoryNames: {
          joggingStroller: "慢跑手推车",
          balanceBike: "平衡车",
          kidsBike: "儿童自行车",
          kidsElectricCar: "儿童电动车",
          kidsScooter: "儿童滑板车",
          stroller: "婴儿推车",
          featuredProduct: "精选产品",
        },
        evaluating: "评测中",
        fallbackActive: "已回退占位图",
        jsonLdHomeName: "BalanceBikeToddler 首页",
      },
    },
    products: {
      breadcrumbsProducts: "产品列表",
      heroTitle: "产品中心：按数据选车",
      heroSubtitle: "面向幼儿自行车、幼儿平衡车、双人婴儿推车与儿童电动滑板车的独立证据型评测，每款都按安全、耐用与家庭实际适配度严格筛选。",
      searchLabel: "搜索童车和婴儿推车",
      searchPlaceholder: "搜寻型号",
      sortLabel: "排序条件规划",
      sortAria: "排序产品",
      sortOptions: {
        topRated: "🏆 专家综合推荐",
        lightweight: "⚖️ 极轻量优先",
        luxuryFirst: "💰 顶级奢选",
        bestValue: "💎 卓越性价比",
      },
      categoriesLabel: "核心品类精选",
      ageLabel: "适龄跨度",
      ageOptions: { all: "全部", baby: "婴儿", toddler: "小童", child: "中大童" },
      priceLabel: "预算区间",
      priceOptions: { all: "全部", budget: "大众", mid: "中端", premium: "极致" },
      noMatches: "全球数据库中暂无特定匹配项",
      resetFilters: "清空全部过滤条件",
      expertPicks: "专家产品精选",
      metricsHint: "📊 综合评分 | 📦 承重参数 | 🛡️ 合规校验",
      allProductsLabel: "📁 全部产品",
      filterFacets: {
        brandLabel: "品牌",
        selectBrand: "选择品牌",
        frameLabel: "车架材质",
        selectFrame: "选择车架材质",
        tireLabel: "轮胎类型",
        selectTire: "选择轮胎类型",
        brakeLabel: "制动系统",
        selectBrake: "选择制动系统",
        wheelCountLabel: "轮子个数",
        selectWheelCount: "选择轮子个数",
        wheelLabel: "轮径",
        selectWheel: "选择轮径",
        certificationLabel: "安全认证",
        selectCertification: "选择安全认证",
        allOption: "全部",
      },
      topBadge: "★ 官方童车安全基线数据库",
      seoPills: {
        balanceBikeToddler: "儿童平衡车",
        twinStroller: "双人婴儿推车",
        toddlerBike: "儿童脚踏自行车",
        kidsScooter: "儿童滑板车",
      },
      compareLimitTip: "【对比上限提醒】最多只能同时对比 4 款，请先在下方移除一个。",
      saveTips: {
        loginRequired: "请先注册/登录后收藏产品。",
        removed: "已从收藏列表移除。",
        saved: "已收藏，可在会员中心查看。",
      },
      productCard: {
        viewMetricsAriaPrefix: "查看",
        scoreTitle: "综合评分",
        capacityTitle: "承载重量",
        adminEditTitle: "后台编辑",
        adminEditLabel: "后台编辑",
        compareAria: "加入对比",
        saveAria: "收藏产品",
      },
      pagination: {
        prevPageAria: "上一页",
        nextPageAria: "下一页",
        pageAriaPrefix: "第",
        pageAriaTemplate: "第 {current} 页，共 {total} 页",
      },
      history: {
        title: "最近浏览车款",
        subtitle: "您最近查看过的产品数据档案（保存在浏览器中）",
      },
      businessCopy: {
        descriptionTemplates: {
          kidsBikeZh: "儿童自行车，重心稳，制动顺。{base}",
          kidsBikeEn: "This toddler bike pairs a sturdy frame with confident braking. {base}",
          balanceBikeZh: "平衡车入门，轻量好控，练平衡更自然。{base}",
          balanceBikeEn: "This ergonomic balance bike toddler leverages ultra-lightweight alloys for the ultimate safe learning experience. {base}",
          twinStrollerZh: "双人推车，双座同乘，避震与转向兼顾。{base}",
          twinStrollerEn: "This high-performance Twin Stroller incorporates state-of-the-art shock absorption and premium responsive seating for families with multiples. {base}",
          electricScooterZh: "儿童电动滑板车，限速清晰，制动可控。{base}",
          electricScooterEn: "Engineered as a kids electric scooter, this model ensures sensible velocity limits and responsive brakes. {base}",
        },
        generatedSummary: {
          travelZh: "旅行推车方案，轻便易收，适合通勤与外出。",
          travelSystemZh: "旅行推车套装，座椅衔接顺畅，出行更省心。",
          joggerZh: "慢跑推车方案，稳行避震，适配公园与户外路面。",
          twinZh: "双人推车方案，兼顾空间、转向与同乘舒适。",
          balanceZh: "平衡车入门方案，低速好控，助力启蒙骑行。",
          scooterZh: "儿童滑板车方案，转向清晰，短途玩耍更安心。",
          carSeatZh: "安全座椅方案，重在安装适配与侧向防护。",
          defaultZh: "按场景整理的候选车款，便于继续比较重量、价格与配置。",
          travelEn: "Compact travel stroller for airport trips, fold-friendly storage, and everyday lightweight handling.",
          travelSystemEn: "Travel system bundle pairing stroller mobility with infant car seat compatibility for daily family trips.",
          joggerEn: "Jogging stroller option for park paths and active families, focused on stability, wheel control, and smoother pushing.",
          twinEn: "Twin stroller pick for twins or two-child families, balancing cabin space, steering stability, and shared outings.",
          balanceEn: "Toddler balance bike focused on early confidence, low-speed control, and first-ride coordination.",
          scooterEn: "Kids scooter option for short rides and balance practice, with emphasis on steering feedback and beginner stability.",
          carSeatEn: "Child car seat option focused on installation fit, side-impact protection, and everyday passenger safety.",
          defaultEn: "Curated product candidate for comparing weight, price, safety configuration, and family-use fit.",
        },
        capacity: {
          formattedZh: "{value} 磅 ({duty})",
          formattedEn: "{value}# ({duty})",
          defaults: {
            wagonDouble: { value: "150", duty: "H" },
            stroller: { value: "50", duty: "S" },
            bike: { value: "110", duty: "H" },
            fallback: { value: "150", duty: "H" },
          },
        },
        auditLabels: {
          sideImpactZh: "侧向防护结构认证",
          sideImpactEn: "SideImpact",
          allTerrainStableZh: "全地形避震稳定",
          allTerrainStableEn: "AllTerrain",
          allTerrainSafeZh: "全地形安全避震",
          allTerrainSafeEn: "AllTerrain",
          lowCogZh: "低重心控车安全",
          lowCogEn: "LowCOG",
        },
        logicTokens: {
          keywordPresence: {
            kidsBike: "toddler bike",
            balanceBike: "balance bike toddler",
            twinStroller: "double twin stroller",
            electricScooter: "kids electric scooter",
          },
          categorySignals: {
            stroller: ["stroller"],
            balance: ["balance"],
            bike: ["bike"],
            bicycle: ["bicycle"],
            wagonOrDouble: ["wagon", "double"],
            carSeatOrSafetySeat: ["car_seat", "safety_seat"],
            scooter: ["scooter"],
          },
          electricSignals: ["electric", "motorized", "battery", "e-scooter", "e-bike", "mx350"],
          twinSignals: ["twin", "double", "sibling", "double twin stroller", "twin stroller", "双人"],
          travelSignals: ["travel stroller", "lightweight stroller", "umbrella stroller", "compact stroller", "cabin", "portable", "travel", "lightweight", "umbrella", "轻便", "旅行", "便携"],
          heavySignals: ["jogger", "jogging", "double twin stroller", "double", "twin stroller", "twin", "双人", "慢跑"],
          balanceSignals: ["balance bike", "平衡车"],
          generatedSummarySignals: {
            travel: ["airplane", "airline", "compact", "travel"],
            travelSystem: ["car seat", "travel system", "infant"],
            jogger: ["jogger", "jogging", "runner"],
            twin: ["double", "twin"],
            balance: ["balance"],
            scooter: ["scooter"],
            carSeat: ["car seat"],
          },
          auditSignals: {
            suspension: ["suspension", "all-terrain", "shock"],
          },
        },
      },
    },
    reviews: {
      breadcrumb: "评测中心",
      badge: "★ 独立评测与数据对比",
      heroTitle: "儿童自行车，推车，滑板车，电动汽车独立评测中心",
      heroDescription: "我们用 100% 中立客观的引用型评测，帮家长对比旅行婴儿推车、慢跑婴儿推车、儿童越野摩托车与安全的幼儿自行车。每一款旅行推车、慢跑推车、儿童越野摩托车与幼儿自行车都基于公开规格、召回记录与真实用户反馈进行对比——绝不受商业投放影响。下方即是完整的生物力学安全评测。",
      smartFinderTitle: "不确定哪款车最适合您的宝宝？",
      smartFinderDescription: "使用我们极具人气的智能匹配向导，一秒计算最适合您宝宝年龄与身高跨高范围的定制参数！",
      smartFinderCta: "测一测我的最佳推荐 ➔",
      sections: {
        strollerTitle: "高端出行：婴儿推车深度评测",
        strollerDesc: "一站式获取最新手推车横向物理测评，保障宝宝出行舒适健康。",
        bikeTitle: "经典踩踏：儿童脚踏自行车深度评测",
        bikeDesc: "大童脚踏车精品对比：JOYSTAR、Cubsala-BMX 与 Glerc 等型号。",
        balanceTitle: "儿童学跑：平衡车深度评测",
        balanceDesc: "首推幼童学跑单品：SEREED、Gamfeiny 与 Umatoll 等低重心起步测评。",
        scooterTitle: "极速滑行：儿童滑板车深度评测",
        scooterDesc: "三轮重力转向摇摆及两轮滑板车评测：Gotrax、HopCycle 系列款。",
        electricTitle: "仿真驾驶：儿童电动车深度评测",
        electricDesc: "儿童越野摩托车与电动骑乘车的硬核评测，重点核查电气绝缘参数、电机过热保护与父母无线急停锁。",
        noElectricData: "暂无电动玩具车专项测评。",
      },
      cta: {
        stroller: "查看推车深度安全评测报告 ➔",
        bike: "查看自行车深度评测 ➔",
        balance: "查看平衡车学术评测 ➔",
        scooter: "查看滑板车深度性能报告 ➔",
        product: "查看完整产品评测 ➔",
      },
      standardsTitle: "方法论与客观性声明",
      standardsSubtitle: "BALANCEBIKETODDLER EVIDENCE STANDARDS",
      standardsDesc: "BalanceBikeToddler 的评分完全基于公开规格、公共召回记录与聚合用户反馈。我们坚持零赞助协议，不接受商业推广影响结果。",
      radarAriaLabel: "评分雷达图",
      reviewTypes: {
        single: "🔬 单品评测",
        compare: "⚖️ 多品横评",
        value: "🚲 平衡车评测",
        ranking: "🏆 榜单汇编",
        safety: "🛡️ 安全专项",
      },
      reportBadges: {
        report: "报告",
        comparison: "多品横评",
        valuePick: "性价比之选",
        topRanking: "年度排行",
        safetySpecs: "安全专项数据",
        expertReport: "深度评测报告",
      },
      detailTitleSuffix: "深度安全评测报告",
      summaryTitle: "评测室综合洞察",
      prosTitle: "优点",
      consTitle: "不足",
      keywordPills: {
        travelStroller: "轻便推车",
        joggingStroller: "慢跑手推车",
        balanceBike: "平衡车",
        kidsBike: "儿童自行车",
        kidsScooter: "儿童滑板车",
        kidsElectricCar: "儿童电动车",
      },
      businessCopy: {
        fallbackBrandZh: "该高端型号",
        verdictTemplates: {
          strollerZh: "【深度评测】{brand} {modelName} 采用抗震力学构造与顺畅微操设计。综合评分 {rating}，适合对舒适度要求高的家庭。",
          balanceZh: "【深度评测】{brand} 儿童平衡车在安全转弯限位与重心分布上设计到位。综合评分 {rating}，适合幼儿平衡觉早期发育。",
          bikeZh: "【深度评测】{brand} 双手刹儿童自行车重量适中、制动力线性。综合评分 {rating}，适合儿童安全骑行入门。",
          defaultZh: "【深度评测】{brand} 车辆安全框架厚实，结构与稳定性设计稳健。综合评分 {rating} 分，在同品类中可靠。",
          strollerEn: "The {cleanBrand} stroller stands out for highly responsive handling and airplane-friendly folding geometry. Scoring {rating} overall, its multi-terrain suspension is ideal for active parents seeking travel strollers.",
          balanceEn: "Engineering a lightweight solid frame, the {cleanBrand} balance bike ensures stable low-COG ride control and safety steering. Earning a {rating} overall mark, it is perfect for early balance skills training.",
          bikeEn: "Earning a robust {rating} safety rating, this {cleanBrand} kids bicycle features highly consistent brakes and dynamic pedal support, serving as a dependable choice for young riders.",
          defaultEn: "This {cleanBrand} model earns a {rating} overall score on our published-spec checklist, which weighs listed frame material, brake setup, and weight capacity as stated on the manufacturer's specification sheet.",
        },
        dynamicCta: {
          strollerZh: "阅读婴儿车深度审计报告 ➔",
          balanceZh: "阅读平衡车学步专项测议 ➔",
          scooterZh: "阅读滑板车安全性能报告 ➔",
          bikeZh: "阅读儿童自行车力学测评 ➔",
          defaultZh: "阅读完整产品测评报告 ➔",
          strollerEn: "Stroller Review ➔",
          balanceEn: "Balance Ride Report ➔",
          scooterEn: "Kids Scooter Review ➔",
          bikeEn: "Toddler Bike Audit ➔",
          defaultEn: "Product Review ➔",
        },
        logicTokens: {
          verdictCategorySignals: {
            stroller: ["stroller"],
            balance: ["balance"],
            bikeOrBicycle: ["bike", "bicycle"],
          },
          ctaSignals: {
            stroller: ["stroller", "jogger", "travel"],
            balance: ["balance"],
            scooter: ["scooter"],
            bikeOrBicycle: ["bike", "bicycle"],
          },
          focusSignals: {
            exclude: ["dirt bike", "dirtbike", "motocross", "motorcycle"],
            include: ["stroller", "balance", "bicycle", "bike", "scooter", "off-road", "off road"],
          },
          categoryBucketSignals: {
            stroller: ["stroller", "jogger"],
            strollerExclude: ["car_seat"],
            balance: ["balance"],
            scooter: ["scooter"],
            bikeExact: ["kids_bikes", "bicycle"],
            bikeExclude: ["balance", "tricycle", "scooter"],
          },
          commercialSeedSignals: {
            travel: ["yoyo", "travel stroller", "coast rider", "mompush"],
            jogger: ["bob gear", "jogging stroller", "jogger"],
            chiccoBravo: ["chicco", "bravo"],
          },
          floorSignals: {
            strollerLike: ["stroller", "wagon", "jogger"],
            balanceLike: ["balance"],
            bikeLike: ["bike", "bicycle", "kids_bikes"],
            bikeExclude: ["balance"],
            scooterLike: ["scooter"],
            travel: ["travel", "butterfly", "lightweight", "compact"],
            jogging: ["jogger", "jogging", "gt2", "expedition"],
            electricCarLike: ["electric", "car", "vehicle"],
          },
        },
      },
    },
    news: {
      breadcrumbGlobal: "全球资讯",
      detailBack: "返回资讯目录",
      detailSummary: "摘要：",
      detailReadPrefix: "阅读约",
      detailViewsPrefix: "累计浏览",
      guidesTitle: "出行指南：推荐选购安全攻略",
      guideBadge: "编辑精选",
      guideRead: "阅读导购指南",
      closeReading: "关闭阅读",
      heroBadge: "全球出行安全情报所",
      heroTitle: "全球童车动态 儿童电单车与电动滑板车资讯观察",
      heroSubtitle: "深度追踪儿童电动自行车电池安全标准、儿童越野电动车新品发布与可折叠电动滑板车通勤趋势，并持续报道微型出行品类的机械安全更新与监管召回。",
      categoryTabs: {
        all: "📰 全部文章",
        newProduct: "🆕 新品发布",
        science: "🧪 知识科普",
        brandNews: "🏷️ 品牌故事",
        industry: "📊 行业趋势",
      },
      noMatches: "没找到相关的资讯文章",
      latestTitle: "最新动态：儿童电动自行车、儿童越野电动车与可折叠电动滑板车新品",
      latestDesc: "按行业趋势、新品发布与法规政策持续追踪真实市场变化。",
      readMore: "阅读原文 →",
      globalNewsSeoName: "全球童车资讯库",
      fallbackSummary: "BalanceBikeToddler 行业动态与科普报告。",
      fallbackContent: "中文内容整理中，请稍后查看。",
      fallbackAuthor: "BalanceBikeToddler 编辑部",
      fallbackReadTime: "5 分钟",
      likeAria: "点赞文章",
      shareAria: "分享文章",
      prevPageAria: "上一页",
      nextPageAria: "下一页",
    },
    about: {
      breadcrumb: "关于我们",
      heroBadge: "ESTABLISHED IN 2026 · 独立第三方评测平台",
      heroTitle: "BalanceBikeToddler 可信赖的中立儿童出行评测平台",
      heroDesc: "我们基于公开规格、召回记录与聚合用户反馈，对婴儿推车、平衡滑步车、儿童自行车及滑板车进行独立对比评估，帮助家长判断哪些设计更适合孩子的成长阶段。",
      partnershipTitle: "评测合作与媒体联动",
      partnershipDesc: "我们欢迎任何以“守护儿童骑行安全”为前提的共建合作，包括数据协作、行业报告联合发布以及媒体内容合作。",
      contactCta: "联系我们",
    },
  },
  en: {
    home: {
      overviewLabel: "OVERVIEW",
      bannerBadge: "OFFICIAL BBT SAFETY AUDIT",
      heroTitle: "BalanceBikeToddler Trusted Kids Mobility Reviews for Families",
      heroSubtitle: "From the first balance bike and kids bike to the jogging stroller, kids scooter, and kids electric car, we publish spec-based comparisons and buying guidance across every stage of children's mobility.",
      heroCta: "FIND YOUR PERFECT RIDE IN 3 STEPS",
      quickCategories: {
        kidsBike: "Best Kids Bikes",
        balanceBike: "Best Balance Bike",
        kidsScooter: "Best Kids Scooters (Kick & Electric)",
        joggingStroller: "Best Jogging Stroller",
      },
      categoryHighlights: {
        eyebrow: "Category Highlights",
        title: "Find the right fit across every stage of kids mobility",
        description: "We compare frame ergonomics and published weight and load-limit fields across every category of children's ride-ons — the balance bike, kids bike, jogging stroller, kids scooter, and kids electric car — so families can match the right model to each growth stage.",
        openProductCenter: "Open Product Center",
        featuredTag: "Featured",
      },
      categoryCards: {
        strollerLabel: "Jogging Stroller",
        strollerDesc: "Discover our top-rated jogging stroller picks, compared on published specifications and public recall records for all-terrain suspension, secure braking, and comfort on runs or daily walks.",
        balanceLabel: "Balance Bike",
        balanceDesc: "Find the safest balance bike for your toddler. We evaluate frame weight, tire grip, and ergonomics to help 2-3 year olds start riding with confidence.",
        kidsBikeLabel: "Kids Bikes",
        kidsBikeDesc: "Compare the best 12-inch to 16-inch kids bikes models. Our unbiased reviews focus on braking power, structural geometry, and pedal stability.",
        scooterLabel: "Kids Scooters (Kick & Electric)",
        scooterDesc: "Explore our expertly reviewed kids scooter selection, from first kick scooters to beginner electric models. We compare published deck load ratings, steering setup, and beginner-friendly stability features.",
        electricCarLabel: "Kids Electric Cars",
        electricCarDesc: "Browse premium battery-powered kids electric cars. We compare stated motor and speed limits, remote parent controls, and published load ratings.",
        carSeatLabel: "Kids Car Seat",
        carSeatDesc: "Explore high-protection infant and kids car seat. We compare published harness design, installation method, and the impact standards a seat is certified against.",
      },
      safetyAudits: {
        badge: "Safety Data Hub",
        title: "Safety Data: Double-check Before Purchasing",
        description: "Every model in our children's ride-on categories is screened against published specifications, public recall records, and known hazard signals before it earns a mention.",
        viewAudits: "View Safety Data",
        morePicks: "More Picks",
        noElectricData: "No electric car evaluation data available yet.",
        sections: {
          joggingTitle: "Best Jogging Stroller",
          joggingDesc: "Discover the safest high-performance jogging stroller, evaluated for shock absorption, wheel control, and travel-friendliness.",
          balanceTitle: "Best Balance Bike",
          balanceDesc: "Safest toddler-friendly balance bike. We compare published grip size, steering limiters, and frame weight for 2-year-old starters.",
          kidsBikeTitle: "Best Kids Bikes",
          kidsBikeDesc: "Curated 12-16 inch kids bikes models. Compared on pedal stability, frame geometry, and brake setup.",
          scooterTitle: "Best Kids Scooters (Kick & Electric)",
          scooterDesc: "Safety evaluations across kick and electric kids scooters. We audit deck strength, steering style, and low-speed response for every model.",
          electricCarTitle: "Best Kids Electric Cars",
          electricCarDesc: "Comprehensive evaluations on kids electric cars interactive dual-drive simulation cabins. We audit suspension, smooth start control, and battery cell reliability.",
        },
      },
      quickScenarios: {
        title: "Quick Selection Scenarios",
        description: "Find the perfect match based on your child's growth stage.",
        cards: {
          newbornLabel: "Newborn Mobility",
          newbornDesc: "Focus on shock absorption",
          outdoorLabel: "Outdoor Experts",
          outdoorDesc: "Grip and terrain fit",
          commuteLabel: "Daily Commute",
          commuteDesc: "Weight and folding speed",
        },
      },
      faq: {
        badge: "FAQ",
        title: "Frequently Asked Questions",
        description: "Answering your questions on age fit, travel use, balance bike safety, jogging stroller selection, and kids electric car safety standards.",
        items: [
          {
            question: "What is the best balance bike for a 2 year old?",
            answer: "Choose a lightweight balance bike with a low seat height, stable wheelbase, and easy-to-hold grips. For toddlers just starting out, look for models sized for ages 2-3.",
          },
          {
            question: "How do I choose a lightweight jogging stroller for travel?",
            answer: "Pick a lightweight jogging stroller with one-hand folding, dependable wheel lock, and compact storage size so it works for road trips, daily walks, and travel.",
          },
          {
            question: "At what age can a toddler start using a balance bike?",
            answer: "Typically, toddlers can start using a balance bike around 18 months old, depending on their physical development and coordination.",
          },
          {
            question: "How does BalanceBikeToddler compare jogging strollers on all-terrain suspension and braking safety?",
            answer: "We start from the published specification sheet, not from our own instruments: whether the front wheel has a tracking lock (it prevents wobble at speed), what tire type and suspension the stroller ships with (air-filled rubber absorbs far more vibration than solid foam), and whether the brake is a hand lever with a parking lock that holds the stroller on an incline.",
          },
          {
            question: "How to select the right kids bikes and avoid hazardous bicycle braking systems?",
            answer: "Standfoot crotch inseam is the gold standard for sizing kids bikes. For beginners, the minimum saddle height should sit 2.5 cm below their inseam for flat-foot stability, while keeping total bike weight under 30% of your child's body weight. Regarding braking systems, safety audits strongly discourage pedal-back coaster brakes on kids bikes due to lack of modulation and launch-angle lockups; instead, choose specialized hand-brake levers engineered with a short grip-reach (≤42mm) for responsive, progressive stopping power.",
          },
          {
            question: "Are 3-wheel lean-to-steer kids scooter significantly safer than traditional 2-wheelers for toddlers?",
            answer: "Yes. The lean-to-steer mechanism on 3-wheel scooters provides superior lateral stability, preventing high-speed high-side flips while developing early vestibular balance in toddlers. For children under 3 years old, wide-deck, low-center-of-gravity 3-wheelers are overwhelmingly safer, while agile 2-wheel models are reserved for older kids with established balancing skills.",
          },
          {
            question: "How do you test kids electric scooter battery safety and speed limits?",
            answer: "We check battery insulation, overcharge protection, and parental cut-off controls first, then verify that the kids electric scooter speed stays within a beginner-safe range. Our review also looks for stable braking response and predictable low-speed handling.",
          },
          {
            question: "What age is appropriate for a kids electric scooter?",
            answer: "A kids electric scooter is best for children who already have steady balance and steering control. Younger toddlers should begin with a non-electric 3-wheel scooter first, then move up to electric models once they can manage turning, stopping, and posture reliably.",
          },
          {
            question: "How does BalanceBikeToddler evaluate battery safety, remote overrides, and roll stability for 4-wheel kids electric cars?",
            answer: "We compare what the manufacturer publishes and what regulators record: the stated battery protection (overcharge and short-circuit protection), the maximum speed the product claims, whether a parental remote override exists, how wide the chassis track is, and whether the model has appeared in any public recall or safety notice.",
          },
          {
            question: "How do low-quality kids bikes and ride-ons cause permanent skeletal and joint strain for a growing child?",
            answer: "Low-quality ride-ons often repurpose adult components, introducing dangerous mismatches. For example, excessive Q-Factors (wide pedal stance) force pediatric joints into inward-bowing (genu valgum) tracks, risking permanent cartilage wear. Additionally, solid EVA foam wheels lack pneumatic cushioning, delivering sharp vertical shocks straight up to a toddler's still-developing spine and delicate inner-ear structures.",
          },
        ],
      },
      runtimeLabels: {
        categoryNames: {
          joggingStroller: "Jogging Stroller",
          balanceBike: "Balance Bike",
          kidsBike: "Kids Bike",
          kidsElectricCar: "Kids Electric Car",
          kidsScooter: "Kids Scooters",
          stroller: "Stroller",
          featuredProduct: "Featured Product",
        },
        evaluating: "Evaluating",
        fallbackActive: "Fallback active",
        jsonLdHomeName: "BalanceBikeToddler Home",
      },
    },
    products: {
      breadcrumbsProducts: "PRODUCTS",
      heroTitle: "Expert Product Hub: All Kids' Bikes, Strollers & Kids Ride-On Toys",
      heroSubtitle: "Independent evidence-based evaluations for the toddler bike, balance bike toddler, twin stroller, and kids electric scooter — every model screened for safety, durability, and real-world family fit.",
      searchLabel: "Search Products",
      searchPlaceholder: "SEARCH PRODUCTS",
      sortLabel: "SORT ORDER",
      sortAria: "Sort products",
      sortOptions: {
        topRated: "🏆 TOP RATED",
        lightweight: "⚖️ LIGHTWEIGHT",
        luxuryFirst: "💰 LUXURY FIRST",
        bestValue: "💎 BEST VALUE",
      },
      categoriesLabel: "Categories",
      ageLabel: "Age Bridge",
      ageOptions: { all: "ALL", baby: "0-2 Y", toddler: "2-5 Y", child: "5+ Y" },
      priceLabel: "Price Filter",
      priceOptions: { all: "ALL", budget: "BUDGET", mid: "MID", premium: "PREMIUM" },
      noMatches: "No matches in global database",
      resetFilters: "Reset All Filters",
      expertPicks: "Expert Product Picks",
      metricsHint: "📊 Metrics index: ⭐ Score | 📦 Capacity limits | 🛡️ Compliance",
      allProductsLabel: "📁 All Products",
      filterFacets: {
        brandLabel: "Brand",
        selectBrand: "Select brand",
        frameLabel: "Frame",
        selectFrame: "Select frame material",
        tireLabel: "Tire",
        selectTire: "Select tire type",
        brakeLabel: "Brake",
        selectBrake: "Select braking system",
        wheelCountLabel: "Wheel Count",
        selectWheelCount: "Select wheel count",
        wheelLabel: "Wheel",
        selectWheel: "Select wheel size",
        certificationLabel: "Certification",
        selectCertification: "Select certification",
        allOption: "ALL",
      },
      topBadge: "★ OFFICIAL MOBILITY BASELINE DATABASE",
      seoPills: {
        balanceBikeToddler: "BALANCE BIKE",
        twinStroller: "STROLLER",
        toddlerBike: "KIDS BIKE",
        kidsScooter: "KIDS SCOOTER",
      },
      compareLimitTip: "Limit reached: You can compare up to 4 models. Please remove one first.",
      saveTips: {
        loginRequired: "Log in to save products.",
        removed: "Removed from saved list.",
        saved: "Saved. View it in your member center.",
      },
      productCard: {
        viewMetricsAriaPrefix: "View full metrics for",
        scoreTitle: "Score",
        capacityTitle: "Capacity",
        adminEditTitle: "Edit in Admin",
        adminEditLabel: "Admin Edit",
        compareAria: "Add to compare",
        saveAria: "Save product",
      },
      pagination: {
        prevPageAria: "Go to previous page",
        nextPageAria: "Go to next page",
        pageAriaPrefix: "Page",
        pageAriaTemplate: "Page {current} of {total}",
      },
      history: {
        title: "Recently Viewed Product",
        subtitle: "Pick up where you left off (cached locally in your browser)",
      },
      businessCopy: {
        descriptionTemplates: {
          kidsBikeZh: "这款专为幼童研发的专业儿童自行车采用高强度车架及科学防摔重心设计。 {base}",
          kidsBikeEn: "This toddler bike pairs a sturdy frame with confident braking. {base}",
          balanceBikeZh: "这台专业婴儿平衡车旨在安全锻炼儿童本体前庭系统和手腿协调力。 {base}",
          balanceBikeEn: "This ergonomic balance bike toddler leverages ultra-lightweight alloys for the ultimate safe learning experience. {base}",
          twinStrollerZh: "这款顶级双胞胎双人婴儿车的五点式防护设计和全地形减震系统给予两个宝宝全方位的舒适与放心。 {base}",
          twinStrollerEn: "This high-performance Twin Stroller incorporates state-of-the-art shock absorption and premium responsive seating for families with multiples. {base}",
          electricScooterZh: "作为一款专业且安全的儿童电动滑板车，它配备了母体优先遥控制动及安全限速熔断。 {base}",
          electricScooterEn: "Engineered as a kids electric scooter, this model ensures sensible velocity limits and responsive brakes. {base}",
        },
        generatedSummary: {
          travelZh: "适合出行场景的轻便旅行推车，强调紧凑收纳、机场携带与日常快速折叠。",
          travelSystemZh: "旅行系统套装，兼顾婴儿安全座椅衔接、家庭通勤与新生儿出行便利性。",
          joggerZh: "面向户外慢跑和公园路面的三轮推车，重点关注稳定性、轮组通过性与推行控制。",
          twinZh: "双座推车方案，适合双胞胎或二孩家庭，重点关注座舱空间与转向稳定性。",
          balanceZh: "儿童平衡车入门选择，帮助建立低速控车、转向协调与初期骑行信心。",
          scooterZh: "儿童滑板车方案，适合短途玩耍与平衡训练，重点关注转向反馈和低龄稳定性。",
          carSeatZh: "儿童安全座椅选择，重点关注安装兼容性、侧向防护与日常乘车安全。",
          defaultZh: "基于品类参数与家庭使用场景整理的候选产品，适合进一步比较重量、价格与安全配置。",
          travelEn: "Compact travel stroller for airport trips, fold-friendly storage, and everyday lightweight handling.",
          travelSystemEn: "Travel system bundle pairing stroller mobility with infant car seat compatibility for daily family trips.",
          joggerEn: "Jogging stroller option for park paths and active families, focused on stability, wheel control, and smoother pushing.",
          twinEn: "Twin stroller pick for twins or two-child families, balancing cabin space, steering stability, and shared outings.",
          balanceEn: "Toddler balance bike focused on early confidence, low-speed control, and first-ride coordination.",
          scooterEn: "Kids scooter option for short rides and balance practice, with emphasis on steering feedback and beginner stability.",
          carSeatEn: "Child car seat option focused on installation fit, side-impact protection, and everyday passenger safety.",
          defaultEn: "Curated product candidate for comparing weight, price, safety configuration, and family-use fit.",
        },
        capacity: {
          formattedZh: "{value} 磅 ({duty})",
          formattedEn: "{value}# ({duty})",
          defaults: {
            wagonDouble: { value: "150", duty: "H" },
            stroller: { value: "50", duty: "S" },
            bike: { value: "110", duty: "H" },
            fallback: { value: "150", duty: "H" },
          },
        },
        auditLabels: {
          sideImpactZh: "侧向防护结构认证",
          sideImpactEn: "SideImpact",
          allTerrainStableZh: "全地形避震稳定",
          allTerrainStableEn: "AllTerrain",
          allTerrainSafeZh: "全地形安全避震",
          allTerrainSafeEn: "AllTerrain",
          lowCogZh: "低重心控车安全",
          lowCogEn: "LowCOG",
        },
        logicTokens: {
          keywordPresence: {
            kidsBike: "toddler bike",
            balanceBike: "balance bike toddler",
            twinStroller: "double twin stroller",
            electricScooter: "kids electric scooter",
          },
          categorySignals: {
            stroller: ["stroller"],
            balance: ["balance"],
            bike: ["bike"],
            bicycle: ["bicycle"],
            wagonOrDouble: ["wagon", "double"],
            carSeatOrSafetySeat: ["car_seat", "safety_seat"],
            scooter: ["scooter"],
          },
          electricSignals: ["electric", "motorized", "battery", "e-scooter", "e-bike", "mx350"],
          twinSignals: ["twin", "double", "sibling", "double twin stroller", "twin stroller", "双人"],
          travelSignals: ["travel stroller", "lightweight stroller", "umbrella stroller", "compact stroller", "cabin", "portable", "travel", "lightweight", "umbrella", "轻便", "旅行", "便携"],
          heavySignals: ["jogger", "jogging", "double twin stroller", "double", "twin stroller", "twin", "双人", "慢跑"],
          balanceSignals: ["balance bike", "平衡车"],
          generatedSummarySignals: {
            travel: ["airplane", "airline", "compact", "travel"],
            travelSystem: ["car seat", "travel system", "infant"],
            jogger: ["jogger", "jogging", "runner"],
            twin: ["double", "twin"],
            balance: ["balance"],
            scooter: ["scooter"],
            carSeat: ["car seat"],
          },
          auditSignals: {
            suspension: ["suspension", "all-terrain", "shock"],
          },
        },
      },
    },
    reviews: {
      breadcrumb: "REVIEWS",
      badge: "★ EVIDENCE-BASED ANALYSIS & REVIEWS",
      heroTitle: "Expert Kids Bike, Stroller and Ride-On Toy Reviews",
      heroDescription: "Our portal specializes in source-cited stroller reviews, helping parents compare travel strollers, jogging strollers, kids dirt bikes, and safe toddler bikes. Every travel stroller, jogging stroller, kids dirt bike, and toddler bike we shortlist is compared on published specifications, public safety records, and aggregated owner feedback — never on paid placement. Read our direct stroller reviews below with complete biomechanical safety ratings.",
      smartFinderTitle: "Unsure which model fits your child best?",
      smartFinderDescription: "We map physical dimensions to safe geometry. Launch our interactive Smart Review Finder on the Buyer's Guide page to find ideal matches instantly!",
      smartFinderCta: "GO TO SMART FINDER TOOL ➔",
      sections: {
        strollerTitle: "Stroller Reviews: Travel Stroller & Jogging Stroller",
        strollerDesc: "Explore our latest stroller reviews to compare travel stroller models and high-speed jogging stroller variants. We evaluate travel stroller flight compactness and jogging stroller hub friction safety.",
        bikeTitle: "Kids Bike Reviews",
        bikeDesc: "Our pedal-assisted toddler bike reviews detail structural configurations. Compare toddler bike models by braking parameters, chain protection, and fork geometry.",
        balanceTitle: "Balance Bike Reviews",
        balanceDesc: "Discover top-rated infant ride-ons. Read detailed balance reviews focusing on child low centers of gravity, frame weight, and structural steering safety limits.",
        scooterTitle: "Kids Scooter Reviews",
        scooterDesc: "Kick-on scooter reviews verifying lean-to-steer rebound mechanisms and PU wear-resistant flashing wheel grids.",
        electricTitle: "Kids Electric Car Reviews",
        electricDesc: "Uncompromising kids dirt bike and ride-on reviews prioritizing electrical insulation parameters, motor thermal limits, and parental wireless kill locks.",
        noElectricData: "No electric car evaluations currently compiled.",
      },
      cta: {
        stroller: "Stroller Reviews ➔",
        bike: "Toddler Bike Audit ➔",
        balance: "Balance Ride Report ➔",
        scooter: "Kids Scooter Reviews ➔",
        product: "Product Reviews ➔",
      },
      standardsTitle: "Independent Rigor & Certification Compliance",
      standardsSubtitle: "BALANCEBIKETODDLER EVIDENCE STANDARDS",
      standardsDesc: "We stand on strict compliance. Every stroller, balance bike, and ride-on car is checked against manufacturer specifications, the relevant standard (ISO 8098 / ASTM F963 / EN 71), and public recall records. We receive 0% direct corporate backing, keeping our scores purely consumer-protective.",
      radarAriaLabel: "Scoring radar chart",
      reviewTypes: {
        single: "Best Travel Stroller",
        compare: "Best Jogging Stroller",
        value: "Balance Bike Reviews",
        ranking: "Stroller Reviews",
        safety: "Safety Audits",
      },
      reportBadges: {
        report: "REPORT",
        comparison: "COMPARISON",
        valuePick: "VALUE PICK",
        topRanking: "TOP RANKING",
        safetySpecs: "SAFETY SPECS",
        expertReport: "EXPERT REPORT",
      },
      detailTitleSuffix: "Review",
      summaryTitle: "Review Summary",
      prosTitle: "Pros",
      consTitle: "Cons",
      keywordPills: {
        travelStroller: "Travel Stroller",
        joggingStroller: "Jogging Stroller",
        balanceBike: "Balance Bike",
        kidsBike: "Toddler Bike",
        kidsScooter: "Kids Electric Scooter",
        kidsElectricCar: "Kids Electric Car",
      },
      businessCopy: {
        fallbackBrandZh: "该高端型号",
        verdictTemplates: {
          strollerZh: "【深度评测】{brand} {modelName} 采用抗震力学构造与顺畅微操设计。综合评分 {rating}，适合对舒适度要求高的家庭。",
          balanceZh: "【深度评测】{brand} 儿童平衡车在安全转弯限位与重心分布上设计到位。综合评分 {rating}，适合幼儿平衡觉早期发育。",
          bikeZh: "【深度评测】{brand} 双手刹儿童自行车重量适中、制动力线性。综合评分 {rating}，适合儿童安全骑行入门。",
          defaultZh: "【深度评测】{brand} 车辆安全框架厚实，结构与稳定性设计稳健。综合评分 {rating} 分，在同品类中可靠。",
          strollerEn: "The {cleanBrand} stroller stands out for highly responsive handling and airplane-friendly folding geometry. Scoring {rating} overall, its multi-terrain suspension is ideal for active parents seeking travel strollers.",
          balanceEn: "Engineering a lightweight solid frame, the {cleanBrand} balance bike ensures stable low-COG ride control and safety steering. Earning a {rating} overall mark, it is perfect for early balance skills training.",
          bikeEn: "Earning a robust {rating} safety rating, this {cleanBrand} kids bicycle features highly consistent brakes and dynamic pedal support, serving as a dependable choice for young riders.",
          defaultEn: "This {cleanBrand} model earns a {rating} overall score on our published-spec checklist, which weighs listed frame material, brake setup, and weight capacity as stated on the manufacturer's specification sheet.",
        },
        dynamicCta: {
          strollerZh: "阅读婴儿车深度审计报告 ➔",
          balanceZh: "阅读平衡车学步专项测议 ➔",
          scooterZh: "阅读滑板车安全性能报告 ➔",
          bikeZh: "阅读儿童自行车力学测评 ➔",
          defaultZh: "阅读完整产品测评报告 ➔",
          strollerEn: "Stroller Review ➔",
          balanceEn: "Balance Ride Report ➔",
          scooterEn: "Kids Scooter Review ➔",
          bikeEn: "Toddler Bike Audit ➔",
          defaultEn: "Product Review ➔",
        },
        logicTokens: {
          verdictCategorySignals: {
            stroller: ["stroller"],
            balance: ["balance"],
            bikeOrBicycle: ["bike", "bicycle"],
          },
          ctaSignals: {
            stroller: ["stroller", "jogger", "travel"],
            balance: ["balance"],
            scooter: ["scooter"],
            bikeOrBicycle: ["bike", "bicycle"],
          },
          focusSignals: {
            exclude: ["dirt bike", "dirtbike", "motocross", "motorcycle"],
            include: ["stroller", "balance", "bicycle", "bike", "scooter", "off-road", "off road"],
          },
          categoryBucketSignals: {
            stroller: ["stroller", "jogger"],
            strollerExclude: ["car_seat"],
            balance: ["balance"],
            scooter: ["scooter"],
            bikeExact: ["kids_bikes", "bicycle"],
            bikeExclude: ["balance", "tricycle", "scooter"],
          },
          commercialSeedSignals: {
            travel: ["yoyo", "travel stroller", "coast rider", "mompush"],
            jogger: ["bob gear", "jogging stroller", "jogger"],
            chiccoBravo: ["chicco", "bravo"],
          },
          floorSignals: {
            strollerLike: ["stroller", "wagon", "jogger"],
            balanceLike: ["balance"],
            bikeLike: ["bike", "bicycle", "kids_bikes"],
            bikeExclude: ["balance"],
            scooterLike: ["scooter"],
            travel: ["travel", "butterfly", "lightweight", "compact"],
            jogging: ["jogger", "jogging", "gt2", "expedition"],
            electricCarLike: ["electric", "car", "vehicle"],
          },
        },
      },
    },
    news: {
      breadcrumbGlobal: "GLOBAL NEWS",
      detailBack: "Back to News",
      detailSummary: "Summary: ",
      detailReadPrefix: "",
      detailViewsPrefix: "Views: ",
      guidesTitle: "BalanceBikeToddler: Recommended Safety Guides",
      guideBadge: "Authoritative Guide",
      guideRead: "Read Guide",
      closeReading: "Close Reading",
      heroBadge: "GLOBAL MOBILE SAFETY RESEARCH",
      heroTitle: "Latest News, Guides & Tips for Kids Bikes & Strollers",
      heroSubtitle: "Independent reporting on kids electric bike safety standards, electric dirt bike for kids launches, and foldable electric scooter commute trends — plus mechanical safety updates and regulatory recalls across the juvenile micro-mobility category.",
      categoryTabs: {
        all: "All Articles",
        newProduct: "New Launches",
        science: "Science & Tips",
        brandNews: "Brand News",
        industry: "Industry Trends",
      },
      noMatches: "No matches found.",
      latestTitle: "Latest Updates: Kids Electric Bike, Electric Dirt Bike for Kids & Foldable Electric Scooter Launches",
      latestDesc: "Follow kids electric bike safety standards, electric dirt bike for kids launches, and foldable electric scooter commute trends.",
      readMore: "read →",
      globalNewsSeoName: "Latest News, Guides & Tips for Kids Bikes & Strollers",
      fallbackSummary: "BalanceBikeToddler industry updates and safety insights.",
      fallbackContent: "Content in English is being updated. Please check back soon.",
      fallbackAuthor: "BalanceBikeToddler Editorial Team",
      fallbackReadTime: "5 min read",
      likeAria: "Like article",
      shareAria: "Share article",
      prevPageAria: "Go to previous page",
      nextPageAria: "Go to next page",
    },
    about: {
      breadcrumb: "ABOUT US",
      heroBadge: "ESTABLISHED IN 2026 · Independent Premium Platform",
      heroTitle: "BalanceBikeToddler Independent Kids' Mobility Reviews",
      heroDesc: "We audit jogging stroller, balance bike, toddler bike, and kids scooter safety with independent mechanical methods to answer one simple question: Is this truly safe for your child's growth?",
      partnershipTitle: "Partnerships & Cooperation",
      partnershipDesc: "We welcome meaningful collaborations that prioritize child safety. This includes data collaboration, industry report syndication, and media partnerships.",
      contactCta: "Contact Us",
    },
  },
};

export function getPageCopy(lang: Locale): PageCopy {
  return PAGE_COPY[lang] || PAGE_COPY.en;
}
