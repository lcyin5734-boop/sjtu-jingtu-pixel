// 精细 16-bit 像素风入场动画（480×270 高细度画布 + 完全固定的远景交通大学红砖庙门 + 严丝合缝 0 穿模顶砖与入管物理轨迹）
import { drawHero, drawSiyuanGate, drawTree } from './pixelArt.js?v=20261212e';

const WIDTH = 480;
const HEIGHT = 270;
const FLOOR = 216;
const BLOCK_SIZE = 26;
const BLOCK_Y = 104;
const BLOCK_BOTTOM = BLOCK_Y + BLOCK_SIZE; // 130（问号砖最底边碰撞面）
const HERO_SCALE = 0.82; // 51px 原精灵在 480×270 精细画布上呈 ~42px，与砖块/校门/水管比例严丝合缝
const HERO_HEAD_H = Math.ceil(52 * HERO_SCALE); // 43px（含帽饰/虎耳的严格头顶包络高度）
const JUMP_HEIGHT = FLOOR - BLOCK_BOTTOM - HERO_HEAD_H; // 43px：起跳最高点头顶精准贴合砖底，0 穿模
const PIPE_X = 414;
const PIPE_TOP = 166; // 水管高 50px > 角色高 43px，确保完全沉入管口下方
const HOP_START = 1.54;
const LAND = 1.94;
const PIPE_ENTER_START = 2.04;
const PIPE_ENTER_END = 2.56;
const IRIS_START = 2.64;
const END = 3.0;
const DARK = '#10182b';

const BLOCKS = [
  { x: 128, hit: 0.44, label: '49 项竞赛' },
  { x: 224, hit: 0.88, label: '31 门课程' },
  { x: 320, hit: 1.32, label: '34 条交大战绩' }
];

const HERO_START_X = 32;
const HERO_RUN_VX = (BLOCKS[0].x - HERO_START_X) / BLOCKS[0].hit; // 218.18 px/s，在 0.44/0.88/1.32s 精准居中于三块砖正下方

const GINKGO_LEAVES = Array.from({ length: 12 }, (_, i) => ({
  x: (i * 47 + 19) % WIDTH,
  y: 22 + (i * 29) % 140,
  vx: 9 + (i % 3) * 4,
  vy: 11 + (i % 4) * 3,
  phase: i * 0.9
}));

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, fraction) => a + (b - a) * fraction;

function rect(c, x, y, width, height, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

function print(c, value, x, y, size, color) {
  c.font = `bold ${size}px ui-monospace, "PingFang SC", "Microsoft YaHei", monospace`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(value, Math.round(x), Math.round(y));
}

function drawDetailedCloud(c, x, y, size = 1) {
  const s = size;
  // 层次蓬松像素云朵（浅天蓝底影 + 奶白主体 + 纯白日照高光）
  rect(c, x + 6 * s, y + 12 * s, 54 * s, 6 * s, '#a8defc');
  rect(c, x + 2 * s, y + 8 * s, 62 * s, 6 * s, '#e8f7ff');
  rect(c, x + 8 * s, y + 3 * s, 48 * s, 8 * s, '#fffcf4');
  rect(c, x + 16 * s, y - 2 * s, 26 * s, 7 * s, '#ffffff');
  rect(c, x + 36 * s, y + 1 * s, 16 * s, 6 * s, '#ffffff');
  rect(c, x + 18 * s, y - 1 * s, 14 * s, 2 * s, '#ffffff');
}

function drawSkyAndFixedCampus(c, time, camera, left, right, top, bottom) {
  // 1. 多层像素晨空渐变（天蓝 -> 晴朗浅蓝 -> 暖晴地平线）
  const skyBands = [
    [top - 2, 56, '#4baef7'],
    [top + 54, 52, '#62c0fb'],
    [top + 106, 48, '#82d3fd'],
    [top + 154, 44, '#aae4fe'],
    [top + 198, Math.max(40, FLOOR - top - 196), '#d4f3ff']
  ];
  for (const [by, bh, col] of skyBands) {
    rect(c, left - 2, by, right - left + 4, bh + 1, col);
  }

  // 右上角温暖柔光像素太阳
  rect(c, WIDTH - 64, 18, 22, 22, 'rgba(255, 246, 198, 0.35)');
  rect(c, WIDTH - 60, 22, 14, 14, '#fff4b8');
  rect(c, WIDTH - 58, 24, 10, 10, '#fffbe0');

  // 2. 轻柔漂浮的精细像素云朵
  const cloudDrift = Math.round(time * 9);
  for (let i = 0; i < 5; i++) {
    const span = WIDTH + 120;
    const cx = ((i * 118 + 20 - cloudDrift) % span + span) % span - 60;
    const cy = 22 + (i % 3) * 16;
    drawDetailedCloud(c, cx, cy, i % 2 === 0 ? 1 : 0.78);
  }

  // 3. 远景连绵柔和像素山丘剪影（固定不动）
  for (let i = -1; i < 6; i++) {
    const hx = i * 96;
    rect(c, hx, FLOOR - 34, 88, 34, '#8ac79a');
    rect(c, hx + 12, FLOOR - 44, 64, 12, '#9ad3a6');
    rect(c, hx + 26, FLOOR - 50, 36, 8, '#a7dcaF');
  }

  // 4. 远景校园银杏松林 + 完全固定的交通大学红砖绿瓦庙门（不随镜头平移，也不随顶砖震动晃动！）
  c.save();
  c.globalAlpha = 0.62;
  drawTree(c, 84, FLOOR - 4, 'ginkgo', 1);
  drawTree(c, 366, FLOOR - 4, 'ginkgo', 3);
  drawTree(c, 42, FLOOR - 2, 'pine', 2);
  c.restore();

  c.save();
  c.translate(226, FLOOR - 12);
  c.scale(0.84, 0.84);
  c.globalAlpha = 0.78;
  drawSiyuanGate(c, 0, 0);
  c.restore();

  // 5. 空中悠悠飘落的交大金黄银杏叶
  for (const lf of GINKGO_LEAVES) {
    const lx = ((lf.x + time * lf.vx + Math.sin(time * 2.2 + lf.phase) * 8) % WIDTH + WIDTH) % WIDTH;
    const ly = ((lf.y + time * lf.vy) % (FLOOR - 14) + (FLOOR - 14)) % (FLOOR - 14);
    rect(c, lx, ly, 3, 2, '#f8d24c');
    rect(c, lx + 1, ly + 1, 2, 1, '#d79624');
  }
}

function drawForegroundTerrain(c, camera, left, right, bottom) {
  // 中景精细灌木丛 + 小野花（轻微视差滚动）
  for (let x = Math.floor((left + camera * 0.5 - 80) / 92) * 92; x < right + camera * 0.5 + 40; x += 92) {
    const px = x - Math.round(camera * 0.5);
    rect(c, px, FLOOR - 12, 58, 12, '#2d7b4b');
    rect(c, px + 5, FLOOR - 18, 46, 10, '#419c5c');
    rect(c, px + 14, FLOOR - 23, 28, 8, '#5cbd6b');
    rect(c, px + 18, FLOOR - 21, 12, 3, '#8ee07a');
    // 灌木小花点缀
    rect(c, px + 12, FLOOR - 11, 2, 2, '#fff5b8');
    rect(c, px + 36, FLOOR - 14, 2, 2, '#ffd0dc');
  }

  // 冒险风暖沙泥土路面（与营地主地图统一：顶层翠绿草皮 + 分层夯实泥土 + 嵌石砾与草根阴影）
  rect(c, left - 2, FLOOR, right - left + 4, Math.max(bottom - FLOOR + 4, HEIGHT - FLOOR + 4), '#8a5a32');
  rect(c, left - 2, FLOOR + 5, right - left + 4, 14, '#c89555');
  rect(c, left - 2, FLOOR + 19, right - left + 4, 18, '#b47f42');
  rect(c, left - 2, FLOOR + 37, right - left + 4, Math.max(24, bottom - FLOOR - 35), '#966534');
  // 泥土纹理、暖沙斑块与嵌石卵石（随镜头柔和视差滚动）
  const dirtStart = Math.floor((left + camera) / 28) * 28 - 28;
  for (let x = dirtStart, idx = 0; x < right + camera + 28; x += 28, idx++) {
    const dx = x - camera;
    rect(c, dx + 3, FLOOR + 8 + (idx % 3) * 3, 10, 3, '#dfb272');
    rect(c, dx + 15, FLOOR + 12 + ((idx + 1) % 2) * 3, 7, 2, '#a7743a');
    rect(c, dx + 7, FLOOR + 22 + (idx % 3) * 4, 8, 3, '#ca9758');
    rect(c, dx + 18, FLOOR + 28 + (idx % 2) * 5, 5, 3, '#7c5029');
    // 像素小卵石（带高光与暗边）
    rect(c, dx + 10, FLOOR + 15 + (idx % 2) * 6, 4, 3, '#6e5846');
    rect(c, dx + 11, FLOOR + 15 + (idx % 2) * 6, 2, 1, '#d2c2aa');
  }
  // 地面最顶层葱郁青草皮与细锯齿草叶
  rect(c, left - 2, FLOOR - 1, right - left + 4, 6, '#335f34');
  rect(c, left - 2, FLOOR, right - left + 4, 4, '#59a64d');
  rect(c, left - 2, FLOOR, right - left + 4, 2, '#91d864');
  const grassStart = Math.floor((left + camera) / 14) * 14 - 14;
  for (let x = grassStart; x < right + camera + 14; x += 14) {
    const gx = x - camera;
    rect(c, gx + 2, FLOOR + 4, 4, 2, '#478b43');
    rect(c, gx + 8, FLOOR + 4, 3, 3, '#335f34');
  }
}

function brickRecoilOffset(age) {
  if (age < 0 || age >= 0.2) return 0;
  if (age < 0.06) {
    // 撞击瞬间快速向上猛顶 9px
    return Math.round(Math.sin((age / 0.06) * (Math.PI / 2)) * 9);
  }
  const u = (age - 0.06) / 0.14;
  return Math.round((1 - u) ** 1.65 * 9);
}

function drawQuestionBlock(c, x, age, time) {
  const recoil = brickRecoilOffset(age);
  const y = BLOCK_Y - recoil;
  const half = BLOCK_SIZE / 2;
  const hitFlash = age >= 0 && age < 0.06;
  const shimmer = Math.sin(time * 6 + x * 0.05) > 0.35;

  // 砖块投影微晕
  rect(c, x - half - 1, y - 1, BLOCK_SIZE + 2, BLOCK_SIZE + 2, hitFlash ? '#fffef0' : '#3a2219');
  // 金属质感外框
  rect(c, x - half, y, BLOCK_SIZE, BLOCK_SIZE, age < 0 ? '#7a4021' : '#593b2e');
  // 砖面主色
  rect(c, x - half + 2, y + 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4,
    hitFlash ? '#fffbe0' : (age < 0 ? (shimmer ? '#ffd35a' : '#f7ba3e') : '#a87250'));
  // 顶部与左侧像素立体高光 + 底部暗沿
  rect(c, x - half + 2, y + 2, BLOCK_SIZE - 4, 2, age < 0 ? '#fff2a8' : '#c99773');
  rect(c, x - half + 2, y + 2, 2, BLOCK_SIZE - 4, age < 0 ? '#ffe588' : '#bc8864');
  rect(c, x - half + 2, y + BLOCK_SIZE - 4, BLOCK_SIZE - 4, 2, age < 0 ? '#c97e24' : '#7a4f38');
  // 四角精致铆钉
  for (const [rx, ry] of [[-9, 4], [7, 4], [-9, 20], [7, 20]]) {
    rect(c, x + rx, y + ry, 2, 2, '#5a2d18');
  }

  // 立体带阴影像素问号（未撞击时显示）
  if (age < 0) {
    const drawQ = (ox, oy, col) => {
      rect(c, x - 4 + ox, y + 6 + oy, 8, 2, col);
      rect(c, x - 6 + ox, y + 8 + oy, 2, 3, col);
      rect(c, x + 4 + ox, y + 8 + oy, 2, 4, col);
      rect(c, x + 0 + ox, y + 12 + oy, 4, 2, col);
      rect(c, x - 1 + ox, y + 14 + oy, 3, 2, col);
      rect(c, x - 1 + ox, y + 18 + oy, 3, 3, col);
    };
    drawQ(1, 1, '#8c4418');
    drawQ(0, 0, '#fff9db');
  }

  // 顶砖碰撞冲击星芒火花（严格绽放于砖底面 BLOCK_BOTTOM）
  if (age >= 0 && age < 0.2) {
    const p = age / 0.2;
    const spread = Math.round(5 + p * 16);
    const drop = Math.round(p * p * 10);
    c.save();
    c.globalAlpha = clamp(1 - p);
    if (age < 0.07) {
      rect(c, x - 10, BLOCK_BOTTOM - 1, 20, 3, '#fffef0');
    }
    rect(c, x - spread, BLOCK_BOTTOM + drop - 1, 3, 3, '#ffe066');
    rect(c, x + spread - 2, BLOCK_BOTTOM + drop - 1, 3, 3, '#ffe066');
    rect(c, x - Math.round(spread * 0.55), BLOCK_BOTTOM + drop + 4, 2, 2, '#ffffff');
    rect(c, x + Math.round(spread * 0.55), BLOCK_BOTTOM + drop + 4, 2, 2, '#ffffff');
    c.restore();
  }
}

function drawReward(c, x, age, label) {
  if (age < 0 || age >= 0.72) return;
  const rise = Math.round(24 * (1 - (1 - clamp(age / 0.34)) ** 2));
  const y = BLOCK_Y - 14 - rise;
  const coin = Math.max(2, Math.round(Math.abs(Math.cos(age * 24)) * 6));
  c.save();
  c.globalAlpha = clamp((0.72 - age) / 0.16);
  // 旋转像素金币
  rect(c, x - coin - 1, y - 8, 2 * coin + 2, 15, '#7c4314');
  rect(c, x - coin, y - 7, 2 * coin, 13, '#ffcb47');
  rect(c, x - coin + 1, y - 6, Math.max(1, coin - 1), 9, '#fff29c');
  // 精致横幅胶囊
  c.font = 'bold 10px ui-monospace, "PingFang SC", "Microsoft YaHei", monospace';
  const half = Math.ceil(c.measureText(label).width / 2) + 8;
  rect(c, x - half - 1, y - 28, half * 2 + 2, 17, '#ffd768');
  rect(c, x - half, y - 27, half * 2, 15, DARK);
  rect(c, x - half + 1, y - 26, half * 2 - 2, 1, '#3c5377');
  print(c, label, x, y - 19, 10, '#fff2b2');
  c.restore();
}

// 独立站立于水管右侧石台上的交大锦旗（与水管严格分离 0 重叠）
function drawFlagpole(c, x, time) {
  // 雕刻石座
  rect(c, x - 6, FLOOR - 6, 14, 6, '#394658');
  rect(c, x - 5, FLOOR - 5, 12, 4, '#92a3b8');
  rect(c, x - 5, FLOOR - 5, 12, 1, '#d4e0ee');
  // 旗杆与金顶球
  rect(c, x, FLOOR - 94, 3, 88, '#463844');
  rect(c, x + 1, FLOOR - 94, 1, 88, '#8a7b8c');
  rect(c, x - 2, FLOOR - 99, 7, 6, '#875018');
  rect(c, x - 1, FLOOR - 98, 5, 4, '#ffe078');
  rect(c, x, FLOOR - 98, 2, 2, '#fffbe0');
  // 微风轻摆的绯红金边营地锦旗
  const wave = Math.round(Math.sin(time * 6.5) * 1.4);
  rect(c, x + 3, FLOOR - 92, 44, 28, '#4f1625');
  rect(c, x + 3, FLOOR - 91, 42, 26, '#a7223e');
  rect(c, x + 3, FLOOR - 91, 42, 2, '#f5c75d');
  rect(c, x + 3, FLOOR - 67, 42, 2, '#f5c75d');
  rect(c, x + 43, FLOOR - 90 + wave, 4, 24, '#8d1933');
  print(c, 'CONTEST', x + 24, FLOOR - 83, 8, '#fff8e6');
  print(c, 'ATLAS', x + 24, FLOOR - 73, 8, '#ffe28a');
}

// 精细绿色传送水管后沿与宽阔深邃管腔（内径 38px > 角色最大宽 34px，绝不刮边穿模）
function drawPipeBack(c, x) {
  rect(c, x - 27, PIPE_TOP - 4, 54, 7, '#113a2d');
  rect(c, x - 26, PIPE_TOP - 3, 52, 5, '#3ea852');
  rect(c, x - 24, PIPE_TOP - 2, 48, 2, '#8de472');
  // 宽阔深邃暗腔，容纳角色完整沉入
  rect(c, x - 20, PIPE_TOP - 1, 40, 6, '#0a2320');
}

// 水管前沿高光唇边与带青苔卵石的立体管身（严格遮挡已入管角色部位）
function drawPipeFront(c, x) {
  const bodyH = FLOOR - PIPE_TOP - 7;
  // 管身外框与立体圆柱明暗带
  rect(c, x - 23, PIPE_TOP + 8, 46, bodyH, '#113a2d');
  rect(c, x - 21, PIPE_TOP + 8, 42, bodyH, '#2c964c');
  rect(c, x - 18, PIPE_TOP + 8, 9, bodyH, '#78db66');
  rect(c, x - 15, PIPE_TOP + 8, 3, bodyH, '#bdf79c');
  rect(c, x + 8, PIPE_TOP + 8, 13, bodyH, '#1d693b');
  rect(c, x + 16, PIPE_TOP + 8, 5, bodyH, '#154e2e');
  // 管口正下方投影暗线
  rect(c, x - 21, PIPE_TOP + 8, 42, 3, '#175432');

  // 管口前沿厚唇
  rect(c, x - 27, PIPE_TOP + 1, 54, 10, '#113a2d');
  rect(c, x - 25, PIPE_TOP + 2, 50, 8, '#45b857');
  rect(c, x - 22, PIPE_TOP + 3, 10, 6, '#93ea75');
  rect(c, x - 19, PIPE_TOP + 3, 3, 6, '#d4ffba');
  rect(c, x + 11, PIPE_TOP + 3, 14, 6, '#23733e');
  rect(c, x - 25, PIPE_TOP + 2, 50, 1, '#a9f28b');

  // 管脚青苔小草与卵石点缀
  rect(c, x - 26, FLOOR - 3, 7, 3, '#3c7a3b');
  rect(c, x - 24, FLOOR - 4, 4, 2, '#73bd52');
  rect(c, x + 19, FLOOR - 3, 6, 3, '#7b878e');
  rect(c, x + 20, FLOOR - 3, 3, 1, '#b8c4cc');
}

// 颗粒分段式复古 RPG 底部加载进度条
function drawProgressBar(c, time) {
  const fraction = clamp(time / PIPE_ENTER_END);
  const bx = 112;
  const by = 224;
  const bw = 256;
  const bh = 36;
  rect(c, bx - 2, by - 2, bw + 4, bh + 4, '#24344d');
  rect(c, bx, by, bw, bh, DARK);
  rect(c, bx + 1, by + 1, bw - 2, 2, '#4f709c');
  rect(c, bx + 2, by + 2, 3, 3, '#ffd768');
  rect(c, bx + bw - 5, by + 2, 3, 3, '#ffd768');
  print(c, '正在前往交大竞途营地…', WIDTH / 2, by + 11, 10, '#fff5df');

  // 20 格颗粒进度槽
  const trackX = bx + 12;
  const trackY = by + 20;
  const totalCells = 20;
  const cellW = 8;
  const cellGap = 2;
  const trackW = totalCells * cellW + (totalCells - 1) * cellGap + 4;
  rect(c, trackX, trackY, trackW, 11, '#fff2ce');
  rect(c, trackX + 1, trackY + 1, trackW - 2, 9, '#1c2b44');
  const filledCells = Math.floor(fraction * totalCells);
  for (let i = 0; i < filledCells; i++) {
    const cx = trackX + 2 + i * (cellW + cellGap);
    rect(c, cx, trackY + 2, cellW, 7, '#f7b93c');
    rect(c, cx, trackY + 2, cellW, 2, '#fff09c');
  }
  print(c, `${Math.floor(fraction * 100)}%`, trackX + trackW + 19, trackY + 6, 10, '#ffe090');
}

// 非对称碰撞起跳曲线：疾速冲顶 -> 顶砖瞬间严丝合缝贴合砖底（0 穿模）-> 干脆反弹下落
function computeBrickJump(time) {
  let offset = 0;
  let squashX = 1;
  let squashY = 1;
  let jumpDir = 0;
  for (const { hit } of BLOCKS) {
    const start = hit - 0.17;
    const dur = 0.36;
    if (time < start || time > start + dur) continue;
    const p = (time - start) / dur; // hit 时刻 p ≈ 0.472
    if (p < 0.45) {
      const u = p / 0.45;
      offset = JUMP_HEIGHT * (1 - (1 - u) ** 1.6);
      // 严控 squashY = 1.0，杜绝上升时纵向拉伸导致头顶穿入砖底！
      squashX = 0.96;
      squashY = 1.0;
      jumpDir = 1;
    } else if (p <= 0.53) {
      offset = JUMP_HEIGHT; // 头顶严格接触 BLOCK_BOTTOM，0px 穿透
      squashX = 1.07;
      squashY = 0.93;
      jumpDir = 1;
    } else {
      const v = (p - 0.53) / 0.47;
      offset = JUMP_HEIGHT * (1 - v ** 1.85);
      squashX = 1;
      squashY = 1;
      jumpDir = -1;
    }
    break;
  }
  return { offset: Math.round(offset), squashX, squashY, jumpDir };
}

export class MarioLoader {
  constructor(canvas, { onComplete, sfx, heroSkin = 'knight' } = {}) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.onComplete = onComplete;
    this.sfx = sfx;
    this.heroSkin = heroSkin || 'knight';
    this.status = 'ready';
    this.raf = null;
    this.startedAt = null;
    this.time = 0;
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
  }

  start() {
    if (this.status !== 'ready') return;
    this.status = 'running';
    window.addEventListener('resize', this.resize);
    this.resize();
    this.raf = window.requestAnimationFrame(this.tick);
  }

  skip() {
    if (this.status === 'done' || this.status === 'destroyed') return;
    this.destroy();
    this.status = 'done';
    this.onComplete?.();
  }

  destroy() {
    if (this.raf !== null) window.cancelAnimationFrame(this.raf);
    this.raf = null;
    window.removeEventListener('resize', this.resize);
    if (this.status !== 'done') this.status = 'destroyed';
  }

  resize() {
    const { canvas } = this;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = canvas.getBoundingClientRect();
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    this.paint();
  }

  tick(now) {
    this.raf = null;
    if (this.status !== 'running') return;
    this.startedAt ??= now;
    const previous = this.time;
    this.time = Math.min(END, (now - this.startedAt) / 1000);
    for (const { hit } of BLOCKS) {
      if (previous < hit - 0.17 && this.time >= hit - 0.17) this.sfx?.playJump?.();
      if (previous < hit && this.time >= hit) this.sfx?.playCoin?.();
    }
    if (previous < HOP_START && this.time >= HOP_START) this.sfx?.playJump?.();
    if (previous < PIPE_ENTER_START && this.time >= PIPE_ENTER_START) this.sfx?.playPipe?.();
    if (this.status !== 'running') return;
    this.paint();
    if (this.time >= END) this.skip();
    else this.raf = window.requestAnimationFrame(this.tick);
  }

  paint() {
    const { context: c, canvas, time } = this;
    const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
    const offsetX = Math.round((canvas.width - WIDTH * scale) / 2);
    const offsetY = Math.round((canvas.height - HEIGHT * scale) / 2);
    const left = -offsetX / scale;
    const right = (canvas.width - offsetX) / scale;
    const top = -offsetY / scale;
    const bottom = (canvas.height - offsetY) / scale;
    const camera = Math.round(clamp(time / LAND) * 24);
    const pipeX = PIPE_X - camera;

    // 顶砖瞬间仅对前景砖块/地面/角色施加 1.5px 轻微碰撞震感，背景天空与交大校门纹丝不动！
    let shakeY = 0;
    for (const { hit } of BLOCKS) {
      const age = time - hit;
      if (age >= 0 && age < 0.09) {
        shakeY = Math.round(Math.sin(age * 115) * 1.5 * (1 - age / 0.09));
        break;
      }
    }

    c.save();
    c.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    c.imageSmoothingEnabled = false;

    // 1. 远景天空、云朵、飘落银杏与完全固定的交通大学红砖庙门（0 晃动）
    drawSkyAndFixedCampus(c, time, camera, left, right, top, bottom);

    // 2. 前景层（含顶砖撞击微震）
    c.save();
    c.translate(0, shakeY);
    drawForegroundTerrain(c, camera, left, right, bottom);
    drawFlagpole(c, Math.min(pipeX + 38, WIDTH - 54), time);
    for (const block of BLOCKS) {
      drawQuestionBlock(c, block.x - camera, time - block.hit, time);
      drawReward(c, block.x - camera, time - block.hit, block.label);
    }

    let heroX = HERO_START_X + time * HERO_RUN_VX;
    let heroY = FLOOR;
    let squashX = 1;
    let squashY = 1;
    let inAir = false;
    let jumpDir = 0;

    if (time < HOP_START) {
      const jump = computeBrickJump(time);
      heroY = FLOOR - jump.offset;
      squashX = jump.squashX;
      squashY = jump.squashY;
      inAir = jump.offset > 1;
      jumpDir = jump.jumpDir;
      // 二重防穿模硬夹紧：头顶永不越过最近一块砖的实时底边
      for (const b of BLOCKS) {
        if (Math.abs(heroX - b.x) < BLOCK_SIZE * 0.72) {
          const minHeroY = BLOCK_BOTTOM - brickRecoilOffset(time - b.hit) + Math.ceil(HERO_HEAD_H * squashY);
          if (heroY < minHeroY) heroY = minHeroY;
        }
      }
    } else if (time < LAND) {
      // 高弧线跃上水管顶面（在越过管口左唇时脚底高于 PIPE_TOP 20px+，彻底 0 穿模）
      const hop = clamp((time - HOP_START) / (LAND - HOP_START));
      const hopStartX = HERO_START_X + HOP_START * HERO_RUN_VX;
      heroX = mix(hopStartX, PIPE_X, hop);
      heroY = mix(FLOOR, PIPE_TOP, hop) - Math.sin(hop * Math.PI) * 52;
      inAir = true;
      jumpDir = hop < 0.5 ? 1 : -1;
    } else if (time < PIPE_ENTER_START) {
      heroX = PIPE_X;
      heroY = PIPE_TOP;
    } else {
      // 平滑垂直沉入 56px（> 角色高 43px），确保头顶彻底没入管口以下 13px、100% 完全进管
      const sink = clamp((time - PIPE_ENTER_START) / (PIPE_ENTER_END - PIPE_ENTER_START));
      heroX = PIPE_X;
      heroY = PIPE_TOP + 56 * sink;
    }

    // 地面动态椭圆投影（起跳时稳稳留在地面缩小，增强立体高度感）
    if (time < HOP_START) {
      const shadowScale = clamp(1 - (FLOOR - heroY) / 72);
      c.fillStyle = 'rgba(24, 34, 26, 0.3)';
      c.fillRect(
        Math.round(heroX - camera - 10 * shadowScale),
        FLOOR - 1,
        Math.max(6, Math.round(20 * shadowScale)),
        3
      );
    }

    drawPipeBack(c, pipeX);

    // 入管阶段严格裁剪在管口内腔宽度与前沿线上方，角色彻底隐入管腔零穿模
    const fullyInsidePipe = time >= PIPE_ENTER_START && (heroY - HERO_HEAD_H > PIPE_TOP + 2);
    if (!fullyInsidePipe) {
      c.save();
      if (time >= LAND) {
        c.beginPath();
        c.rect(pipeX - 20, top, 40, PIPE_TOP + 2 - top);
        c.clip();
      }
      c.translate(Math.round(heroX - camera), Math.round(heroY));
      c.scale(HERO_SCALE * squashX, HERO_SCALE * squashY);
      const runFrame = inAir
        ? (jumpDir >= 0 ? 3 : 5)
        : Math.floor(((heroX - HERO_START_X) / 56) * 8);
      drawHero(c, 0, 0, {
        dir: time >= LAND ? 'down' : 'right',
        state: time < LAND ? 'run' : 'idle',
        frame: runFrame,
        time,
        skin: this.heroSkin,
        noShadow: true
      });
      c.restore();
    }

    drawPipeFront(c, pipeX);
    c.restore(); // 结束前景震动作用域

    // 3. 固定不晃动的精细颗粒进度条
    drawProgressBar(c, time);

    // 4. 圆形转场闭幕（以管口为圆心平滑收束进入营地）
    if (time >= IRIS_START) {
      const fraction = clamp((time - IRIS_START) / (END - IRIS_START));
      const eased = fraction * fraction * (3 - 2 * fraction);
      const radius = Math.hypot(
        Math.max(pipeX - left, right - pipeX),
        Math.max(PIPE_TOP - top, bottom - PIPE_TOP)
      ) * (1 - eased);
      c.fillStyle = DARK;
      c.beginPath();
      c.rect(left - 2, top - 2, right - left + 4, bottom - top + 4);
      if (radius > 0) c.arc(pipeX, PIPE_TOP, radius, 0, Math.PI * 2);
      c.fill('evenodd');
    }
    c.restore();
  }
}
