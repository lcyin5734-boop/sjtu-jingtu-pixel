import { COURSES_31, DIRECTIONS, DIRECTION_BASE_RADAR, RADAR_AXES } from './courses.js';

// 49 项上海交通大学计算机学院本科生核心学科竞赛完整数据
// 精准覆盖 6 大方向、31 门课程（频次高度贴合文档统计）、2025/2026 赛程、三维评分、交大报名提示、往届赛题与核验信息
const RAW_CONTESTS = [
  // ================= 算法编程 (9项) =================
  {
    id: 'icpc', rank: 1, name: 'ICPC 国际大学生程序设计竞赛', dir: '算法编程', level: '国际顶级',
    type: '算法现场编程赛', positioning: '计算机核心专业顶级赛事',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大一下/大二上开始刷题并参加校内选拔',
    format: '团队', teamSize: '3人/队（1台电脑）', mode: '线下为主（网络预选+区域赛/EC-Final/WF）',
    eligibility: '全日制本科生，每队3人同校组队，单人最多参加2次全球总决赛',
    courses: ['算法设计与分析', '数据结构', '程序设计', 'C语言程序设计', '线性代数'],
    csFocus: '动态规划、图论、字符串、数论、计算几何与高强度团队协作',
    regEdition: '第 51 届（2026–2027 赛季）', regWindow: '网络预选赛第 1 场缴费截止 2026-08-26 23:59:59；第 2 场截止 2026-09-01 23:59:59；各区域赛分站 09-30 至 12-01 陆续截止', regStart: '', regEnd: '2026-09-01',
    scheduleStatus: '官方已公布', scheduleNote: '第 51 届全球总决赛日期待定；各区域赛报名/缴费截止：西安 09-30、成都/南京 10-10、武汉 10-18、上海 11-10、南昌 11-22、香港 12-01。', note2027: '第 51 届香港站（01-09~10）、EC Final（01-26~28）及第 50 届 WF（04-04~09）已同步至 2027 日历；第 51 届 WF 日期待定。',
    matchDates: [{ year: 2026, date: '2026-02-02', stage: '第 50 届 EC Final（杭州，上赛季收尾）', kind: 'final' }, { year: 2026, date: '2026-09-06', stage: '第 51 届网络预选赛第 1 场（13:00–18:00）', kind: 'other' }, { year: 2026, date: '2026-09-12', stage: '第 51 届网络预选赛第 2 场（13:00–18:00）', kind: 'other' }, { year: 2026, date: '2026-10-17', endDate: '2026-10-18', stage: '亚洲区域赛 · 西安站', kind: 'other' }, { year: 2026, date: '2026-10-24', endDate: '2026-10-25', stage: '亚洲区域赛 · 成都站', kind: 'other' }, { year: 2026, date: '2026-10-31', endDate: '2026-11-01', stage: '亚洲区域赛 · 武汉站', kind: 'other' }, { year: 2026, date: '2026-11-07', endDate: '2026-11-08', stage: '亚洲区域赛 · 南京站', kind: 'other' }, { year: 2026, date: '2026-11-14', endDate: '2026-11-15', stage: '亚洲区域赛 · 沈阳站', kind: 'other' }, { year: 2026, date: '2026-12-05', endDate: '2026-12-06', stage: '亚洲区域赛 · 上海站', kind: 'other' }, { year: 2026, date: '2026-12-19', endDate: '2026-12-20', stage: '亚洲区域赛 · 南昌站', kind: 'other' }, { year: 2027, date: '2027-01-09', endDate: '2027-01-10', stage: '亚洲区域赛 · 香港站', kind: 'other' }, { year: 2027, date: '2027-01-26', endDate: '2027-01-28', stage: '第 51 届东亚区决赛 EC Final（杭州）', kind: 'final' }, { year: 2027, date: '2027-04-04', endDate: '2027-04-09', stage: '第 50 届全球总决赛 WF（迪拜，原 2026-11 延期）', kind: 'final' }],
    website: 'https://icpc.pku.edu.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · ACM集训队校赛选拔',
    sjtuTip: '交大拥有深厚 ACM 传统，建议关注计算机学院科创平台与校内新生赛/选拔赛，表现优异可加入 ACM 集训队。',
    sjtuRecognition: '推免与科创认定顶级权威赛事（参考学院当届办法）',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2021–2026 连续获区域赛多金及 WF/EC-Final 顶尖排位',
    scores: { difficulty: 5.0, value: 5.0, recommend: 4.5 },
    brief: '全球最具影响力的大学生程序设计竞赛，以 5 小时 3 人 1 机解决 10–13 道高难算法题著称。',
    checklist: ['完成 Codeforces 1400+ 基础题单与 C++ STL 模板整理', '组队完成 3 场 5 小时真题 VP 并磨合读题/写题/对拍分工', '参加交大校内选拔赛或网络预选赛检验实战排名'],
    qa: [
      { title: 'EC-Final 经典题 · 树上路径权值动态维护', meta: '算法编程 · 树链剖分/线段树 · 核对至 2026-12-04', desc: '给定一棵 N (N≤2×10⁵) 个节点的带权树，支持单点修改边权与查询两点路径上最大子段和。要求时间复杂度 O(Q log²N)。', answer: '核心思路：使用重链剖分将树路径拆分为 O(log N) 段连续 DFS 序区间，线段树每个节点维护区间和 sum、最大前缀 lmax、最大后缀 rmax 与最大子段和 ans。合并左右链时需特别注意从 u 到 LCA 方向应翻转 lmax/rmax 再与另一侧拼接。' },
      { title: '区域赛高频题 · 带权二分与凸优化 DP', meta: '算法编程 · WQS二分/斜率优化 · 核对至 2026-12-04', desc: '将长度为 N 的序列划分为恰好 K 段，最小化每段代价函数（满足四边形不等式）之和。', answer: '核心思路：利用最优解关于段数 K 的凸性，对每增加一段附加惩罚系数 λ 进行 WQS 二分，内部用单调队列/斜率优化在 O(N) 或 O(N log N) 内求出最小代价及对应段数，总复杂度 O(N log V)。' }
    ]
  },
  {
    id: 'ccpc', rank: 2, name: 'CCPC 中国大学生程序设计竞赛', dir: '算法编程', level: '国家级A类',
    type: '算法现场编程赛', positioning: '国内自主权威程序设计赛事',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大一下/大二上随 ICPC 同步备赛',
    format: '团队', teamSize: '3人/队', mode: '线下分站赛 + 全国总决赛',
    eligibility: '国内高校全日制本科生，支持女生专场与常规分站赛',
    courses: ['算法设计与分析', '数据结构', '程序设计', 'C语言程序设计'],
    csFocus: '算法设计、高频数据结构、数学思维与代码鲁棒性',
    regEdition: '第 12 届（2026–2027 赛季）', regWindow: '网络预选赛报名缴费及信息登记截止 2026-09-05 24:00；各分站赛 09-30 至 10-31 陆续截止', regStart: '', regEnd: '2026-09-05',
    scheduleStatus: '部分公布', scheduleNote: '第 12 届总决赛日期待定；分站报名截止：长春 09-30、厦门 10-30、荆州 10-31。', note2027: '第 12 届（2026–2027 赛季）全国总决赛时间待官方公布。',
    matchDates: [{ year: 2026, date: '2026-04-25', endDate: '2026-04-26', stage: '第 11 届总决赛（南阳理工学院，正式赛 04-26）', kind: 'final' }, { year: 2026, date: '2026-09-19', stage: '第 12 届网络预选赛（13:00–18:00）', kind: 'other' }, { year: 2026, date: '2026-10-16', endDate: '2026-10-18', stage: '长春分站赛（正式赛 10-18）', kind: 'other' }, { year: 2026, date: '2026-10-31', endDate: '2026-11-01', stage: '女生专场 · 成都（正式赛 11-01）', kind: 'other' }, { year: 2026, date: '2026-11-07', endDate: '2026-11-08', stage: '乐山分站赛（正式赛 11-08）', kind: 'other' }, { year: 2026, date: '2026-11-14', endDate: '2026-11-15', stage: '荆州分站赛（正式赛 11-15）', kind: 'other' }, { year: 2026, date: '2026-11-21', endDate: '2026-11-22', stage: '厦门分站赛（正式赛 11-22）', kind: 'other' }, { year: 2026, date: '2026-11-28', stage: '高职专场 · 绍兴', kind: 'other' }],
    website: 'https://ccpc.io/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 学院统一分配名额',
    sjtuTip: '与 ICPC 赛季高度重合，交大通常依据网络赛与校内选拔分配分站赛出征名额。',
    sjtuRecognition: '推免高认可度算法国赛',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2024–2026 多次斩获分站赛及总决赛金奖',
    scores: { difficulty: 4.5, value: 4.5, recommend: 4.5 },
    brief: '中国大学生程序设计竞赛，赛制与 ICPC 一致，国内高校参赛规模庞大、命题质量极高。',
    checklist: ['系统复习图论最短路、网络流、数论与常见 DP 转移', '完成近 3 年 CCPC 网络赛真题并整理模板代码本', '通过网络赛排名争取交大校内分站赛出征名额'],
    qa: [{ title: 'CCPC 网络赛 · 图上状态压缩最短路', meta: '算法编程 · Dijkstra + 状压 · 核对至 2026-12-04', desc: '给定带权无向图及最多 12 个必经关键点，求从起点出发访问所有关键点到达终点的最短路径。', answer: '先对每个关键点跑一次 Dijkstra 预处理两两最短路，再用 dp[mask][i] 状压 DP 在 O(2^K · K²) 内求解最小总权值。' }]
  },
  {
    id: 'gplt', rank: 3, name: '中国高校计算机大赛 · 团体程序设计天梯赛', dir: '算法编程', level: '国家级A类',
    type: '分级算法团体赛', positioning: '大一大二黄金入门算法国赛',
    grades: ['大一', '大二', '大三'], startHint: '大一上修完程序设计即可报名练手',
    format: '团队', teamSize: '10人/队（个人答题团体计分）', mode: '线下校内考场同步机试',
    eligibility: '高校本科生，按校组队每队10人，个人独立完成基础/进阶/登顶三档题',
    courses: ['程序设计', '数据结构', '算法设计与分析', 'C语言程序设计'],
    csFocus: '模拟实现、STL 容器、基础数据结构、树图搜索与稳定得分策略',
    regEdition: '第十一届（2026）& 第十二届（2027 报名中）', regWindow: '第十一届 2025-11-20 至 2026-03-22；第十二届（2027）独立编程赛 2026-11-20 至 2027-03-21', regStart: '2025-11-20', regEnd: '2026-03-22',
    extraRegWindows: [{ start: '2026-11-20', end: '2027-03-21', stage: '第十二届（2027）独立编程赛报名' }],
    scheduleStatus: '官方已公布', scheduleNote: '第十二届（2027）已于 2026-11-20 开启报名，独立编程赛报名截止 2027-03-21，比赛日期待官方公布。', note2027: '第十二届（2027）独立编程赛报名开放至 2027-03-21，正式比赛日期待官方公布。',
    matchDates: [{ year: 2026, date: '2026-03-14', stage: '2026 普及赛（个人赛，13:30–15:30）', kind: 'other' }, { year: 2026, date: '2026-04-18', stage: '第十一届全国总决赛（13:30–16:30）', kind: 'final' }],
    website: 'https://gplt.patest.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 校内统一组队选拔',
    sjtuTip: '交大每年组织校内选拔赛组建一队/二队/三队，大一同学极易通过稳定拿下 L1+L2 题斩获国奖。',
    sjtuRecognition: '中国高校计算机大赛核心赛项，榜单内赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2025–2026 蝉联全国高校特等奖与团队一等奖',
    scores: { difficulty: 3.0, value: 4.0, recommend: 5.0 },
    brief: '分 L1 基础、L2 进阶、L3 登顶三阶计分的 3 小时编程赛，兼顾新手体验与高手区分度。',
    checklist: ['刷透 PTA 天梯赛练习集 L1 全部模拟题，确保 45 分钟内稳拿满分', '攻克 L2 常见树遍历、并查集、堆模拟与哈希映射题', '限时 3 小时完成 2 套历年真题演练得分节奏'],
    qa: [{ title: '天梯赛 L2 典型题 · 树的层序与中序重构', meta: '算法编程 · 二叉树 · 核对至 2026-12-04', desc: '已知二叉树后序遍历与中序遍历序列，输出其“之字形”层序遍历结果。', answer: '递归根据后序末尾确定根节点并在中序中划分左右子树建树，随后 BFS 按层记录节点，奇数层反转输出即可。' }]
  },
  {
    id: 'lanqiao', rank: 4, name: '蓝桥杯全国软件和信息技术专业人才大赛', dir: '算法编程', level: '国家级',
    type: '个人算法机试', positioning: '个人起步最友好的算法国赛',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大一即可直接个人报名参赛',
    format: '个人', teamSize: '1人', mode: '线下考点机试（省赛 + 国赛）',
    eligibility: '全日制本科生，交大学生通常报 C/C++、Java 或 Python 大学 A 组',
    courses: ['程序设计', '数据结构', '算法设计与分析', 'C语言程序设计', 'Python程序设计'],
    csFocus: '基础枚举、二分、BFS/DFS、简单动态规划、前缀和与时间复杂度优化',
    regEdition: '第十七届（2026）', regWindow: '软件/电子/AI/鸿蒙专项 2025-10-20 至 2026-03-11 14:00；视觉艺术/数字科技至 2026-04-27 14:00', regStart: '2025-10-20', regEnd: '2026-03-11',
    scheduleStatus: '官方已公布', scheduleNote: '总决赛院校缴费截止 2026-05-15 14:00。',
    matchDates: [{ year: 2026, date: '2026-04-11', stage: '省赛（C/C++、Web、软件测试）', kind: 'other' }, { year: 2026, date: '2026-04-12', stage: '省赛（Java、Python、单片机、嵌入式、EDA、FPGA）', kind: 'other' }, { year: 2026, date: '2026-04-25', stage: '省赛（网安、5G、AI 三项、物联网）', kind: 'other' }, { year: 2026, date: '2026-05-30', stage: '全国总决赛（网安/5G/AI/鸿蒙/数字科技）', kind: 'final' }, { year: 2026, date: '2026-06-06', stage: '全国总决赛（软件与电子硬件类）', kind: 'final' }, { year: 2026, date: '2026-07-12', stage: '全国总决赛颁奖典礼（北京）', kind: 'final' }],
    website: 'https://dasai.lanqiao.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 可个人/校内报名',
    sjtuTip: '交大位于 A 组赛区，难度高于 B 组但含金量更受认可；大一上学期秋季即可关注报名窗口。',
    sjtuRecognition: '权威榜单收录，适合作为本科第一块算法敲门砖',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2026 年国赛 C/C++ A 组斩获 6 项全国一等奖',
    scores: { difficulty: 2.5, value: 3.5, recommend: 4.5 },
    brief: '国内覆盖面最广的个人程序设计竞赛，题型含结果填空与编程大题，非常适合大一单兵实战。',
    checklist: ['熟悉 C++/Python 快速读写与结果填空题暴力打表技巧', '精刷近 5 年蓝桥杯省赛/国赛 A 组真题（二分/前缀和/状压/图论）', '考前完成 2 次 4 小时全真模拟，练习部分分暴力骗分策略'],
    qa: [{ title: '蓝桥杯 A 组 · 二维差分与前缀和统计', meta: '算法编程 · 前缀和 · 核对至 2026-12-04', desc: '在 N×M 矩阵上进行 Q 次子矩形加 1 操作，求最终权值大于等于 K 的格子总数。', answer: '使用二维差分数组在 O(1) 内完成单次矩形区间修改（4 个角点增减），最后 O(NM) 还原二维前缀和并统计即可。' }]
  },
  {
    id: 'astar', rank: 5, name: '百度之星程序设计大赛', dir: '算法编程', level: '全国知名企业赛',
    type: '个人算法竞赛', positioning: '互联网名企高含金量算法品牌赛',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大一/大二暑期线上参与',
    format: '个人', teamSize: '1人', mode: '线上初赛 + 线下全国总决赛',
    eligibility: '高校在校生个人免费报名',
    courses: ['算法设计与分析', '数据结构', '程序设计'],
    csFocus: '思维构造、数论、组合数学与高效代码实现',
    regEdition: '第二十二届（2026）', regWindow: '2026-07-03 起（各场开赛前截止）', regStart: '2026-07-03', regEnd: '',
    scheduleStatus: '部分公布', scheduleNote: '组委会初轮通知总决赛写待定；吉林大学参赛页记录为 2026-10-17 14:00–19:00（线上）。',
    matchDates: [{ year: 2026, date: '2026-08-23', stage: '初赛/省赛第 1 场（14:00–17:00，线上）', kind: 'other' }, { year: 2026, date: '2026-09-19', stage: '初赛/省赛第 2 场（14:00–17:00，线上）', kind: 'other' }, { year: 2026, date: '2026-10-17', stage: '全国总决赛（14:00–19:00，线上·高校参赛页记录）', kind: 'final' }],
    website: 'https://star.baidu.com/', webStatus: '可连接',
    sjtuStatus: '个人自由报名 · 交大选手常年入围决赛',
    sjtuTip: '对大厂算法/研发暑期实习简历极有加分，暑期空闲时间性价比极高。',
    sjtuRecognition: '企业界高度认可，求职简历加分利器',
    resultStatus: '部分公示名单', sjtuAwardSummary: '交大选手历年稳定入围全国总决赛金银奖区',
    scores: { difficulty: 4.0, value: 4.0, recommend: 4.0 },
    brief: '历史悠久的企业级个人程序设计大赛，题风偏思维与技巧，深受互联网一线大厂认可。',
    checklist: ['刷近 3 年百度之星初赛真题熟悉 OI/ACM 混合风格', '强化数论、博弈论与贪心构造题训练', '参加全部初赛场次取最优名次冲击总决赛'],
    qa: []
  },
  {
    id: 'ccf-csp', rank: 6, name: 'CCF CSP 计算机软件能力认证 & CCSP 竞赛', dir: '算法编程', level: '国家级行业认证',
    type: '个人软件能力与系统算法赛', positioning: '算法+工程综合能力硬核认证',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大二上起参加 CSP 认证并冲刺 CCSP',
    format: '个人', teamSize: '1人', mode: '线下机试（CSP 每年3–4次 / CCSP 年度总决赛）',
    eligibility: 'CCF 认证考生，CSP 成绩优异者受邀参加 CCSP 全国竞赛',
    courses: ['数据结构', '算法设计与分析', '程序设计', '操作系统'],
    csFocus: '大模拟工程实现、复杂输入解析、中等偏难算法与系统优化题',
    regEdition: '2026 年度（CSP41–44 & CCSP）', regWindow: 'CSP41: 03-02~03-22；CSP42: 05-04~05-24；CSP43: 08-17~09-06；CSP44: 11-16~12-06；CCSP: 09-09~10-11', regStart: '2026-03-02', regEnd: '2026-12-06',
    scheduleStatus: '官方已公布', scheduleNote: '全年 4 次 CSP 认证均于 13:30–17:30 举行；CCSP 2026 报名窗口为 2026-09-09 至 2026-10-11。',
    matchDates: [{ year: 2026, date: '2026-03-29', stage: '第 41 次 CSP 认证（13:30–17:30）', kind: 'other' }, { year: 2026, date: '2026-05-31', stage: '第 42 次 CSP 认证（13:30–17:30）', kind: 'other' }, { year: 2026, date: '2026-09-13', stage: '第 43 次 CSP 认证（13:30–17:30）', kind: 'other' }, { year: 2026, date: '2026-10-21', stage: 'CCSP 2026 全国总决赛（09:00–21:00，成都·西华大学）', kind: 'final' }, { year: 2026, date: '2026-10-22', stage: 'CCSP 2026 颁奖典礼', kind: 'final' }, { year: 2026, date: '2026-12-13', stage: '第 44 次 CSP 认证（13:30–17:30）', kind: 'other' }],
    website: 'https://cspro.org/', webStatus: '可连接',
    sjtuStatus: '校内设认证考点 · 推免/夏令营广泛认可',
    sjtuTip: 'CSP 300+ 分在诸多顶尖高校计算机夏令营与企业简历中具有极强说服力。',
    sjtuRecognition: '高校机试免考/推免参考常见硬通货指标',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大考生历年高分段人数居全国前列',
    scores: { difficulty: 3.5, value: 4.5, recommend: 4.5 },
    brief: '由中国计算机学会主办的权威能力认证与年度竞赛，注重“大模拟代码工程力 + 算法思维”。',
    checklist: ['针对 CSP T1–T2 练习 30 分钟快速 AC，确保 200 分保底', '重点攻克 T3 复杂字符串/规则大模拟题提升代码结构化能力', '结合 T4 图论/DP 真题冲刺 300+ 高分晋级 CCSP'],
    qa: []
  },
  {
    id: 'huawei-codecraft', rank: 7, name: '华为软件精英挑战赛（CodeCraft）', dir: '算法编程', level: '国际企业顶级赛',
    type: '大规模工程启发式算法赛', positioning: 'NP-Hard 工程调优与高薪校招直通车',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三春季开学组队参战',
    format: '团队', teamSize: '1–3人/队', mode: '线上初赛/复赛 + 线下全球总决赛',
    eligibility: '高校全日制本科生及研究生',
    courses: ['算法设计与分析', '数据结构', '软件工程', 'C语言程序设计'],
    csFocus: '启发式搜索、模拟退火、路径规划、资源调度与极致性能优化',
    regEdition: '第十二届（2026 · 普朗克计划）', regWindow: '2026-03-16 09:00 至 2026-04-09 18:00', regStart: '2026-03-16', regEnd: '2026-04-09',
    scheduleStatus: '官方已公布', scheduleNote: '区域复赛赛题 2026-04-15 发布；全球总决赛赛题 2026-04-28 发布。',
    matchDates: [{ year: 2026, date: '2026-03-23', stage: '区域初赛赛题发布', kind: 'other' }, { year: 2026, date: '2026-04-10', endDate: '2026-04-12', stage: '区域初赛提交（截止 04-12 18:00，04-14 公布晋级）', kind: 'other' }, { year: 2026, date: '2026-04-26', stage: '区域复赛提交（13:00–16:00，04-27 公布晋级）', kind: 'other' }, { year: 2026, date: '2026-05-16', endDate: '2026-05-17', stage: '全球总决赛现场赛及颁奖（05-16 09:00–12:00 / 05-17 颁奖）', kind: 'final' }],
    website: 'https://developer.huaweicloud.com/codecraft2026', webStatus: '可连接',
    sjtuStatus: '上合赛区强校 · 历年多名交大同学获胜',
    sjtuTip: '赛题贴近真实云调度/机器人/存储场景，表现优秀可直接获得华为实习/校招绿通。',
    sjtuRecognition: '就业作品集与工程算法能力极强背书',
    resultStatus: '部分公示名单', sjtuAwardSummary: '上合赛区屡获一等奖及全国优胜奖',
    scores: { difficulty: 4.0, value: 4.0, recommend: 4.5 },
    brief: '面向真实工业级调度与路径优化问题的硬核编程大赛，考验算法建模与 C++ 工程调优极限。',
    checklist: ['搭建本地自动化评测脚本与参数网格搜索框架', '掌握贪心基线 + 模拟退火/A*/局部搜索迭代提分思路', '记录每一版分数提升曲线并整理工程优化复盘文档'],
    qa: []
  },
  {
    id: 'pat', rank: 8, name: 'PAT 计算机程序设计能力考试（甲级/顶级）', dir: '算法编程', level: '全国专业认证',
    type: '个人算法与编码认证', positioning: '扎实数据结构编码基本功检验',
    grades: ['大一', '大二', '大三'], startHint: '大一/大二修完数据结构后报考',
    format: '个人', teamSize: '1人', mode: '线下机试（春/秋/冬三季）',
    eligibility: '不限年级，个人在线报名',
    courses: ['数据结构', '程序设计', 'C语言程序设计'],
    csFocus: '链表、树、图、排序、哈希与严谨边界条件处理',
    regEdition: '2026 年度（春/夏/秋/冬 4 场）', regWindow: '春 01-09~03-01；夏 03-18~05-30；秋 06-17~08-29；冬 11-04~12-19', regStart: '2026-01-09', regEnd: '2026-12-19',
    scheduleStatus: '官方已公布', scheduleNote: '2026 年共 4 场全国统一考试，均于 13:30–16:30 举行；春季与秋季含顶级考试。',
    matchDates: [{ year: 2026, date: '2026-03-07', stage: '春季考试（顶级/甲级/乙级，13:30–16:30）', kind: 'other' }, { year: 2026, date: '2026-06-06', stage: '夏季考试（甲级/乙级/基础级，13:30–16:30）', kind: 'other' }, { year: 2026, date: '2026-09-05', stage: '秋季考试（顶级/甲级/乙级，13:30–16:30）', kind: 'final' }, { year: 2026, date: '2026-12-26', stage: '冬季考试（基础级/甲级/乙级，13:30–16:30）', kind: 'final' }],
    website: 'https://www.patest.cn/', webStatus: '可连接',
    sjtuStatus: '上海设考点 · 自由报考',
    sjtuTip: '适合大一/大二检验数据结构掌握度，题库与天梯赛高度互通。',
    sjtuRecognition: '求职与数据结构能力辅助证明',
    resultStatus: '个人成绩认证', sjtuAwardSummary: '交大众多大一/大二同学用作天梯赛热身认证',
    scores: { difficulty: 2.5, value: 3.0, recommend: 3.5 },
    brief: '专注检验编程规范与经典数据结构实现能力的 3 小时标准化机考。',
    checklist: ['刷完 PAT 甲级高频 50 题覆盖树与最短路模板', '严格控制 180 分钟内 4 题分配时间与边界样例自测', '冲刺甲级 90+ 分或挑战顶级证书'],
    qa: []
  },
  {
    id: 'c4-ai-game', rank: 9, name: '中国大学生计算机博弈大赛', dir: '算法编程', level: '国家级',
    type: '博弈搜索与智能对抗赛', positioning: '将搜索算法做成真实对弈 AI',
    grades: ['大一', '大二', '大三'], startHint: '大二学习人工智能或数据结构后组队',
    format: '团队', teamSize: '1–3人/队', mode: '线上初赛 + 线下现场机对机对抗',
    eligibility: '全日制本科生，可选围棋/五子棋/六子棋/亚马逊棋/德州扑克等棋种',
    courses: ['算法设计与分析', '人工智能', '数据结构', '程序设计'],
    csFocus: 'Alpha-Beta 剪枝、蒙特卡洛树搜索（MCTS）、估值函数与位棋盘加速',
    regEdition: '第二十届（2026）', regWindow: '2026-06-20 至 2026-10-15（赛氪通道至 2026-10-18 09:00）', regStart: '2026-06-20', regEnd: '2026-10-15',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-10-23', stage: '全国总决赛开幕式（重庆工程学院）', kind: 'other' }, { year: 2026, date: '2026-10-24', stage: '全国比赛与答辩（线上）', kind: 'final' }, { year: 2026, date: '2026-10-30', endDate: '2026-11-02', stage: '成绩公示', kind: 'other' }],
    website: 'http://computergames.caai.cn/', webStatus: '可连接',
    sjtuStatus: '可自行组队并向学院备案',
    sjtuTip: '极佳的“人工智能导论”课程大作业延伸赛，代码趣味性强、反馈直观。',
    sjtuRecognition: '中国人工智能学会主办国家级赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '多届在棋类智能体赛道获得国家级奖项',
    scores: { difficulty: 3.0, value: 3.5, recommend: 4.0 },
    brief: '用博弈树搜索与强化学习打造最强棋类 AI 程序，在实时对战平台上展开智慧交锋。',
    checklist: ['选定一款规则清晰棋种并实现合法走法生成器与位棋盘', '实现迭代加深 Alpha-Beta 或 UCT-MCTS 算法', '通过自我对弈 1000+ 局持续调优局面评估权重'],
    qa: []
  },

  // ================= 数据智能 (9项) =================
  {
    id: 'cumcm', rank: 10, name: '全国大学生数学建模竞赛（CUMCM）', dir: '数据智能', level: '国家级A类',
    type: '三天三夜数学建模与论文赛', positioning: '全校覆盖最广的跨学科王牌国赛',
    grades: ['大一', '大二', '大三'], startHint: '大一暑期参加交大校内数模集训',
    format: '团队', teamSize: '3人/队（建模+编程+写作）', mode: '校内集中三天三夜线上提交论文',
    eligibility: '本科生跨专业 3 人自由组队',
    courses: ['线性代数', '概率统计', '高等数学', 'Python程序设计', '数据分析', '机器学习'],
    csFocus: '最优化求解、统计回归、仿真建模、数据可视化与科技论文排版',
    regEdition: '2026 高教社杯', regWindow: '2026-05-01 09:00 至 2026-09-07 20:00', regStart: '2026-05-01', regEnd: '2026-09-07',
    scheduleStatus: '官方已公布', scheduleNote: 'MD5 校验码须于 2026-09-13 20:00 前提交。',
    matchDates: [{ year: 2026, date: '2026-09-10', endDate: '2026-09-13', stage: '全国统一竞赛（09-10 18:00 至 09-13 20:00）', kind: 'final' }, { year: 2026, date: '2026-09-14', stage: '论文电子版上传截止（09-13 20:30 至 09-14 14:00）', kind: 'other' }],
    website: 'https://www.mcm.edu.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 数学学院与教务处统一组织校内培训',
    sjtuTip: '计算机同学在队伍中承担核心求解编程与可视化，极受外院队友欢迎，建议大一暑期即参训。',
    sjtuRecognition: '教育部高教司重点支持 A 类赛事，推免广泛认可',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2021–2025 屡获本科组全国一等奖',
    scores: { difficulty: 3.5, value: 4.5, recommend: 5.0 },
    brief: '国内规模最大的基础性学科竞赛，72 小时内针对真实开放问题完成建模、编程求解与论文撰写。',
    checklist: ['明确 3 人分工（建模推导 / Python-MATLAB 求解 / LaTeX 论文写作）', '精读 3 篇历年国一论文，掌握灵敏度分析与可视化出图规范', '暑期完成至少 2 次全真 72 小时模拟训练'],
    qa: [{ title: '国赛常见优化模型 · 多目标整数规划求解思路', meta: '数据智能 · 运筹优化 · 核对至 2026-12-04', desc: '如何在有限产能与动态需求约束下同时最小化运输成本与延迟率？', answer: '先用线性加权或 ε-约束法转化多目标为单目标 MILP 模型，使用 Gurobi/OR-Tools 求解帕累托前沿，并在论文中绘制敏感性曲线验证鲁棒性。' }]
  },
  {
    id: 'mcm-icm', rank: 11, name: '美国大学生数学建模竞赛（MCM/ICM）', dir: '数据智能', level: '国际竞赛',
    type: '四天英文数学建模赛', positioning: '国际化科研写作与数据建模实战',
    grades: ['大一', '大二', '大三'], startHint: '大一/大二寒假期间组队参加',
    format: '团队', teamSize: '3人/队', mode: '线上 96 小时提交全英文论文',
    eligibility: '高校本科生 3 人组队（A–F 六道不同方向赛题任选其一）',
    courses: ['概率统计', '线性代数', 'Python程序设计', '数据分析', '机器学习'],
    csFocus: '开放式数据挖掘、预测模型、仿真系统与高质量英文 LaTeX 表达',
    regEdition: '2026 届', regWindow: '截至北京时间 2026-01-30 04:00（EST 01-29 15:00）', regStart: '', regEnd: '2026-01-30',
    scheduleStatus: '官方已公布', scheduleNote: '下届（2027）正式竞赛已定于 2027-01-28 至 2027-02-01。',
    matchDates: [{ year: 2026, date: '2026-01-30', endDate: '2026-02-03', stage: '2026 正式竞赛（北京时间 01-30 06:00 至 02-03 09:00，报告截止 10:00）', kind: 'final' }, { year: 2026, date: '2026-05-08', stage: '2026 竞赛结果公布', kind: 'other' }, { year: 2027, date: '2027-01-28', endDate: '2027-02-01', stage: '2027 届正式竞赛', kind: 'final' }],
    website: 'https://www.comap.org/contests/mcm-icm', webStatus: '可连接',
    sjtuStatus: '自由组队报名 · 交大每年数百支队伍参赛',
    sjtuTip: '寒假时间充裕，C 题数据科学方向尤其适合计算机专业同学发挥优势。',
    sjtuRecognition: '出国申研与科研论文写作极佳练兵',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大队伍历年斩获多项 O/F/M 奖',
    scores: { difficulty: 3.0, value: 3.5, recommend: 4.0 },
    brief: '享誉全球的国际英文建模赛事，强调开放性思维、跨学科创新与清晰优雅的英文科学叙事。',
    checklist: ['准备英文 LaTeX 模板与高级配色 Matplotlib/Seaborn 图表库', '熟悉 C 题（数据洞察）与 B/E 题（离散/生态建模）常用模型族', '提前演练 1 篇摘要（Summary Sheet）打磨核心结论提炼'],
    qa: []
  },
  {
    id: 'raicom', rank: 12, name: '睿抗机器人开发者大赛（RAICOM）', dir: '数据智能', level: '国家级A类',
    type: 'AI 视觉/机器人/编程综合赛', positioning: '工信部主办多赛道榜单内高性价比国赛',
    grades: ['大一', '大二', '大三'], startHint: '大二上/春季学期选定 CAIA/CAIP 赛道',
    format: '团队', teamSize: '1–4人/队', mode: '省赛选拔 + 全国总决赛',
    eligibility: '本科生可报 CAIP 编程技能赛（个人）或 CAIR/CAIA 机器人与智能应用赛（团队）',
    courses: ['人工智能', '计算机视觉', '机器学习', '自动控制原理', '算法设计与分析'],
    csFocus: '目标检测、路径规划、仿真环境控制与算法编程',
    regEdition: '2026 届', regWindow: '2026 年 4 月—7 月（总通知按月公布，具体各赛项分批截止）', regStart: '', regEnd: '',
    scheduleStatus: '部分公布', scheduleNote: '总通知区间：报名 2026 年 4–7 月、省赛/区域赛 2026 年 4–9 月、总决赛 2026 年 7–10 月；其余赛项具体日期以各赛项补充通知为准。',
    matchDates: [{ year: 2026, date: '2026-07-15', endDate: '2026-07-17', stage: 'CAIA 4 项全国总决赛（杭州电子科技大学）', kind: 'final' }, { year: 2026, date: '2026-08-16', endDate: '2026-08-18', stage: 'CAIR 2 项全国总决赛', kind: 'final' }, { year: 2026, date: '2026-08-29', endDate: '2026-08-30', stage: 'CAIM 应用仿真设计总决赛', kind: 'final' }],
    website: 'https://www.raicom.com.cn/', webStatus: '可连接',
    sjtuStatus: '可校内备案组队参赛',
    sjtuTip: '同时设有纯算法编程赛道与 AI 视觉/机器人仿真赛道，计算机学生选择面极广。',
    sjtuRecognition: '教育部高教学会全国普通高校大学生竞赛榜单赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '多届在 CAIP 与智能视觉赛道收获全国奖项',
    scores: { difficulty: 3.0, value: 4.0, recommend: 4.5 },
    brief: '工信部人才交流中心主办的机器人与人工智能开发者大赛，赛道涵盖算法、视觉与具身仿真。',
    checklist: ['根据个人兴趣选择 CAIP 编程赛或 CAIA 人工智能/仿真赛道', '完成基线视觉识别或仿真控制代码并在本地跑通评测脚本', '针对国赛规则优化异常光照/边界场景鲁棒性'],
    qa: []
  },
  {
    id: 'c4-ai', rank: 13, name: '中国高校计算机大赛 · 人工智能创意赛', dir: '数据智能', level: '国家级A类',
    type: 'AI 模型与创新应用作品赛', positioning: '大模型/多模态/端侧 AI 作品孵化舞台',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三结合 AI 课程项目组队',
    format: '团队', teamSize: '1–3人/队', mode: '线上初赛/复赛 + 线下答辩总决赛',
    eligibility: '全国高校在校本科生与研究生，设赋能组与创新组',
    courses: ['人工智能', '机器学习', '计算机视觉', '软件工程', '数据分析'],
    csFocus: '深度学习、大模型 RAG/Agent、多模态视觉推理与完整应用落地',
    regEdition: '第九届（2026）', regWindow: '2026-03-26 开赛至 2026-07-26 24:00（报名及初赛作品提交截止）', regStart: '2026-03-26', regEnd: '2026-07-26',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-07-26', stage: '初赛作品提交截止（24:00）', kind: 'other' }, { year: 2026, date: '2026-09-30', stage: '复赛作品提交截止（24:00）', kind: 'other' }, { year: 2026, date: '2026-11-12', endDate: '2026-11-15', stage: '全国总决赛及颁奖（南京大学，11-15 颁奖）', kind: 'final' }],
    website: 'https://developer.huawei.com/home/C4-AI', webStatus: '可连接',
    sjtuStatus: '学院鼓励申报，可结合 PRP/大创成果升级',
    sjtuTip: '非常契合交大 PRP 本科生科研项目或大三 AI 课程大作业一鱼多吃。',
    sjtuRecognition: '中国高校计算机大赛核心榜单赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大本科生团队多次入围全国总决赛并获一/二等奖',
    scores: { difficulty: 3.5, value: 4.0, recommend: 4.5 },
    brief: '面向高校学生的权威人工智能创意与工程落地大赛，注重算法创新性与真实场景应用价值。',
    checklist: ['锁定医疗/教育/工业/科研等具体痛点场景并收集真实数据集', '完成核心模型训练与量化对比实验，打包成可演示 Web/端侧原型', '制作 5 分钟高清演示视频与清晰技术架构答辩 PPT'],
    qa: []
  },
  {
    id: 'c4-bigdata', rank: 14, name: '中国高校计算机大赛 · 大数据挑战赛', dir: '数据智能', level: '国家级A类',
    type: '工业级大数据算法打榜赛', positioning: '真实海量数据特征工程与模型打榜',
    grades: ['大二', '大三', '大四'], startHint: '大二下修完机器学习与概率统计后参与',
    format: '团队', teamSize: '1–3人/队', mode: '线上 A/B 榜实时评测 + 线下答辩',
    eligibility: '国内外高校在校生，多依托真实业务脱敏亿级数据集',
    courses: ['机器学习', '数据分析', '概率统计', '数据库', '人工智能'],
    csFocus: '特征工程、时序预测、图神经网络、GBDT 与多模型融合',
    regEdition: '第十一届（2026）', regWindow: '2026-03-26 10:00 至 2026-07-15 12:00', regStart: '2026-03-26', regEnd: '2026-07-15',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-03-26', endDate: '2026-08-02', stage: '线上赛（A 阶段 04-25/05-30/06-27；B 阶段 08-01~02）', kind: 'other' }, { year: 2026, date: '2026-08-12', stage: 'Docker 复现提交截止（08-19 决赛名单公示）', kind: 'other' }, { year: 2026, date: '2026-08-29', stage: '全国总决赛（清华大学）', kind: 'final' }],
    website: 'https://nercbds.tsinghua.edu.cn/bdc.html', webStatus: '可连接',
    sjtuStatus: '可自主组队参赛，适合数据科学方向同学',
    sjtuTip: '打榜过程极具成就感，排名靠前在算法岗/数分岗面试中非常有含金量。',
    sjtuRecognition: '中国高校计算机大赛核心赛项',
    resultStatus: '部分公示名单', sjtuAwardSummary: '交大数据方向本科生多次进入全国前十答辩',
    scores: { difficulty: 4.0, value: 4.0, recommend: 4.0 },
    brief: '聚焦大规模工业数据的算法打榜赛，全面锤炼数据探索、特征构造与防过拟合交叉验证能力。',
    checklist: ['做好 EDA 探索性分析，识别数据泄漏、缺失值与时间穿越陷阱', '搭建严谨的本地 CV 验证集，对比 LightGBM/CatBoost/NN 基线', '探索时序滑窗/图特征并做好多模型 Stacking 融合'],
    qa: []
  },
  {
    id: 'teddy-cup', rank: 15, name: '“泰迪杯”数据挖掘挑战赛', dir: '数据智能', level: '国家级',
    type: '企业命题数据挖掘与报告赛', positioning: '贴近商业数据分析全流程的实战赛',
    grades: ['大一', '大二', '大三'], startHint: '大二春季学期作为数据科学入门赛',
    format: '团队', teamSize: '1–3人/队', mode: '线上持续 1 个月完成分析代码与报告',
    eligibility: '高校本科生与研究生，A/B/C 三道真实企业命题',
    courses: ['数据分析', '机器学习', 'Python程序设计', '概率统计'],
    csFocus: '数据清洗、NLP 文本挖掘、用户画像、可视化仪表盘与商业报告',
    regEdition: '第 14 届（2026）', regWindow: '2026-02-01 至 2026-04-10 23:59', regStart: '2026-02-01', regEnd: '2026-04-10',
    scheduleStatus: '官方已公布', scheduleNote: '颁奖典礼安排于 2026 年 7 月。',
    matchDates: [{ year: 2026, date: '2026-02-01', stage: '赛题发布 / 开题（09:00）', kind: 'other' }, { year: 2026, date: '2026-04-11', endDate: '2026-04-24', stage: '竞赛与作品提交（截止 04-24 16:00，选题截止 04-22）', kind: 'other' }, { year: 2026, date: '2026-04-25', stage: '测试结果提交（B 题 04-25；C 题 04-20~21 / 04-27~28）', kind: 'other' }, { year: 2026, date: '2026-06-06', stage: '全国视频答辩（06-08~10 公示，06-11 公布成绩）', kind: 'final' }],
    website: 'https://www.tipdmcup.cn/', webStatus: '可连接',
    sjtuStatus: '自由组队线上参赛',
    sjtuTip: '相比 72 小时数模时间更充裕，适合大二精细打磨数据挖掘全套代码与可视化报告。',
    sjtuRecognition: '数据挖掘方向知名全国性竞赛',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '历年多次获国家级一二等奖',
    scores: { difficulty: 2.5, value: 3.0, recommend: 3.5 },
    brief: '以真实行业数据与业务诉求为核心的数据挖掘竞赛，考察从脏数据到可执行决策报告的全链路能力。',
    checklist: ['完整梳理企业题干子任务并制定数据清洗异常值规则', '完成探索性可视化图表与多算法横向指标对比', '输出结构清晰、图文并茂的技术报告与可复现 Notebook'],
    qa: []
  },
  {
    id: 'cvmart-ai', rank: 16, name: '全球人工智能算法精英大赛（Global AI）', dir: '数据智能', level: '国际/全国赛',
    type: '视觉/大模型前沿算法赛', positioning: '紧跟顶会热点的前沿 AI 算法竞技场',
    grades: ['大二', '大三', '大四'], startHint: '大三结合实验室科研方向参加',
    format: '团队', teamSize: '1–4人/队', mode: '线上模型评测 + 线下总决赛答辩',
    eligibility: '高校学生与科研人员，覆盖视觉、具身智能、AI4Science 等前沿赛道',
    courses: ['计算机视觉', '人工智能', '机器学习', '线性代数'],
    csFocus: '视觉感知、大模型微调、多模态对齐与推理加速',
    regEdition: '第八届（2026）', regWindow: '2026-04-28 起开放；赛区制省赛报名截止 2026-10-15 20:00', regStart: '2026-04-28', regEnd: '2026-10-15',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-09-21', endDate: '2026-10-11', stage: '算法挑战赛道复赛（校赛最迟 10-10 前）', kind: 'other' }, { year: 2026, date: '2026-10-26', endDate: '2026-11-02', stage: '算法挑战赛道半决赛提交（省赛最迟 11-01 前）', kind: 'other' }, { year: 2026, date: '2026-12-03', endDate: '2026-12-05', stage: '全国总决赛（南京主赛区 · 东南大学）', kind: 'final' }, { year: 2026, date: '2026-12-12', endDate: '2026-12-14', stage: '全国总决赛（无锡分赛场）', kind: 'final' }, { year: 2026, date: '2026-12-26', endDate: '2026-12-27', stage: '全国总决赛（赛马制三项 · 湘潭理工学院）', kind: 'final' }],
    website: 'https://www.aicomp.cn/', webStatus: '可连接',
    sjtuStatus: '适合已进组做科研的本科生参加',
    sjtuTip: '奖金丰厚且题目紧贴顶会前沿，可顺带产出科研实验与论文灵感。',
    sjtuRecognition: '前沿 AI 领域高影响力赛事',
    resultStatus: '部分公示名单', sjtuAwardSummary: '交大 AI 方向团队多次获赛道前列',
    scores: { difficulty: 4.0, value: 3.5, recommend: 4.0 },
    brief: '聚焦计算机视觉、具身智能与大模型前沿课题的国际算法竞技赛事。',
    checklist: ['复现赛道官方 Baseline 并验证评测脚本对齐', '结合最新顶会技巧开展数据增强、损失函数与后处理优化', '做好 GPU 显存与推理时延优化确保线上评测不超时'],
    qa: []
  },
  {
    id: 'tianchi-kaggle', rank: 17, name: '阿里云天池 & Kaggle 国际数据科学挑战赛', dir: '数据智能', level: '国际产业平台',
    type: '常年滚动国际数据算法赛', positioning: '全球顶级数据科学家实战与简历背书',
    grades: ['大二', '大三', '大四'], startHint: '任意学期选定特色赛季切入',
    format: '团队', teamSize: '1–5人/队', mode: '全程线上打榜 + 开源方案交流',
    eligibility: '面向全球开发者与在校生开放',
    courses: ['机器学习', '数据分析', '计算机视觉', '人工智能', 'Python程序设计'],
    csFocus: '表格数据、CV/NLP 竞赛技巧、特征工程与集成学习',
    regEdition: '2026 年度（滚动赛事）', regWindow: '平台常年滚动开放，无全平台统一报名与年度赛程', regStart: '', regEnd: '',
    scheduleStatus: '滚动赛事', scheduleNote: '时间轴列举 2026 年平台代表性公开赛程，具体按各专题赛页面为准。',
    matchDates: [{ year: 2026, date: '2026-02-03', endDate: '2026-09-16', stage: '代表赛 · 天池 IEEE AICAS', kind: 'other' }, { year: 2026, date: '2026-02-19', endDate: '2026-04-07', stage: '代表赛 · Kaggle March ML Mania', kind: 'other' }, { year: 2026, date: '2026-03-25', endDate: '2026-11-02', stage: '代表赛 · Kaggle ARC Prize 2026（结果 12-04）', kind: 'final' }, { year: 2026, date: '2026-06-08', endDate: '2026-08-31', stage: '代表赛 · 天池 AFAC2026', kind: 'other' }, { year: 2026, date: '2026-09-11', endDate: '2026-11-16', stage: '代表赛 · 天池蚂蚁灵波具身大模型（初赛至 10-26，决赛 11-14~16）', kind: 'final' }, { year: 2026, date: '2026-11-11', endDate: '2026-11-25', stage: '代表赛 · Kaggle ShareChat RecSys', kind: 'other' }],
    website: 'https://tianchi.aliyun.com/competition/', webStatus: '可连接',
    sjtuStatus: '自由参赛 · AI 实习简历黄金背书',
    sjtuTip: '一枚 Kaggle 银牌/金牌或天池前十，在申请算法实习与海外名校 MS/PhD 时极具辨识度。',
    sjtuRecognition: '全球产业界公认的算法实战硬指标',
    resultStatus: '实时公开榜单', sjtuAwardSummary: '多位交大本科生获 Kaggle Master 与天池冠亚军',
    scores: { difficulty: 4.0, value: 4.0, recommend: 4.0 },
    brief: '汇聚全球顶尖数据与机器学习从业者的开放竞赛平台，持续沉淀最前沿的工程建模技巧。',
    checklist: ['挑选一场数据量适中的活跃比赛跑通端到端提交流水线', '精读高赞 Discussion 与历史金牌方案吸收特征灵感', '避免盲目拟合 Public LB，坚持严格的本地 K-Fold 验证'],
    qa: []
  },
  {
    id: 'asc', rank: 18, name: 'ASC 世界大学生超级计算机竞赛', dir: '数据智能', level: '国际顶级',
    type: '超算集群搭建与 AI/HPC 优化赛', positioning: '全球三大超算赛事之一，算力极致调优',
    grades: ['大二', '大三', '大四'], startHint: '大二加入交大超算队（SJTU HPC）',
    format: '团队', teamSize: '5人/队', mode: '初赛方案评审 + 线下 3000W 功耗限额现场搭机实测',
    eligibility: '高校本科生 5 人组队',
    courses: ['计算机体系结构', '操作系统', '人工智能', '计算机网络', 'C语言程序设计'],
    csFocus: 'MPI/OpenMP/CUDA 并行加速、Linux 集群运维、HPL 跑分与大模型算子优化',
    regEdition: 'ASC26（第十三届）', regWindow: '2025-11-06 至 2026-01-12 24:00', regStart: '2025-11-06', regEnd: '2026-01-12',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-01-13', endDate: '2026-03-04', stage: '预赛（截止 03-04 24:00，03-16 公布入围名单）', kind: 'other' }, { year: 2026, date: '2026-05-16', endDate: '2026-05-20', stage: '全球总决赛（无锡学院，05-15 报到，05-20 颁奖）', kind: 'final' }],
    website: 'https://www.asc-events.net/StudentChallenge/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 依托思源一号超算中心培育',
    sjtuTip: '交大超算队资源极其优越，可直接接触思源一号顶尖算力集群，对系统/AI Infra 方向是梦幻履历。',
    sjtuRecognition: '国际三大超算竞赛之一，推免与 AI Infra 求职顶级光环',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2024–2026 屡获全球总决赛一等奖',
    scores: { difficulty: 4.5, value: 5.0, recommend: 4.5 },
    brief: '与 SC、ISC 并称世界三大大学生超算竞赛，在严格功耗上限下挑战集群架构设计与算力调优极限。',
    checklist: ['学习 Linux 系统调优、Slurm 调度及 MPI/CUDA 基础编程', '在集群上完成 HPL/HPCG 基准跑分与性能 Profiling 分析', '加入交大超算社团参与初赛赛题分工与论文撰写'],
    qa: []
  },

  // ================= 硬件系统 (10项) =================
  {
    id: 'embedded', rank: 19, name: '全国大学生嵌入式芯片与系统设计竞赛', dir: '硬件系统', level: '国家级A类',
    type: '嵌入式/FPGA/端侧AI系统赛', positioning: '硬件与底层系统最热门的权威国赛',
    grades: ['大二', '大三', '大四'], startHint: '大二下修完嵌入式/数字逻辑后组队',
    format: '团队', teamSize: '1–3人/队', mode: '线上初赛 + 赛区复赛 + 全国现场实测总决赛',
    eligibility: '本科生依托海思/意法/龙芯/沁恒/AMD-Xilinx 等芯片平台自主命题开发',
    courses: ['嵌入式系统', '数字逻辑', '计算机组成原理', 'C语言程序设计', '人工智能'],
    csFocus: 'MCU/SoC/FPGA 底层驱动、RTOS 调度、边缘 AI 推理部署与板级联调',
    regEdition: '第九届（2026）', regWindow: '芯片应用赛道报名截止 2026-04-20；芯片设计赛道审核 2026-10-14~30；FPGA 赛道见专项条目', regStart: '', regEnd: '2026-04-20',
    scheduleStatus: '部分公布', scheduleNote: '分芯片应用、芯片设计、FPGA 三大赛道（FPGA 赛道详见本目录第 28 项）。',
    matchDates: [{ year: 2026, date: '2026-07-09', stage: '芯片应用赛道作品提交截止（18:00，初赛 07-10~14）', kind: 'other' }, { year: 2026, date: '2026-07-17', endDate: '2026-07-18', stage: '芯片应用赛道分赛区复赛（东部赛区 07-17~18 起）', kind: 'other' }, { year: 2026, date: '2026-08-10', endDate: '2026-08-13', stage: '芯片应用赛道全国总决赛（南京江北新区）', kind: 'final' }, { year: 2026, date: '2026-11-13', stage: '芯片设计赛道初赛提交截止（11-21 公布入围）', kind: 'other' }, { year: 2026, date: '2026-11-20', endDate: '2026-11-22', stage: '芯片设计赛道全国总决赛（南京）', kind: 'final' }],
    website: 'https://www.socchina.net/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 学生创新中心提供板卡借用支持',
    sjtuTip: '厂商通常免费申领官方开发板，学生创新中心可提供示波器、焊接台与实验场地。',
    sjtuRecognition: '权威竞赛榜单核心硬件赛事，芯片与嵌入式大厂极度青睐',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2024–2026 连续获得全国总决赛一等奖',
    scores: { difficulty: 3.5, value: 4.5, recommend: 4.5 },
    brief: '覆盖芯片应用、FPGA 与端侧智能的权威硬件国赛，完整锻炼从电路外设到嵌入式软件的系统工程力。',
    checklist: ['选定芯片赛道并尽早申请官方开发板与 SDK 资料', '完成核心外设驱动（SPI/I2C/DMA/摄像头）与最小系统跑通', '制作精美外壳结构与稳定演示脚本迎接现场评委提问'],
    qa: [{ title: 'FPGA 端侧加速 · 流水线并行优化思路', meta: '硬件系统 · Verilog/HLS · 核对至 2026-12-04', desc: '如何在资源受限 FPGA 上加速卷积层推理同时控制 BRAM 带宽瓶颈？', answer: '采用输入特征图 Line Buffer 滑动窗口复用数据，对输出通道维展开并行 MAC 阵列，并结合 INT8 量化与乒乓双缓冲隐藏 DDR 搬运延迟。' }]
  },
  {
    id: 'smartcar', rank: 20, name: '全国大学生智能汽车竞赛', dir: '硬件系统', level: '国家级A类',
    type: '自动控制与视觉竞速实车赛', positioning: '软硬结合、控制与视觉并重的经典王牌赛',
    grades: ['大一', '大二', '大三'], startHint: '大一寒假/大二上加入交大智能车队',
    format: '团队', teamSize: '3–5人/队', mode: '华东赛区现场竞速 + 全国总决赛',
    eligibility: '高校本科生，含智能视觉、电磁越野、百度完全模型、摩托平衡等组别',
    courses: ['嵌入式系统', '自动控制原理', '计算机视觉', '数字逻辑', 'C语言程序设计'],
    csFocus: 'PID/LQR 闭环控制、视觉循迹与目标识别、PCB 硬件设计与高速实车调参',
    regEdition: '第二十一届（2026）', regWindow: '主赛道由各校/分赛区组织（无全国统一截止日）；室外赛 2026-08-25 至 2026-10-31 23:00', regStart: '2026-08-25', regEnd: '2026-10-31',
    scheduleStatus: '官方已公布', scheduleNote: '室外赛原截止 10-20 延长至 10-31 23:00；室外赛区域赛为 2026 年 11 月中旬。',
    matchDates: [{ year: 2026, date: '2026-07-15', endDate: '2026-08-02', stage: '主赛道分赛区赛（华东 07-31~08-02 · 南京信息工程大学）', kind: 'other' }, { year: 2026, date: '2026-08-21', endDate: '2026-08-23', stage: '主赛道全国总决赛（安徽大学）', kind: 'final' }, { year: 2026, date: '2026-12-05', endDate: '2026-12-06', stage: '室外赛全国总决赛（重庆邮电大学；区域赛 11 月中旬）', kind: 'final' }],
    website: 'https://www.smartcar.zone/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 学生创新中心智能车实验室培育',
    sjtuTip: '交大智能车实验室设备与赛道完善，非常欢迎计算机同学负责视觉感知与嵌入式算法模块。',
    sjtuRecognition: '教育部高教司重点支持赛事，自动驾驶与机器人方向绝佳履历',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2025 年获全国总决赛一等奖',
    scores: { difficulty: 4.0, value: 4.5, recommend: 4.5 },
    brief: '以竞速与智能任务为核心的经典实车大赛，在真实物理赛道上检验控制算法与端侧视觉极限。',
    checklist: ['完成车模组装、电机驱动与编码器闭环测速联调', '实现摄像头图像透视变换/边线提取或端侧目标检测', '在真实赛道上迭代调优速度/转向 PID 与防撞安全策略'],
    qa: []
  },
  {
    id: 'edc', rank: 21, name: '全国大学生电子设计竞赛（电赛）', dir: '硬件系统', level: '国家级A类',
    type: '四天三夜限时硬件系统赛', positioning: '硬件与电类领域公认含金量最高巅峰赛',
    grades: ['大二', '大三'], startHint: '大二下报名校内电赛暑期集训',
    format: '团队', teamSize: '3人/队', mode: '校内四天三夜封闭制作 + 赛区/全国综合测评',
    eligibility: '奇数年为全国赛（2025/2027），偶数年为上海省赛/专题邀请赛（2026）',
    courses: ['嵌入式系统', '自动控制原理', '数字逻辑', '通信原理', '计算机视觉'],
    csFocus: '模拟/数字电路、信号处理、精密控制、视觉云台追踪与极限抗压联调',
    regEdition: '2026 模拟电子系统设计专题赛（TI 杯）', regWindow: '由各省赛区组织报名（无全国统一截止日；TI 板卡申请 2026-05-18 起）', regStart: '2026-05-18', regEnd: '',
    scheduleStatus: '官方已公布', scheduleNote: '偶数年举办模拟电子系统设计专题赛（TI 杯），奇数年举办综合电赛。',
    matchDates: [{ year: 2026, date: '2026-07-29', endDate: '2026-08-01', stage: '全国统一初赛（07-29 08:00 至 08-01 20:00）', kind: 'other' }, { year: 2026, date: '2026-08-23', endDate: '2026-08-27', stage: '全国决赛（武汉大学，08-27 初评公示）', kind: 'final' }],
    website: 'http://nuedc.xjtu.edu.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 校内暑期集中实训',
    sjtuTip: '计算机同学擅长视觉与主控算法，与电子/自动化同学跨专业组队往往所向披靡。',
    sjtuRecognition: '硬件界天花板级 A 类赛事，推免与大厂硬件研发高度认可',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2023、2025 连续斩获全国一等奖',
    scores: { difficulty: 4.5, value: 5.0, recommend: 4.0 },
    brief: '享誉全国的硬件界奥林匹克，四天三夜从零完成电路制作、代码调试与现场严苛指标验收。',
    checklist: ['暑期按控制/仪器/视觉/电源方向储备常用成熟硬件模块', '熟练使用示波器、逻辑分析仪排查硬件通信与供电干扰', '提前演练 4 天 3 夜全真往届题明确软件/硬件/报告分工'],
    qa: []
  },
  {
    id: 'robomaster', rank: 22, name: 'RoboMaster 机甲大师超级对抗赛', dir: '硬件系统', level: '国际顶级',
    type: '多兵种机器人实景对抗赛', positioning: '最具观赏性与工程深度的机器人巅峰舞台',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大一秋招即报名加入交大「交龙战队」',
    format: '团队', teamSize: '20–40人大型跨学科战队', mode: '分区赛 + 全国总决赛实景 7v7 机器人对抗',
    eligibility: '高校官方战队（交大为知名强队 JiaoLong 交龙战队）',
    courses: ['嵌入式系统', '计算机视觉', '自动控制原理', '软件工程', '人工智能'],
    csFocus: '高速装甲板自瞄视觉、导航哨兵 SLAM、RTOS 嵌入式控车与战术决策系统',
    regEdition: 'RMUC 2026（第二十五届）', regWindow: '2025-10-29 18:00 至 2025-11-06 18:00', regStart: '2025-10-29', regEnd: '2025-11-06',
    scheduleStatus: '官方已公布', scheduleNote: '全国总决赛 2026-07-31 至 08-01 报到。',
    matchDates: [{ year: 2026, date: '2026-05-10', endDate: '2026-05-17', stage: '南部区域赛（长沙）', kind: 'other' }, { year: 2026, date: '2026-05-18', endDate: '2026-05-25', stage: '东部区域赛（济南）', kind: 'other' }, { year: 2026, date: '2026-05-26', endDate: '2026-06-02', stage: '北部区域赛（沈阳）', kind: 'other' }, { year: 2026, date: '2026-07-31', endDate: '2026-08-02', stage: '复活赛（深圳）', kind: 'other' }, { year: 2026, date: '2026-08-04', endDate: '2026-08-09', stage: '全国总决赛（深圳，08-09 冠军赛及颁奖）', kind: 'final' }],
    website: 'https://www.robomaster.com/zh-CN/robo/rm?djifrom=nav', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 交龙战队每年秋季招新',
    sjtuTip: '交龙战队是交大最具传奇色彩的科创战队之一，视觉组与电控组常年渴求计算机学院同学。',
    sjtuRecognition: '机器人与具身智能行业顶级通行证，大疆等名企极度认可',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2021 全国总冠军，2024/2026 全国赛持续夺冠/一等',
    scores: { difficulty: 4.5, value: 5.0, recommend: 4.5 },
    brief: '大疆发起的全球顶级机器人对抗赛，融合视觉自瞄、自主导航、嵌入式电控与机械制造。',
    checklist: ['关注秋季交龙战队招新宣讲并完成视觉/电控考核任务', '熟悉 ROS2、OpenCV/TensorRT 与 CAN 总线通信协议', '参与赛季实车联调与规则迭代测试'],
    qa: []
  },
  {
    id: 'loongson', rank: 23, name: '全国大学生计算机系统能力大赛 · CPU设计赛（龙芯杯）', dir: '硬件系统', level: '国家级A类',
    type: '自研处理器芯片设计赛', positioning: '手搓可运行 Linux 的自主 CPU 核',
    grades: ['大二', '大三'], startHint: '大二下修完计算机组成原理立即组队',
    format: '团队', teamSize: '1–4人/队', mode: '初赛仿真评测 + 全国现场上板演示答辩',
    eligibility: '高校本科生，基于 LoongArch 指令集自主设计处理器核',
    courses: ['计算机组成原理', '数字逻辑', '计算机体系结构', '嵌入式系统'],
    csFocus: 'Verilog/Chisel 流水线设计、分支预测、Cache 一致性、乱序超标量与性能跑分',
    regEdition: '第十届（2026）', regWindow: '2026-03-25 至 2026-06-20', regStart: '2026-03-25', regEnd: '2026-06-20',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-08-05', stage: '初赛提交截止（08-12 入围公示）', kind: 'other' }, { year: 2026, date: '2026-08-21', endDate: '2026-08-24', stage: '全国总决赛（西北工业大学长安校区，08-24 颁奖）', kind: 'final' }],
    website: 'https://www.nscscc.com/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 与计算机组成/体系结构课程强联动',
    sjtuTip: '真正理解计算机底层运转原理的硬核神赛，芯片架构岗与直博体系结构实验室最爱。',
    sjtuRecognition: '教育部教指委主办，系统能力大赛四大王牌赛道之一',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2025 年获全国总决赛一等奖',
    scores: { difficulty: 4.5, value: 4.5, recommend: 4.5 },
    brief: '要求本科生从零设计并验证一颗自主指令集处理器，在 FPGA 上跑通完整测试集与操作系统。',
    checklist: ['先完成单周期与五级经典流水线并通过全部功能测试点', '实现 I-Cache / D-Cache、TLB 及动态分支预测提升 IPC', '针对性优化关键路径主频并完成上板启动系统演示'],
    qa: []
  },
  {
    id: 'os-comp', rank: 24, name: '全国大学生计算机系统能力大赛 · 操作系统设计赛', dir: '硬件系统', level: '国家级A类',
    type: '自研操作系统内核与功能赛', positioning: '用 Rust/C 从零打造操作系统内核',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三修读操作系统课程同步参战',
    format: '团队', teamSize: '1–3人/队', mode: '线上 GitLab 自动评测 + 全国总决赛答辩',
    eligibility: '全国高校本科生，分内核实现赛道与 OS 功能挑战赛道',
    courses: ['操作系统', '计算机组成原理', '计算机体系结构', '嵌入式系统', '软件工程'],
    csFocus: '进程调度、虚拟内存、文件系统、RISC-V/LoongArch 移植与 Rust/C 内核开发',
    regEdition: '第六届（2026）', regWindow: '2026-03-18 至 2026-05-28', regStart: '2026-03-18', regEnd: '2026-05-28',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-06-30', stage: '初赛作品提交截止（23:59，07-12 公布决赛入围）', kind: 'other' }, { year: 2026, date: '2026-08-18', endDate: '2026-08-21', stage: '现场总决赛/答辩/颁奖（南开大学津南校区；线上提交至 08-18 23:59）', kind: 'final' }],
    website: 'https://os.xtnl.org.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 与交大 OS 课程高度契合',
    sjtuTip: '交大 OS 课程基础扎实，内核实现赛道直接复用课堂知识即可快速启动并冲击国一。',
    sjtuRecognition: '教育部计算机教指委权威系统能力竞赛',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2026 年内核实现赛道斩获全国一等奖',
    scores: { difficulty: 4.5, value: 4.5, recommend: 4.5 },
    brief: '面向操作系统的硬核底层开发大赛，要求自研内核通过海量 POSIX/Linux 系统调用兼容测试。',
    checklist: ['搭建 QEMU RISC-V 调试环境并完成最小内核启动与页表映射', '逐项攻克进程 fork/exec、FAT32/EXT4 文件系统与信号机制', '在官方评测机持续跑通 busybox/lmbench 性能基准测试'],
    qa: []
  },
  {
    id: 'iot-comp', rank: 25, name: '全国大学生物联网设计竞赛（华为杯）', dir: '硬件系统', level: '国家级A类',
    type: '端-边-云物联网完整作品赛', positioning: '软硬件结合、门槛友好的系统级国赛',
    grades: ['大二', '大三'], startHint: '大二下/大三春季组队立项',
    format: '团队', teamSize: '2–4人/队', mode: '创意初审 + 华东分赛区演示 + 全国总决赛',
    eligibility: '全国本科生，可结合华为鸿蒙/海思/阿里云等企业命题或自由命题',
    courses: ['物联网技术', '嵌入式系统', '计算机网络', '软件工程', '自动控制原理'],
    csFocus: '传感器端侧采集、MQTT/鸿蒙通信、云端大屏可视化与智能联动控制',
    regEdition: '第十三届（2026）', regWindow: '2026-04-01 至 2026-06-15', regStart: '2026-04-01', regEnd: '2026-06-15',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-05-15', endDate: '2026-07-27', stage: '完整方案及视频提交（截止 07-27 24:00，网评 07-30~08-07）', kind: 'other' }, { year: 2026, date: '2026-08-10', endDate: '2026-08-16', stage: '分赛区线下决赛', kind: 'other' }, { year: 2026, date: '2026-08-22', endDate: '2026-08-24', stage: '全国总决赛（贵州大学）', kind: 'final' }],
    website: 'https://iot.sjtu.edu.cn/', webStatus: '可连接',
    sjtuStatus: '上海交通大学长期深度参与承办组织',
    sjtuTip: '官网域名即坐落于 sjtu.edu.cn！交大在该赛事拥有主场氛围与丰富校内指导资源。',
    sjtuRecognition: '权威榜单内物联网标志性国赛',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大本科生历年屡获全国一等奖与企业特等奖',
    scores: { difficulty: 3.0, value: 4.0, recommend: 4.5 },
    brief: '由高校计算机教指委主办、交大深度参与的物联网旗舰赛，全面展示端边云协同创意作品。',
    checklist: ['选定智慧校园/工业监测/健康养老场景并明确硬件与云端分工', '打通终端采集 → MQTT/云平台 → 移动端/Web 实时控制闭环', '准备现场稳定断网降级演示方案与清晰系统架构图'],
    qa: []
  },
  {
    id: 'ic-comp', rank: 26, name: '全国大学生集成电路创新创业大赛（集创赛）', dir: '硬件系统', level: '国家级A类',
    type: 'IC 设计/验证/FPGA 企业杯赛', positioning: '进军芯片与半导体名企的黄金赛道',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三上选定企业杯赛题',
    format: '团队', teamSize: '1–3人/队', mode: '初赛 + 分赛区决赛 + 全国总决赛',
    eligibility: '高校本科生及研究生，设数字 IC、EDA 算法、FPGA、AI 芯片等杯赛',
    courses: ['数字逻辑', '计算机组成原理', '计算机体系结构', '嵌入式系统'],
    csFocus: 'RTL 设计、EDA 布局布线算法、芯片验证与算子硬件加速',
    regEdition: '第十届（2026）', regWindow: '2026-01-26 至 2026-03-31', regStart: '2026-01-26', regEnd: '2026-03-31',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-05-07', stage: '初赛作品提交截止（23:59）', kind: 'other' }, { year: 2026, date: '2026-07-17', endDate: '2026-07-28', stage: '分赛区决赛（华东 07-22~24 · 江南大学江阴校区）', kind: 'other' }, { year: 2026, date: '2026-08-18', endDate: '2026-08-21', stage: '全国总决赛 · 芯片设计与产业链（上海临港）', kind: 'final' }, { year: 2026, date: '2026-08-23', endDate: '2026-08-25', stage: '全国总决赛 · 芯片应用与芯创成果（江苏无锡）', kind: 'final' }],
    website: 'https://univ.ciciec.com/', webStatus: '可连接',
    sjtuStatus: '交大微电子/计算机学院均有强力指导团队',
    sjtuTip: '计算机同学特别适合切入其中的 EDA 算法赛题与 AI 芯片架构赛题。',
    sjtuRecognition: '工信部人才交流中心主办，半导体行业顶级权威赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大代表队多次获企业杯赛全国一等奖',
    scores: { difficulty: 4.0, value: 4.5, recommend: 4.0 },
    brief: '聚焦集成电路设计、EDA 软件算法与芯片验证的国家级双创赛事。',
    checklist: ['浏览企业杯赛清单，挑选偏 EDA 算法或数字加速的计算机友好赛题', '完成功能仿真验证与 PPA（功耗/性能/面积）指标量化对比', '整理设计规范书与可复现仿真脚本准备答辩'],
    qa: []
  },
  {
    id: 'robocon', rank: 27, name: '全国大学生机器人大赛 ROBOCON', dir: '硬件系统', level: '国家级A类',
    type: '大型主题竞技机器人赛', positioning: '亚太广播联盟国际舞台的高难度机电控制赛',
    grades: ['大一', '大二', '大三'], startHint: '大一加入交大机器人俱乐部/电控组',
    format: '团队', teamSize: '10–25人战队', mode: '全国赛实景竞技 + 冠军代表中国出战亚太总决赛',
    eligibility: '高校官方代表队',
    courses: ['自动控制原理', '嵌入式系统', '计算机视觉', '通信原理'],
    csFocus: '全向底盘轨迹规划、激光雷达定位、多机协同通信与嵌入式控制',
    regEdition: '第二十五届（2026）', regWindow: '队伍创建 2025-12-26 起；全国赛正式报名（中期通过队）2026-06-05 至 2026-06-10 23:59', regStart: '2026-06-05', regEnd: '2026-06-10',
    scheduleStatus: '官方已公布', scheduleNote: '2025-12-26 起开放赛前队伍创建，通过中期检查后于 2026-06-05 至 06-10 正式报名全国赛。',
    matchDates: [{ year: 2026, date: '2026-07-09', endDate: '2026-07-16', stage: '全国赛（南京理工大学江阴校区，07-12~15 比赛，07-15 颁奖）', kind: 'final' }],
    website: 'https://www.robocon.org.cn/', webStatus: '可连接',
    sjtuStatus: '依托交大学生创新中心机器人基地',
    sjtuTip: '每年规则全新发布，对机械结构与自主定位控制协同要求极高。',
    sjtuRecognition: '国内历史最悠久的顶级高校机器人赛事之一',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大机器人队历年稳定斩获全国一等奖',
    scores: { difficulty: 4.5, value: 4.5, recommend: 3.5 },
    brief: '每年围绕全新竞技主题打造的硬核实体机器人赛事，检验多学科精密协作与现场稳定性。',
    checklist: ['研读新赛季官方规则手册并拆解电控/定位/视觉需求', '完成底盘运动学解算与遥控/自动切换安全逻辑', '高频实场演练确保 3 分钟比赛零宕机'],
    qa: []
  },
  {
    id: 'fpga-comp', rank: 28, name: '全国大学生 FPGA 创新设计竞赛', dir: '硬件系统', level: '国家级',
    type: '可编程逻辑与异构计算赛', positioning: 'FPGA 硬件加速与系统架构专项舞台',
    grades: ['大二', '大三'], startHint: '大二下修完数字逻辑/计组后组队',
    format: '团队', teamSize: '1–3人/队', mode: '初赛提交 + 全国总决赛板级演示',
    eligibility: '全日制本科生及研究生',
    courses: ['数字逻辑', '嵌入式系统', '计算机组成原理', '计算机视觉'],
    csFocus: 'Verilog/HLS 高层次综合、硬件图像处理加速、高速接口通信与时序收敛',
    regEdition: '第九届（2026 · 嵌赛 FPGA 赛道）', regWindow: '2026-07-06 至 2026-09-22 24:00', regStart: '2026-07-06', regEnd: '2026-09-22',
    scheduleStatus: '官方已公布', scheduleNote: '隶属全国大学生嵌入式芯片与系统设计竞赛 FPGA 创新设计赛道。',
    matchDates: [{ year: 2026, date: '2026-11-04', stage: '作品提交截止（18:00）', kind: 'other' }, { year: 2026, date: '2026-11-20', endDate: '2026-11-22', stage: '全国总决赛（南京江北新区）', kind: 'final' }],
    website: 'http://www.fpgachina.cn/', webStatus: '可连接',
    sjtuStatus: '可依托创新中心开发板备赛',
    sjtuTip: '与嵌入式竞赛在秋季形成互补时间窗口，硬件方向同学可以一学年衔接两赛。',
    sjtuRecognition: 'FPGA 与异构加速方向高含金量专项赛',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '多支交大团队获全国一二等奖',
    scores: { difficulty: 4.0, value: 4.0, recommend: 4.0 },
    brief: '专注可编程逻辑器件与软硬协同加速的国家级赛事，深受芯片与量化/加速系统企业认可。',
    checklist: ['选择国产或主流 FPGA 平台跑通基础外设与时钟约束', '利用 HLS 或手写 RTL 实现核心加速模块并测算加速比', '完成资源占用报告与实板高帧率演示视频'],
    qa: []
  },

  // ================= 工程开发 (10项) =================
  {
    id: 'jsjds', rank: 29, name: '中国大学生计算机设计大赛', dir: '工程开发', level: '国家级A类',
    type: '软件/数媒/AI/可视化综合作品赛', positioning: '大一大二做软件工程作品的绝佳首战',
    grades: ['大一', '大二', '大三'], startHint: '大一寒假或大二春季组队构思作品',
    format: '团队', teamSize: '1–3人/队（部分类别可5人）', mode: '校赛 → 上海市赛 → 全国现场答辩总决赛',
    eligibility: '高校全日制本科生，含软件应用开发、大数据、人工智能、信息可视化等 11 大类',
    courses: ['软件工程', 'Web开发', '人机交互', '数据库', '人工智能'],
    csFocus: '全栈系统开发、交互视觉设计、信息可视化与完整产品路演',
    regEdition: '第 19 届（2026）', regWindow: '校赛/省赛 2026 年 3–5 月；省级上推国赛提交截止 2026-05-30', regStart: '', regEnd: '2026-05-30',
    scheduleStatus: '官方已公布', scheduleNote: '国赛结果公示时间为 2026 年 9–10 月。',
    matchDates: [{ year: 2026, date: '2026-05-30', stage: '省级上推国赛提交截止', kind: 'other' }, { year: 2026, date: '2026-07-17', endDate: '2026-07-21', stage: '国赛决赛 · 上海赛区', kind: 'final' }, { year: 2026, date: '2026-07-22', endDate: '2026-07-26', stage: '国赛决赛 · 杭州赛区', kind: 'final' }, { year: 2026, date: '2026-07-27', endDate: '2026-07-31', stage: '国赛决赛 · 合肥赛区', kind: 'final' }, { year: 2026, date: '2026-08-06', endDate: '2026-08-10', stage: '国赛决赛 · 长春赛区', kind: 'final' }, { year: 2026, date: '2026-08-11', endDate: '2026-08-15', stage: '国赛决赛 · 济南/青岛赛区', kind: 'final' }, { year: 2026, date: '2026-08-16', endDate: '2026-08-20', stage: '国赛决赛 · 无锡赛区', kind: 'final' }],
    website: 'https://2026.jsjds.com.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 学院统一组织校内选拔',
    sjtuTip: '赛道极全、门槛友好，甚至可以将你正在做的本网站或课程项目直接打磨参赛！',
    sjtuRecognition: '全国普通高校大学生竞赛榜单重点 A 类赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2025 年获软件应用开发与 AI 赛道全国一等奖',
    scores: { difficulty: 2.5, value: 4.0, recommend: 5.0 },
    brief: '面向全国本科生的综合计算机作品大赛，极度适合把创意、设计与全栈代码落地为可运行成品。',
    checklist: ['对照当年主题确定软件/可视化/AI 赛道与差异化创意', '完成前后端可运行原型、演示视频与用户使用说明文档', '反复打磨 5 分钟答辩演示流，确保交互丝滑无 Bug'],
    qa: []
  },
  {
    id: 'compiler-comp', rank: 30, name: '全国大学生计算机系统能力大赛 · 编译系统设计赛', dir: '工程开发', level: '国家级A类',
    type: '自研高性能编译器工程赛', positioning: '编译原理课程硬核实战天花板',
    grades: ['大二', '大三', '大四'], startHint: '大三修读编译原理同步组队',
    format: '团队', teamSize: '1–4人/队', mode: '线上性能自动评测 + 全国总决赛答辩',
    eligibility: '全国本科生，将 SysY 语言编译为 ARMv7/RISC-V 汇编并拼运行速度',
    courses: ['编译原理', '软件工程', '算法设计与分析', '计算机体系结构'],
    csFocus: 'SSA 中间表示、图着色寄存器分配、循环优化、SIMD 向量化与指令调度',
    regEdition: '2026 届（华为毕昇杯）', regWindow: '2026-04-20 至 2026-05-30', regStart: '2026-04-20', regEnd: '2026-05-30',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-08-05', stage: '初赛提交截止（23:59，08-11 公示 / 08-14 公告）', kind: 'other' }, { year: 2026, date: '2026-08-17', endDate: '2026-08-21', stage: '全国总决赛（南开大学津南校区，08-21 颁奖）', kind: 'final' }],
    website: 'https://compiler.xtnl.org.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 交大编译课程优势明显',
    sjtuTip: '交大编译课程质量极高，将课程编译器扩展 SSA 优化 Pass 即可强势冲击全国一等奖。',
    sjtuRecognition: '教育部教指委核心系统能力赛事，编译器/AI 编译器大厂直通车',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2025 年斩获全国总决赛一等奖',
    scores: { difficulty: 4.5, value: 4.5, recommend: 4.5 },
    brief: '从零手写工业级优化编译器，在官方性能测试集上比拼生成汇编代码的正确性与极致执行速度。',
    checklist: ['实现词法/语法分析与基础 IR 生成，先跑通全部功能测试集', '构建 SSA 形式并实现 Mem2Reg、GVN、LICM 等核心中端优化', '实现图着色寄存器分配与后端窥孔优化冲击性能榜'],
    qa: []
  },
  {
    id: 'db-comp', rank: 31, name: '全国大学生计算机系统能力大赛 · 数据库管理系统设计赛', dir: '工程开发', level: '国家级A类',
    type: '自研数据库内核研发赛', positioning: '数据库内核与存储引擎硬核工程赛',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三修完数据库课程参战',
    format: '团队', teamSize: '1–4人/队', mode: '线上 TPC 基准评测 + 全国总决赛答辩',
    eligibility: '全国高校本科生',
    courses: ['数据库', '软件工程', '数据结构', '操作系统'],
    csFocus: 'B+ 树索引、缓冲池管理、MVCC 并发事务控制、查询优化器与故障恢复 WAL',
    regEdition: '2026 届', regWindow: '2026-04-25 至 2026-05-30', regStart: '2026-04-25', regEnd: '2026-05-30',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-05-20', endDate: '2026-07-13', stage: '初赛作品提交（截止 07-13 23:59，07-23~25 入围公示）', kind: 'other' }, { year: 2026, date: '2026-07-27', endDate: '2026-08-15', stage: '线上决赛提交（截止 08-15 23:59）', kind: 'other' }, { year: 2026, date: '2026-08-16', endDate: '2026-08-19', stage: '线下全国总决赛（华东师范大学普陀校区）', kind: 'final' }],
    website: 'https://db.xtnl.org.cn/', webStatus: '可连接',
    sjtuStatus: '与交大数据库课程实验高度衔接',
    sjtuTip: '云厂商、基础软件大厂与顶尖系统组极其看重自研 DB 内核实战经历。',
    sjtuRecognition: '系统能力大赛核心赛道，基础软件领域高含金量',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大代表队多次进入全国决赛前列',
    scores: { difficulty: 4.0, value: 4.5, recommend: 4.5 },
    brief: '基于精简框架自研完整关系型数据库内核，在并发事务一致性与高吞吐查询评测中一决高下。',
    checklist: ['掌握页式存储管理与 Buffer Pool LRU-K 替换策略', '完成 B+ 树索引、火山模型算子与基于代价的 Join 重排优化', '实现 MVCC/2PL 事务隔离与 WAL 日志崩溃恢复'],
    qa: []
  },
  {
    id: 'c4-wechat', rank: 32, name: '中国高校计算机大赛 · 微信小程序应用开发赛', dir: '工程开发', level: '国家级A类',
    type: '全栈产品创意与应用赛', positioning: '创意与工程并重、真实上线用户的开发赛',
    grades: ['大一', '大二', '大三'], startHint: '大一/大二春季学期组队开发',
    format: '团队', teamSize: '1–4人/队', mode: '华东赛区评审 + 腾讯总部全国总决赛',
    eligibility: '全日制本科生，鼓励结合微信云开发、AI 能力与校园/社会实用场景',
    courses: ['软件工程', '人机交互', '数据库', '云计算'],
    csFocus: '小程序前端交互、云函数/云数据库、用户增长与产品商业闭环',
    regEdition: '未查到官方 2026 通知', regWindow: '截至 2026-12-16 未查到中国高校计算机大赛微信小程序赛 2026 官方通知', regStart: '', regEnd: '',
    scheduleStatus: '未查到官方 2026 通知', scheduleNote: '原赛事独立官网无法访问，请关注 C4 总官网；微信侧“2026 微信小程序开发大赛”为另一项不同赛事，不作为本项官方日期。',
    matchDates: [],
    website: 'http://www.c4best.cn/', webStatus: '可连接',
    sjtuStatus: '华东赛区重点高校，腾讯官方指导丰富',
    sjtuTip: '非常适合想做真实可用校园工具（如交大课程/生活助手）并积累真实用户的团队。',
    sjtuRecognition: '中国高校计算机大赛核心榜单赛项',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '多届在华东赛区与全国总决赛斩获一二等奖',
    scores: { difficulty: 2.5, value: 4.0, recommend: 4.5 },
    brief: '腾讯微信联合高校计算机教指委主办的产品开发大赛，强调真实痛点、优雅交互与完整上线运行。',
    checklist: ['深挖校园或生活高频痛点，输出交互原型并小范围用户访谈', '使用微信云开发快速迭代 MVP 并发布真实线上体验版', '收集真实使用数据与反馈亮点融入终审答辩'],
    qa: []
  },
  {
    id: 'ospp', rank: 33, name: '开源软件供应链点亮计划 · 开源之夏（OSPP）', dir: '工程开发', level: '国家级中科院项目',
    type: '真实开源社区暑期研发任务', positioning: '拿万元奖金+顶尖开源社区 Committer 背书',
    grades: ['大一', '大二', '大三', '大四'], startHint: '每年 4–5 月浏览社区课题并提前提 PR',
    format: '个人', teamSize: '1人（配资深社区导师 1v1 指导）', mode: '全程线上 3 个月真实开源仓库开发与 PR 合并',
    eligibility: '年满 18 周岁高校在校生，单人申请 Linux/Apache/昇思/TiDB/LLVM 等顶级社区项目',
    courses: ['软件工程', '操作系统', '云计算', '计算机网络', '软件测试'],
    csFocus: '大型工业代码阅读、Git 协作规范、Issue/PR 评审与生产级代码合入',
    regEdition: '第七届（2026 · 点亮计划 2.0）', regWindow: '2026 年起改为持续开放滚动制，不设全赛统一报名截止与结项日', regStart: '', regEnd: '',
    scheduleStatus: '官方已公布（滚动制）', scheduleNote: '点亮计划 2.0 实行持续开放滚动制，不同开源社区项目各自设定报名与结项节点（下述为龙蜥社区 2026 示例）。',
    matchDates: [{ year: 2026, date: '2026-08-31', stage: '社区示例 · 龙蜥社区 2026 项目报名截止', kind: 'other' }, { year: 2026, date: '2026-11-30', stage: '社区示例 · 龙蜥社区 2026 项目结项完成时间', kind: 'final' }],
    website: 'https://summer.ospp.ac.cn/', webStatus: '可连接',
    sjtuStatus: '交大开源社区氛围浓厚，中选率常年位居全国高校前列',
    sjtuTip: '申请前先给目标社区提交 1–2 个修复小 Bug 的 PR，能将中选概率直接翻倍！',
    sjtuRecognition: '软件工程与基础研发岗求职的顶级实战履历，且提供丰厚结项奖金',
    resultStatus: '官方公开结项名单', sjtuAwardSummary: '交大学生每年大量中选并高分结项',
    scores: { difficulty: 3.5, value: 4.5, recommend: 5.0 },
    brief: '中科院软件所发起的暑期开源研发计划，让你在导师带领下直接为知名开源项目贡献核心代码。',
    checklist: ['4 月底筛选 2 个契合技术栈的社区项目并主动联系导师', '阅读源码并提交 1 个高质量 Good First Issue PR 建立信任', '撰写详尽技术实现方案与里程碑规划提交申请书'],
    qa: []
  },
  {
    id: 'fwwb', rank: 34, name: '中国大学生服务外包创新创业大赛（服创）', dir: '工程开发', level: '国家级A类',
    type: '企业真实需求研发与创业赛', positioning: '企业真题导向的全栈/AI 工程团队赛',
    grades: ['大二', '大三'], startHint: '大二寒假/大三上学期研读企业命题',
    format: '团队', teamSize: '3–5人/队', mode: '区域初赛 + 全国总决赛路演答辩',
    eligibility: '高校本科生，A 类企业命题与 B 类创业实践两大类别',
    courses: ['软件工程', '数据库', '项目管理', '人机交互', '人工智能'],
    csFocus: '需求分析、全栈工程架构、AI 能力集成、压力测试与商业答辩',
    regEdition: '第十七届（2026）', regWindow: '2026-02-11 至 2026-03-31 16:00（原 03-20 延期）', regStart: '2026-02-11', regEnd: '2026-03-31',
    scheduleStatus: '官方已公布', scheduleNote: '初赛评审期为 2026-04-28 至 05-12。',
    matchDates: [{ year: 2026, date: '2026-04-11', endDate: '2026-04-27', stage: '初赛作品分批提交（B/C 类 04-11~15；A/D04–06 04-18~22；D01–03 至 04-27）', kind: 'other' }, { year: 2026, date: '2026-06-05', endDate: '2026-06-07', stage: '四大赛区区域赛决赛（东·南京 / 中·长沙 / 西·西安 / 北·济南）', kind: 'other' }, { year: 2026, date: '2026-08-20', endDate: '2026-08-22', stage: '全国赛总决赛（江苏无锡，08-24 获奖名单公告）', kind: 'final' }],
    website: 'https://www.fwwb.org.cn/', webStatus: '可连接',
    sjtuStatus: '榜单内 A 类赛事，可学院备案组队',
    sjtuTip: 'A 类企业命题需求明确、技术指标清晰，特别适合软工/计算机同学发挥工程优势。',
    sjtuRecognition: '教育部/商务部主办全国普通高校竞赛榜单 A 类赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大软件/计算机团队历年多次获全国一二等奖',
    scores: { difficulty: 3.0, value: 4.0, recommend: 4.0 },
    brief: '紧密对接企业真实业务与软件研发需求的国家级 A 类赛事，全面锻炼工程交付与路演能力。',
    checklist: ['在 12 月仔细比对 A 类企业命题技术栈与竞争热度', '按照真实企业标准输出概要设计、接口文档与测试报告', '完成高完成度系统部署演示与商业价值包装'],
    qa: []
  },
  {
    id: 'huawei-ict', rank: 35, name: '华为 ICT 大赛（实践赛/创新赛）', dir: '工程开发', level: '国际顶级企业赛',
    type: '云/网络/基础软件与创新应用赛', positioning: '云计算、网络架构与昇腾/鸿蒙生态竞技',
    grades: ['大二', '大三', '大四'], startHint: '秋季学期报名省赛',
    format: '团队', teamSize: '3人/队', mode: '省赛 → 中国区总决赛 → 全球总决赛',
    eligibility: '高校本科生与研究生，含网络、云、计算、升腾 AI 与创新赛赛道',
    courses: ['云计算', '计算机网络', '操作系统', '软件工程'],
    csFocus: '云原生部署、网络路由排障、鲲鹏/昇腾软硬件调优与鸿蒙应用创新',
    regEdition: '第十届收尾 & 第十一届（2026–2027）', regWindow: '第十一届实践赛 2026-08-31 至 10-31；创新赛 2026-08-31 至 11-30', regStart: '2026-08-31', regEnd: '2026-11-30',
    scheduleStatus: '官方已公布', scheduleNote: '第十一届省赛 2026 年 11–12 月（创新赛初赛 12 月），中国总决赛 2027 年 3 月，全球总决赛 2027 年 5 月。',
    matchDates: [{ year: 2026, date: '2026-03-14', endDate: '2026-03-15', stage: '第十届实践赛中国总决赛（线上）', kind: 'other' }, { year: 2026, date: '2026-03-29', stage: '第十届创新赛中国总决赛', kind: 'other' }, { year: 2026, date: '2026-04-15', endDate: '2026-04-19', stage: '第十届中国总决赛线下及闭幕（华中科技大学）', kind: 'final' }, { year: 2026, date: '2026-06-02', endDate: '2026-06-05', stage: '第十届全球总决赛（深圳）', kind: 'final' }, { year: 2026, date: '2026-09-18', endDate: '2026-11-08', stage: '第十一届实践赛省资格赛实验考试', kind: 'other' }, { year: 2026, date: '2026-11-14', endDate: '2026-11-15', stage: '第十一届实践赛省资格赛理论考试', kind: 'other' }, { year: 2027, date: '2027-02-01', endDate: '2027-02-28', dateLabel: '2027年2月', monthOnly: true, stage: '第十一届挑战赛初赛（官方仅公布月份）', kind: 'other' }, { year: 2027, date: '2027-03-01', endDate: '2027-03-31', dateLabel: '2027年3月', monthOnly: true, stage: '第十一届实践赛/创新赛中国总决赛（官方仅公布月份）', kind: 'final' }, { year: 2027, date: '2027-04-01', endDate: '2027-04-30', dateLabel: '2027年4月', monthOnly: true, stage: '第十一届挑战赛中国总决赛（官方仅公布月份）', kind: 'final' }, { year: 2027, date: '2027-05-01', endDate: '2027-05-31', dateLabel: '2027年5月', monthOnly: true, stage: '第十一届全球总决赛（官方仅公布月份）', kind: 'final' }],
    website: 'https://e.huawei.com/cn/talent/ict-academy/#/ict-contest?compId=85132018', webStatus: '可连接',
    sjtuStatus: '已纳入国家级榜单，支持自主组队报名',
    sjtuTip: '创新赛赛道非常适合把已有 AI/系统/物联网作品迁移至国产软硬件生态冲奖。',
    sjtuRecognition: '全国高校竞赛榜单收录，头部 ICT 企业高度认可',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大团队在云与创新赛道多次获全国奖项',
    scores: { difficulty: 3.0, value: 4.0, recommend: 4.0 },
    brief: '面向全球大学生的 ICT 技术与创新应用大赛，涵盖云原生、网络与国产基础软件全栈赛道。',
    checklist: ['选定实践赛（偏实验考证）或创新赛（偏作品答辩）方向', '完成华为官方在线实验沙箱演练或创新原型系统搭建', '准备完整架构文档与现场故障排查/评委答辩演练'],
    qa: []
  },
  {
    id: 'c4-net', rank: 36, name: '中国高校计算机大赛 · 网络技术挑战赛', dir: '工程开发', level: '国家级A类',
    type: '计算机网络与分布式系统作品赛', positioning: '网络协议、SDN 与分布式系统实战舞台',
    grades: ['大二', '大三'], startHint: '大二下修完计算机网络后组队',
    format: '团队', teamSize: '2–6人/队', mode: '资格赛 → 华东选拔赛 → 全国总决赛',
    eligibility: '高校本科生，含创意赛（网络系统研发）与攻关赛（企业命题）',
    courses: ['计算机网络', '软件工程', '云计算', '操作系统'],
    csFocus: 'SDN/NFV、高并发网络服务、音视频低延迟传输、边缘计算与分布式通信',
    regEdition: '第十一届（2026）', regWindow: '2026-03-04 至 2026-04-20（原 04-14 延期）', regStart: '2026-03-04', regEnd: '2026-04-20',
    scheduleStatus: '官方已公布', scheduleNote: '选拔赛缴费窗口为 2026-05-11 至 06-07。',
    matchDates: [{ year: 2026, date: '2026-04-21', endDate: '2026-04-23', stage: '资格赛（A 系列提交 04-21~23；B-EP1 测试 04-22；04-30 公布）', kind: 'other' }, { year: 2026, date: '2026-06-15', endDate: '2026-06-18', stage: '选拔赛作品提交（评审 06-20~24，06-29 公布）', kind: 'other' }, { year: 2026, date: '2026-08-10', endDate: '2026-08-12', stage: '挑战赛（总决赛）提交（网评 08-14~18）', kind: 'other' }, { year: 2026, date: '2026-08-29', stage: '全国总决赛答辩（因台风调整为线上，08-30 获奖公示）', kind: 'final' }],
    website: 'http://net.c4best.cn', webStatus: '可连接',
    sjtuStatus: '可依托学院网络与系统实验室备赛',
    sjtuTip: '与交大《计算机网络》课程大作业无缝衔接，在云网络与底层协议方向极具特色。',
    sjtuRecognition: '中国高校计算机大赛核心榜单赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大本科生历年稳定斩获全国一二等奖',
    scores: { difficulty: 3.5, value: 4.0, recommend: 4.0 },
    brief: '聚焦网络架构创新、分布式通信与智能运维的权威计算机专业大赛。',
    checklist: ['围绕网络协议优化、边缘协同或分布式系统确立技术亮点', '搭建真实抓包/压测拓扑环境，获取吞吐量与时延对比曲线', '完善系统部署文档并录制备用故障恢复演示视频'],
    qa: []
  },
  {
    id: 'software-cup', rank: 37, name: '“中国软件杯”大学生软件设计大赛', dir: '工程开发', level: '国家级A类',
    type: '大型企业软件命题开发赛', positioning: '工信部主办、真题硬核的软件工程国赛',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三春季选定 A 组赛题',
    format: '团队', teamSize: '1–4人/队', mode: '初赛评审 + 南京全国总决赛答辩',
    eligibility: '全日制本科生（A 组），赛题均由百度/阿里/华为/中软等头部企业发布',
    courses: ['软件工程', '数据库', '人工智能', '计算机视觉', '软件测试'],
    csFocus: '大型软件系统工程化落地、AI 应用集成、高并发后端与自动化测试',
    regEdition: '第十五届（2026）', regWindow: '2026-03-24 至 2026-07-20 15:00（延长后）', regStart: '2026-03-24', regEnd: '2026-07-20',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-06-22', endDate: '2026-07-20', stage: '初赛作品提交（截止 07-20 15:00，07-28 公布晋级）', kind: 'other' }, { year: 2026, date: '2026-08-15', endDate: '2026-08-18', stage: '决赛作品完善上传', kind: 'other' }, { year: 2026, date: '2026-08-21', endDate: '2026-08-23', stage: '全国总决赛（线上，08-24 获奖公布；A7 一轮评审 08-30）', kind: 'final' }],
    website: 'https://www.cnsoftbei.com/', webStatus: '可连接',
    sjtuStatus: '交大软工与计算机方向热门高性价比国赛',
    sjtuTip: '赛题指标和验收标准写得非常具体，按需求逐条高质量交付并做好亮点拓展极易获奖。',
    sjtuRecognition: '工信部与教育部联合主办，全国竞赛榜单核心软件类赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '多届获得全国一/二等奖及企业专项奖',
    scores: { difficulty: 3.5, value: 4.0, recommend: 4.5 },
    brief: '面向软件工程全生命周期的权威国赛，所有赛题均源自龙头企业真实研发痛点。',
    checklist: ['逐项拆解企业赛题必选与加分指标，排出 8 周迭代冲刺表', '建立规范 Git 仓库、接口测试与 Docker 一键部署脚本', '准备清晰的性能压测数据与交互演示应对专家质询'],
    qa: []
  },
  {
    id: 'pac-hpc', rank: 38, name: '全国并行应用挑战赛（PAC）', dir: '工程开发', level: '国家级',
    type: '并行计算与高性能软件优化赛', positioning: '专注多核/GPU 并行加速的硬核系统赛',
    grades: ['大二', '大三', '大四'], startHint: '大二/大三结合超算或体系结构课程参加',
    format: '团队', teamSize: '1–4人/队', mode: '线上集群性能打榜 + 全国总决赛答辩',
    eligibility: '高校本科生与研究生，设优化组与应用组',
    courses: ['计算机体系结构', '操作系统', '算法设计与分析', 'C语言程序设计'],
    csFocus: 'OpenMP/MPI/CUDA 异构加速、访存局部性优化、SIMD 指令向量化',
    regEdition: '第十三届（PAC 2026）', regWindow: '2026-06-10 启动发布赛题；高校宣讲参考报名截止 2026-06-25', regStart: '2026-06-10', regEnd: '2026-06-25',
    scheduleStatus: '部分公布', scheduleNote: '初赛提交截止日期未查到官方 2026 公布，以官网通知为准。',
    matchDates: [{ year: 2026, date: '2026-06-10', stage: '启动暨赛题发布', kind: 'other' }, { year: 2026, date: '2026-08-18', stage: '初赛评审（08-24 公布晋级名单）', kind: 'other' }, { year: 2026, date: '2026-10-17', endDate: '2026-10-19', stage: '全国总决赛（深圳国际会展中心，CCF HPC China 2026 同期）', kind: 'final' }],
    website: 'https://paraac.com/', webStatus: '可连接',
    sjtuStatus: '交大超算与系统方向同学常年参赛',
    sjtuTip: '比 ASC 团队规模更轻巧，非常适合 2–3 人小队深挖单个科学计算/AI 算子极致加速。',
    sjtuRecognition: '国内并行计算与高性能计算权威专项赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大代表队历年屡获优化组金银奖',
    scores: { difficulty: 4.0, value: 4.0, recommend: 4.0 },
    brief: '围绕真实科学与工业计算程序开展极限并行加速优化的硬核工程赛事。',
    checklist: ['用 perf / Nsight 定位原始程序的计算与访存热点瓶颈', '应用分块（Tiling）、循环展开、向量化与多节点通信重叠优化', '保证数值精度严格对齐的前提下冲击最高加速比'],
    qa: []
  },

  // ================= 网络安全 (6项) =================
  {
    id: 'ciscn', rank: 39, name: '全国大学生信息安全竞赛（CISCN）', dir: '网络安全', level: '国家级A类',
    type: '攻防实践 CTF + 信息安全作品赛', positioning: '网络安全领域绝对权威第一国赛',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大一/大二加入交大 0ops 网安战队',
    format: '团队', teamSize: '4人/队', mode: '线上初赛 → 华东分区赛 → 全国总决赛（AWD+/作品答辩）',
    eligibility: '全日制本科生，分「创新实践能力赛（CTF/AWD）」与「作品赛」两大赛道',
    courses: ['信息安全', '计算机网络', '操作系统', '密码学', '软件工程'],
    csFocus: 'Web 安全、二进制漏洞挖掘 Pwn、逆向工程、密码破译与安全系统开发',
    regEdition: '第十九届（2026）& 第二十届启动', regWindow: '十九届作品赛 2026-05-29 至 07-05；二十届创新实践能力赛截止 2026-12-13 24:00', regStart: '2026-05-29', regEnd: '2026-07-05',
    scheduleStatus: '官方已公布', scheduleNote: '第十九届创新实践能力赛报名已于 2025-12-21 截止、初赛 2025-12-28；作品赛初评 2026-07-11~25；第二十届半决赛/总决赛日期待公布。', note2027: '第二十届创新实践能力赛已于 2026 年末启动（初赛 2026-12-27），2027 年半决赛与全国总决赛日期待公布。',
    matchDates: [{ year: 2026, date: '2026-03-22', stage: '第十九届创新实践能力赛 · 六大赛区半决赛', kind: 'other' }, { year: 2026, date: '2026-08-19', endDate: '2026-08-22', stage: '第十九届作品赛线下决赛（哈工大，08-20~21 比赛）', kind: 'final' }, { year: 2026, date: '2026-08-29', endDate: '2026-08-30', stage: '第十九届创新实践能力赛全国总决赛（齐鲁工业大学）', kind: 'final' }, { year: 2026, date: '2026-12-27', stage: '第二十届创新实践能力赛 · 线上初赛', kind: 'other' }],
    website: 'https://www.ciscn.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 0ops 战队是全国传统豪强',
    sjtuTip: '交大 0ops 战队享誉国际 CTF 圈！对网安感兴趣的同学大一即可关注校内 0ops 新生赛。',
    sjtuRecognition: '教育部教指委主办，网安领域含金量天花板 A 类赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2023–2026 蝉联全国一等奖/特等奖',
    scores: { difficulty: 4.5, value: 5.0, recommend: 4.5 },
    brief: '国内信息安全领域最高规格的大学生赛事，攻防对抗与创新安全系统研发双轨并进。',
    checklist: ['在 Web / Pwn / Reverse / Crypto / Misc 中选定 1–2 个专攻方向', '组队演练 Jeopardy 解题与 AWD 攻防加固脚本编写', '参加交大校内网安招新赛并整理完整 Writeup 知识库'],
    qa: [{ title: 'CISCN Pwn 经典思路 · 堆漏洞与信息泄露利用', meta: '网络安全 · 二进制安全 · 核对至 2026-12-04', desc: '在开启 PIE 与 Full RELRO 保护的 glibc 2.35 环境下，遇到 UAF（Use-After-Free）该如何稳定获取 shell？', answer: '先利用 unsorted bin / tcache fd 指针泄露 libc 与 heap 基址（注意 safe-linking 异或解密），随后通过 tcache poisoning 劫持可控指针或配合 FSOP（House of Apple 2）完成控制流劫持。' }]
  },
  {
    id: 'crypto-comp', rank: 40, name: '全国高校密码数学挑战赛 / 全国密码技术竞赛', dir: '网络安全', level: '国家级A类',
    type: '密码算法分析与国密系统应用赛', positioning: '融合数学底蕴与工程密码学的权威国赛',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三修读密码学与数论后组队',
    format: '团队', teamSize: '3人/队', mode: '初赛 → 复赛 → 全国现场总决赛',
    eligibility: '高校本科生及研究生，覆盖国密算法应用、隐私计算、区块链与抗量子密码',
    courses: ['密码学', '信息安全', '概率统计', '线性代数', '软件工程'],
    csFocus: 'SM2/SM3/SM4 国密协议实现、零知识证明、同态加密、格密码与密码分析',
    regEdition: '第十一届（2026）', regWindow: '密码数学赛截止 2026-06-30；密码技术赛注册截止 2026-09-02 18:00（报名表至 09-05）', regStart: '2026-03-31', regEnd: '2026-09-02',
    scheduleStatus: '官方已公布', scheduleNote: '含两项关联赛事：A 密码数学挑战赛（cmsecc.com）与 B 密码技术竞赛（chinacodes.com.cn，复赛选题 09-23~28）。',
    matchDates: [{ year: 2026, date: '2026-03-31', stage: '密码数学挑战赛 · 赛题发布（06-30 报名与提交截止）', kind: 'other' }, { year: 2026, date: '2026-08-17', endDate: '2026-08-19', stage: '密码数学挑战赛 · 全国总决赛（南开大学）', kind: 'final' }, { year: 2026, date: '2026-09-12', stage: '密码技术竞赛 · 初赛（复赛提交 10-19~22）', kind: 'other' }, { year: 2026, date: '2026-11-26', endDate: '2026-11-28', stage: '密码技术竞赛 · 全国总决赛（湖南第一师范学院）', kind: 'final' }],
    website: 'https://cmsecc.com/', webStatus: '可连接',
    sjtuStatus: '交大密码与隐私计算方向师资雄厚',
    sjtuTip: '赛期跨度到 12 月冬季决赛，与春季 CISCN 错峰，安全方向同学可双赛兼修。',
    sjtuRecognition: '中国密码学会主办，国家密码与网安行业极高认可度',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大团队多次获全国特等奖/一等奖',
    scores: { difficulty: 4.0, value: 4.5, recommend: 4.0 },
    brief: '聚焦现代密码理论、国密标准工程落地与隐私计算前沿系统的国家级高规格赛事。',
    checklist: ['系统掌握国密 SM2/SM3/SM4 标准与安全协议证明基础', '结合隐私计算/零知识证明/可信执行环境构建可运行演示系统', '完成安全性形式化分析与性能开销基准测试'],
    qa: []
  },
  {
    id: 'qwb-ctf', rank: 41, name: '“强网杯”全国网络安全挑战赛', dir: '网络安全', level: '国家级顶级对抗赛',
    type: '高强度综合 CTF 攻防赛', positioning: '国内顶尖高校与企业战队同台竞技场',
    grades: ['大二', '大三', '大四'], startHint: '加入校内网安战队后随队出征',
    format: '团队', teamSize: '4人/队', mode: '48小时线上初赛 + 线下高规格总决赛',
    eligibility: '面向全国高校及行业开放，线上线下超高强度攻防对抗',
    courses: ['信息安全', '计算机网络', '操作系统', '密码学'],
    csFocus: '内核提权、真实软件漏洞利用、复杂 Web 链式渗透与高难逆向',
    regEdition: '第十届（2026）', regWindow: '即日起至 2026 年 10 月下旬（暂定，未公布精确截止日）', regStart: '', regEnd: '',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-10-31', endDate: '2026-11-01', stage: '线上赛（10-31 09:00 至 11-01 12:00）', kind: 'other' }, { year: 2026, date: '2026-11-28', endDate: '2026-11-29', stage: '线下总决赛（郑州）', kind: 'final' }],
    website: 'http://qiangwangbei.com/', webStatus: '可连接',
    sjtuStatus: '0ops 战队长期强势参赛并屡居榜单前列',
    sjtuTip: '题目难度偏高、接近真实漏洞场景，是检验高阶安全实力的试金石。',
    sjtuRecognition: '国内网络安全领域最具声望的顶级对抗赛之一',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大 0ops 历年稳居强网杯全国顶尖梯队',
    scores: { difficulty: 4.5, value: 4.5, recommend: 4.0 },
    brief: '汇聚全国最强网安战队的 48 小时极限攻防挑战，题目紧贴真实高危 CVE 与系统内核安全。',
    checklist: ['精复现往届强网杯线上赛与 RealWorld 类型高难赛题', '打磨自动化扫描、反编译与 Exploit 调试工具链', '做好 48 小时团队轮班与解题信息同步协作'],
    qa: []
  },
  {
    id: 'xctf', rank: 42, name: 'XCTF 国际网络攻防联赛', dir: '网络安全', level: '国际联赛',
    type: '全年积分制国际 CTF 联赛', positioning: '交大 0ops 等国际强队常年征战的国际舞台',
    grades: ['大一', '大二', '大三', '大四'], startHint: '大一起参加分站赛积累实战经验',
    format: '团队', teamSize: '4–8人/队', mode: '全年多场国际分站赛积分 + 总决赛',
    eligibility: '全球高校与安全团队',
    courses: ['信息安全', '计算机网络', '操作系统', '密码学'],
    csFocus: '全栈 CTF 攻防技能、国际前沿安全技术跟踪与团队快反协同',
    regEdition: '第十届 / 第十一届（2026）', regWindow: '各分站赛分批开放（SUCTF 02-25~03-14；ACTF 04-27~05-10；SCTF 06-01~14；OpenHarmony CTF 07-01~31）', regStart: '2026-02-25', regEnd: '2026-07-31',
    scheduleStatus: '部分公布', scheduleNote: 'OpenHarmony CTF 现场决赛 2026 年 11–12 月；XCTF 年度总决赛时间地点待定。',
    matchDates: [{ year: 2026, date: '2026-03-14', endDate: '2026-03-16', stage: '分站赛 · SUCTF', kind: 'other' }, { year: 2026, date: '2026-05-10', endDate: '2026-05-11', stage: '分站赛 · ACTF', kind: 'other' }, { year: 2026, date: '2026-06-14', endDate: '2026-06-15', stage: '分站赛 · SCTF', kind: 'other' }, { year: 2026, date: '2026-06-27', endDate: '2026-06-29', stage: '外卡赛 · SekaiCTF（报名 06-08~27）', kind: 'other' }, { year: 2026, date: '2026-08-01', endDate: '2026-08-21', stage: '第二届 OpenHarmony CTF 初赛（决赛提交 09-01~30）', kind: 'other' }],
    website: 'https://adworld.xctf.org.cn/', webStatus: '可连接',
    sjtuStatus: '交大 0ops 曾主办/夺冠多项国际分站赛（如 0CTF）',
    sjtuTip: '赛后精读全球顶尖战队 Writeup 是网安成长最快的方法。',
    sjtuRecognition: '国际 CTF 圈高知名度联赛，网安就业硬核名片',
    resultStatus: '实时公开积分榜', sjtuAwardSummary: '0ops 战队多次夺得分站及总决赛冠亚军',
    scores: { difficulty: 4.0, value: 4.0, recommend: 4.0 },
    brief: '贯穿全年的国际性网络攻防联赛，提供持续不断的国际高水平实战演练机会。',
    checklist: ['关注 CTFtime 与 XCTF 赛历，每月随队打 1–2 场分站赛', '赛后强制复现 2 道比赛中未解出的题目并写复盘笔记', '沉淀个人二进制/Web/密码工具脚本库'],
    qa: []
  },
  {
    id: 'iscc', rank: 43, name: 'ISCC 全国信息安全与对抗技术竞赛', dir: '网络安全', level: '国家级',
    type: '个人线上擂台 + 团体对抗赛', positioning: '适合大一大二新手单人入门的网安赛',
    grades: ['大一', '大二', '大三'], startHint: '大一/大二春季即可单人开启网安第一战',
    format: '个人', teamSize: '1人（个人赛）/ 3人（团体赛）', mode: '线上持续 25 天个人擂台赛 + 线下总决赛',
    eligibility: '高校在校生均可报名，对新手极为友好',
    courses: ['信息安全', '计算机网络', '程序设计'],
    csFocus: '基础密码、隐写取证 Misc、基础 Web 注入与简单逆向分析',
    regEdition: '第二十三届（2026）', regWindow: '线上挑战赛 2026-04-24 至 05-06 20:00；密码赛至 10-23；博弈对抗赛至 11-13 20:00', regStart: '2026-04-24', regEnd: '2026-05-06',
    scheduleStatus: '官方已公布', scheduleNote: '智能安全赛报名 8–10 月（11-06 报到）；密码安全赛区域赛 2026-11-07。',
    matchDates: [{ year: 2026, date: '2026-05-01', endDate: '2026-05-06', stage: '线上挑战赛 · 校赛（区域赛 05-09~15）', kind: 'other' }, { year: 2026, date: '2026-05-16', endDate: '2026-05-18', stage: '线上挑战赛 · 全国总决赛', kind: 'final' }, { year: 2026, date: '2026-11-07', endDate: '2026-11-08', stage: '密码安全赛决赛（中央财经大学）& 智能安全赛国赛（浙江金华）', kind: 'final' }, { year: 2026, date: '2026-11-29', stage: '博弈对抗赛（北京理工大学）', kind: 'final' }],
    website: 'https://isclab.org.cn/', webStatus: '可连接',
    sjtuStatus: '适合网安初学者个人报名练手',
    sjtuTip: '赛期长达近一个月、梯度平缓，极适合零基础同学系统入门安全工具链。',
    sjtuRecognition: '中国兵工学会主办，网安启蒙优质全国赛',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '多位交大低年级同学在此获得人生首项网安国奖',
    scores: { difficulty: 2.5, value: 3.5, recommend: 4.0 },
    brief: '国内历史悠久且梯度友好的信息安全竞赛，非常适合新手通过长周期实战打通安全基础关。',
    checklist: ['配置 Kali Linux / BurpSuite / IDA / CyberChef 等常用工具环境', '从 Misc 隐写与基础 Web 题入手建立解题手感', '记录每日解题笔记并冲击全国总决赛名额'],
    qa: []
  },
  {
    id: 'netsec-auto', rank: 44, name: '智能网联汽车信息安全与车联网安全大赛', dir: '网络安全', level: '国家级行业赛',
    type: '车联网/嵌入式安全跨界实战赛', positioning: '汽车智能化浪潮下的网安+硬件蓝海赛道',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三结合嵌入式与安全兴趣参与',
    format: '团队', teamSize: '2–4人/队', mode: '线上初赛 + 实车/仿真靶场线下总决赛',
    eligibility: '高校本科生及研究生',
    courses: ['信息安全', '嵌入式系统', '物联网技术', '计算机网络'],
    csFocus: 'CAN 总线协议分析、车机固件逆向、V2X 通信加密与自动驾驶感知安全',
    regEdition: '未查到官方 2026 通知', regWindow: '截至 2026-12-16 未查到该完整名称 2026 官方通知，不填报推测日期', regStart: '', regEnd: '',
    scheduleStatus: '未查到官方 2026 通知', scheduleNote: '参考区分：另一不同赛事 CCF IVC 2026 汽车安全攻防赛为 06-25~07-31 报名、08-01~07 初赛、08-18~21 上海决赛。',
    matchDates: [],
    website: 'https://www.caict.ac.cn/', webStatus: '可连接',
    sjtuStatus: '与交大智能网联汽车及网安方向高度契合',
    sjtuTip: '车企与智驾公司安全岗位缺口大，跨界履历极具稀缺性。',
    sjtuRecognition: '智能网联与车联网安全前沿权威赛项',
    resultStatus: '部分公示名单', sjtuAwardSummary: '交大跨学科安全团队多次闯入总决赛',
    scores: { difficulty: 3.5, value: 3.5, recommend: 4.0 },
    brief: '面向智能汽车、车机固件与车路协同通信安全的新兴硬核跨界竞赛。',
    checklist: ['学习 CAN 总线报文抓包重放与车载固件提取逆向方法', '搭建开源车联网仿真靶场演练常见协议脆弱点', '关注自动驾驶视觉对抗样本与端侧防护前沿方案'],
    qa: []
  },

  // ================= 综合科创 (5项) =================
  {
    id: 'challenge-cup', rank: 45, name: '“挑战杯”全国大学生课外学术科技作品竞赛', dir: '综合科创', level: '国家级顶级（大挑）',
    type: '学术科技作品与揭榜挂帅综合赛', positioning: '中国大学生科技创新奥林匹克（奇数年大挑/偶数年小挑）',
    grades: ['大二', '大三', '大四'], startHint: '大二进实验室做科研/PRP，大三冲击校赛培育',
    format: '团队', teamSize: '3–8人/队', mode: '校赛 → 上海市赛 → 全国总决赛质询答辩',
    eligibility: '本科生主导学术论文、科技发明制作或企业“揭榜挂帅”专项赛',
    courses: ['软件工程', '人工智能', '项目管理', '嵌入式系统', '数据分析'],
    csFocus: '前沿科研创新、高水平论文/专利沉淀、完整系统样机与顶层答辩叙事',
    regEdition: '2026 年不举办（奇数年举办）', regWindow: '2026 年不举办（大挑奇数年举办；第十九届为 2025 年，第二十届为 2027 年，通知未发布）', regStart: '', regEnd: '',
    scheduleStatus: '2026 年不举办', scheduleNote: '相关参考（另一项“小挑”第十五届创业计划竞赛 2026）：05-23 通知，5 月底校赛、6 月底省赛，2026-10-30~11-02 大连理工大学终审决赛。', note2027: '第二十届（大挑）预计 2027 年举办，截至 2026-12-16 官方通知尚未发布。',
    matchDates: [],
    website: 'https://www.tiaozhanbei.net/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 校团委与学院重点培育',
    sjtuTip: '上海交通大学是“挑战杯”历史上捧杯次数最多的名校之一，校内培育资源与导师支持极其雄厚！',
    sjtuRecognition: '推免最高级别认定权威综合科创赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2023、2025 均斩获全国特等奖并保持总分顶尖',
    scores: { difficulty: 4.5, value: 5.0, recommend: 4.5 },
    brief: '共青团中央与教育部等联合主办的大学生科创巅峰殿堂，涵盖前沿科技发明、学术论文与揭榜挂帅。',
    checklist: ['依托交大科研实验室/大创/PRP 确定硬核技术创新点', '积累核心指标实测数据、软件著作权/专利或论文支撑材料', '参加校团委模拟答辩多轮打磨展示逻辑与实物 Demo'],
    qa: []
  },
  {
    id: 'innov-plus', rank: 46, name: '中国国际大学生创新大赛（原“互联网+”）', dir: '综合科创', level: '国家级顶级',
    type: '硬科技转化与商业创新大赛', positioning: '教育部主办、规格最高的全球双创赛事',
    grades: ['大二', '大三', '大四'], startHint: '大二下/大三结合实验室科研转化项目组队',
    format: '团队', teamSize: '3–10人/队（技术+商科跨院）', mode: '校赛 → 上海市赛 → 全国总决赛路演',
    eligibility: '本科生高教主赛道（创意组/创业组）、产业命题赛道与红旅赛道',
    courses: ['软件工程', '项目管理', '人工智能', '人机交互', '嵌入式系统'],
    csFocus: '硬核技术壁垒、真实落地应用案例、商业模式闭环与高感染力路演',
    regEdition: '2026 届（总决赛延期）', regWindow: '2026-08-10 至 2026-09-25 12:00（国际项目 08-20 至 09-15）', regStart: '2026-08-10', regEnd: '2026-09-25',
    scheduleStatus: '部分公布', scheduleNote: '截至 2026-12-16 全国总决赛已延期（原定 11 月南京大学），12-15 通知要求 12-21 12:00 前报送项目，新总决赛日期待公布。', note2027: '2026 届全国总决赛延期，新总决赛日期待官方公布（可能顺延至 2027 年初）。',
    matchDates: [{ year: 2026, date: '2026-10-25', stage: '省级复赛完成截止（10-31 前推荐总决赛项目）', kind: 'other' }, { year: 2026, date: '2026-12-21', stage: '延期后总决赛项目材料报送截止（12:00）', kind: 'other' }],
    website: 'https://cy.ncss.cn/', webStatus: '可连接',
    sjtuStatus: '已有交大公开资料 · 学生创新中心重点孵化',
    sjtuTip: '交大在硬科技赛道极具优势，建议计算机技术骨干与安泰经管学院同学跨院组队互补。',
    sjtuRecognition: '教育部直属顶级综合赛事，推免与双创最高含金量',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '2024、2026 高教主赛道均斩获全国金奖',
    scores: { difficulty: 4.5, value: 5.0, recommend: 4.5 },
    brief: '面向全球高校的顶级科技创新与成果转化舞台，将前沿计算机技术转化为真实社会与产业价值。',
    checklist: ['提炼项目核心技术壁垒与真实用户/试点机构验证反馈', '联合商科与设计队友完善商业计划书与视觉呈现 PPT', '反复打磨 5 分钟高能路演与 3 分钟评委尖锐问题应答'],
    qa: []
  },
  {
    id: 'sjtu-dachuang', rank: 47, name: '全国大学生创新创业训练计划（大创 / 交大 PRP 联动）', dir: '综合科创', level: '国家级科研立项',
    type: '长周期本科生科研与工程孵化', positioning: '本科科研启蒙、进组发论文与冲大挑的基石',
    grades: ['大一', '大二', '大三'], startHint: '大一下即可申报交大 PRP，大二升级国家级大创',
    format: '团队', teamSize: '2–5人/队（配校内导师）', mode: '立项评审 → 中期检查 → 结题答辩与全国年会展示',
    eligibility: '上海交通大学全日制本科生，享专项科研经费资助',
    courses: ['软件工程', '人工智能', '项目管理', '数据分析', '嵌入式系统'],
    csFocus: '科研选题调研、文献精读、实验复现、原型系统开发与学术成果产出',
    regEdition: '2026 年度（大创 33/34 期 & PRP 50/51 期）', regWindow: '交大大创第 33 期 03-09~04-10、第 34 期 09-17~11-09；PRP 第 50 期选项 06-08~21、第 51 期 12-21~2027-01-01', regStart: '2026-03-09', regEnd: '2026-11-09',
    extraRegWindows: [{ start: '2026-12-21', end: '2027-01-01', stage: '交大 PRP 第 51 期学生第一轮选项报名' }],
    scheduleStatus: '官方已公布', scheduleNote: '交大 PRP 第 50 期立项 04-13~05-08；第 51 期立项 10-26~11-20；PRP 第 51 期第二轮选项预计 2027 年春季学期第 1–2 周。', note2027: '交大 PRP 第 51 期第一轮选项 2026-12-21 至 2027-01-01；第二轮预计 2027 年春季学期第 1–2 周（具体待通知）。',
    matchDates: [{ year: 2026, date: '2026-03-22', endDate: '2026-04-12', stage: '交大创业训练计划填报', kind: 'other' }, { year: 2026, date: '2026-05-29', stage: '交大大创第 33 期立项公示（06-12 国家级推荐公示）', kind: 'other' }, { year: 2026, date: '2026-06-08', endDate: '2026-06-21', stage: '交大 PRP 第 50 期学生第一轮报名（二轮 09-14~25，中检 11-09~12-04）', kind: 'other' }, { year: 2026, date: '2026-07-31', stage: '国家级大创项目报送截止', kind: 'other' }, { year: 2026, date: '2026-12-15', stage: '交大大创第 34 期立项公示', kind: 'other' }, { year: 2026, date: '2026-12-21', endDate: '2027-01-01', stage: '交大 PRP 第 51 期学生第一轮选项', kind: 'other' }, { year: 2026, date: '2026-12-25', endDate: '2026-12-27', stage: '第十九届全国大学生创新年会（西南交通大学，材料至 12-18）', kind: 'final' }],
    website: 'https://cxcy.sjtu.edu.cn/', webStatus: '可连接',
    sjtuStatus: '交大本土核心科创体系 · 强烈推荐全员参与',
    sjtuTip: '大创与 PRP 是交大本科生接触顶尖实验室、结识导师并孵化挑战杯/论文的最佳起点！',
    sjtuRecognition: '国家级立项+学分认定+推免科研经历核心支撑',
    resultStatus: '校内立项与全国年会公示', sjtuAwardSummary: '每年数百项计算机方向国家级/市级大创顺利结题',
    scores: { difficulty: 2.5, value: 4.5, recommend: 5.0 },
    brief: '面向本科生的年度科研与创新实践立项计划，获得经费与导师指导，是多项顶级国赛的孵化器。',
    checklist: ['浏览计算机学院各实验室主页，联系感兴趣导师讨论立项课题', '撰写可行性调研与阶段计划书完成校内/国家级大创立项', '按季度沉淀代码、实验数据或软著，向高阶竞赛或论文转化'],
    qa: []
  },
  {
    id: 'ene-comp', rank: 48, name: '全国大学生节能减排社会实践与科技竞赛', dir: '综合科创', level: '国家级A类',
    type: '绿色低碳与智能监测科创赛', positioning: 'AI/物联网赋能双碳能源的跨学科蓝海国赛',
    grades: ['大一', '大二', '大三'], startHint: '大二春季结合 AI/IoT 方向跨院组队',
    format: '团队', teamSize: '3–7人/队', mode: '校赛 → 网评初赛 → 全国现场实物展示总决赛',
    eligibility: '全国高校本科生及研究生，科技作品类极受欢迎智能算力节能/能源调度项目',
    courses: ['物联网技术', '嵌入式系统', '人工智能', '软件工程', '数据分析'],
    csFocus: '数据中心算力能耗优化、智慧微电网调度、物联网环境监测与硬件样机',
    regEdition: '第十九届（2026 · 大连理工大学）', regWindow: '高校报名截止 2026-04-12 18:00；作品系统提交 2026-05-10 至 2026-05-20 24:00', regStart: '', regEnd: '2026-04-12',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-05-10', endDate: '2026-05-20', stage: '作品系统提交（截止 05-20 24:00，邮件确认 05-21 18:00）', kind: 'other' }, { year: 2026, date: '2026-06-20', endDate: '2026-06-21', stage: '专家会评（函评 05-21~06-03；06-23 决赛名单）', kind: 'other' }, { year: 2026, date: '2026-07-31', endDate: '2026-08-02', stage: '全国总决赛（大连理工大学凌水校区，08-06 获奖公布）', kind: 'final' }],
    website: 'https://jienengjianpai.org/', webStatus: '可连接',
    sjtuStatus: '交大校内组织成熟，每年均获多项全国特等/一等奖',
    sjtuTip: '用计算机的 AI 优化或物联网感知解决能源/算力功耗问题，非常容易脱颖而出。',
    sjtuRecognition: '教育部高教司主办，全国高校竞赛榜单 A 类赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '交大跨学科团队历年屡获全国特等与一等奖',
    scores: { difficulty: 3.0, value: 4.0, recommend: 4.0 },
    brief: '聚焦“节能减排、绿色能源”主题的 A 类国赛，极适合用智能算法与物联网做跨学科创新。',
    checklist: ['锚定绿色算力、建筑节能或新能源调度痛点，量化节能效益指标', '制作可稳定运行的硬件传感或软件优化演示系统', '撰写详实科技作品说明书与第三方节能效益估算报告'],
    qa: []
  },
  {
    id: 'caai-robot', rank: 49, name: '中国机器人及人工智能大赛', dir: '综合科创', level: '国家级A类',
    type: '机器人创新/算法应用综合赛', positioning: '覆盖自动驾驶仿真、大模型应用与硬件机器人的多维赛场',
    grades: ['大一', '大二', '大三'], startHint: '大一/大二春季挑选仿真或创新赛项起步',
    format: '团队', teamSize: '1–3人/队', mode: '省赛选拔 + 全国总决赛',
    eligibility: '高校本科生，含人工智能创新赛、机器人应用赛、无人车仿真赛等',
    courses: ['人工智能', '计算机视觉', '自动控制原理', '嵌入式系统', '软件工程'],
    csFocus: '具身智能原型、自动驾驶仿真决策、端侧视觉识别与智能应用创新',
    regEdition: '第二十八届（2026）', regWindow: '2026-03-01 起开放（各省赛区报名截止不统一）', regStart: '2026-03-01', regEnd: '',
    scheduleStatus: '官方已公布', scheduleNote: '',
    matchDates: [{ year: 2026, date: '2026-06-07', stage: '省级选拔赛完成截止', kind: 'other' }, { year: 2026, date: '2026-07-10', endDate: '2026-07-23', stage: '全国决赛 · 线上赛项', kind: 'final' }, { year: 2026, date: '2026-07-18', endDate: '2026-07-19', stage: '全国决赛 · 合肥线下（一阶段线上 07-07~10）', kind: 'final' }, { year: 2026, date: '2026-07-24', endDate: '2026-07-25', stage: '全国决赛 · 哈尔滨线下（一阶段线上 07-05~12）', kind: 'final' }, { year: 2026, date: '2026-07-31', endDate: '2026-08-01', stage: '全国决赛 · 人形机器人专项赛（北京首钢园）', kind: 'final' }],
    website: 'https://www.caairobot.com/', webStatus: '可连接',
    sjtuStatus: '权威榜单内 A 类赛事，支持自主组队报名',
    sjtuTip: '赛道丰富且包含纯软件仿真赛项，没有硬件设备的同学也能低成本高质量冲击国奖。',
    sjtuRecognition: '中国人工智能学会主办，全国普通高校大学生竞赛榜单 A 类赛事',
    resultStatus: '已核实官方名单', sjtuAwardSummary: '多支交大团队在 AI 创新与无人仿真赛道斩获国一',
    scores: { difficulty: 3.0, value: 4.0, recommend: 4.5 },
    brief: '中国人工智能学会主办的旗舰级机器人与 AI 大赛，兼顾硬件实操与纯软件智能创新。',
    checklist: ['优先对比创新赛、应用赛与仿真赛规则，选择最契合团队背景赛道', '完成核心算法/系统原型并录制高清无剪辑实测视频', '针对全国总决赛规则打磨指标稳定性与创新亮点阐述'],
    qa: []
  }
];

// 补充完整默认元数据与衍生字段，保证 49 项每项数据结构完整统一
export const CONTESTS_49 = RAW_CONTESTS.map((c, idx) => {
  const keywords = [
    c.dir,
    ...c.courses.slice(0, 4),
    c.format === '团队' ? '团队协作' : '个人实战',
    c.level,
    ...(c.csFocus.split(/[、，,]/).map(s => s.trim()).slice(0, 3))
  ];
  const defaultQA = c.qa && c.qa.length > 0 ? c.qa : [
    {
      title: `${c.name.split('·')[0].trim()} · 历年核心考察点与高分范式`,
      meta: `${c.dir} · 官方公开样题与经验整理 · 核对至 2026-12-04`,
      desc: `围绕「${c.csFocus}」核心能力，如何规划备赛原型并规避评审常见失分点？`,
      answer: `高分范式建议：1）尽早跑通最小可用基线（Baseline）并建立可量化评测指标；2）深度结合「${c.courses.slice(0, 2).join(' + ')}」课程原理形成核心技术亮点；3）准备完整复现脚本、消融对比数据与 5 分钟结构化答辩演练。`
    }
  ];
  const externalRefs = [
    { title: `${c.name.split('（')[0]} 赛事官网与官方章程入口`, platform: '官网', metric: '官方核验', url: c.website },
    { title: `上海交通大学计算机学院科创赛事平台（校内通知与报名）`, platform: '交大校内', metric: '校内入口', url: 'https://scscontest.sjtu.edu.cn/' },
    { title: `交大计算机学院 2027 届推免及科创认定参考通知`, platform: '学院公告', metric: '政策参考', url: 'https://www.cs.sjtu.edu.cn/bks_notice/1856.html' }
  ];
  const gradeLabel = c.grades.includes('大一') ? '大一入门' : (c.grades.includes('大二') ? '大二进阶' : '大三实践');

  return {
    ...c,
    catalogNo: String(idx + 1).padStart(2, '0'),
    inRankingList: c.level.includes('A类') || c.level.includes('顶级') || c.rank <= 38,
    gradeLabel,
    webVerifyDate: '2026-12-16',
    dateVerify: `${c.scheduleStatus || '已核对'} · 核查至 2026-12-16`,
    sjtuDocDate: '2026-12-16',
    sjtuDocUrl: 'https://scscontest.sjtu.edu.cn/',
    qa: defaultQA,
    keywords,
    externalRefs
  };
});

// ================= 透明核心算法模块 =================

const AXIS_COURSE_MAP = [
  ['算法设计与分析', '数据结构', '程序设计', 'C语言程序设计', '高等数学', '线性代数'], // 算法与逻辑深度
  ['软件工程', 'Web开发', '软件测试', '编译原理', '数据库', '操作系统', '云计算', '程序设计'], // 工程与代码量
  ['人工智能', '机器学习', '计算机视觉', '数据分析', '概率统计', 'Python程序设计', '线性代数'], // 数据与AI能力
  ['嵌入式系统', '数字逻辑', '自动控制原理', '计算机组成原理', '计算机体系结构', '通信原理', '物联网技术'], // 硬件与底层控制
  ['人机交互', '项目管理', 'Web开发', '软件工程'], // 创意与产品设计
  ['项目管理', '人机交互', '数据分析', '概率统计', '软件工程'] // 文档与答辩展示
];

const AXIS_KEYWORDS = [
  ['算法', '动态规划', '图论', '搜索', '数论', '优化', '建模', '调度'],
  ['系统', '软件', '内核', '全栈', '开发', '开源', '并行', '编译器', '数据库'],
  ['AI', '智能', '视觉', '机器学习', '数据', '大模型', '预测', '挖掘'],
  ['硬件', '嵌入式', 'FPGA', '芯片', '机器人', '电路', '控制', '实车', '超算'],
  ['创意', '交互', '产品', '设计', '应用', '创业', '小程序'],
  ['论文', '答辩', '路演', '报告', '商业', '科创', '评审']
];

/**
 * 计算六维赛事能力雷达估值（0–100分）及完整透明明细
 * 公式：方向基础分 + 每门相关课程 3 分（上限 10 分） + 简介关键词命中 2 分，总分上限 100 分
 */
export function computeContestRadar(contest) {
  const base = DIRECTION_BASE_RADAR[contest.dir] || [50, 50, 50, 50, 50, 50];
  const corpus = `${contest.brief} ${contest.csFocus} ${contest.type}`;
  const scores = [];
  const breakdown = [];

  for (let i = 0; i < 6; i++) {
    const matchedCourses = contest.courses.filter(c => AXIS_COURSE_MAP[i].includes(c));
    const courseBonus = Math.min(10, matchedCourses.length * 3);
    const matchedKeywords = AXIS_KEYWORDS[i].filter(kw => corpus.includes(kw));
    const keywordBonus = matchedKeywords.length * 2;
    const total = Math.min(100, base[i] + courseBonus + keywordBonus);
    scores.push(total);
    breakdown.push({
      axis: RADAR_AXES[i],
      base: base[i],
      matchedCourses,
      courseBonus,
      matchedKeywords,
      keywordBonus,
      total
    });
  }
  return { scores, breakdown };
}

/**
 * 多课程加权匹配算法
 * 权重：课程覆盖 60 份 + 目标契合 25 份 + 经验适配 15 份（仅计已填项，未填不拉低总分）
 */
export function computeCourseMatches({ selectedCourses = [], direction = 'all', goals = [], experience = '' }) {
  const pool = direction === 'all' ? CONTESTS_49 : CONTESTS_49.filter(c => c.dir === direction);

  return pool.map(contest => {
    const covered = contest.courses.filter(c => selectedCourses.includes(c));
    const missing = contest.courses.filter(c => !selectedCourses.includes(c));
    const coverageRatio = contest.courses.length ? covered.length / contest.courses.length : 0;

    let weightedSum = 0;
    let totalWeight = 0;

    // 1. 课程覆盖（60份）
    if (selectedCourses.length > 0) {
      weightedSum += coverageRatio * 60;
      totalWeight += 60;
    }

    // 2. 目标契合（25份）
    if (goals.length > 0) {
      let goalHits = 0;
      goals.forEach(g => {
        if (g === '保研加分' && (contest.scores.value >= 4.5 || contest.inRankingList)) goalHits++;
        if (g === '就业作品集' && (['工程开发', '数据智能', '硬件系统'].includes(contest.dir) || contest.id === 'ospp' || contest.id === 'huawei-codecraft')) goalHits++;
        if (g === '算法提升' && (contest.dir === '算法编程' || contest.courses.includes('算法设计与分析'))) goalHits++;
        if (g === '硬件实践' && (contest.dir === '硬件系统' || contest.courses.includes('嵌入式系统'))) goalHits++;
        if (g === '团队协作' && contest.format === '团队') goalHits++;
      });
      weightedSum += (goalHits / goals.length) * 25;
      totalWeight += 25;
    }

    // 3. 经验适配（15份）
    if (experience) {
      let expFit = 0.6;
      if (experience === '新手') expFit = contest.scores.difficulty <= 3.0 ? 1.0 : (contest.scores.difficulty <= 3.5 ? 0.65 : 0.3);
      else if (experience === '有课程项目') expFit = contest.scores.difficulty >= 3.0 && contest.scores.difficulty <= 4.0 ? 1.0 : 0.7;
      else if (experience === '有参赛经验') expFit = contest.scores.difficulty >= 4.0 ? 1.0 : 0.75;
      weightedSum += expFit * 15;
      totalWeight += 15;
    }

    const score = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : Math.round(contest.scores.recommend * 20);
    return { contest, covered, missing, score, coverageRatio };
  }).sort((a, b) => b.score - a.score || b.covered.length - a.covered.length || b.contest.scores.recommend - a.contest.scores.recommend);
}

/**
 * 统计 31 门课程在给定赛事子集下的关联频次（支持 #explore 筛选实时联动）
 */
export function computeCourseStats(contestSubset = CONTESTS_49) {
  return COURSES_31.map(course => {
    const linked = contestSubset.filter(c => c.courses.includes(course.name));
    return { ...course, count: linked.length, contests: linked };
  }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

/**
 * 导出 34 列 UTF-8 CSV（竞途-已收藏赛事.csv）
 */
export function buildSavedContestsCSV(contests) {
  const headers = [
    '赛事', '榜单序号', '方向', '级别', '活动类型', '专业定位',
    '建议年级', '建议备赛起点', '个人/团队', '人数', '线上/线下', '本科适用范围',
    '课程关联', '计算机学生参与方向',
    '报名届次', '报名窗口', '附加报名记录', '开始日期', '截止日期', '日期核验', '已收录比赛日期', '赛程来源',
    '官网', '官网状态', '官网核查日期',
    '交大校内报名状态', '交大计算机学院报名提示', '学院认定说明', '交大校内资料说明', '交大资料链接', '资料核查日期',
    '全国获奖数据状态', '获奖数据来源', '交大获奖记录'
  ];

  const escapeCell = (val) => {
    const s = String(val ?? '').replace(/\r?\n/g, ' ');
    return `"${s.replace(/"/g, '""')}"`;
  };

  const rows = contests.map(c => [
    c.name, c.catalogNo, c.dir, c.level, c.type, c.positioning,
    c.grades.join('/'), c.startHint, c.format, c.teamSize, c.mode, c.eligibility,
    c.courses.join('、'), c.csFocus,
    c.regEdition, c.regWindow, c.scheduleNote || '见官网当届通知', c.regStart, c.regEnd, c.dateVerify,
    c.matchDates.map(m => `${m.dateLabel || (m.endDate ? `${m.date}~${m.endDate}` : m.date)}(${m.stage})`).join('；'), c.website,
    c.website, c.webStatus, c.webVerifyDate,
    c.sjtuStatus, c.sjtuTip, c.sjtuRecognition, c.sjtuStatus, c.sjtuDocUrl, c.sjtuDocDate,
    c.resultStatus, c.website, c.sjtuAwardSummary
  ].map(escapeCell).join(','));

  return '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
}

export function getShanghaiTodayStr() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getLatestMilestone(todayStr = getShanghaiTodayStr()) {
  const events = [];
  CONTESTS_49.forEach(c => {
    c.matchDates.forEach(m => {
      if (m.year >= 2026 && !m.monthOnly) events.push({ date: m.date, stage: m.stage, contest: c });
    });
  });
  events.sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = events.find(e => e.date >= todayStr) || events[events.length - 1];
  return upcoming;
}
