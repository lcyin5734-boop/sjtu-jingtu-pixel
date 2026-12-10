// 元气骑士风格户外像素营地引擎（48×30 大地图 + 镜头平滑居中跟随 + 单击走/双击跑 + 不可达无效 + 严格不穿模碰撞 + Y轴深度排序）

import {
  BLOCKED,
  COLS,
  GRASS,
  ROAD,
  ROWS,
  TILE_SIZE,
  findPath,
  isBlocked,
  isWalkable,
  pixelToTile,
  tileToPixel
} from './pathfinding.js';
import {
  PET_SKINS,
  drawBulletinBoard,
  drawCampTent,
  drawHero,
  drawNpc,
  drawPet,
  drawPortal,
  drawSignLabel,
  drawSiyuanGate,
  drawSkillStall,
  drawStarTable,
  drawTerrain,
  drawTree,
  drawTrophyRack
} from './pixelArt.js';

const WORLD_W = COLS * TILE_SIZE; // 1920
const WORLD_H = ROWS * TILE_SIZE; // 1200

const WALK_SPEED = 215;
const RUN_SPEED = 375;
const INTERACT_DURATION = 0.28; // 到达后播放约 280ms 互动跳跃动画再弹弹窗
const PLAYER_RADIUS = 13; // 角色脚底碰撞半径（确保与任何贴图绝不穿模）

// 起点思源广场三向地面箭头导航（点击沿土路前往对应区域广场，双击加速前往）
const START_NAV_ARROWS = [
  {
    id: 'nav-north', dir: 'up', label: '▲ 竞赛副本区', sublabel: '49 项赛事',
    x: 24.5 * TILE_SIZE, y: 14.7 * TILE_SIZE,
    hitW: 118, hitH: 56, destCol: 24, destRow: 9, color: '#22b8cf'
  },
  {
    id: 'nav-west', dir: 'left', label: '◀ 课程技能库', sublabel: '31 门课程',
    x: 20.0 * TILE_SIZE, y: 18.0 * TILE_SIZE,
    hitW: 122, hitH: 56, destCol: 12, destRow: 18, color: '#ae3ec9'
  },
  {
    id: 'nav-east', dir: 'right', label: '▶ 交大参考区', sublabel: '留言与战绩',
    x: 28.9 * TILE_SIZE, y: 18.0 * TILE_SIZE,
    hitW: 122, hitH: 56, destCol: 36, destRow: 18, color: '#f08c00'
  }
];

// 12 个交互功能地标：每个地标都拥有严格独立的 BLOCKED 碰撞区与建筑外侧的 INTERACT_ANCHOR 停靠点
export const HOTSPOTS = [
  // 北侧：竞赛副本区（主漩涡门 + 6 大方向子副本门）
  {
    id: 'portal-all', label: '竞赛主副本', sublabel: '49 项赛事目录', category: 'dungeon',
    hash: '#explore', direction: 'all', color: '#22b8cf',
    tileX: 24, tileY: 6, anchorCol: 24, anchorRow: 9,
    blockRect: { c0: 22, r0: 4, c1: 26, r1: 7 },
    hitBox: { dx: -54, dy: -96, w: 108, h: 108 }, labelOffsetY: -102
  },
  {
    id: 'portal-algo', label: '算法编程副本', sublabel: 'ICPC / 蓝桥杯等', category: 'dungeon',
    hash: '#explore', direction: '算法编程', color: '#22b8cf',
    tileX: 11, tileY: 7, anchorCol: 11, anchorRow: 9,
    blockRect: { c0: 10, r0: 5, c1: 12, r1: 7 },
    hitBox: { dx: -36, dy: -74, w: 72, h: 82 }, labelOffsetY: -80
  },
  {
    id: 'portal-data', label: '数据智能副本', sublabel: '数模 / AI / 大数据', category: 'dungeon',
    hash: '#explore', direction: '数据智能', color: '#ae3ec9',
    tileX: 15, tileY: 7, anchorCol: 15, anchorRow: 9,
    blockRect: { c0: 14, r0: 5, c1: 16, r1: 7 },
    hitBox: { dx: -36, dy: -74, w: 72, h: 82 }, labelOffsetY: -80
  },
  {
    id: 'portal-hw', label: '硬件系统副本', sublabel: '嵌入式 / 电赛 / 龙芯', category: 'dungeon',
    hash: '#explore', direction: '硬件系统', color: '#f08c00',
    tileX: 19, tileY: 7, anchorCol: 19, anchorRow: 9,
    blockRect: { c0: 18, r0: 5, c1: 20, r1: 7 },
    hitBox: { dx: -36, dy: -74, w: 72, h: 82 }, labelOffsetY: -80
  },
  {
    id: 'portal-eng', label: '工程开发副本', sublabel: '软工 / 开源 / 计设', category: 'dungeon',
    hash: '#explore', direction: '工程开发', color: '#2f9e44',
    tileX: 29, tileY: 7, anchorCol: 29, anchorRow: 9,
    blockRect: { c0: 28, r0: 5, c1: 30, r1: 7 },
    hitBox: { dx: -36, dy: -74, w: 72, h: 82 }, labelOffsetY: -80
  },
  {
    id: 'portal-sec', label: '网络安全副本', sublabel: 'CISCN / 密码 / CTF', category: 'dungeon',
    hash: '#explore', direction: '网络安全', color: '#e03131',
    tileX: 33, tileY: 7, anchorCol: 33, anchorRow: 9,
    blockRect: { c0: 32, r0: 5, c1: 34, r1: 7 },
    hitBox: { dx: -36, dy: -74, w: 72, h: 82 }, labelOffsetY: -80
  },
  {
    id: 'portal-innov', label: '综合科创副本', sublabel: '挑战杯 / 创新大赛', category: 'dungeon',
    hash: '#explore', direction: '综合科创', color: '#fab005',
    tileX: 37, tileY: 7, anchorCol: 37, anchorRow: 9,
    blockRect: { c0: 36, r0: 5, c1: 38, r1: 7 },
    hitBox: { dx: -36, dy: -74, w: 72, h: 82 }, labelOffsetY: -80
  },

  // 西侧：课程技能库（紫篷魔法书摊 + 星图沙盘桌 + 进阶导师 NPC）
  {
    id: 'skill-match', label: '紫篷魔法书摊', sublabel: '多课程匹配 (31门)', category: 'skill',
    hash: '#learningMatch', color: '#9c36b5',
    tileX: 9, tileY: 14, anchorCol: 10, anchorRow: 16,
    blockRect: { c0: 7, r0: 11, c1: 11, r1: 14 },
    hitBox: { dx: -56, dy: -94, w: 112, h: 102 }, labelOffsetY: -102
  },
  {
    id: 'skill-analysis', label: '星图沙盘桌', sublabel: '课程与赛事分析', category: 'skill',
    hash: '#analysis', color: '#339af0',
    tileX: 9, tileY: 19, anchorCol: 12, anchorRow: 19,
    blockRect: { c0: 8, r0: 17, c1: 10, r1: 19 },
    hitBox: { dx: -44, dy: -66, w: 88, h: 74 }, labelOffsetY: -74
  },
  {
    id: 'skill-routes', label: '进阶导师', sublabel: '大一至大四路线', category: 'skill',
    hash: '#gradeRoutes', color: '#5c7cfa',
    tileX: 11, tileY: 23, anchorCol: 13, anchorRow: 23,
    blockRect: { c0: 10, r0: 22, c1: 12, r1: 23 },
    hitBox: { dx: -28, dy: -60, w: 56, h: 66 }, labelOffsetY: -68
  },

  // 东侧：交大参考留言板（木质公告栏 + 荣誉奖杯柜，碰撞区完整覆盖旁侧情报员与核查员 NPC）
  {
    id: 'sjtu-board', label: '交大参考留言板', sublabel: '推免 / 34条战绩', category: 'sjtu',
    hash: '#sjtuGuide', color: '#d9480f',
    tileX: 38, tileY: 15, anchorCol: 38, anchorRow: 17,
    blockRect: { c0: 36, r0: 12, c1: 41, r1: 15 },
    hitBox: { dx: -56, dy: -82, w: 142, h: 90 }, labelOffsetY: -90
  },
  {
    id: 'sjtu-results', label: '荣誉奖杯柜', sublabel: '49项全国成绩核查', category: 'sjtu',
    hash: '#participation', color: '#e67700',
    tileX: 39, tileY: 21, anchorCol: 36, anchorRow: 21,
    blockRect: { c0: 37, r0: 19, c1: 42, r1: 21 },
    hitBox: { dx: -50, dy: -74, w: 142, h: 82 }, labelOffsetY: -82
  }
];

function buildCampWorld() {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(GRASS));

  const paintRect = (c0, r0, c1, r1, val) => {
    for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++) {
      for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
        grid[r][c] = val;
      }
    }
  };

  // 1. 铺设暖沙土主干道（十字大道 + 北侧副本回廊 + 东西营地支路）
  paintRect(23, 8, 25, 23, ROAD); // 中央南北主干道（连接交大思源门与主副本门）
  paintRect(10, 9, 38, 10, ROAD); // 北侧横向副本回廊
  paintRect(11, 17, 38, 18, ROAD); // 中央东西主干道（连接交大起点与西技能库、东留言板）
  paintRect(10, 15, 13, 23, ROAD); // 西侧课程技能库纵向步道
  paintRect(35, 16, 38, 22, ROAD); // 东侧交大参考区纵向步道
  paintRect(21, 16, 27, 20, ROAD); // 交大思源广场中央宽阔十字枢纽

  // 2. 四周森林边界设为不可通行
  paintRect(0, 0, COLS - 1, 2, BLOCKED);
  paintRect(0, ROWS - 3, COLS - 1, ROWS - 1, BLOCKED);
  paintRect(0, 0, 3, ROWS - 1, BLOCKED);
  paintRect(COLS - 4, 0, COLS - 1, ROWS - 1, BLOCKED);

  // 3. 装饰地标碰撞区：南侧交大思源门（正中偏南）+ 东南暖橙营地帐篷
  const siyuanGate = { tileX: 24, tileY: 25 };
  paintRect(21, 23, 27, 26, BLOCKED);

  const campTent = { tileX: 33, tileY: 25 };
  paintRect(31, 23, 35, 25, BLOCKED);

  // 4. 所有 13 个交互功能地标的严格碰撞体（绝不穿模）
  for (const h of HOTSPOTS) {
    const b = h.blockRect;
    paintRect(b.c0, b.r0, b.c1, b.r1, BLOCKED);
  }

  // 5. 景观树木（松树 + 交大金黄银杏树），树干与树冠底占格标为 BLOCKED 确保不穿模
  const trees = [];
  const addTree = (col, row, kind, seed, block = true) => {
    trees.push({ x: (col + 0.5) * TILE_SIZE, y: (row + 0.5) * TILE_SIZE, kind, seed });
    if (block && col >= 0 && col < COLS && row >= 0 && row < ROWS) {
      grid[row][col] = BLOCKED;
      if (row - 1 >= 0 && grid[row - 1][col] === GRASS) grid[row - 1][col] = BLOCKED;
    }
  };

  // 北侧与四角茂密针叶林 + 校园银杏点缀
  for (let c = 2; c <= 45; c += 3) {
    addTree(c, 2, c % 6 === 0 ? 'ginkgo' : 'pine', c * 7);
    if (c < 18 || c > 30) addTree(c + 1, 28, c % 5 === 0 ? 'ginkgo' : 'pine', c * 11 + 3);
  }
  for (let r = 4; r <= 26; r += 3) {
    addTree(2, r, r % 6 === 0 ? 'ginkgo' : 'pine', r * 13);
    addTree(45, r, r % 6 === 1 ? 'ginkgo' : 'pine', r * 17 + 5);
  }
  // 内部点缀银杏与松树（位于开阔草地，远离主干道与停靠点）
  const innerTrees = [
    [6, 5, 'pine'], [7, 8, 'ginkgo'], [6, 22, 'pine'], [6, 25, 'pine'],
    [16, 13, 'ginkgo'], [18, 23, 'ginkgo'], [19, 25, 'pine'],
    [29, 24, 'ginkgo'], [31, 13, 'ginkgo'], [42, 6, 'pine'], [43, 16, 'pine'], [42, 25, 'ginkgo']
  ];
  innerTrees.forEach(([c, r, kind], i) => addTree(c, r, kind, 100 + i * 19, true));

  // 6. 强制确保所有热点停靠锚点与出生点 100% 可行走
  for (const h of HOTSPOTS) {
    if (grid[h.anchorRow]?.[h.anchorCol] === BLOCKED) {
      grid[h.anchorRow][h.anchorCol] = ROAD;
    }
  }
  grid[18][24] = ROAD;

  // 装饰 NPC（站在公告板和奖杯柜旁，作为场景点缀，不占额外阻塞通道）
  const ambientNpcs = [
    { x: 40.2 * TILE_SIZE, y: 15.2 * TILE_SIZE, variant: 'detective', linkedHotspot: 'sjtu-board' },
    { x: 41.3 * TILE_SIZE, y: 21.2 * TILE_SIZE, variant: 'inspector', linkedHotspot: 'sjtu-results' }
  ];

  return { grid, trees, siyuanGate, campTent, ambientNpcs };
}

export class CampScene {
  constructor(canvas, { onArriveHotspot, onHoverHotspot, onStateChange, sfx, heroSkin = 'knight', petSkin = 'tabby' } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onArriveHotspot = onArriveHotspot || (() => {});
    this.onHoverHotspot = onHoverHotspot || (() => {});
    this.onStateChange = onStateChange || (() => {});
    this.sfx = sfx;
    this.heroSkin = heroSkin || 'knight';
    this.petSkin = petSkin || 'tabby';

    const world = buildCampWorld();
    this.grid = world.grid;
    this.trees = world.trees;
    this.siyuanGate = world.siyuanGate;
    this.campTent = world.campTent;
    this.ambientNpcs = world.ambientNpcs;

    // 预计算热点世界坐标
    this.hotspots = HOTSPOTS.map(h => {
      const pos = tileToPixel(h.tileX, h.tileY);
      const anchor = tileToPixel(h.anchorCol, h.anchorRow);
      return { ...h, x: pos.x, y: pos.y, anchorX: anchor.x, anchorY: anchor.y };
    });

    // 主角状态（出生在交大思源广场中央十字路口）
    const spawn = tileToPixel(24, 18);
    this.player = {
      x: spawn.x,
      y: spawn.y,
      dir: 'down',
      state: 'spawn',
      spawnTimer: 0.45,
      frame: 0,
      walkCycle: 0,
      idleSeconds: 0,
      interactTimer: 0,
      stepSfxTimer: 0
    };

    // 交大校园小宠物（平滑尾随主角，初始站位偏右避免气泡遮挡主角头盔）
    this.pet = {
      x: spawn.x + 52,
      y: spawn.y + 14,
      dir: 'left',
      moving: false,
      bubble: '欢迎来到交大竞途!',
      bubbleTimer: 3.4
    };

    this.sprintMode = false;
    this.tempSprint = false; // 双击本次冲刺
    this.modalOpen = false;
    this.calendarBadge = '12月 赛程';

    // 寻路状态
    this.path = []; // array of {x, y}
    this.pathIndex = 0;
    this.targetHotspot = null;
    this.clickRing = null; // { x, y, time, color }
    this.hoveredHotspot = null;
    this.hoveredArrow = null;
    this.nearbyHotspot = null;

    // 粒子与落叶
    this.particles = [];
    this.afterimages = [];
    this.leaves = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 113) % WORLD_W,
      y: (i * 79) % WORLD_H,
      vx: 10 + (i % 4) * 5,
      vy: 14 + (i % 3) * 6,
      phase: i * 0.7
    }));

    // 镜头（大地图平滑居中跟随角色）
    this.viewW = 1000;
    this.viewH = 600;
    this.zoom = 1.25;
    this.camX = spawn.x - this.viewW / 2;
    this.camY = spawn.y - this.viewH / 2;

    // 输入状态
    this.keys = new Set();
    this.joystick = { dx: 0, dy: 0 };
    this.lastClick = { time: 0, x: 0, y: 0 };

    this.paused = false;
    this.rafId = null;
    this.lastTs = 0;
    this.elapsed = 0;

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
  }

  start() {
    this.paused = false;
    this.resize();
    this.snapCamera();
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this._startLoop();
  }

  _startLoop() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (now) => {
      if (this.paused) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.elapsed += dt;
      this._update(dt);
      this._render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  pause() {
    this.paused = true;
    this.keys.clear();
    this.joystick = { dx: 0, dy: 0 };
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.resize();
    this._startLoop();
  }

  destroy() {
    this.paused = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || window.innerWidth);
    const cssH = Math.max(320, rect.height || window.innerHeight);
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.dpr = dpr;
    this.cssW = cssW;
    this.cssH = cssH;

    // 刻意保持视口世界范围小于 1920×1200 大地图，让视野始终随角色流畅平移！
    this.zoom = cssW < 768 ? 1.05 : Math.max(1.22, Math.min(1.55, cssW / 1040));
    this.viewW = Math.min(WORLD_W, cssW / this.zoom);
    this.viewH = Math.min(WORLD_H, cssH / this.zoom);
    this._clampCamera();
  }

  snapCamera() {
    this.camX = this.player.x - this.viewW / 2;
    this.camY = this.player.y - this.viewH / 2;
    this._clampCamera();
  }

  _clampCamera() {
    this.camX = Math.max(0, Math.min(Math.max(0, WORLD_W - this.viewW), this.camX));
    this.camY = Math.max(0, Math.min(Math.max(0, WORLD_H - this.viewH), this.camY));
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: this.camX + sx / this.zoom,
      y: this.camY + sy / this.zoom
    };
  }

  setSprint(enabled) {
    this.sprintMode = Boolean(enabled);
  }

  getSprint() {
    return this.sprintMode;
  }

  setModalOpen(open) {
    this.modalOpen = Boolean(open);
    if (open) {
      this.keys.clear();
      this.joystick = { dx: 0, dy: 0 };
    }
  }

  setCalendarBadge(text) {
    this.calendarBadge = text || '赛程日历';
  }

  setHeroSkin(skinId) {
    this.heroSkin = skinId || 'knight';
    this.player.state = 'spawn';
    this.player.spawnTimer = 0.45;
  }

  setPetSkin(skinId) {
    this.petSkin = skinId || 'tabby';
    const meta = PET_SKINS.find(p => p.id === this.petSkin);
    if (meta) {
      this.pet.bubble = `${meta.name}报到!`;
      this.pet.bubbleTimer = 2.6;
    }
  }

  setJoystickVector(dx, dy) {
    this.joystick = { dx, dy };
    if (Math.hypot(dx, dy) > 0.15) {
      // 手动操控打断自动寻路
      this.path = [];
      this.targetHotspot = null;
    }
  }

  getPlayerTile() {
    return pixelToTile(this.player.x, this.player.y);
  }

  getHotspots() {
    return this.hotspots;
  }

  navigateToHotspot(hotspotId, { fast = false, instant = false } = {}) {
    const h = this.hotspots.find(item => item.id === hotspotId);
    if (!h) return;
    if (instant) {
      this.player.x = h.anchorX;
      this.player.y = h.anchorY;
      this.player.state = 'idle';
      this.path = [];
      this.targetHotspot = null;
      this._facePoint(h.x, h.y);
      this.snapCamera();
      return;
    }
    this._startPathToHotspot(h, fast);
  }

  _hitTestHotspot(wx, wy) {
    // 按绘制层级从前到后（Y大优先）命中功能贴图
    const sorted = [...this.hotspots].sort((a, b) => b.y - a.y);
    for (const h of sorted) {
      const box = h.hitBox;
      if (wx >= h.x + box.dx && wx <= h.x + box.dx + box.w &&
          wy >= h.y + box.dy && wy <= h.y + box.dy + box.h) {
        return h;
      }
    }
    return null;
  }

  _hitTestArrow(wx, wy) {
    for (const a of START_NAV_ARROWS) {
      if (Math.abs(wx - a.x) <= a.hitW / 2 && Math.abs(wy - a.y) <= a.hitH / 2) {
        return a;
      }
    }
    return null;
  }

  _hitTestSolidProp(wx, wy) {
    // 装饰性不可交互贴图（树冠/思源门/营地帐篷）点击一律视为不可达无效区
    const gate = tileToPixel(this.siyuanGate.tileX, this.siyuanGate.tileY);
    if (wx >= gate.x - 102 && wx <= gate.x + 102 && wy >= gate.y - 96 && wy <= gate.y + 14) return true;
    const tent = tileToPixel(this.campTent.tileX, this.campTent.tileY);
    if (wx >= tent.x - 52 && wx <= tent.x + 52 && wy >= tent.y - 60 && wy <= tent.y + 10) return true;
    for (const t of this.trees) {
      if (wx >= t.x - 28 && wx <= t.x + 28 && wy >= t.y - 72 && wy <= t.y + 6) return true;
    }
    return false;
  }

  _handlePointerMove(e) {
    if (this.paused || this.modalOpen) return;
    const { x, y } = this.screenToWorld(e.clientX, e.clientY);
    const hit = this._hitTestHotspot(x, y);
    const hitArrow = hit ? null : this._hitTestArrow(x, y);
    this.hoveredArrow = hitArrow;
    if (hit?.id !== this.hoveredHotspot?.id) {
      this.hoveredHotspot = hit;
      this.onHoverHotspot(hit);
    }
    // 悬停在功能贴图、起点箭头或可行走地面时为手型，悬停在树冠/建筑/不可达区时为禁止光标
    if (hit || hitArrow) {
      this.canvas.style.cursor = 'pointer';
    } else if (this._hitTestSolidProp(x, y)) {
      this.canvas.style.cursor = 'not-allowed';
    } else {
      const t = pixelToTile(x, y);
      this.canvas.style.cursor = isWalkable(this.grid, t.col, t.row) ? 'pointer' : 'not-allowed';
    }
  }

  _handlePointerDown(e) {
    if (this.paused || this.modalOpen) return;
    const now = performance.now();
    const isDoubleClick = (now - this.lastClick.time < 380) &&
      Math.hypot(e.clientX - this.lastClick.x, e.clientY - this.lastClick.y) < 44;
    this.lastClick = { time: now, x: e.clientX, y: e.clientY };

    const { x, y } = this.screenToWorld(e.clientX, e.clientY);

    // 1. 优先判定是否点击了功能贴图（点击功能贴图 -> 角色先走到建筑外侧停靠点再加载功能）
    const hitHotspot = this._hitTestHotspot(x, y);
    if (hitHotspot) {
      this.sfx?.playClick();
      this._startPathToHotspot(hitHotspot, isDoubleClick || this.sprintMode);
      return;
    }

    // 2. 判定是否点击了起点处三向地面箭头导航（沿土路导航前往对应功能广场，双击加速）
    const hitArrow = this._hitTestArrow(x, y);
    if (hitArrow) {
      const startTile = pixelToTile(this.player.x, this.player.y);
      const rawPath = findPath(this.grid, startTile, { col: hitArrow.destCol, row: hitArrow.destRow });
      if (!rawPath || rawPath.length === 0) return;
      this.sfx?.playClick();
      if (this.player.state === 'interact') {
        this.player.state = 'idle';
        this.player.interactTimer = 0;
      }
      this.targetHotspot = null;
      this.tempSprint = isDoubleClick;
      const startCenter = tileToPixel(startTile.col, startTile.row);
      const nextNodes = rawPath.slice(1).map(t => tileToPixel(t.col, t.row));
      if (nextNodes.length > 0 && !this._canMoveSegment(this.player.x, this.player.y, nextNodes[0].x, nextNodes[0].y)) {
        this.path = [startCenter, ...nextNodes];
      } else {
        this.path = nextNodes;
      }
      this.pathIndex = 0;
      const destPx = tileToPixel(hitArrow.destCol, hitArrow.destRow);
      this.clickRing = { x: destPx.x, y: destPx.y, time: 0, color: hitArrow.color };
      return;
    }

    // 3. 点击树冠/思源门/帐篷等不可穿行装饰贴图 -> 直接无效
    if (this._hitTestSolidProp(x, y)) {
      return;
    }

    // 4. 点击地图普通位置：严格检查是否为可抵达区域！非能抵达区域点击完全无效！
    const targetTile = pixelToTile(x, y);
    if (isBlocked(this.grid, targetTile.col, targetTile.row) || !isWalkable(this.grid, targetTile.col, targetTile.row)) {
      return; // 不可抵达区域点击直接无效
    }

    const startTile = pixelToTile(this.player.x, this.player.y);
    const rawPath = findPath(this.grid, startTile, targetTile);
    if (!rawPath || rawPath.length === 0) {
      return; // 不可连通区域点击无效
    }

    this.sfx?.playClick();
    // 取消任何进行中的到达互动状态，防止旧互动计时器误触发弹窗
    if (this.player.state === 'interact') {
      this.player.state = 'idle';
      this.player.interactTimer = 0;
    }
    this.targetHotspot = null;
    this.tempSprint = isDoubleClick;
    const startCenter = tileToPixel(startTile.col, startTile.row);
    const nextNodes = rawPath.slice(1).map(t => tileToPixel(t.col, t.row));
    if (nextNodes.length > 0 && !this._canMoveSegment(this.player.x, this.player.y, nextNodes[0].x, nextNodes[0].y)) {
      this.path = [startCenter, ...nextNodes];
    } else {
      this.path = nextNodes;
    }
    // 仅在末段连线全程无穿模时微调至精确落点，否则停在格心
    const prevPt = this.path.length >= 2 ? this.path[this.path.length - 2] : { x: this.player.x, y: this.player.y };
    if (this._canStandAt(x, y) && this._canMoveSegment(prevPt.x, prevPt.y, x, y)) {
      if (this.path.length > 0) this.path[this.path.length - 1] = { x, y };
      else this.path = [{ x, y }];
    }
    this.pathIndex = 0;
    this.clickRing = { x, y, time: 0, color: isDoubleClick ? '#4dabf7' : '#ffd43b' };
  }

  _startPathToHotspot(h, fast) {
    // 取消任何旧互动计时器，确保新目标必须走完并完成自身到达动作后才弹窗
    if (this.player.state === 'interact') {
      this.player.state = 'idle';
      this.player.interactTimer = 0;
    }
    this.tempSprint = Boolean(fast);
    this.targetHotspot = h;
    this.clickRing = { x: h.anchorX, y: h.anchorY, time: 0, color: h.color || '#ffd43b' };

    const dist = Math.hypot(this.player.x - h.anchorX, this.player.y - h.anchorY);
    if (dist < TILE_SIZE * 0.65) {
      // 已在停靠点，直接面向建筑执行到达互动再弹窗
      this.path = [];
      this.pathIndex = 0;
      this._beginInteract(h);
      return;
    }

    const startTile = pixelToTile(this.player.x, this.player.y);
    const rawPath = findPath(this.grid, startTile, { col: h.anchorCol, row: h.anchorRow });
    if (!rawPath || rawPath.length === 0) return;

    // 先对准当前格中心（防止站在贴墙边缘斜切进入下一格时脚部擦碰障碍角）
    const startCenter = tileToPixel(startTile.col, startTile.row);
    const nextNodes = rawPath.slice(1).map(t => tileToPixel(t.col, t.row));
    if (nextNodes.length > 0 && !this._canMoveSegment(this.player.x, this.player.y, nextNodes[0].x, nextNodes[0].y)) {
      this.path = [startCenter, ...nextNodes];
    } else {
      this.path = nextNodes;
    }
    this.pathIndex = 0;
  }

  _beginInteract(hotspot) {
    this._facePoint(hotspot.x, hotspot.y);
    this.player.state = 'interact';
    this.player.interactTimer = INTERACT_DURATION;
    this.targetHotspot = hotspot;
    this.sfx?.playInteract();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      this.particles.push({
        x: this.player.x,
        y: this.player.y - 16,
        vx: Math.cos(ang) * 55,
        vy: Math.sin(ang) * 45 - 20,
        life: 0.45,
        maxLife: 0.45,
        color: '#ffd43b',
        size: 4
      });
    }
  }

  _handleKeyDown(e) {
    if (this.paused || this.modalOpen) return;
    const key = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(key)) {
      this.keys.add(key);
      if (key !== 'shift') {
        this.path = [];
        this.targetHotspot = null;
      }
    } else if ((key === 'e' || key === 'enter' || key === ' ') && this.nearbyHotspot && this.player.state !== 'interact') {
      e.preventDefault();
      this._beginInteract(this.nearbyHotspot);
    }
  }

  _handleKeyUp(e) {
    this.keys.delete(e.key.toLowerCase());
  }

  // 四角点碰撞检测：保证角色与所有建筑/树林/贴图 100% 不穿模
  _canStandAt(x, y) {
    const r = PLAYER_RADIUS;
    const pts = [
      [x - r, y - r * 0.7],
      [x + r, y - r * 0.7],
      [x - r, y + r * 0.6],
      [x + r, y + r * 0.6]
    ];
    for (const [px, py] of pts) {
      const t = pixelToTile(px, py);
      if (!isWalkable(this.grid, t.col, t.row)) return false;
    }
    return true;
  }

  // 扫掠线段碰撞校验：验证沿直线段移动时角色脚部全程不擦碰障碍角
  _canMoveSegment(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.ceil(dist / 8));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!this._canStandAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
    }
    return true;
  }

  _faceDelta(dx, dy) {
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.player.dir = dx >= 0 ? 'right' : 'left';
    } else {
      this.player.dir = dy >= 0 ? 'down' : 'up';
    }
  }

  _facePoint(tx, ty) {
    this._faceDelta(tx - this.player.x, ty - this.player.y);
  }

  _update(dt) {
    const p = this.player;

    // 1. 落地登场过渡
    if (p.state === 'spawn') {
      p.spawnTimer -= dt;
      if (p.spawnTimer <= 0) {
        p.state = 'idle';
      }
    }
    // 2. 到达互动动作（播放完 280ms 才弹出功能弹窗！）
    else if (p.state === 'interact') {
      p.interactTimer -= dt;
      if (p.interactTimer <= 0) {
        const arrived = this.targetHotspot;
        this.targetHotspot = null;
        this.tempSprint = false;
        p.state = 'idle';
        if (arrived) this.onArriveHotspot(arrived);
      }
    }
    // 3. 自由操控（WASD / 方向键 / 虚拟摇杆）或 A* 寻路移动
    else if (!this.modalOpen) {
      let mx = this.joystick.dx;
      let my = this.joystick.dy;
      if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
      if (this.keys.has('w') || this.keys.has('arrowup')) my -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) my += 1;

      const isFast = this.sprintMode || this.tempSprint || this.keys.has('shift');
      const speed = isFast ? RUN_SPEED : WALK_SPEED;

      if (Math.hypot(mx, my) > 0.12) {
        const len = Math.hypot(mx, my);
        const vx = (mx / len) * speed * dt;
        const vy = (my / len) * speed * dt;
        // 分轴碰撞滑动，绝不穿模
        let moved = false;
        if (this._canStandAt(p.x + vx, p.y)) { p.x += vx; moved = true; }
        if (this._canStandAt(p.x, p.y + vy)) { p.y += vy; moved = true; }
        this._faceDelta(mx, my);
        p.state = moved ? (isFast ? 'run' : 'walk') : 'idle';
        if (moved) this._onPlayerStepping(dt, isFast);
      } else if (this.path.length > 0 && this.pathIndex < this.path.length) {
        const wp = this.path[this.pathIndex];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        const step = speed * dt;

        if (dist <= step) {
          p.x = wp.x;
          p.y = wp.y;
          this.pathIndex++;
          if (this.pathIndex >= this.path.length) {
            this.path = [];
            this.pathIndex = 0;
            if (this.targetHotspot) {
              this._beginInteract(this.targetHotspot);
            } else {
              this.tempSprint = false;
              p.state = 'idle';
            }
          }
        } else {
          const nx = p.x + (dx / dist) * step;
          const ny = p.y + (dy / dist) * step;
          if (this._canStandAt(nx, ny)) {
            p.x = nx;
            p.y = ny;
          } else {
            // 若因起跑偏移擦碰角点，尝试分轴滑动保持零穿模
            let slid = false;
            if (this._canStandAt(nx, p.y)) { p.x = nx; slid = true; }
            if (this._canStandAt(p.x, ny)) { p.y = ny; slid = true; }
            if (!slid) {
              this.path = [];
              this.pathIndex = 0;
              this.targetHotspot = null;
              p.state = 'idle';
              return;
            }
          }
          this._faceDelta(dx, dy);
          p.state = isFast ? 'run' : 'walk';
          this._onPlayerStepping(dt, isFast);
        }
      } else {
        p.state = 'idle';
        p.idleSeconds += dt;
      }
    }

    // 4. 检测是否站在任意功能入口附近（供自由漫游按 E 触发）
    this.nearbyHotspot = null;
    let bestDist = 72;
    for (const h of this.hotspots) {
      const d = Math.hypot(p.x - h.anchorX, p.y - h.anchorY);
      if (d < bestDist) {
        bestDist = d;
        this.nearbyHotspot = h;
      }
    }

    // 5. 校园小宠物平滑尾随
    const petTargetX = p.x - (p.dir === 'right' ? 30 : p.dir === 'left' ? -30 : 26);
    const petTargetY = p.y + (p.dir === 'down' ? -18 : 14);
    const pdx = petTargetX - this.pet.x;
    const pdy = petTargetY - this.pet.y;
    const pdist = Math.hypot(pdx, pdy);
    if (pdist > 14) {
      const petSpeed = Math.min(240, pdist * 3.4);
      const nx = this.pet.x + (pdx / pdist) * petSpeed * dt;
      const ny = this.pet.y + (pdy / pdist) * petSpeed * dt;
      if (this._canStandAt(nx, ny)) {
        this.pet.x = nx;
        this.pet.y = ny;
      } else {
        if (this._canStandAt(nx, this.pet.y)) this.pet.x = nx;
        if (this._canStandAt(this.pet.x, ny)) this.pet.y = ny;
      }
      this.pet.dir = pdx >= 0 ? 'right' : 'left';
      this.pet.moving = true;
    } else {
      this.pet.moving = false;
    }

    if (this.pet.bubbleTimer > 0) {
      this.pet.bubbleTimer -= dt;
      if (this.pet.bubbleTimer <= 0) this.pet.bubble = '';
    } else if (Math.hypot(p.x - 24 * TILE_SIZE, p.y - 22 * TILE_SIZE) < 110 && Math.random() < dt * 0.4) {
      const petMeta = PET_SKINS.find(item => item.id === this.petSkin);
      const lines = petMeta?.lines || ['喵~ 思源致远!', '点击北侧漩涡进副本!', '双击加速冲刺!'];
      this.pet.bubble = lines[Math.floor(Math.random() * lines.length)];
      this.pet.bubbleTimer = 2.6;
    }

    // 6. 视野镜头平滑居中跟随主角
    const targetCamX = p.x - this.viewW / 2;
    const targetCamY = p.y - this.viewH / 2;
    const lerp = 1 - Math.exp(-8.5 * dt);
    this.camX += (targetCamX - this.camX) * lerp;
    this.camY += (targetCamY - this.camY) * lerp;
    this._clampCamera();

    // 7. 粒子、残影、银杏落叶与点击波纹更新
    if (this.clickRing) {
      this.clickRing.time += dt;
      if (this.clickRing.time > 1.2 && this.path.length === 0) this.clickRing = null;
    }
    this.particles = this.particles.filter(pt => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      return pt.life > 0;
    });
    this.afterimages = this.afterimages.filter(a => {
      a.life -= dt;
      return a.life > 0;
    });
    for (const lf of this.leaves) {
      lf.x += (lf.vx + Math.sin(this.elapsed * 1.4 + lf.phase) * 12) * dt;
      lf.y += lf.vy * dt;
      if (lf.x > WORLD_W) lf.x -= WORLD_W;
      if (lf.y > WORLD_H) lf.y -= WORLD_H;
    }
  }

  _onPlayerStepping(dt, isFast) {
    const p = this.player;
    p.idleSeconds = 0;
    p.walkCycle += dt * (isFast ? 18 : 11);
    p.frame = Math.floor(p.walkCycle) % 8;
    p.stepSfxTimer -= dt;
    if (p.stepSfxTimer <= 0) {
      p.stepSfxTimer = isFast ? 0.17 : 0.27;
      this.sfx?.playStep();
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 8,
        y: p.y + 1,
        vx: (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 14,
        life: 0.32,
        maxLife: 0.32,
        color: '#efe5ce',
        size: isFast ? 5 : 4
      });
      if (isFast) {
        this.afterimages.push({ x: p.x, y: p.y, dir: p.dir, frame: p.frame, life: 0.18, maxLife: 0.18 });
      }
    }
  }

  _render() {
    const c = this.ctx;
    c.save();
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.imageSmoothingEnabled = false;

    // 应用大地图镜头缩放与居中跟随偏移
    c.scale(this.zoom, this.zoom);
    c.translate(-Math.round(this.camX), -Math.round(this.camY));

    // 1. 阳光草地与暖沙土道路底层
    drawTerrain(c, this.grid);

    // 2. 交大起点广场石纹徽记与三向交互箭头导航（地面层，不挡路、不穿模）
    this._drawSiyuanPlazaEmblem(c);
    this._drawStartNavArrows(c);

    // 3. A* 路径虚线足迹指引 & 点击定位光环
    this._drawPathOverlay(c);

    // 4. 收集所有世界物体并按脚底 Y 坐标严格排序（保证 0 穿模立体层次！）
    const drawList = [];

    // 树木
    for (const t of this.trees) {
      drawList.push({
        y: t.y,
        draw: () => drawTree(c, t.x, t.y, t.kind, t.seed)
      });
    }

    // 交大思源门与营地帐篷
    const gatePos = tileToPixel(this.siyuanGate.tileX, this.siyuanGate.tileY);
    drawList.push({ y: gatePos.y + 8, draw: () => drawSiyuanGate(c, gatePos.x, gatePos.y + 8) });

    const tentPos = tileToPixel(this.campTent.tileX, this.campTent.tileY);
    drawList.push({ y: tentPos.y + 4, draw: () => drawCampTent(c, tentPos.x, tentPos.y + 4) });

    // 13 个交互功能地标
    for (const h of this.hotspots) {
      const hovered = this.hoveredHotspot?.id === h.id || this.targetHotspot?.id === h.id;
      drawList.push({
        y: h.y,
        draw: () => {
          if (h.id === 'portal-all') {
            drawPortal(c, h.x, h.y, { color: h.color, main: true, time: this.elapsed, hovered });
          } else if (h.id.startsWith('portal-')) {
            drawPortal(c, h.x, h.y, { color: h.color, main: false, time: this.elapsed, hovered });
          } else if (h.id === 'skill-match') {
            drawSkillStall(c, h.x, h.y, { time: this.elapsed, hovered });
          } else if (h.id === 'skill-analysis') {
            drawStarTable(c, h.x, h.y, { time: this.elapsed, hovered });
          } else if (h.id === 'skill-routes') {
            drawNpc(c, h.x, h.y, { variant: 'mentor', time: this.elapsed, hovered });
          } else if (h.id === 'sjtu-board') {
            drawBulletinBoard(c, h.x, h.y, { time: this.elapsed, hovered });
          } else if (h.id === 'sjtu-results') {
            drawTrophyRack(c, h.x, h.y, { time: this.elapsed, hovered });
          }
        }
      });
    }

    // 装饰情报员/核查员 NPC
    for (const npc of this.ambientNpcs) {
      const hovered = this.hoveredHotspot?.id === npc.linkedHotspot;
      drawList.push({
        y: npc.y,
        draw: () => drawNpc(c, npc.x, npc.y, { variant: npc.variant, time: this.elapsed, hovered })
      });
    }

    // 冲刺残影
    for (const a of this.afterimages) {
      drawList.push({
        y: a.y - 1,
        draw: () => {
          c.save();
          c.globalAlpha = (a.life / a.maxLife) * 0.35;
          drawHero(c, a.x, a.y, { dir: a.dir, state: 'run', frame: a.frame, time: this.elapsed, skin: this.heroSkin });
          c.restore();
        }
      });
    }

    // 主角与校园宠物
    drawList.push({
      y: this.pet.y,
      draw: () => drawPet(c, this.pet.x, this.pet.y, {
        dir: this.pet.dir,
        moving: this.pet.moving,
        time: this.elapsed,
        bubble: this.pet.bubble,
        skin: this.petSkin
      })
    });
    drawList.push({
      y: this.player.y,
      draw: () => drawHero(c, this.player.x, this.player.y, {
        dir: this.player.dir,
        state: this.player.state,
        frame: this.player.frame,
        time: this.elapsed,
        idleSeconds: this.player.idleSeconds,
        skin: this.heroSkin
      })
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 5. 粒子与飘落银杏叶
    for (const pt of this.particles) {
      c.save();
      c.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      c.fillStyle = pt.color;
      c.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
      c.restore();
    }
    for (const lf of this.leaves) {
      c.fillStyle = '#f8d353';
      c.fillRect(Math.round(lf.x), Math.round(lf.y), 4, 3);
      c.fillStyle = '#d99a26';
      c.fillRect(Math.round(lf.x + 2), Math.round(lf.y + 2), 2, 2);
    }

    // 6. 最顶层清晰像素地标铭牌（绝不被树冠或建筑遮挡）
    for (const h of this.hotspots) {
      const hovered = this.hoveredHotspot?.id === h.id || this.targetHotspot?.id === h.id;
      const isNear = this.nearbyHotspot?.id === h.id && this.path.length === 0;
      drawSignLabel(c, h.x, h.y + h.labelOffsetY, h.label, hovered ? h.sublabel : '', {
        hovered,
        accent: h.color,
        prompt: isNear ? '[E / 点击] 进入' : ''
      });
    }

    // 思源广场起点文字提示
    drawSignLabel(c, gatePos.x, gatePos.y - 102, '上海交通大学 · 起点', '思源门广场', {
      hovered: false,
      accent: '#a71930'
    });

    c.restore();
  }

  _drawSiyuanPlazaEmblem(c) {
    const center = tileToPixel(24, 18);
    c.save();
    c.strokeStyle = 'rgba(167, 25, 48, 0.32)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(center.x, center.y, 58, 36, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(255, 212, 59, 0.45)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(center.x, center.y, 44, 26, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  _drawStartNavArrows(c) {
    const pulse = Math.sin(this.elapsed * 4.2) * 4;
    for (const a of START_NAV_ARROWS) {
      const hovered = this.hoveredArrow?.id === a.id;
      const dx = a.dir === 'right' ? pulse : a.dir === 'left' ? -pulse : 0;
      const dy = a.dir === 'up' ? -pulse : 0;
      const cx = Math.round(a.x + dx);
      const cy = Math.round(a.y + dy);

      c.save();
      // 地面发光底座圆环
      c.fillStyle = hovered ? 'rgba(255, 232, 128, 0.36)' : 'rgba(255, 245, 200, 0.22)';
      c.beginPath();
      c.ellipse(a.x, a.y + 6, hovered ? 42 : 34, hovered ? 18 : 14, 0, 0, Math.PI * 2);
      c.fill();

      // 像素方向双箭头（朝向目标区域）
      c.translate(cx, cy - 8);
      if (a.dir === 'right') c.rotate(Math.PI / 2);
      else if (a.dir === 'left') c.rotate(-Math.PI / 2);

      // 外描边 + 金亮填充像素箭头
      c.fillStyle = '#182338';
      c.beginPath();
      c.moveTo(0, -14);
      c.lineTo(13, 0);
      c.lineTo(6, 0);
      c.lineTo(6, 10);
      c.lineTo(-6, 10);
      c.lineTo(-6, 0);
      c.lineTo(-13, 0);
      c.closePath();
      c.fill();

      c.fillStyle = hovered ? '#ffe066' : a.color;
      c.beginPath();
      c.moveTo(0, -11);
      c.lineTo(9.5, -1.5);
      c.lineTo(4, -1.5);
      c.lineTo(4, 7.5);
      c.lineTo(-4, 7.5);
      c.lineTo(-4, -1.5);
      c.lineTo(-9.5, -1.5);
      c.closePath();
      c.fill();
      c.restore();

      // 清晰高对比像素铭牌
      c.save();
      c.font = 'bold 11.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      const tw = Math.ceil(c.measureText(a.label).width);
      const pw = tw + 18;
      const ph = 22;
      const px = Math.round(a.x - pw / 2);
      const py = Math.round(a.y + 6);
      c.fillStyle = hovered ? '#182338' : 'rgba(24, 34, 52, 0.86)';
      c.fillRect(px, py, pw, ph);
      c.strokeStyle = hovered ? '#ffd43b' : a.color;
      c.lineWidth = 2;
      c.strokeRect(px, py, pw, ph);
      c.fillStyle = hovered ? '#ffe066' : '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(a.label, a.x, py + ph / 2);
      c.restore();
    }
  }

  _drawPathOverlay(c) {
    if (this.path.length > 0 && this.pathIndex < this.path.length) {
      c.save();
      c.strokeStyle = this.sprintMode || this.tempSprint ? 'rgba(77, 171, 247, 0.85)' : 'rgba(255, 224, 102, 0.9)';
      c.lineWidth = 4;
      c.setLineDash([8, 7]);
      c.lineDashOffset = -this.elapsed * 32;
      c.beginPath();
      c.moveTo(this.player.x, this.player.y);
      for (let i = this.pathIndex; i < this.path.length; i++) {
        c.lineTo(this.path[i].x, this.path[i].y);
      }
      c.stroke();
      c.restore();
    }

    if (this.clickRing) {
      const pulse = (Math.sin(this.elapsed * 8) + 1) * 0.5;
      c.save();
      c.strokeStyle = this.clickRing.color;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(this.clickRing.x, this.clickRing.y, 12 + pulse * 8, 7 + pulse * 4, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }
}
