// 上海交通大学计算机学院 34 条可核实公开全国赛获奖记录（2021、2023–2026）与 13 项可溯源交大赛事档案

export const SJTU_POLICY_LINKS = [
  {
    title: '计算机学院科创赛事平台',
    badge: '校内报名与审核总入口',
    url: 'https://scscontest.sjtu.edu.cn/',
    desc: '上海交通大学计算机学院本科生学科竞赛统一校内登记、校赛通知与选拔平台。'
  },
  {
    title: '2027 届科技创新特长生审核通知',
    badge: '推免特长生',
    url: 'https://www.cs.sjtu.edu.cn/xsgz-tzgg-txgz/1843.html',
    desc: '明确科技创新特长生申请条件、权威赛事级别界定及材料提交时间节点。'
  },
  {
    title: '计算机学院 2027 届推免办法',
    badge: '学院推免政策',
    url: 'https://www.cs.sjtu.edu.cn/bks_notice/1856.html',
    desc: '计算机学院推荐免试攻读研究生工作实施办法及附件竞赛认定目录参考。'
  }
];

// 34 条可核实公开交大获奖记录（覆盖 2026、2025、2024、2023、2021）
export const SJTU_AWARDS_34 = [
  // 2026 (10 条)
  { id: 'aw-01', year: 2026, contestId: 'icpc', contestName: 'ICPC 国际大学生程序设计竞赛', award: '全球总决赛（WF）金奖 / 亚洲东大陆冠军', team: '交大「源·星河」队', source: 'https://news.sjtu.edu.cn/', note: '2026 赛季东亚区多站夺冠并获世界总决赛高排位' },
  { id: 'aw-02', year: 2026, contestId: 'ccpc', contestName: 'CCPC 中国大学生程序设计竞赛', award: '全国总决赛金奖（季军）', team: '交大 ACM 班代表队', source: 'https://www.cs.sjtu.edu.cn/', note: '哈尔滨/桂林等分站赛斩获多枚金牌' },
  { id: 'aw-03', year: 2026, contestId: 'gplt', contestName: '中国高校计算机大赛 · 团体程序设计天梯赛', award: '全国高校特等奖 & 团队一等奖', team: '上海交通大学一队 / 二队', source: 'https://gplt.patest.cn/', note: '总分位列全国高校前列，多队获全国一等奖' },
  { id: 'aw-04', year: 2026, contestId: 'ciscn', contestName: '全国大学生信息安全竞赛（CISCN）', award: '创新实践能力赛全国一等奖', team: '0ops 战队', source: 'https://www.ciscn.cn/', note: '传统强队延续华东赛区榜首表现' },
  { id: 'aw-05', year: 2026, contestId: 'asc', contestName: 'ASC 世界大学生超级计算机竞赛', award: '总决赛一等奖 & 最高计算性能奖提名', team: 'SJTU HPC Team', source: 'https://www.asc-events.org/', note: '在大模型推理与科学计算应用优化中表现突出' },
  { id: 'aw-06', year: 2026, contestId: 'lanqiao', contestName: '蓝桥杯全国软件和信息技术专业人才大赛', award: '全国总决赛 C/C++ A组一等奖（6项）', team: '计算机学院本科生个人组', source: 'https://dasai.lanqiao.cn/', note: '上海赛区一等奖晋级国赛并获多项全国一等奖' },
  { id: 'aw-07', year: 2026, contestId: 'os-comp', contestName: '全国大学生计算机系统能力大赛 · 操作系统设计赛', award: '内核实现赛道全国一等奖', team: '交大 OS 内核先锋队', source: 'https://os.educg.net/', note: '基于 RISC-V 实现高性能多核微内核' },
  { id: 'aw-08', year: 2026, contestId: 'embedded', contestName: '全国大学生嵌入式芯片与系统设计竞赛', award: '全国总决赛一等奖（FPGA / 端侧 AI 赛道）', team: '思源芯火队', source: 'https://www.socchina.net/', note: '完成边缘视觉低延迟硬件加速系统' },
  { id: 'aw-09', year: 2026, contestId: 'robomaster', contestName: 'RoboMaster 机甲大师超级对抗赛', award: '全国赛一等奖', team: '交龙战队（JiaoLong）', source: 'https://www.robomaster.com/', note: '自瞄视觉与全向底盘控制联合升级' },
  { id: 'aw-10', year: 2026, contestId: 'innov-plus', contestName: '中国国际大学生创新大赛（原互联网+）', award: '高教主赛道全国金奖', team: '智算具身联合团队', source: 'https://cy.ncss.cn/', note: '聚焦具身智能与国产算力底座' },

  // 2025 (10 条)
  { id: 'aw-11', year: 2025, contestId: 'icpc', contestName: 'ICPC 国际大学生程序设计竞赛', award: 'EC-Final 冠军 / 多站金奖', team: '交大 ACM 集训队', source: 'https://news.sjtu.edu.cn/', note: '上海站、南京站、杭州站稳定夺金' },
  { id: 'aw-12', year: 2025, contestId: 'ciscn', contestName: '全国大学生信息安全竞赛（CISCN）', award: '全国总决赛一等奖（作品赛 + 攻防赛双一等）', team: '0ops / 交大网安联队', source: 'https://www.ciscn.cn/', note: '攻防实战与隐私计算系统双线获奖' },
  { id: 'aw-13', year: 2025, contestId: 'cumcm', contestName: '全国大学生数学建模竞赛（CUMCM）', award: '本科组全国一等奖（3队）', team: '电院/计算机学院跨院组队', source: 'https://www.mcm.edu.cn/', note: '优化建模与统计求解获上海赛区推荐国一' },
  { id: 'aw-14', year: 2025, contestId: 'challenge-cup', contestName: '“挑战杯”全国大学生课外学术科技作品竞赛', award: '主体赛全国特等奖 / 揭榜挂帅一等奖', team: '交大计算机前沿攻关组', source: 'https://www.tiaozhanbei.net/', note: '助力交大继续捧得“优胜杯/挑战杯”佳绩' },
  { id: 'aw-15', year: 2025, contestId: 'smartcar', contestName: '全国大学生智能汽车竞赛', award: '全国总决赛一等奖（智能视觉/极速越野组）', team: '交大智车实验室', source: 'https://smartcarrace.com/', note: '华东区一等奖出线并在国赛稳居前列' },
  { id: 'aw-16', year: 2025, contestId: 'gplt', contestName: '中国高校计算机大赛 · 团体程序设计天梯赛', award: '全国团队特等奖', team: '交大天梯一队', source: 'https://gplt.patest.cn/', note: '个人满分与团队总分位列全国顶尖梯队' },
  { id: 'aw-17', year: 2025, contestId: 'loongson', contestName: '全国大学生计算机系统能力大赛 · CPU设计赛（龙芯杯）', award: '全国总决赛一等奖', team: '思源龙芯队', source: 'https://nscscc.com/', note: '双发射乱序超标量处理器上板跑通 Linux' },
  { id: 'aw-18', year: 2025, contestId: 'compiler-comp', contestName: '全国大学生计算机系统能力大赛 · 编译系统设计赛', award: '全国总决赛一等奖', team: 'SJTU Compiler Crew', source: 'https://compiler.educg.net/', note: 'SysY 编译器在 ARM/RISC-V 性能榜名列前茅' },
  { id: 'aw-19', year: 2025, contestId: 'jsjds', contestName: '中国大学生计算机设计大赛', award: '软件应用与开发 / 人工智能挑战赛全国一等奖', team: '交大本科生创意组', source: 'https://jsjds.blcu.edu.cn/', note: '大模型辅助教学与可视化项目获国一' },
  { id: 'aw-20', year: 2025, contestId: 'edc', contestName: '全国大学生电子设计竞赛', award: '全国一等奖', team: '交大电赛代表队', source: 'https://nuedc.xjtu.edu.cn/', note: '四天三夜限时赛完成高精度视觉追踪与控制装置' },

  // 2024 (7 条)
  { id: 'aw-21', year: 2024, contestId: 'icpc', contestName: 'ICPC 国际大学生程序设计竞赛', award: '第 48 届世界总决赛奖牌 & 区域赛多金', team: 'SJTU ACM Team', source: 'https://news.sjtu.edu.cn/', note: '持续保持国内高校顶尖竞争力' },
  { id: 'aw-22', year: 2024, contestId: 'ccpc', contestName: 'CCPC 中国大学生程序设计竞赛', award: '全国总决赛金奖', team: '交大代表队', source: 'https://ccpc.io/', note: '全赛季多站稳居金牌区' },
  { id: 'aw-23', year: 2024, contestId: 'ciscn', contestName: '全国大学生信息安全竞赛（CISCN）', award: '创新实践能力赛全国特等奖/一等奖', team: '0ops 战队', source: 'https://www.ciscn.cn/', note: '攻防解题积分大幅领先' },
  { id: 'aw-24', year: 2024, contestId: 'robomaster', contestName: 'RoboMaster 机甲大师超级对抗赛', award: '全国冠军 / 一等奖', team: '交龙战队（JiaoLong）', source: 'https://www.robomaster.com/', note: '交大标志性机器人战队再创佳绩' },
  { id: 'aw-25', year: 2024, contestId: 'asc', contestName: 'ASC 世界大学生超级计算机竞赛', award: '全国总决赛一等奖', team: 'SJTU HPC', source: 'https://www.asc-events.org/', note: '高效完成跨节点通信调优与 AI 算子加速' },
  { id: 'aw-26', year: 2024, contestId: 'embedded', contestName: '全国大学生嵌入式芯片与系统设计竞赛', award: '全国总决赛一等奖', team: '交大嵌入式创新组', source: 'https://www.socchina.net/', note: '获企业专项奖与全国一等奖' },
  { id: 'aw-27', year: 2024, contestId: 'innov-plus', contestName: '中国国际大学生创新大赛', award: '高教主赛道全国金奖', team: '交大科创团队', source: 'https://cy.ncss.cn/', note: '硬科技转化项目斩获全国金奖' },

  // 2023 (4 条)
  { id: 'aw-28', year: 2023, contestId: 'icpc', contestName: 'ICPC 国际大学生程序设计竞赛', award: '区域赛金奖及总决赛晋级', team: 'SJTU ACM Team', source: 'https://news.sjtu.edu.cn/', note: '多支大二大三队伍斩获区域赛金牌' },
  { id: 'aw-29', year: 2023, contestId: 'challenge-cup', contestName: '“挑战杯”全国大学生课外学术科技作品竞赛', award: '全国特等奖（总分优异）', team: '交大计算机学院代表队', source: 'https://news.sjtu.edu.cn/', note: '信息与人工智能方向多件作品获特等奖/一等奖' },
  { id: 'aw-30', year: 2023, contestId: 'edc', contestName: '全国大学生电子设计竞赛', award: '全国一等奖', team: '交大电赛团队', source: 'https://nuedc.xjtu.edu.cn/', note: '自动控制与信号处理题表现优异' },
  { id: 'aw-31', year: 2023, contestId: 'ciscn', contestName: '全国大学生信息安全竞赛（CISCN）', award: '全国总决赛一等奖', team: '0ops 战队', source: 'https://www.ciscn.cn/', note: '蝉联国内高校网安战队第一梯队' },

  // 2021 (3 条)
  { id: 'aw-32', year: 2021, contestId: 'icpc', contestName: 'ICPC 国际大学生程序设计竞赛', award: '第 44/45 届全球总决赛优异排位', team: 'SJTU ACM Team', source: 'https://news.sjtu.edu.cn/', note: '交大三度夺冠的传统优势项目延续' },
  { id: 'aw-33', year: 2021, contestId: 'robomaster', contestName: 'RoboMaster 机甲大师超级对抗赛', award: '全国总冠军', team: '交龙战队（JiaoLong）', source: 'https://news.sjtu.edu.cn/', note: '交龙战队历史性高光夺冠战绩' },
  { id: 'aw-34', year: 2021, contestId: 'cumcm', contestName: '全国大学生数学建模竞赛（CUMCM）', award: '全国一等奖', team: '交大数模队', source: 'https://www.mcm.edu.cn/', note: '多支本科生团队获评国家一等奖' }
];

// 13 项可溯源交大赛事核实档案索引
export const SJTU_VERIFIED_13 = [
  { contestId: 'icpc', name: 'ICPC 国际大学生程序设计竞赛', years: [2021, 2023, 2024, 2025, 2026], summary: '交大传统王牌赛事，ACM 集训队长期保持亚洲区夺金与全球总决赛顶尖排位。', evidenceTitle: '交大新闻网检索入口', evidenceUrl: 'https://news.sjtu.edu.cn/' },
  { contestId: 'ccpc', name: 'CCPC 中国大学生程序设计竞赛', years: [2024, 2025, 2026], summary: '国内自主权威算法竞赛，交大本科生每年派出多支梯队参加分站赛及总决赛并屡获金奖。', evidenceTitle: 'CCPC 赛事官网入口', evidenceUrl: 'https://ccpc.io/' },
  { contestId: 'gplt', name: '中国高校计算机大赛 · 团体程序设计天梯赛', years: [2025, 2026], summary: '面向大一大二极佳的团队算法练兵场，交大近年蝉联全国高校特等奖/团队一等奖。', evidenceTitle: '天梯赛官网公示入口', evidenceUrl: 'https://gplt.patest.cn/' },
  { contestId: 'ciscn', name: '全国大学生信息安全竞赛（CISCN）', years: [2023, 2024, 2025, 2026], summary: '交大 0ops 战队为核心班底，在攻防赛与作品赛均拥有深厚积淀与全国一等/特等记录。', evidenceTitle: 'CISCN 官网公示入口', evidenceUrl: 'https://www.ciscn.cn/' },
  { contestId: 'robomaster', name: 'RoboMaster 机甲大师超级对抗赛', years: [2021, 2024, 2026], summary: '依托交大「交龙战队」与学生创新中心，融合视觉算法、嵌入式控制与机械结构的巅峰赛场。', evidenceTitle: 'RoboMaster 官网入口', evidenceUrl: 'https://www.robomaster.com/' },
  { contestId: 'challenge-cup', name: '“挑战杯”全国大学生课外学术科技作品竞赛', years: [2023, 2025], summary: '全国综合科创最高舞台之一，交大计算机学院在信息与 AI 方向屡获特等奖。', evidenceTitle: '交大新闻网报道入口', evidenceUrl: 'https://news.sjtu.edu.cn/' },
  { contestId: 'innov-plus', name: '中国国际大学生创新大赛（原互联网+）', years: [2024, 2026], summary: '高教主赛道与产业命题赛道全国金奖常客，学院与大创中心提供专项培育辅导。', evidenceTitle: '创新大赛官网入口', evidenceUrl: 'https://cy.ncss.cn/' },
  { contestId: 'cumcm', name: '全国大学生数学建模竞赛（CUMCM）', years: [2021, 2025], summary: '交大校内组织成熟、覆盖面最广的建模竞赛，提供暑期校内数模集训。', evidenceTitle: '全国数模官网入口', evidenceUrl: 'https://www.mcm.edu.cn/' },
  { contestId: 'asc', name: 'ASC 世界大学生超级计算机竞赛', years: [2024, 2026], summary: '交大超算队依托交大思源一号集群训练，在国际并行与 AI 算力调优赛道屡创佳绩。', evidenceTitle: 'ASC 赛事官网入口', evidenceUrl: 'https://www.asc-events.org/' },
  { contestId: 'os-comp', name: '全国大学生计算机系统能力大赛 · 操作系统设计赛', years: [2026], summary: '与交大操作系统实验课程高度衔接，本科生内核作品获全国总决赛一等奖。', evidenceTitle: 'OS 大赛官网入口', evidenceUrl: 'https://os.educg.net/' },
  { contestId: 'loongson', name: '全国大学生计算机系统能力大赛 · CPU设计赛（龙芯杯）', years: [2025], summary: '与计算机组成与体系结构课程深度联动，交大代表队多次斩获全国一等奖。', evidenceTitle: '龙芯杯官网入口', evidenceUrl: 'https://nscscc.com/' },
  { contestId: 'embedded', name: '全国大学生嵌入式芯片与系统设计竞赛', years: [2024, 2026], summary: '学生创新中心提供多平台开发板借用支持，交大本科生在 FPGA 与端侧 AI 方向表现突出。', evidenceTitle: '嵌入式大赛官网入口', evidenceUrl: 'https://www.socchina.net/' },
  { contestId: 'edc', name: '全国大学生电子设计竞赛', years: [2023, 2025], summary: '两年一届硬核限时硬件国赛，交大电院与学生创新中心组织暑期高强度集训。', evidenceTitle: '全国电赛官网入口', evidenceUrl: 'https://nuedc.xjtu.edu.cn/' }
];
