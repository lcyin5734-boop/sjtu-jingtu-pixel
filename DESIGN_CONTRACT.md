# 「竞途 · 像素营地大厅」前后端/引擎与UI协同设计契约

## 1. 视觉与氛围基调（对齐《元气骑士》户外营地参考图）
- **明亮阳光户外营地**：阳光绿像素草地（`#74A832` / `#84B83F` + 随机像素草簇/野花）、暖沙土主干道（`#C59452` / `#B68342` + 边缘深色碎石 `#986930`）、四周松树林与交大金黄银杏树林。
- **核心像素规范**：逻辑画布 `1280 × 720`（`32 × 18` 瓦片，`TILE_SIZE = 40`），`imageSmoothingEnabled = false`，角色/建筑统一 `1px` 深色描边与柔和椭圆投影。
- **交大起点**：南侧矗立像素交大思源门/庙门与「东川路800号 · 竞途」石碑，小人默认出生在中央十字路口（`tile (16, 11)`），旁伴随可爱的交大校园像素小猫/柴犬宠物。

## 2. 13 个交互热点（HOTSPOTS）统一清单

| ID | 名称 | 副标题 | 区域 | 对应 Hash | 预设方向 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `portal-all` | 竞赛主副本 | 49 项赛事目录 | 北侧正中 | `#explore` | `all` |
| `portal-algo` | 算法编程副本 | ICPC / 蓝桥杯等 | 北侧左1 | `#explore` | `算法编程` |
| `portal-data` | 数据智能副本 | 建模 / AI / 大数据 | 北侧左2 | `#explore` | `数据智能` |
| `portal-hw` | 硬件系统副本 | 嵌入式 / 电赛 / 智能车 | 北侧左3 | `#explore` | `硬件系统` |
| `portal-eng` | 工程开发副本 | 软工 / 开源 / 计设 | 北侧右1 | `#explore` | `工程开发` |
| `portal-sec` | 网络安全副本 | CISCN / 密码 / CTF | 北侧右2 | `#explore` | `网络安全` |
| `portal-innov` | 综合科创副本 | 挑战杯 / 创新大赛 | 北侧右3 | `#explore` | `综合科创` |
| `calendar-clock` | 赛程日历钟 | 全年报名与赛程 | 东北角 | `#calendar` | — |
| `skill-match` | 紫篷魔法书摊 | 多课程匹配 (31门) | 西侧上 | `#learningMatch` | — |
| `skill-analysis` | 星图沙盘桌 | 课程与赛事分析 | 西侧中 | `#analysis` | — |
| `skill-routes` | 进阶导师 | 大一至大四路线 | 西侧下 | `#gradeRoutes` | — |
| `sjtu-board` | 营地留言墙 | 发帖 / 评论 / 点赞 | 东侧上 | `#board` | — |
| `sjtu-results` | 荣誉奖杯柜 | 交大参考 / 全国成绩 | 东侧下 | `#participation`、`#sjtuGuide` | — |

## 3. 模块职责分工
- **Codex 负责 `src/engine/`**：
  - `src/engine/sfx.js`: 轻量 WebAudio 8-bit 音效器（无需外部音频文件）
  - `src/engine/pixelArt.js`: 离屏缓存程序化像素精灵渲染器（主角4方向walk/run/idle/interact、校园猫宠物、NPC、蓝光及6色漩涡传送门、紫篷书摊、星图桌、木质留言墙、奖杯柜、营地帐篷、交大思源门、松树与银杏树、超级玛丽素材）
  - `src/engine/pathfinding.js`: 32×18 带权网格（土路 `cost=0.7`、草地 `cost=1.2`、障碍 `blocked`）与 A* 寻路 + 碰撞检测
  - `src/engine/marioLoader.js`: 超级玛丽风格像素加载页（跑动→顶开3个问号砖块弹出 `49 项竞赛` / `31 门课程` / `34 条交大战绩` → 跳进绿色管道 → 圆形虹膜转场），支持 `skip()`
  - `src/engine/campScene.js`: 元气骑士风格户外像素营地引擎（点击寻路、双击冲刺、WASD/虚拟摇杆漫游、动态路径足迹虚线、严格 `到达 → 260ms INTERACT 跳跃+感叹号 → 触发 onArriveHotspot(hotspot)` 状态机、移动端视口跟随）
- **Antigravity 负责 `src/data/`、`src/ui/`、`styles/`、`index.html`、`src/main.js`**：
  - 完整 49 项竞赛 + 31 门课程 + 34 条交大获奖记录 + 13 项溯源档案 + 往届赛题 + 34 列 CSV 导出 + 全部加权/雷达算法
  - 参考图风格 HUD（左上角蓝色状态栏+头像+竖排「筛选/地图/收藏」、右上角计数与设置、右侧「冲刺」键、底部3槽位对比托盘）+ 全部高可读性功能弹窗与 Hash 路由联动

## 4. Engine 导出接口规范

### `src/engine/sfx.js`
```js
export const sfx = {
  enabled: false,
  setEnabled(flag) {},
  playJump() {},
  playCoin() {},
  playPipe() {},
  playStep() {},
  playInteract() {},
  playOpenModal() {},
  playCloseModal() {},
  playClick() {}
};
```

### `src/engine/marioLoader.js`
```js
export class MarioLoader {
  constructor(canvas, { onComplete, sfx }) {}
  start() {}
  skip() {}
  destroy() {}
}
```

### `src/engine/campScene.js`
```js
export const HOTSPOTS = [ /* 13 objects matching table above */ ];
export class CampScene {
  constructor(canvas, { onArriveHotspot, onHoverHotspot, onStateChange, sfx }) {}
  start() {}
  destroy() {}
  resize() {}
  navigateToHotspot(hotspotId, options = { fast: false, instant: false }) {}
  setSprint(enabled) {}
  getSprint() {}
  setModalOpen(open) {}
  setCalendarBadge(text) {}
  setJoystickVector(dx, dy) {}
  getPlayerTile() {}
  getHotspots() {}
}
```
