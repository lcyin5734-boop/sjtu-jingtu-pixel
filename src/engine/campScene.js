// 元气骑士风格户外像素营地引擎（40×26 紧凑林间营地大地图 + 镜头平滑居中跟随 + 单击走/双击跑 + 不可达无效 + 严格不穿模碰撞 + Y轴深度排序）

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
  drawLoveSjtuLawn,
  drawNpc,
  drawPet,
  drawPortal,
  drawRoadSignpost,
  drawSignLabel,
  drawSiyuanGate,
  drawSkillStall,
  drawStarTable,
  createMeadows,
  drawTerrain,
  drawTree,
  drawTrophyRack
} from './pixelArt.js?v=meadow4';
import { CAMPUS_LANDMARKS, getLandmarkImage } from './campusLandmarks.js?v=swim6';

// 四像素阶梯岸线。各横段合并裁切，避免缩放时出现接缝。
const lakeBanks = [
  [416,492,556], [416,616,676], [420,464,704],
  [424,448,720], [428,440,728], [432,436,732],
  [440,432,736], [448,428,740], [464,424,740],
  [484,424,740], [508,424,736], [512,424,736],
  [520,424,736], [528,428,732], [532,432,732],
  [536,436,732], [540,444,728], [544,456,728],
  [548,480,724], [552,500,724], [556,508,720],
  [560,516,716], [564,520,716], [568,524,712],
  [572,528,708], [576,532,704], [580,548,700], [584,576,696]
];
// 沿阶梯岸线生成一层稳定的短草，缓存后不随镜头抖动。
let bankFringe;
function drawBankFringe(c) {
  if (!bankFringe) {
    bankFringe = document.createElement('canvas');
    bankFringe.width = 336;
    bankFringe.height = 192;
    const g = bankFringe.getContext('2d');
    g.translate(-416,-408);
    const wet = (x,y) => lakeBanks.some(([top,l,r],i) =>
      y>=top && y<Math.max(top+4,lakeBanks[i+1]?.[0] ?? 588) && x>=l && x<r);
    for (let y=416;y<588;y+=2) {
      for (let x=424;x<740;x+=2) {
        if (!wet(x,y)) continue;
        const west=!wet(x-2,y), east=!wet(x+2,y);
        const north=!wet(x,y-2), south=!wet(x,y+2);
        if (!(west||east||north||south)) continue;
        const seed = ((x*37+y*71+x*y*3) % 101);
        if (seed<15) continue;
        const h=1+seed%3;
        g.fillStyle='#598933';
        g.fillRect(x,y,2,2);
        g.fillStyle=seed<53?'#7cb141':'#90bf49';
        g.fillRect(x+(east?1:0),y-(south?h:1),2,h+1);
        if (seed>65) {
          g.fillStyle='#bdd753';
          g.fillRect(x,y-h,1,2);
          g.fillRect(x+2,y-h-1,1,2);
        }
      }
    }
  }
  c.drawImage(bankFringe,416,408);
}
function beginLake(c) {
  c.save();
  c.beginPath();
  for (let i = 0; i < lakeBanks.length; i++) {
    const [y, left, right] = lakeBanks[i];
    const next = lakeBanks[i+1]?.[0] ?? 588;
    c.rect(left, y, right - left, Math.max(4, next - y));
  }
  c.clip();
  c.fillStyle = '#3d96ab';
  c.fillRect(420, 413, 324, 180);
  for (const [x,y,w] of [[648,439,52],[699,454,36],[662,481,48],[601,503,30],[511,548,39],[458,528,23],[654,552,36],[680,513,24]]) {
    c.fillStyle='#46a2b7';
    c.fillRect(x,y,w,4);
    c.fillRect(x+6,y-3,w-14,10);
    c.fillStyle='#78b8c7';
    c.fillRect(x+4,y-2,12,1);
    c.fillRect(x+w-7,y+2,9,2);
  }
}
const lakeRipples = [
  [171, 146, 8], [225, 120, 9], [242, 34, 10], [281, 53, 8], [232, 78, 12], [265, 92, 6], [186, 88, 7],
  [32, 40, 8], [113, 19, 6], [168, 36, 11], [197, 51, 5],
  [153, 62, 7], [24, 77, 6], [42, 98, 9], [100, 109, 8], [126, 121, 5]
];
const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
function drawLakeRipples(c, lake, time) {
  if (reducedMotion?.matches) return;
  c.save();
  c.translate(lake.x, lake.y);
  c.fillStyle = '#e1ffff';
  for (let i = 0; i < lakeRipples.length; i++) {
    const [x, y, size] = lakeRipples[i];
    const phase = time * (1.25 + (i % 3) * 0.18) + i * 2.4;
    const light = (1 + Math.sin(phase)) / 2;
    const dx = Math.round(3 * Math.cos(phase));
    const width = 2 + Math.round(size * light);
    c.globalAlpha = 0.55 * light * light;
    c.fillRect(x + dx - (width >> 1), y, width, 1);
    c.globalAlpha *= 0.65;
    c.fillRect(x - dx, y + 3, 3, 1);
    if (light > 0.92 && i % 3 === 0) c.fillRect(x + dx, y - 1, 1, 3);
  }
  c.restore();
}

// 在不同水域内随机取点，避开三帆底座，降低刚游过的水域被再次选中的概率。
const swimZones = [
  [449,469,452,490], [455,467,499,512], [492,568,443,481],
  [510,568,529,540], [593,619,503,530], [592,642,444,483],
  [654,706,448,480], [679,701,491,510], [572,608,440,461]
];
function chooseSwimTarget(w) {
  const options = [];
  let total = 0;
  for (const [zone,[x0,x1,y0,y1]] of swimZones.entries()) {
    const x = x0 + Math.random() * (x1-x0);
    const y = y0 + Math.random() * (y1-y0);
    const dx = x-w.x, dy = y-w.y;
    const distance = Math.hypot(dx,dy);
    if (distance < 34 || distance > 166) continue;
    // 检查整段航线；转弯时也为底座留出余量。
    const steps = Math.ceil(distance/3);
    let clear = true;
    for (let i=1; i<=steps; i++) {
      const px = w.x + dx*i/steps, py = w.y + dy*i/steps;
      if (px>468 && px<590 && py>492 && py<520) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    const recent = w.recentZones.indexOf(zone);
    const forward = (dx*Math.cos(w.heading) + dy*Math.sin(w.heading))/distance;
    total += (recent < 0 ? 1 : 0.08 * (recent+1)) * (1 + 0.84*forward);
    options.push({x,y,zone,total});
  }
  if (!options.length) return null;
  const roll = Math.random()*total;
  const target = options.find(o => o.total > roll);
  w.recentZones.unshift(target.zone);
  w.recentZones.length = Math.min(4,w.recentZones.length);
  return target;
}

// 从原图提取一次帆体和基座的不透明像素，保留帆间空隙，倒影仍在水面层。
let sailLayer;
function getSails(img, lake, width) {
  if (sailLayer) return sailLayer;
  const canvas = document.createElement('canvas');
  canvas.width = 181;
  canvas.height = 124;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, 181, 124);
  const colors = new Set([0x38566a,0xf5f8f4,0xcadbe5,0xffffff,0x7f9caf,0x4f6f83,0xe9f1f4,0x9fb3bf,0xe6edf0]);
  const data = pixels.data;
  for (let i=0; i<data.length; i+=4) {
    const x = (i/4)%181;
    const rgb = (data[i]<<16) | (data[i+1]<<8) | data[i+2];
    if (x < 66 || i < 30*181*4 || !colors.has(rgb)) data[i+3] = 0;
  }
  ctx.putImageData(pixels,0,0);
  const h = lake.h * canvas.height / img.naturalHeight;
  sailLayer = {
    baseline: lake.y + h,
    draw(c) { c.drawImage(canvas,lake.x,lake.y,width,h); },
    covers(wx,wy) {
      const x = Math.floor((wx-lake.x)*181/width);
      const y = Math.floor((wy-lake.y)*124/h);
      return x>=0 && x<181 && y>=0 && y<124 && data[(y*181+x)*4+3]>0;
    }
  };
  return sailLayer;
}

// 三帆底座向外预留游泳宽度，按最近边界修正转弯时的偏移。
function keepClearOfSails(w) {
  const dx = w.x - 529, dy = w.y - 506;
  const overlapX = 59 - Math.abs(dx), overlapY = 11 - Math.abs(dy);
  if (overlapX <= 0 || overlapY <= 0) return;
  if (overlapX < overlapY) {
    w.x = 529 + Math.sign(dx) * 59;
    w.vx = 0;
  } else {
    w.y = 506 + (dy < 0 ? -11 : 11);
    w.vy = 0;
  }
}

const LAKE_WHALE_LINES = [
  '白饭，白饭',
  '噗噜~ 思源湖好凉快!',
  '小鲸鱼冒个泡♪',
  '被你发现啦~',
  '加油冲国奖呀!',
  '咕噜咕噜~ 来刷题吗?',
  '三帆今天风好舒服~'
];

const WORLD_W = COLS * TILE_SIZE; // 1600
const WORLD_H = ROWS * TILE_SIZE; // 1040

const WALK_SPEED = 126; // 轻快自然步行速度（约 3.15 格/秒），步态自然不拖沓亦不打滑
const RUN_SPEED = 228;  // 双击 / 冲刺疾跑速度（约 5.7 格/秒），配专属跑步与衣摆风吹变形动画
const WALK_CYCLE_PX = 58; // 步行完整 8 帧（左右两步）对应位移 58px（29px/步，约 4.3 步/秒）
const RUN_CYCLE_PX = 78;  // 疾跑完整 8 帧（左右两步）对应位移 78px（39px/步，约 5.8 步/秒）
const INTERACT_DURATION = 0.28; // 到达后播放约 280ms 互动跳跃动画再弹弹窗
const PLAYER_RADIUS = 9; // 角色脚底紧凑碰撞半径（贴近像素鞋底宽度，缩小不可靠近区且严格不穿模）

// 起点思源广场三向雕花悬牌像素木路牌（立于道路边草地，配独立精准碰撞盒，绝不穿模；点击沿土路前往对应区域，双击加速）
const START_NAV_ARROWS = [
  {
    id: 'nav-north', dir: 'up', label: '竞赛副本区', sublabel: '49 项赛事',
    x: 23.15 * TILE_SIZE, y: 12.85 * TILE_SIZE,
    hitBox: { dx: -44, dy: -64, w: 92, h: 68 },
    blockTiles: [[22, 12], [23, 12]],
    solidRect: { x0: 23.15 * TILE_SIZE - 38, y0: 12.85 * TILE_SIZE - 16, x1: 23.15 * TILE_SIZE + 44, y1: 12.85 * TILE_SIZE + 3 },
    destCol: 20, destRow: 8, color: '#22b8cf'
  },
  {
    id: 'nav-west', inWater: true, dir: 'left', label: '课程技能库', sublabel: '31 门课程',
    x: 16.3 * TILE_SIZE, y: 14.35 * TILE_SIZE,
    hitBox: { dx: -50, dy: -64, w: 90, h: 68 },
    blockTiles: [[15, 14], [16, 14]],
    solidRect: { x0: 16.3 * TILE_SIZE - 45, y0: 14.35 * TILE_SIZE - 16, x1: 16.3 * TILE_SIZE + 36, y1: 14.35 * TILE_SIZE + 3 },
    destCol: 11, destRow: 15, color: '#ae3ec9'
  },
  {
    id: 'nav-east', dir: 'right', label: '反馈与荣誉', sublabel: '反馈与战绩',
    x: 24.7 * TILE_SIZE, y: 14.35 * TILE_SIZE,
    hitBox: { dx: -40, dy: -64, w: 90, h: 68 },
    blockTiles: [[24, 14], [25, 14]],
    solidRect: { x0: 24.7 * TILE_SIZE - 36, y0: 14.35 * TILE_SIZE - 16, x1: 24.7 * TILE_SIZE + 45, y1: 14.35 * TILE_SIZE + 3 },
    destCol: 29, destRow: 15, color: '#f08c00'
  }
];

// 12 个交互功能地标：紧凑贴合底座的不可靠近区域（核心格 + 像素级底座碰撞盒），既可贴近互动又绝不穿模
export const HOTSPOTS = [
  // 北侧：竞赛副本区（华丽石雕主传送门 + 6 大方向符文石拱门）
  {
    id: 'portal-all', label: '竞赛主副本', sublabel: '49 项赛事目录', category: 'dungeon',
    hash: '#explore', direction: 'all', color: '#22b8cf',
    tileX: 20, tileY: 6, anchorCol: 20, anchorRow: 7,
    blockRect: { c0: 19, r0: 6, c1: 21, r1: 6 },
    solidBox: { dx0: -44, dy0: -16, dx1: 44, dy1: 3 },
    hitBox: { dx: -56, dy: -116, w: 112, h: 124 }, labelOffsetY: -124
  },
  {
    id: 'portal-algo', label: '算法编程副本', sublabel: 'ICPC / 蓝桥杯等', category: 'dungeon',
    hash: '#explore', direction: '算法编程', color: '#22b8cf',
    tileX: 8, tileY: 7, anchorCol: 8, anchorRow: 8,
    blockRect: { c0: 8, r0: 7, c1: 8, r1: 7 },
    solidBox: { dx0: -27, dy0: -15, dx1: 27, dy1: 3 },
    hitBox: { dx: -38, dy: -82, w: 76, h: 90 }, labelOffsetY: -88
  },
  {
    id: 'portal-data', label: '数据智能副本', sublabel: '数模 / AI / 大数据', category: 'dungeon',
    hash: '#explore', direction: '数据智能', color: '#ae3ec9',
    tileX: 12, tileY: 7, anchorCol: 12, anchorRow: 8,
    blockRect: { c0: 12, r0: 7, c1: 12, r1: 7 },
    solidBox: { dx0: -27, dy0: -15, dx1: 27, dy1: 3 },
    hitBox: { dx: -38, dy: -82, w: 76, h: 90 }, labelOffsetY: -88
  },
  {
    id: 'portal-hw', label: '硬件系统副本', sublabel: '嵌入式 / 电赛 / 龙芯', category: 'dungeon',
    hash: '#explore', direction: '硬件系统', color: '#f08c00',
    tileX: 16, tileY: 7, anchorCol: 16, anchorRow: 8,
    blockRect: { c0: 16, r0: 7, c1: 16, r1: 7 },
    solidBox: { dx0: -27, dy0: -15, dx1: 27, dy1: 3 },
    hitBox: { dx: -38, dy: -82, w: 76, h: 90 }, labelOffsetY: -88
  },
  {
    id: 'portal-eng', label: '工程开发副本', sublabel: '软工 / 开源 / 计设', category: 'dungeon',
    hash: '#explore', direction: '工程开发', color: '#2f9e44',
    tileX: 24, tileY: 7, anchorCol: 24, anchorRow: 8,
    blockRect: { c0: 24, r0: 7, c1: 24, r1: 7 },
    solidBox: { dx0: -27, dy0: -15, dx1: 27, dy1: 3 },
    hitBox: { dx: -38, dy: -82, w: 76, h: 90 }, labelOffsetY: -88
  },
  {
    id: 'portal-sec', label: '网络安全副本', sublabel: 'CISCN / 密码 / CTF', category: 'dungeon',
    hash: '#explore', direction: '网络安全', color: '#e03131',
    tileX: 28, tileY: 7, anchorCol: 28, anchorRow: 8,
    blockRect: { c0: 28, r0: 7, c1: 28, r1: 7 },
    solidBox: { dx0: -27, dy0: -15, dx1: 27, dy1: 3 },
    hitBox: { dx: -38, dy: -82, w: 76, h: 90 }, labelOffsetY: -88
  },
  {
    id: 'portal-innov', label: '综合科创副本', sublabel: '挑战杯 / 创新大赛', category: 'dungeon',
    hash: '#explore', direction: '综合科创', color: '#fab005',
    tileX: 32, tileY: 7, anchorCol: 32, anchorRow: 8,
    blockRect: { c0: 32, r0: 7, c1: 32, r1: 7 },
    solidBox: { dx0: -27, dy0: -15, dx1: 27, dy1: 3 },
    hitBox: { dx: -38, dy: -82, w: 76, h: 90 }, labelOffsetY: -88
  },

  // 西侧：课程技能库（紫篷魔法书摊 + 星图沙盘桌 + 进阶导师 NPC）
  {
    id: 'skill-match', label: '紫篷魔法书摊', sublabel: '多课程匹配 (31门)', category: 'skill',
    hash: '#learningMatch', color: '#9c36b5',
    tileX: 8, tileY: 13, anchorCol: 9, anchorRow: 14,
    blockRect: { c0: 8, r0: 13, c1: 8, r1: 13 },
    solidBox: { dx0: -30, dy0: -20, dx1: 30, dy1: 2 },
    hitBox: { dx: -56, dy: -94, w: 112, h: 102 }, labelOffsetY: -102
  },
  {
    id: 'skill-analysis', label: '星图沙盘桌', sublabel: '课程与赛事分析', category: 'skill',
    hash: '#analysis', color: '#339af0',
    tileX: 8, tileY: 17, anchorCol: 10, anchorRow: 17,
    blockRect: { c0: 8, r0: 17, c1: 8, r1: 17 },
    solidBox: { dx0: -27, dy0: -18, dx1: 27, dy1: 3 },
    hitBox: { dx: -44, dy: -66, w: 88, h: 74 }, labelOffsetY: -74
  },
  {
    id: 'skill-routes', label: '进阶导师', sublabel: '大一至大四路线', category: 'skill',
    hash: '#gradeRoutes', color: '#5c7cfa',
    tileX: 10, tileY: 20, anchorCol: 11, anchorRow: 20,
    blockRect: { c0: 10, r0: 20, c1: 10, r1: 20 },
    solidBox: { dx0: -12, dy0: -10, dx1: 12, dy1: 3 },
    hitBox: { dx: -30, dy: -66, w: 60, h: 72 }, labelOffsetY: -72
  },

  // 东侧：意见反馈（木质公告栏 + 荣誉奖杯柜，旁侧配精细像素情报员与核查员 NPC）
  {
    id: 'sjtu-board', label: '意见反馈', sublabel: '纠错 / 建议', category: 'sjtu',
    hash: '#board', color: '#d9480f',
    tileX: 29, tileY: 13, anchorCol: 29, anchorRow: 14,
    blockRect: { c0: 29, r0: 13, c1: 29, r1: 13 },
    solidBox: { dx0: -28, dy0: -16, dx1: 28, dy1: 3 },
    hitBox: { dx: -56, dy: -82, w: 146, h: 90 }, labelOffsetY: -90
  },
  {
    id: 'sjtu-results', label: '荣誉奖杯柜', sublabel: '交大参赛参考', category: 'sjtu',
    hash: '#sjtuGuide', color: '#e67700',
    tileX: 32, tileY: 18, anchorCol: 31, anchorRow: 18,
    blockRect: { c0: 32, r0: 18, c1: 32, r1: 18 },
    solidBox: { dx0: -30, dy0: -18, dx1: 30, dy1: 3 },
    hitBox: { dx: -50, dy: -74, w: 146, h: 82 }, labelOffsetY: -82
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

  // 1. 铺设紧凑暖沙泥土主干道（十字大道 + 北侧副本回廊 + 东西支路）
  paintRect(19, 8, 21, 19, ROAD); // 中央南北主干道（连接交大庙门广场与主副本门）
  paintRect(8, 8, 32, 9, ROAD);   // 北侧横向副本回廊
  paintRect(10, 15, 31, 16, ROAD); // 中央东西主干道（连接交大起点与西技能库、东反馈箱）
  paintRect(10, 14, 12, 20, ROAD); // 西侧课程技能库纵向步道
  paintRect(28, 14, 31, 19, ROAD); // 东侧反馈与荣誉纵向步道
  paintRect(18, 14, 22, 17, ROAD); // 交大思源广场中央十字枢纽

  // 2. 四周森林边界设为不可通行（3~4 格厚森林林带完整环绕）
  paintRect(0, 0, COLS - 1, 2, BLOCKED);
  paintRect(0, ROWS - 3, COLS - 1, ROWS - 1, BLOCKED);
  paintRect(0, 0, 3, ROWS - 1, BLOCKED);
  paintRect(COLS - 4, 0, COLS - 1, ROWS - 1, BLOCKED);

  // 3. 装饰地标碰撞区：放大版南侧交大红砖庙门 + 东南营地帐篷
  const solidRects = [];
  const siyuanGate = { tileX: 20, tileY: 21 };
  paintRect(18, 21, 22, 21, BLOCKED);
  const gatePx = tileToPixel(siyuanGate.tileX, siyuanGate.tileY);
  solidRects.push({ x0: gatePx.x - 118, y0: gatePx.y - 26, x1: gatePx.x + 122, y1: gatePx.y + 22 });

  const campTent = { tileX: 28, tileY: 21 };
  paintRect(27, 21, 29, 21, BLOCKED);
  const tentPx = tileToPixel(campTent.tileX, campTent.tileY);
  solidRects.push({ x0: tentPx.x - 42, y0: tentPx.y - 14, x1: tentPx.x + 42, y1: tentPx.y + 6 });

  // 4. 所有 12 个交互功能地标的紧凑底座碰撞体（贴近底座边缘，不虚大、不穿模）
  for (const h of HOTSPOTS) {
    const b = h.blockRect;
    paintRect(b.c0, b.r0, b.c1, b.r1, BLOCKED);
    if (h.solidBox) {
      const pos = tileToPixel(h.tileX, h.tileY);
      solidRects.push({
        x0: pos.x + h.solidBox.dx0,
        y0: pos.y + h.solidBox.dy0,
        x1: pos.x + h.solidBox.dx1,
        y1: pos.y + h.solidBox.dy1
      });
    }
  }

  // 4b. 起点三座木质路牌的独立碰撞体（A* 自动绕行 + 自由移动严格防穿模）
  for (const sign of START_NAV_ARROWS) {
    for (const [sc, sr] of (sign.blockTiles || [])) {
      if (grid[sr]?.[sc] !== undefined) grid[sr][sc] = BLOCKED;
    }
    if (sign.solidRect) {
      solidRects.push(sign.solidRect);
    }
  }

  // 5. 四周环绕茂密森林（多层错落针叶松林 + 交大金黄银杏点缀）
  const trees = [];
  const addTree = (col, row, kind, seed, block = true, inner = false) => {
    trees.push({ x: (col + 0.5) * TILE_SIZE, y: (row + 0.5) * TILE_SIZE, kind, seed });
    const ic = Math.floor(col), ir = Math.floor(row);
    if (block && ic >= 0 && ic < COLS && ir >= 0 && ir < ROWS) {
      grid[ir][ic] = BLOCKED;
      if (!inner && ir - 1 >= 0 && grid[ir - 1][ic] === GRASS) grid[ir - 1][ic] = BLOCKED;
    }
  };

  // 北侧茂密双层/三层森林幕墙（紧密重叠不露空隙）
  for (let i = 0, c = 0.5; c <= COLS - 0.5; c += 1.9, i++) {
    addTree(c, 0.9, i % 7 === 0 ? 'ginkgo' : 'pine', i * 7 + 1, false);
    addTree(c + 0.95, 2.2, i % 5 === 2 ? 'ginkgo' : 'pine', i * 11 + 3, true);
    if (c < 5.8 || c > COLS - 6.8) {
      addTree(c + 0.4, 3.6, i % 3 === 0 ? 'ginkgo' : 'pine', i * 13 + 7, true);
    }
  }
  // 南侧茂密森林环绕（左右包抄交大庙门并在最底边连成完整绿林）
  for (let i = 0, c = 0.5; c <= COLS - 0.5; c += 1.9, i++) {
    if (c < 16.0 || c > 24.0) {
      addTree(c, 23.3, i % 5 === 0 ? 'ginkgo' : 'pine', i * 17 + 5, true);
    }
    addTree(c + 0.9, 24.7, i % 6 === 1 ? 'ginkgo' : 'pine', i * 19 + 9, false);
    addTree(c + 0.2, 25.7, 'pine', i * 23 + 11, false);
  }
  // 西侧与东侧三层错落密林
  for (let i = 0, r = 3.6; r <= 22.6; r += 1.8, i++) {
    addTree(0.4, r, 'pine', i * 29 + 2, false);
    addTree(1.8, r + 0.7, i % 4 === 1 ? 'ginkgo' : 'pine', i * 31 + 4, true);
    addTree(3.2, r + 0.2, i % 5 === 0 ? 'ginkgo' : 'pine', i * 37 + 6, true);
    if (r < 9.5 || r > 20.5) addTree(4.6, r + 0.5, i % 3 === 0 ? 'ginkgo' : 'pine', i * 41 + 8, true);

    addTree(COLS - 1.4, r, 'pine', i * 43 + 3, false);
    addTree(COLS - 2.8, r + 0.7, i % 4 === 2 ? 'ginkgo' : 'pine', i * 47 + 5, true);
    addTree(COLS - 4.2, r + 0.2, i % 5 === 1 ? 'ginkgo' : 'pine', i * 53 + 7, true);
    if (r < 9.5 || r > 20.2) addTree(COLS - 5.6, r + 0.5, i % 3 === 1 ? 'ginkgo' : 'pine', i * 59 + 9, true);
  }
  // 营地内部点缀银杏与松树（位于开阔草地与北岭门廊后方，远离主干道与停靠点）
  const innerTrees = [
    [5.8, 7.6, 'ginkgo'], [6.0, 21.8, 'pine'],
    [10.0, 4.1, 'ginkgo'], [30.0, 4.1, 'ginkgo'],
    [24.6, 20.6, 'pine'],
    [33.6, 21.6, 'ginkgo']
  ];
  innerTrees.forEach(([c, r, kind], i) => addTree(c, r, kind, 100 + i * 19, true, true));

  // 5b. 校园风景地标的底盘碰撞：只占草地，不压任何道路；水面不可踩，立碑只挡脚底
  const blockLandmark = (b) => {
    if (!b) return;
    const c0 = Math.floor(b.x0 / TILE_SIZE);
    const c1 = Math.floor((b.x1 - 0.01) / TILE_SIZE);
    const r0 = Math.floor(b.y0 / TILE_SIZE);
    const r1 = Math.floor((b.y1 - 0.01) / TILE_SIZE);
    for (let rr = Math.max(0, r0); rr <= Math.min(ROWS - 1, r1); rr++) {
      for (let cc = Math.max(0, c0); cc <= Math.min(COLS - 1, c1); cc++) {
        grid[rr][cc] = BLOCKED;
      }
    }
    solidRects.push({ ...b });
  };
  for (const lm of CAMPUS_LANDMARKS) {
    blockLandmark(lm.block);
    if (lm.blocks) {
      for (const b of lm.blocks) blockLandmark(b);
    }
    if (lm.softBlocks) {
      for (const b of lm.softBlocks) solidRects.push({ ...b });
    }
  }

  // 6. 精细像素装饰 NPC（站在公告板和奖杯柜旁，与主角同画风，配独立紧致脚底碰撞盒）
  const ambientNpcs = [
    { x: 31.2 * TILE_SIZE, y: 13.4 * TILE_SIZE, variant: 'detective', linkedHotspot: 'sjtu-board' },
    { x: 34.1 * TILE_SIZE, y: 18.4 * TILE_SIZE, variant: 'inspector', linkedHotspot: 'sjtu-results' }
  ];
  for (const npc of ambientNpcs) {
    const nt = pixelToTile(npc.x, npc.y);
    if (grid[nt.row]?.[nt.col] !== undefined) grid[nt.row][nt.col] = BLOCKED;
    solidRects.push({ x0: npc.x - 12, y0: npc.y - 10, x1: npc.x + 12, y1: npc.y + 3 });
  }

  // 7. 强制确保所有热点停靠锚点与出生点 100% 可行走
  for (const h of HOTSPOTS) {
    if (grid[h.anchorRow]?.[h.anchorCol] === BLOCKED) {
      grid[h.anchorRow][h.anchorCol] = ROAD;
    }
  }
  grid[15][20] = ROAD;

  return { grid, solidRects, trees, siyuanGate, campTent, ambientNpcs };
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
    this.solidRects = world.solidRects;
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
    const spawn = tileToPixel(20, 15);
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
    this.hoveredLakeWhale = false;
    this.nearbyHotspot = null;

    // 思源湖 · 三帆湖蓝鲸少女游泳与冒头小彩蛋（12帧细腻划水摆尾 + 曲线巡游 + 水下气泡尾迹）
    this.lakeWhale = {
      x: 648,
      y: 482,
      heading: Math.atan2(-5,-23),
      vx: -23,
      vy: -5,
      target: null, recentZones: [],
      dir: 'left', facingX: -1,
      state: 'swim', // 'submerged' | 'swim' | 'emerge' | 'peek' | 'dive'
      timer: 7,
      stateDuration: 7,
      rise: 0.72,
      phase: 0,
      strokePhase: 0,
      lastKickFrame: -1,
      bubble: '',
      bubbleTimer: 0,
      lineIndex: -1,
      rings: [],
      wakeTrail: [],
      splashes: [],
      waterBubbles: [],
      wakeAccum: 0,
      bubbleSpawnAccum: 0
    };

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
    this.meadows = createMeadows();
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

    // 刻意保持视口世界范围小于 1600×1040 紧凑林间大地图，让视野始终随角色流畅平移！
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

  _hotspotProximityDist(px, py, h) {
    const rx0 = h.x + (h.solidBox ? h.solidBox.dx0 : -24);
    const ry0 = h.y + (h.solidBox ? h.solidBox.dy0 : -16);
    const rx1 = h.x + (h.solidBox ? h.solidBox.dx1 : 24);
    const ry1 = h.y + (h.solidBox ? h.solidBox.dy1 : 6);
    const cx = Math.max(rx0, Math.min(px, rx1));
    const cy = Math.max(ry0, Math.min(py, ry1));
    const boxDist = Math.hypot(px - cx, py - cy);
    const anchorDist = Math.hypot(px - h.anchorX, py - h.anchorY);
    return Math.min(boxDist, anchorDist * 0.78);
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
    // 1. 优先命中贴图上方铭牌文字框与「[E / 点击] 进入」提示框（渲染在最顶层，按逆绘制序优先）
    for (let i = this.hotspots.length - 1; i >= 0; i--) {
      const h = this.hotspots[i];
      const lr = h._labelRect;
      if (lr && wx >= lr.x0 && wx <= lr.x1 && wy >= lr.y0 && wy <= lr.y1) {
        return h;
      }
    }
    // 2. 按绘制层级从前到后（Y大优先）命中功能贴图本体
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
      const b = a.hitBox;
      if (wx >= a.x + b.dx && wx <= a.x + b.dx + b.w &&
          wy >= a.y + b.dy && wy <= a.y + b.dy + b.h) {
        return a;
      }
    }
    return null;
  }

  _hitTestSolidProp(wx, wy) {
    // 装饰性不可交互贴图（树冠/交大庙门/营地帐篷）点击一律视为不可达无效区
    const gate = tileToPixel(this.siyuanGate.tileX, this.siyuanGate.tileY);
    if (wx >= gate.x - 124 && wx <= gate.x + 124 && wy >= gate.y - 156 && wy <= gate.y + 26) return true;
    const tent = tileToPixel(this.campTent.tileX, this.campTent.tileY);
    if (wx >= tent.x - 52 && wx <= tent.x + 52 && wy >= tent.y - 60 && wy <= tent.y + 10) return true;
    for (const t of this.trees) {
      if (wx >= t.x - 28 && wx <= t.x + 28 && wy >= t.y - 72 && wy <= t.y + 6) return true;
    }
    return false;
  }

  _hitTestLakeWhale(wx, wy) {
    const lw = this.lakeWhale;
    if (!lw) return false;
    if (sailLayer && lw.y < sailLayer.baseline && sailLayer.covers(wx,wy)) return false;
    return Math.abs(wx - lw.x) <= 24 && wy >= lw.y - 44 && wy <= lw.y + 12;
  }

  _spawnLakeWhaleSplash(count = 6, big = false) {
    const lw = this.lakeWhale;
    if (!lw) return;
    lw.rings.push({ x: lw.x, y: lw.y, r: 5, maxR: big ? 26 : 19, life: 0.78, maxLife: 0.78 });
    if (big) {
      lw.rings.push({ x: lw.x, y: lw.y, r: 2, maxR: 16, life: 0.56, maxLife: 0.56 });
    }
    for (let i = 0; i < count; i++) {
      const spread = (i / Math.max(1, count - 1) - 0.5) * 2;
      lw.splashes.push({
        x: lw.x + spread * 10,
        y: lw.y - 2,
        vx: spread * (big ? 38 : 24) + (Math.random() - 0.5) * 10,
        vy: -(big ? 46 : 30) - Math.random() * 20,
        life: 0.45 + Math.random() * 0.18,
        maxLife: 0.62,
        color: i % 2 === 0 ? '#e8ffff' : '#96e8f8',
        size: i % 3 === 0 ? 3 : 2
      });
    }
  }

  _pokeLakeWhale() {
    const lw = this.lakeWhale;
    if (!lw) return;
    this.sfx?.playClick();
    lw.lineIndex = (lw.lineIndex + 1) % LAKE_WHALE_LINES.length;
    lw.bubble = LAKE_WHALE_LINES[lw.lineIndex];
    lw.bubbleTimer = 3.4;
    if (lw.state === 'peek') {
      lw.timer = 3.6;
      lw.stateDuration = 3.6;
      this._spawnLakeWhaleSplash(7, true);
    } else {
      lw.state = 'emerge';
      lw.timer = 0.42;
      lw.stateDuration = 0.42;
      this._spawnLakeWhaleSplash(8, true);
    }
  }

  _updateLakeWhale(dt) {
    const lw = this.lakeWhale;
    if (!lw) return;
    lw.phase += dt;
    if (lw.bubbleTimer > 0) {
      lw.bubbleTimer -= dt;
      if (lw.bubbleTimer <= 0) lw.bubble = '';
    }

    // 更新水花波纹、V形尾迹、水下小气泡与水珠粒子
    lw.rings = lw.rings.filter(r => {
      r.life -= dt;
      const p = 1 - Math.max(0, r.life / r.maxLife);
      r.r = 4 + (r.maxR - 4) * p;
      return r.life > 0;
    });
    lw.wakeTrail = lw.wakeTrail.filter(wk => {
      wk.life -= dt;
      wk.spread += 12 * dt;
      return wk.life > 0;
    });
    lw.splashes = lw.splashes.filter(sp => {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 125 * dt;
      sp.life -= dt;
      return sp.life > 0;
    });
    lw.waterBubbles = lw.waterBubbles.filter(wb => {
      wb.x += Math.sin(lw.phase * 5 + wb.seed) * 4 * dt;
      wb.y -= wb.vy * dt;
      wb.life -= dt;
      return wb.life > 0;
    });

    // 细腻自然曲线游动：8帧连续划水摆尾节拍 + 柔和过弯减速 + 尾鳍踢水水花 + 潜游气泡轨迹
    const cruise = (baseSpeed, withStroke) => {
      const target = lw.target ??= chooseSwimTarget(lw);
      if (!target) return;
      const dx = target.x - lw.x;
      const dy = target.y - lw.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 9) {
        lw.target = null;
        return;
      }

      let speed = baseSpeed;
      if (withStroke) {
        lw.strokePhase += dt * 5.2;
        const norm = (((lw.strokePhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
        const frameIdx = Math.min(7, Math.floor(norm * 8));
        // 划水推进曲线：第 3~5 帧拉水踢尾瞬间自然提速，第 6~1 帧优雅滑行
        const surge = 0.5 - 0.5 * Math.cos(lw.strokePhase - 0.45);
        speed = baseSpeed * (0.66 + 0.64 * surge * surge);
        if (frameIdx === 4 && lw.lastKickFrame !== 4) {
          const vLen = Math.max(0.001, Math.hypot(lw.vx, lw.vy));
          const ux = vLen > 1 ? lw.vx / vLen : (lw.facingX || 1);
          const uy = vLen > 1 ? lw.vy / vLen : 0;
          const tailX = lw.x - ux * 14;
          const tailY = lw.y - uy * 6 + 1;
          lw.rings.push({ x: tailX, y: tailY, r: 3, maxR: 16, life: 0.68, maxLife: 0.68 });
          lw.splashes.push({
            x: tailX,
            y: tailY - 4,
            vx: -ux * 16 + (Math.random() - 0.5) * 8,
            vy: -23 - uy * 6 - Math.random() * 10,
            life: 0.40,
            maxLife: 0.40,
            color: '#ecffff',
            size: 2
          });
        }
        lw.lastKickFrame = frameIdx;
      } else {
        lw.strokePhase += dt * 3.8;
        lw.bubbleSpawnAccum += dt;
        if (lw.bubbleSpawnAccum >= 0.42) {
          lw.bubbleSpawnAccum = 0;
          lw.waterBubbles.push({
            x: lw.x + (Math.random() - 0.5) * 10,
            y: lw.y + 1,
            vy: 8 + Math.random() * 5,
            seed: Math.random() * 6.28,
            life: 0.85,
            maxLife: 0.85
          });
        }
      }

      // 按最短角转向，接近目标或急转弯时收慢划水。
      const delta = Math.atan2(dy,dx) - lw.heading;
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      const limit = 2.35 * dt;
      lw.heading += Math.max(-limit, Math.min(limit, turn));
      const pace = speed * Math.min(1, dist/23) * (0.32 + 0.68*Math.max(0,Math.cos(turn)));
      const prev = Math.hypot(lw.vx,lw.vy);
      const curSpd = prev + (pace-prev)*(1-Math.exp(-6*dt));
      const hx = Math.cos(lw.heading), hy = Math.sin(lw.heading);
      lw.vx = hx * curSpd;
      lw.vy = hy * curSpd;
      const stepX = lw.vx * dt, stepY = lw.vy * dt;
      lw.x += stepX;
      lw.y += stepY;
      keepClearOfSails(lw);
      // 斜向和横向使用不同的进出阈值，避免在临界角反复翻面。
      if (Math.abs(hx)>0.10) lw.facingX = Math.sign(hx);
      const side = lw.facingX>0 ? 'right' : 'left';
      const diagonal = Math.abs(hy) > (lw.dir.includes('-') ? 0.26 : 0.43);
      lw.dir = diagonal ? (hy>0 ? 'down-' : 'up-') + side : side;

      const moved = Math.hypot(stepX, stepY);
      lw.wakeAccum += moved;
      if (lw.wakeAccum >= 6.5) {
        lw.wakeAccum = 0;
        const vLen = Math.max(0.001, curSpd);
        const ux = vLen > 1 ? lw.vx / vLen : (lw.facingX || 1);
        const uy = vLen > 1 ? lw.vy / vLen : 0;
        lw.wakeTrail.push({
          x: lw.x - ux * 9,
          y: lw.y - uy * 4 + 1,
          dirSign: lw.facingX >= 0 ? 1 : -1,
          spread: 3.5,
          life: 0.86,
          maxLife: 0.86
        });
        if (lw.wakeTrail.length > 20) lw.wakeTrail.shift();
      }
    };

    lw.timer -= dt;
    if (lw.state === 'swim') {
      lw.rise += (0.72 - lw.rise) * Math.min(1, dt * 6);
      cruise(32, true);
      if (lw.timer <= 0) {
        lw.state = 'dive';
        lw.diveFromPeek = false;
        lw.stateDuration = lw.timer = 0.55;
        this._spawnLakeWhaleSplash(4, false);
      }
    } else if (lw.state === 'submerged') {
      lw.rise += (0.0 - lw.rise) * Math.min(1, dt * 6);
      cruise(28, false);
      if (lw.timer <= 0) {
        // 大多数时候直接恢复游泳，偶尔冒头；点击仍可随时触发。
        const surprise = Math.random() < 0.12 && (lw.x<470 || lw.x>590 || lw.y>517);
        lw.state = surprise ? 'emerge' : 'swim';
        lw.stateDuration = lw.timer = surprise ? 0.48 : 6 + Math.random()*4;
        this._spawnLakeWhaleSplash(surprise ? 7 : 3, surprise);
      }
    } else if (lw.state === 'emerge') {
      lw.vx *= Math.exp(-6 * dt);
      lw.vy *= Math.exp(-6 * dt);
      const t = 1 - Math.max(0, lw.timer / lw.stateDuration);
      const easeOut = 1 - Math.pow(1 - t, 3);
      lw.rise = 0.25 + 0.75 * easeOut;
      if (lw.timer <= 0) {
        lw.state = 'peek';
        lw.rise = 1;
        lw.stateDuration = 3.0 + Math.random() * 1.3;
        lw.timer = lw.stateDuration;
        if (!lw.bubble && (lw.lineIndex < 0 || Math.random() < 0.78)) {
          lw.lineIndex = (lw.lineIndex + 1) % LAKE_WHALE_LINES.length;
          lw.bubble = LAKE_WHALE_LINES[lw.lineIndex];
          lw.bubbleTimer = 2.9;
        }
      }
    } else if (lw.state === 'peek') {
      lw.rise = 1;
      if (lw.timer <= 0) {
        lw.state = 'dive';
        lw.diveFromPeek = true;
        lw.stateDuration = 0.55;
        lw.timer = 0.55;
        this._spawnLakeWhaleSplash(5, false);
      }
    } else if (lw.state === 'dive') {
      const t = 1 - Math.max(0, lw.timer / lw.stateDuration);
      lw.rise = Math.max(0, 1 - t * t);
      if (lw.timer <= 0) {
        lw.state = 'submerged';
        lw.stateDuration = lw.timer = 9 + Math.random() * 6;
        if (lw.state === 'swim') this._spawnLakeWhaleSplash(4, false);
      }
    }
  }

  // 在湖面裁切层内绘制：轻柔 V 形尾迹、水下剪影、气泡与扩散波纹
  _drawLakeWhaleWaterLayer(c) {
    const lw = this.lakeWhale;
    if (!lw) return;
    c.save();
    for (const wk of lw.wakeTrail) {
      const a = Math.max(0, wk.life / wk.maxLife);
      const wx = Math.round(wk.x);
      const wy = Math.round(wk.y);
      const sp = Math.round(wk.spread);
      c.fillStyle = `rgba(225, 255, 255, ${(a * 0.54).toFixed(2)})`;
      c.fillRect(wx - 2, wy - Math.round(sp * 0.32), 3, 1);
      c.fillRect(wx - 2, wy + Math.round(sp * 0.32), 3, 1);
      c.fillStyle = `rgba(146, 228, 245, ${(a * 0.40).toFixed(2)})`;
      c.fillRect(wx - wk.dirSign * 2, wy, 4, 1);
    }

    c.fillStyle = lw.state === 'submerged' ? 'rgba(22, 74, 102, 0.36)' : 'rgba(22, 74, 102, 0.24)';
    // 水下投影由错落的色块组成。
    const x = Math.round(lw.x), y = Math.round(lw.y);
    c.fillRect(x-14, y-1, 26, 3);
    c.fillRect(x-10, y+2, 24, 2);
    c.fillRect(x-6, y+4, 12, 1);

    // 游泳前方破水微光涟漪（沿实际斜向/横向速度向量领先于船头位置）
    if (lw.state === 'swim') {
      const vLen = Math.max(0.001, Math.hypot(lw.vx, lw.vy));
      const ux = vLen > 1 ? lw.vx / vLen : (lw.facingX || 1);
      const uy = vLen > 1 ? lw.vy / vLen : 0;
      const bowX = Math.round(lw.x + ux * 14);
      const bowY = Math.round(lw.y + uy * 5 + 1);
      c.fillStyle = 'rgba(232, 254, 255, 0.65)';
      c.fillRect(bowX - 1, bowY - 2, 3, 1);
      c.fillRect(bowX, bowY + 1, 3, 1);
    }

    for (const ring of lw.rings) {
      const alpha = Math.max(0, ring.life / ring.maxLife) * 0.72;
      // 扩散的水纹保持断开，短阶梯向两侧漂移、消散。
      const cx = Math.round(ring.x), cy = Math.round(ring.y);
      const r = Math.round(ring.r);
      const step = Math.round(r * 0.26);
      const len = Math.max(2, Math.round(r * 0.34));
      c.globalAlpha = alpha;
      c.fillStyle = '#e1ffff';
      c.fillRect(cx-r, cy+step, len, 1);
      c.fillRect(cx+r-len, cy+step-1, len, 1);
      if (r >= 7) {
        c.fillRect(cx-r+len, cy+step+1, 3, 1);
        c.fillRect(cx+r-len-2, cy+step, 2, 1);
        c.fillStyle = '#8edfeb';
        c.fillRect(cx-r+2, cy-step, len-1, 1);
        c.fillRect(cx+r-len, cy-step-1, 3, 1);
      }
      c.globalAlpha = 1;
    }

    // 潜游时浮上水面的精致像素小气泡
    for (const wb of lw.waterBubbles) {
      const a = Math.max(0, wb.life / wb.maxLife);
      const bx = Math.round(wb.x);
      const by = Math.round(wb.y);
      c.fillStyle = `rgba(230, 254, 255, ${(a * 0.85).toFixed(2)})`;
      c.fillRect(bx, by, 2, 2);
      c.fillStyle = `rgba(128, 224, 244, ${(a * 0.65).toFixed(2)})`;
      c.fillRect(bx + 1, by + 1, 1, 1);
    }
    c.restore();
  }

  // 在湖面裁切层外绘制：12帧细腻划水/冒头/潜游蓝鲸女仆本体、水花与彩蛋气泡
  _drawLakeWhaleSprite(c) {
    const lw = this.lakeWhale;
    const sheet = getLandmarkImage('whale-maid-swim');
    if (!lw || !sheet) return;

    const wx = Math.round(lw.x);
    const wy = Math.round(lw.y);
    const bob = Math.round(Math.sin(lw.phase * 4.2));

    // 12×3 精灵表：Row 0 横向左右，Row 1 右下/左下 3/4 前侧向，Row 2 右上/左上 3/4 后侧向
    // 每行 Col 0~7 连续8帧细腻划水与波浪摆尾，Col 8 正面冒头，Col 9 开心眨眼，Col 10~11 潜游动态摆尾
    const hasDiagRows = sheet.naturalHeight >= 192;
    const isDownDiag = lw.dir === 'down-right' || lw.dir === 'down-left';
    const isUpDiag = lw.dir === 'up-right' || lw.dir === 'up-left';
    const facingLeft = lw.dir === 'left' || lw.dir === 'down-left' || lw.dir === 'up-left';

    let row = 0;
    let col = 0;
    let flipX = 1;
    let sinkPx = 0;
    let tiltRad = 0;

    if (lw.state === 'submerged') {
      col = (Math.sin(lw.strokePhase) > 0.15) ? 11 : 10;
      flipX = facingLeft ? -1 : 1;
      sinkPx = Math.round(Math.sin(lw.strokePhase) * 1.1);
    } else if (lw.state === 'swim') {
      const norm = (((lw.strokePhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
      row = hasDiagRows ? (isDownDiag ? 1 : isUpDiag ? 2 : 0) : 0;
      col = Math.min(7, Math.floor(norm * 8));
      flipX = facingLeft ? -1 : 1;
      sinkPx = Math.round(Math.sin(lw.strokePhase) * 1.1);
      tiltRad = Math.sin(lw.strokePhase - 0.3) * 0.026 * flipX;
    } else if (lw.state === 'emerge') {
      col = 8;
      sinkPx = Math.round((1 - lw.rise) * 26);
    } else if (lw.state === 'peek') {
      const blinkBeat = lw.phase % 2.4;
      col = (blinkBeat > 1.75 && blinkBeat < 2.2) ? 9 : 8;
      sinkPx = bob;
    } else if (lw.state === 'dive') {
      col = lw.rise > 0.38 && lw.diveFromPeek ? 8 : 11;
      flipX = col === 11 && facingLeft ? -1 : 1;
      sinkPx = col === 8 ? Math.round((1 - lw.rise) * 24) : Math.round((1 - lw.rise) * 10);
    }

    c.save();
    c.beginPath();
    c.rect(wx - 36, wy - 64, 72, 66);
    c.clip();

    const prevSmooth = c.imageSmoothingEnabled;
    c.imageSmoothingEnabled = false;
    c.save();
    c.translate(wx, wy + sinkPx);
    if (tiltRad !== 0) c.rotate(tiltRad);
    if (flipX < 0) c.scale(-1, 1);
    c.drawImage(sheet, col * 64, row * 64, 64, 64, -32, -51, 64, 64);
    c.restore();
    c.imageSmoothingEnabled = prevSmooth;
    c.restore();

    if (this.hoveredLakeWhale) {
      const tw = Math.floor(this.elapsed * 6) % 2;
      c.fillStyle = tw === 0 ? '#fff3bf' : '#e1ffff';
      c.fillRect(wx - 18, wy - 32 + tw, 2, 2);
      c.fillRect(wx + 16, wy - 28 - tw, 2, 2);
    }

    for (const sp of lw.splashes) {
      c.fillStyle = sp.color;
      c.globalAlpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
      const sx = Math.round(sp.x), sy = Math.round(sp.y);
      c.fillRect(sx, sy, sp.size, 2);
      if (sp.size === 3) {
        c.fillRect(sx + (sp.vx < 0 ? 0 : 1), sy-1, 2, 1);
        c.fillRect(sx - Math.sign(sp.vx)*2, sy+3, 1, 1);
      }
    }
    c.globalAlpha = 1;

    if (lw.bubble && (lw.state === 'peek' || lw.state === 'emerge')) {
      c.save();
      c.font = 'bold 9px ui-monospace, "PingFang SC", "Microsoft YaHei", monospace';
      const tw = c.measureText(lw.bubble).width;
      const bw = Math.ceil(tw) + 12;
      const bh = 15;
      const bx = Math.round(wx - bw / 2);
      const by = Math.round(wy - 54 + bob);
      c.fillStyle = '#2b1e24';
      c.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      c.fillStyle = '#f0fbff';
      c.fillRect(bx, by, bw, bh);
      c.fillStyle = '#bfefff';
      c.fillRect(bx, by + bh - 2, bw, 2);
      c.fillStyle = '#2b1e24';
      c.fillRect(wx - 2, by + bh + 1, 5, 2);
      c.fillStyle = '#f0fbff';
      c.fillRect(wx - 1, by + bh, 3, 2);
      c.fillStyle = '#243447';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(lw.bubble, wx, by + bh / 2);
      c.restore();
    }
  }

  _handlePointerMove(e) {
    if (this.paused || this.modalOpen) return;
    const { x, y } = this.screenToWorld(e.clientX, e.clientY);
    const hit = this._hitTestHotspot(x, y);
    const hitArrow = hit ? null : this._hitTestArrow(x, y);
    const hitWhale = (!hit && !hitArrow) ? this._hitTestLakeWhale(x, y) : false;
    this.hoveredArrow = hitArrow;
    this.hoveredLakeWhale = hitWhale;
    if (hit?.id !== this.hoveredHotspot?.id) {
      this.hoveredHotspot = hit;
      this.onHoverHotspot(hit);
    }
    // 悬停在功能贴图、起点箭头、思源湖小鲸鱼彩蛋或可行走地面时为手型，悬停在树冠/建筑/不可达区时为禁止光标
    if (hit || hitArrow || hitWhale) {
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

    // 2b. 点击思源湖里的蓝鲸少女小彩蛋 -> 立刻欢乐冒出水面并弹出彩蛋气泡！
    if (this._hitTestLakeWhale(x, y)) {
      this._pokeLakeWhale();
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
    if (dist < TILE_SIZE * 0.65 || this.nearbyHotspot?.id === h.id) {
      // 已在建筑交互范围或停靠点内，直接面向建筑执行到达互动再弹窗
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

  // 四角点 + 像素级底座碰撞检测：既允许贴近地标互动，又保证与建筑/树林/路牌/NPC 100% 不穿模
  _canStandAt(x, y) {
    const r = PLAYER_RADIUS;
    const minX = x - r;
    const maxX = x + r;
    const minY = y - r * 0.65;
    const maxY = y + r * 0.55;
    const pts = [
      [minX, minY],
      [maxX, minY],
      [minX, maxY],
      [maxX, maxY]
    ];
    for (const [px, py] of pts) {
      const t = pixelToTile(px, py);
      if (!isWalkable(this.grid, t.col, t.row)) return false;
    }
    for (const box of this.solidRects) {
      if (maxX > box.x0 && minX < box.x1 && maxY > box.y0 && minY < box.y1) {
        return false;
      }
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
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return;
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180（0=右, 90=下, -90=上）
    if (deg >= -22.5 && deg < 22.5) this.player.dir = 'right';
    else if (deg >= 22.5 && deg < 67.5) this.player.dir = 'down-right';
    else if (deg >= 67.5 && deg < 112.5) this.player.dir = 'down';
    else if (deg >= 112.5 && deg < 157.5) this.player.dir = 'down-left';
    else if (deg >= 157.5 || deg < -157.5) this.player.dir = 'left';
    else if (deg >= -157.5 && deg < -112.5) this.player.dir = 'up-left';
    else if (deg >= -112.5 && deg < -67.5) this.player.dir = 'up';
    else this.player.dir = 'up-right';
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
        // 分轴碰撞滑动，绝不穿模；步频严格按真实地面位移推进
        const prevX = p.x;
        const prevY = p.y;
        if (this._canStandAt(p.x + vx, p.y)) p.x += vx;
        if (this._canStandAt(p.x, p.y + vy)) p.y += vy;
        const movedDist = Math.hypot(p.x - prevX, p.y - prevY);
        this._faceDelta(mx, my);
        if (movedDist > 0.05) {
          p.state = isFast ? 'run' : 'walk';
          this._onPlayerStepping(movedDist, isFast);
        } else {
          p.state = 'idle';
          p.walkCycle = 0;
          p.frame = 0;
        }
      } else if (this.path.length > 0 && this.pathIndex < this.path.length) {
        const wp = this.path[this.pathIndex];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        const step = speed * dt;
        const prevX = p.x;
        const prevY = p.y;

        if (dist <= step) {
          p.x = wp.x;
          p.y = wp.y;
          const movedDist = Math.hypot(p.x - prevX, p.y - prevY);
          if (movedDist > 0.05) {
            this._faceDelta(dx, dy);
            this._onPlayerStepping(movedDist, isFast);
          }
          this.pathIndex++;
          if (this.pathIndex >= this.path.length) {
            this.path = [];
            this.pathIndex = 0;
            p.walkCycle = 0;
            p.frame = 0;
            if (this.targetHotspot) {
              this._beginInteract(this.targetHotspot);
            } else {
              this.tempSprint = false;
              p.state = 'idle';
            }
          } else {
            p.state = isFast ? 'run' : 'walk';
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
              p.walkCycle = 0;
              p.frame = 0;
              p.state = 'idle';
              return;
            }
          }
          const movedDist = Math.hypot(p.x - prevX, p.y - prevY);
          this._faceDelta(dx, dy);
          p.state = movedDist > 0.05 ? (isFast ? 'run' : 'walk') : 'idle';
          if (movedDist > 0.05) this._onPlayerStepping(movedDist, isFast);
        }
      } else {
        p.state = 'idle';
        p.walkCycle = 0;
        p.frame = 0;
        p.idleSeconds += dt;
      }
    }

    // 4. 检测角色是否进入任意功能建筑交互范围（跑动/行走/静止均实时触发进入提示，带防抖滞回）
    const prevNearby = this.nearbyHotspot;
    const ENTER_RADIUS = 54;
    const EXIT_RADIUS = 64;
    let bestHotspot = null;
    let bestDist = Infinity;
    for (const h of this.hotspots) {
      const d = this._hotspotProximityDist(p.x, p.y, h);
      const limit = prevNearby?.id === h.id ? EXIT_RADIUS : ENTER_RADIUS;
      if (d <= limit && d < bestDist) {
        bestDist = d;
        bestHotspot = h;
      }
    }
    this.nearbyHotspot = bestHotspot;

    // 5. 校园小宠物平滑尾随（支持 8 方向自然错位尾随）
    const faceR = p.dir === 'right' || p.dir === 'down-right' || p.dir === 'up-right';
    const faceL = p.dir === 'left' || p.dir === 'down-left' || p.dir === 'up-left';
    const faceD = p.dir === 'down' || p.dir === 'down-right' || p.dir === 'down-left';
    const petTargetX = p.x - (faceR ? 30 : faceL ? -30 : 26);
    const petTargetY = p.y + (faceD ? -18 : 14);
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
    } else if (Math.hypot(p.x - 20.5 * TILE_SIZE, p.y - 19 * TILE_SIZE) < 120 && Math.random() < dt * 0.4) {
      const petMeta = PET_SKINS.find(item => item.id === this.petSkin);
      const lines = petMeta?.lines || ['喵~ 思源致远!', '点击北侧漩涡进副本!', '双击加速冲刺!'];
      this.pet.bubble = lines[Math.floor(Math.random() * lines.length)];
      this.pet.bubbleTimer = 2.6;
    }

    // 以角色脚下为分界，各花茎向外倒伏；离开后独立回弹。
    for (const {x, y, stems} of this.meadows) {
      const depth = (p.y - y + 3) / 17;
      for (const stem of stems) {
        const side = x + stem.offset - p.x;
        const contact = Math.max(0, 1 - depth**2 - (side/26)**2);
        const direction = Math.tanh((side || 2) / 4);
        const target = direction * 18 * contact;
        // 受力时迅速让开，卸力时以一半速度恢复。
        const returning = target * stem.bend >= 0 && Math.abs(target) < Math.abs(stem.bend);
        const step = returning || !contact ? dt * 0.5 : dt;
        stem.velocity += (target - stem.bend) * 660 * step;
        stem.velocity *= Math.exp(-24 * step);
        stem.bend += stem.velocity * step;
      }
    }

    // 6. 视野镜头平滑居中跟随主角
    const targetCamX = p.x - this.viewW / 2;
    const targetCamY = p.y - this.viewH / 2;
    const lerp = 1 - Math.exp(-8.5 * dt);
    this.camX += (targetCamX - this.camX) * lerp;
    this.camY += (targetCamY - this.camY) * lerp;
    this._clampCamera();

    // 7. 粒子、残影、银杏落叶、思源湖蓝鲸彩蛋与点击波纹更新
    this._updateLakeWhale(dt);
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

  _onPlayerStepping(movedDist, isFast) {
    const p = this.player;
    p.idleSeconds = 0;
    if (movedDist <= 0.01) return;
    const prevPhase = p.frame;
    const cyclePx = isFast ? RUN_CYCLE_PX : WALK_CYCLE_PX;
    p.walkCycle += (movedDist / cyclePx) * 8;
    const nextPhase = Math.floor(p.walkCycle) % 8;
    p.frame = nextPhase;

    // 严格在真实落脚着地帧（phase 1 左脚 / phase 5 右脚）触发脚步声、地面扬尘与残影，彻底消除滑行感
    const crossedPlant =
      (prevPhase !== nextPhase) &&
      (nextPhase === 1 || nextPhase === 5 || (prevPhase === 0 && nextPhase === 2) || (prevPhase === 4 && nextPhase === 6));
    if (crossedPlant) {
      this.sfx?.playStep();
      const faceR = p.dir === 'right' || p.dir === 'down-right' || p.dir === 'up-right';
      const faceL = p.dir === 'left' || p.dir === 'down-left' || p.dir === 'up-left';
      const dustOffsetX = faceR ? -6 : faceL ? 6 : (nextPhase === 1 ? -4 : 4);
      const dustCount = isFast ? 2 : 1;
      for (let i = 0; i < dustCount; i++) {
        this.particles.push({
          x: p.x + dustOffsetX + (Math.random() - 0.5) * 4,
          y: p.y + 1,
          vx: faceR ? -18 : faceL ? 18 : (Math.random() - 0.5) * 14,
          vy: -10 - Math.random() * 10,
          life: isFast ? 0.3 : 0.24,
          maxLife: isFast ? 0.3 : 0.24,
          color: '#efe5ce',
          size: isFast ? 4 : 3
        });
      }
      if (isFast) {
        this.afterimages.push({ x: p.x, y: p.y, dir: p.dir, frame: p.frame, life: 0.16, maxLife: 0.16 });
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

    // 2. 交大起点广场石纹徽记（地面层，不挡路、不穿模）
    this._drawSiyuanPlazaEmblem(c);

    // 2a. 地面风景层：草坪印画与思源湖铺在地面层，永远位于树木/NPC/角色脚下
    for (const lm of CAMPUS_LANDMARKS) {
      if (!lm.ground) continue;
      if (lm.procedural === 'loveSjtu') {
        drawLoveSjtuLawn(c, lm.x, lm.y);
        continue;
      }
      const img = getLandmarkImage(lm.id);
      if (!img) continue;
      if (lm.eastExtension) {
        // 只延展三帆右侧的水面，保持帆船与西岸的大小和位置。
        beginLake(c);
        const cut = 181;
        const left = Math.round(cut * (lm.w - lm.eastExtension) / img.naturalWidth);
        c.drawImage(img, 0, 0, cut, img.naturalHeight, lm.x, lm.y, left, lm.h);
        c.drawImage(img, cut, 0, img.naturalWidth - cut, img.naturalHeight,
          lm.x + left, lm.y, lm.w - left, lm.h);
        drawLakeRipples(c, lm, this.elapsed);
        this._drawLakeWhaleWaterLayer(c);
        c.restore();
        drawBankFringe(c);
        const sails = getSails(img, lm, left);
        const behind = this.lakeWhale.y < sails.baseline;
        if (!behind) sails.draw(c);
        this._drawLakeWhaleSprite(c);
        if (behind) sails.draw(c);
      } else {
        c.drawImage(img, lm.x, lm.y, lm.w, lm.h);
      }
    }

    // 2b. 角色跑动至建筑物交互范围时的地面脉冲高亮光环
    this._drawNearbyHotspotAura(c);

    // 3. A* 路径虚线足迹指引 & 点击定位光环
    this._drawPathOverlay(c);

    // 4. 收集所有世界物体并按脚底 Y 坐标严格排序（保证 0 穿模立体层次！）
    const drawList = [];
    for (const patch of this.meadows) {
      const { x, y, stems } = patch;
      const phase = this.elapsed * 1.65 - x * 0.014 + y * 0.006;
      const wind = 1.35 * Math.sin(phase) + 0.5 * Math.sin(phase * 1.7);
      drawList.push({ y, draw: () => {
        for (const {sprite, bend} of stems) {
          const lean = reducedMotion?.matches ? 0 : Math.max(-18, Math.min(18, wind + bend));
          const height = Math.sqrt(1 - (lean / 32)**2);
          c.save();
          c.translate(x, y);
          c.transform(1, 0, -lean / 32, height, 0, 0);
          c.drawImage(sprite, -28, -34);
          c.restore();
        }
      }});
    }

    // 树木
    for (const t of this.trees) {
      drawList.push({
        y: t.y,
        draw: () => drawTree(c, t.x, t.y, t.kind, t.seed)
      });
    }

    // 放大版交大红砖庙门与营地帐篷
    const gatePos = tileToPixel(this.siyuanGate.tileX, this.siyuanGate.tileY);
    drawList.push({ y: gatePos.y + 8, draw: () => drawSiyuanGate(c, gatePos.x, gatePos.y + 8, 248) });

    const tentPos = tileToPixel(this.campTent.tileX, this.campTent.tileY);
    drawList.push({ y: tentPos.y + 4, draw: () => drawCampTent(c, tentPos.x, tentPos.y + 4) });

    // 路边三座像素木板立牌路标（按脚底 Y 轴深度排序，立在道路边草地，点击沿土路前往）
    for (const sign of START_NAV_ARROWS) {
      const hovered = this.hoveredArrow?.id === sign.id;
      drawList.push({
        y: sign.y,
        draw: () => drawRoadSignpost(c, sign.x, sign.y, {
          dir: sign.dir, inWater: sign.inWater,
          label: sign.label,
          sublabel: sign.sublabel,
          color: sign.color,
          time: this.elapsed,
          hovered
        })
      });
    }

    // 13 个交互功能地标
    for (const h of this.hotspots) {
      const isNear = this.nearbyHotspot?.id === h.id && this.player.state !== 'interact';
      const hovered = this.hoveredHotspot?.id === h.id || this.targetHotspot?.id === h.id || isNear;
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

    // 交大校园风景地标（按脚底 Y 排序融入营地）
    for (const lm of CAMPUS_LANDMARKS) {
      if (lm.ground) continue;
      const img = getLandmarkImage(lm.id);
      if (!img) continue;
      drawList.push({
        y: lm.y + lm.h,
        draw: () => {
          if (lm.shadow) {
            c.save();
            c.fillStyle = 'rgba(36, 53, 32, 0.18)';
            c.beginPath();
            c.ellipse(lm.x + lm.w / 2, lm.y + lm.h - 3, lm.w * 0.34, 6, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
          }
          c.drawImage(img, lm.x, lm.y, lm.w, lm.h);
        }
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

    // 6. 最顶层清晰像素地标铭牌（绝不被树冠或建筑遮挡，同时记录点击命中框使点击文字框亦可进入界面）
    for (const h of this.hotspots) {
      const isNear = this.nearbyHotspot?.id === h.id && this.player.state !== 'interact';
      const hovered = this.hoveredHotspot?.id === h.id || this.targetHotspot?.id === h.id || isNear;
      const bobY = isNear ? Math.round(Math.sin(this.elapsed * 6) * 2) : 0;
      const rect = drawSignLabel(c, h.x, h.y + h.labelOffsetY + bobY, h.label, hovered ? h.sublabel : '', {
        hovered,
        accent: h.color,
        prompt: isNear ? '[E / 点击] 进入' : ''
      });
      // 消除上下微浮动造成的边缘抖动，使悬停与点击贴图上方文字框更跟手
      h._labelRect = {
        x0: rect.x0,
        y0: rect.y0 - Math.abs(bobY),
        x1: rect.x1,
        y1: rect.y1 + Math.abs(bobY)
      };
    }

    // 思源广场起点文字提示（悬于放大版红砖庙门琉璃顶饰正上方，清晰大气不遮挡）
    drawSignLabel(c, gatePos.x, gatePos.y - 152, '上交online·竞赛篇·起点', '思源门广场', {
      hovered: false,
      accent: '#a71930'
    });

    c.restore();
  }

  _drawNearbyHotspotAura(c) {
    const h = this.nearbyHotspot;
    if (!h || this.player.state === 'interact') return;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5.2);
    const rx = (h.solidBox ? (h.solidBox.dx1 - h.solidBox.dx0) * 0.5 : 26) + 22 + pulse * 5;
    const ry = 22 + pulse * 3;
    const cx = h.x;
    const cy = h.y + 4;
    c.save();
    c.fillStyle = h.color || '#ffd43b';
    c.globalAlpha = 0.12 + pulse * 0.08;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.fill();

    c.globalAlpha = 0.55 + pulse * 0.3;
    c.strokeStyle = h.color || '#ffd43b';
    c.lineWidth = 2.5;
    c.setLineDash([6, 5]);
    c.lineDashOffset = -this.elapsed * 22;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.stroke();

    c.setLineDash([]);
    c.globalAlpha = 0.45 + pulse * 0.25;
    c.strokeStyle = '#fff3bf';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(cx, cy, rx - 5, ry - 3, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  _drawSiyuanPlazaEmblem(c) {
    const center = tileToPixel(20, 15);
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
