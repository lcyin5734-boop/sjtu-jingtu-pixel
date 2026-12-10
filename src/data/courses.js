// 31 门上海交通大学计算机学院核心映射课程及分类体系
export const DIRECTIONS = [
  '算法编程',
  '数据智能',
  '硬件系统',
  '工程开发',
  '网络安全',
  '综合科创'
];

export const DIRECTION_META = {
  '算法编程': { color: '#22b8cf', bg: '#e3fafc', icon: '⚡', portalId: 'portal-algo', desc: '程序设计、算法竞赛与逻辑思维' },
  '数据智能': { color: '#9c36b5', bg: '#f8f0fc', icon: '✦', portalId: 'portal-data', desc: '数学建模、机器学习、视觉与大数据' },
  '硬件系统': { color: '#f08c00', bg: '#fff4e6', icon: '▣', portalId: 'portal-hw', desc: '嵌入式芯片、智能车、电赛与底层系统' },
  '工程开发': { color: '#2b8a3e', bg: '#ebfbee', icon: '⚙', portalId: 'portal-eng', desc: '软件工程、开源系统、应用开发与架构' },
  '网络安全': { color: '#e03131', bg: '#fff5f5', icon: '◈', portalId: 'portal-sec', desc: '信息安全、密码技术与攻防对抗' },
  '综合科创': { color: '#d9480f', bg: '#fff9db', icon: '★', portalId: 'portal-innov', desc: '创新创业、跨学科科创与学术成果' }
};

export const GRADES = ['大一', '大二', '大三', '大四'];

export const MATCH_GOALS = [
  { id: '保研加分', label: '保研加分', tip: '优先匹配交大推免认定认可度高、权威榜单内赛事' },
  { id: '就业作品集', label: '就业作品集', tip: '优先匹配产出可展示系统、开源项目或工程成果的赛事' },
  { id: '算法提升', label: '算法提升', tip: '优先匹配高强度算法思维与编码实战赛事' },
  { id: '硬件实践', label: '硬件实践', tip: '优先匹配嵌入式、FPGA、智能车与底层系统实操赛事' },
  { id: '团队协作', label: '团队协作', tip: '优先匹配多人分工、全流程项目制与答辩类团队赛' }
];

export const MATCH_EXPERIENCES = [
  { id: '新手', label: '新手入门', desc: '第一次参加学科竞赛，希望门槛友好、上手快' },
  { id: '有课程项目', label: '有课程项目', desc: '完成过课程大作业或小型开发，准备进阶实战' },
  { id: '有参赛经验', label: '有参赛经验', desc: '参加过校赛/省赛，冲刺国奖与顶级赛道' }
];

// 精确对齐文档中全部 31 门映射课程
export const COURSES_31 = [
  { name: '软件工程', category: '工程与开发', grade: '大二/大三', practice: '独立设计一份含需求文档、接口规范、单元测试与 CI/CD 的全栈小项目。' },
  { name: '嵌入式系统', category: '硬件与底层', grade: '大二/大三', practice: '基于 STM32/ESP32/FPGA 完成传感器采集、中断调度与串口通信闭环 Demo。' },
  { name: '算法设计与分析', category: '算法与基础', grade: '大二', practice: '按专题刷透动态规划、图论、贪心与网络流，完成 2 场 5 小时模拟赛。' },
  { name: '人工智能', category: '数据与智能', grade: '大二/大三', practice: '复现一篇经典搜索/强化学习或大模型微调基线，并做消融实验记录指标。' },
  { name: '自动控制原理', category: '硬件与底层', grade: '大二/大三', practice: '实现 PID 闭环调参仿真并在巡线/平衡小车上测试抗干扰响应。' },
  { name: '计算机视觉', category: '数据与智能', grade: '大三', practice: '使用 PyTorch/OpenCV 完成目标检测或分割任务，优化端侧推理 FPS。' },
  { name: '计算机网络', category: '系统与网络', grade: '大二/大三', practice: '抓包分析 TCP/HTTP/TLS 交互细节，手写高并发 Socket 代理或协议解析器。' },
  { name: '程序设计', category: '算法与基础', grade: '大一', practice: '每周完成 10 道 OJ 模拟与递归题，养成边界测试与代码模板整理习惯。' },
  { name: '数据结构', category: '算法与基础', grade: '大一/大二', practice: '手写线段树、并查集、堆与哈希表，并应用于典型时间限制评测题。' },
  { name: '数据库', category: '系统与网络', grade: '大二/大三', practice: '设计高范式关系表结构并完成索引调优、事务隔离与慢查询分析。' },
  { name: '操作系统', category: '系统与网络', grade: '大二/大三', practice: '阅读 rCore/xv6 核心模块，动手实现简化进程调度器或内存页表管理。' },
  { name: '计算机组成原理', category: '硬件与底层', grade: '大二', practice: '用 Verilog 实现单周期/五级流水线 RISC-V CPU 并在仿真器中跑通测试集。' },
  { name: '机器学习', category: '数据与智能', grade: '大二/大三', practice: '在 Kaggle/天池公开集完成特征工程、交叉验证、LightGBM 与模型融合。' },
  { name: '数据分析', category: '数据与智能', grade: '大二', practice: '完成数据清洗、统计检验、多维可视化图表输出及商业/科研洞察报告。' },
  { name: '数字逻辑', category: '硬件与底层', grade: '大一/大二', practice: '用 HDL 编写状态机、计数器与时序约束，完成板级数码管/外设验证。' },
  { name: 'C语言程序设计', category: '算法与基础', grade: '大一', practice: '熟练掌握指针、位运算、结构体内存对齐及无内存泄漏的模块化编程。' },
  { name: '信息安全', category: '安全与密码', grade: '大三', practice: '搭建靶场复现常见 Web/Pwn/逆向漏洞，整理 CTF Writeup 笔记库。' },
  { name: '概率统计', category: '数学基础', grade: '大一/大二', practice: '使用蒙特卡洛模拟、假设检验与贝叶斯推断解决不确定性建模问题。' },
  { name: '人机交互', category: '工程与开发', grade: '大三', practice: '输出高保真交互原型并开展 5 名用户可用性测试，记录迭代指标。' },
  { name: '计算机体系结构', category: '硬件与底层', grade: '大三', practice: '分析 Cache 命中率、SIMD 向量化与并行访存瓶颈，做热点指令加速。' },
  { name: '密码学', category: '安全与密码', grade: '大三', practice: '动手实现 AES/SM4/RSA 与国密签名流程，分析侧信道或协议重放漏洞。' },
  { name: 'Python程序设计', category: '算法与基础', grade: '大一', practice: '熟练使用 NumPy/Pandas/Matplotlib 构建自动化数据处理与可视化脚本。' },
  { name: '线性代数', category: '数学基础', grade: '大一', practice: '将矩阵分解（SVD/PCA）与线性规划直接编码应用于图像压缩或建模求解。' },
  { name: '项目管理', category: '工程与开发', grade: '大三/大四', practice: '用甘特图拆解里程碑、风险预案与路演答辩分工，演练 5 分钟电梯演讲。' },
  { name: '通信原理', category: '硬件与底层', grade: '大三', practice: '完成调制解调与信道编码仿真，验证无线低功耗传输协议稳定性。' },
  { name: '物联网技术', category: '硬件与底层', grade: '大三', practice: '打通 MQTT 端-边-云链路，实现终端传感器数据上云与远程指令下发。' },
  { name: '云计算', category: '系统与网络', grade: '大三', practice: '使用 Docker/K8s 部署微服务与弹性伸缩压测，监控容器延迟与吞吐。' },
  { name: 'Web开发', category: '工程与开发', grade: '大二', practice: '独立构建前后端分离响应式 Web 应用，支持本地持久化与性能优化。' },
  { name: '软件测试', category: '工程与开发', grade: '大三', practice: '编写自动化回归测试、模糊测试与覆盖率报告，形成完整缺陷追踪闭环。' },
  { name: '编译原理', category: '系统与网络', grade: '大三', practice: '实现词法/语法分析与 IR 优化 Pass，将子集语言编译至 RISC-V/ARM 目标码。' },
  { name: '高等数学', category: '数学基础', grade: '大一', practice: '结合微分方程与最优化数值方法，完成物理/经济动态系统连续建模。' }
];

export const GRADE_ROUTES = {
  '大一': {
    slogan: '从一门基础课开始',
    badge: '大一入门 · 夯实底座',
    steps: [
      '选一门已学课程（如程序设计、C语言、线性代数或 Python）',
      '完成一道对应方向的往届真题或入门赛道小任务',
      '整理并记录自己的解题过程与复盘笔记'
    ],
    tip: '大一重在“低门槛体验完整赛程”，推荐从蓝桥杯、天梯赛、数学建模、计算机设计大赛起步。'
  },
  '大二': {
    slogan: '确定方向，补齐基础',
    badge: '大二进阶 · 锁定赛道',
    steps: [
      '在 6 大方向中选定 1–2 个主攻赛道（算法/AI/硬件/工程/安全/科创）',
      '对照目标赛事的关联课程清单补齐核心基础课',
      '组队完成一次完整的模拟赛或校内选拔赛'
    ],
    tip: '大二是黄金冲刺期，适合开启 ICPC/CCPC、嵌入式、智能车、CISCN 及挑战杯等核心高含金量赛事。'
  },
  '大三': {
    slogan: '把课程知识做成项目',
    badge: '大三实践 · 冲刺国奖',
    steps: [
      '组建互补团队并明确算法/工程/硬件/答辩分工',
      '完成具备亮点指标与源码沉淀的可运行系统原型',
      '围绕评委视角打磨测试数据、论文文档与现场答辩'
    ],
    tip: '大三需兼顾推免加分认定窗口与暑期实习作品集，建议提前对照《计算机学院推免办法》确认赛程截点。'
  },
  '大四': {
    slogan: '把成果整理为作品',
    badge: '大四收官 · 成果转化',
    steps: [
      '挑选与毕业设计或科研课题高度契合的高阶赛事题目',
      '复现实验或完善系统架构，形成可验证评测基准',
      '整理开源仓库、技术博客与可展示的求职/申研作品集'
    ],
    tip: '大四重在把过往比赛与毕设联动沉淀为高质量工程/科研代表作，助力升学与名企终面。'
  }
};

export const RADAR_AXES = [
  '算法与逻辑深度',
  '工程与代码量',
  '数据与AI能力',
  '硬件与底层控制',
  '创意与产品设计',
  '文档与答辩展示'
];

// 各竞赛方向六维基础分矩阵（0-100分制，与文档公开算法一致）
export const DIRECTION_BASE_RADAR = {
  '算法编程': [82, 62, 34, 20, 26, 28],
  '数据智能': [62, 60, 84, 24, 46, 66],
  '硬件系统': [48, 70, 38, 86, 52, 62],
  '工程开发': [54, 84, 48, 36, 72, 68],
  '网络安全': [66, 68, 36, 46, 40, 56],
  '综合科创': [44, 62, 54, 42, 84, 86]
};

export const SCORE_RUBRICS = {
  difficulty: {
    title: '难度系数评分口径',
    formula: '技术与知识门槛 35% + 解题或系统实现复杂度 30% + 备赛时间与资源投入 20% + 竞争及晋级强度 15%',
    note: '星级越高代表上手门槛与晋级竞争越激烈；建议结合当前年级与已修课程合理梯度选择。'
  },
  value: {
    title: '含金量评分口径',
    formula: '推免认可 40% + 就业价值 30% + 赛事影响力 20% + 成果积累 10%',
    note: '参考交大计算机学院历年科创认定与 2023/2027 届推免参考清单，具体加分以当届学院正式公示为准。'
  },
  recommend: {
    title: '推荐指数评分口径',
    formula: '含金量 60% + 计算机专业相关性 25% + 备赛可行性 15%（备赛可行性 = 6 - 难度星级）',
    note: '综合平衡“回报与投入性价比”，兼顾计算机本科生专业匹配度与可达性。'
  }
};
