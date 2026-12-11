import { drawHero, drawSiyuanGate } from './pixelArt.js';

const WIDTH = 320;
const HEIGHT = 180;
const FLOOR = 148;
const BLOCK_Y = 74;
const BLOCK_BOTTOM = BLOCK_Y + 18; // 92（砖块最底边碰撞面）
const HERO_SCALE = 0.56; // 51px 原精灵缩放为 ~28.6px 高，与 18px 砖块及 32px 水管严丝合缝
const HERO_VISUAL_H = Math.round(51 * HERO_SCALE); // 29px
const JUMP_HEIGHT = FLOOR - HERO_VISUAL_H - BLOCK_BOTTOM; // 27px：起跳最高点头顶精准贴合砖底，0 穿模
const PIPE_X = 280;
const PIPE_TOP = 116;
const HOP_START = 1.48;
const LAND = 1.88;
const PIPE_ENTER_START = 1.98;
const PIPE_ENTER_END = 2.46;
const IRIS_START = 2.54;
const END = 2.9;
const SKY = '#6bcaff';
const DARK = '#10182b';
const BLOCKS = [
  { x: 85, hit: .42, label: '49 项竞赛' },
  { x: 145, hit: .84, label: '31 门课程' },
  { x: 205, hit: 1.26, label: '34 条交大战绩' },
];

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, fraction) => a + (b - a) * fraction;

function rect(c, x, y, width, height, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), width, height);
}

function print(c, value, x, y, size, color) {
  c.font = `bold ${size}px ui-monospace, "PingFang SC", "Microsoft YaHei", monospace`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(value, Math.round(x), Math.round(y));
}

function cloud(c, x, y) {
  rect(c, x + 4, y + 9, 40, 5, '#b9e8ff');
  rect(c, x, y + 6, 47, 5, '#fff6e8');
  rect(c, x + 8, y + 2, 30, 8, '#fff6e8');
  rect(c, x + 16, y - 2, 14, 9, '#fff6e8');
}

function skyAndFixedGate(c, time, camera, left, right, top, bottom) {
  rect(c, left - 1, top - 1, right - left + 2, bottom - top + 2, SKY);
  const cloudOffset = Math.round(time * 8 + camera * .2);
  for (let x = Math.floor((left + cloudOffset - 50) / 110) * 110; x < right + cloudOffset; x += 110) {
    cloud(c, x - cloudOffset, 30 + (Math.abs(x / 110) % 3) * 12);
  }
  // 远景交通大学校门完全固定（不随镜头平移，也不随顶砖震动晃动）
  c.save();
  c.translate(156, FLOOR - 1);
  c.scale(.58, .58);
  c.globalAlpha = .46;
  drawSiyuanGate(c, 0, 0);
  c.restore();
}

function foregroundGround(c, camera, left, right, bottom) {
  for (let x = Math.floor((left + camera * .65 - 55) / 65) * 65; x < right + camera * .65; x += 65) {
    const px = x - Math.round(camera * .65);
    rect(c, px, FLOOR - 9, 51, 9, '#318d5b');
    rect(c, px + 5, FLOOR - 15, 39, 9, '#46af67');
    rect(c, px + 16, FLOOR - 20, 20, 8, '#65cb70');
    rect(c, px + 19, FLOOR - 18, 9, 2, '#a5df77');
  }
  rect(c, left - 1, FLOOR, right - left + 2, Math.max(bottom - FLOOR + 1, HEIGHT - FLOOR), '#91412f');
  for (let y = FLOOR + 1, row = 0; y < bottom; y += 8, row++) {
    const start = Math.floor((left + camera) / 16) * 16 - 16 + (row % 2) * 8;
    for (let x = start; x < right + camera; x += 16) {
      rect(c, x - camera, y, 15, 7, '#bf6344');
      rect(c, x - camera, y, 15, 1, '#f19968');
      rect(c, x - camera + 1, y + 1, 1, 5, '#d98155');
    }
  }
  rect(c, left - 1, FLOOR - 1, right - left + 2, 2, '#f0a26c');
}

function brickRecoilOffset(age) {
  if (age < 0 || age >= .18) return 0;
  if (age < .055) {
    // 撞击瞬间快速向上猛顶 7px
    return Math.round(Math.sin((age / .055) * (Math.PI / 2)) * 7);
  }
  // 干脆弹性回落
  const u = (age - .055) / .125;
  return Math.round((1 - u) ** 1.65 * 7);
}

function questionBlock(c, x, age) {
  const recoil = brickRecoilOffset(age);
  const y = BLOCK_Y - recoil;
  const hitFlash = age >= 0 && age < .055;
  const flashing = Math.sin(age * 18) > 0;
  rect(c, x - 9, y - 1, 19, 19, hitFlash ? '#ffffff' : (flashing ? '#ffe68f' : '#ffb967'));
  rect(c, x - 8, y, 17, 17, '#7d412e');
  rect(c, x - 7, y + 1, 15, 15, hitFlash ? '#fff6cc' : (age < 0 ? '#ffc552' : '#be7953'));
  rect(c, x - 6, y + 2, 13, 2, '#fff0a9');
  for (const dx of [-5, 5]) rect(c, x + dx, y + 13, 1, 1, '#7d412e');
  if (age < 0) {
    rect(c, x - 3, y + 5, 6, 1, '#764024');
    rect(c, x + 2, y + 6, 2, 3, '#764024');
    rect(c, x - 1, y + 9, 4, 1, '#764024');
    rect(c, x - 1, y + 10, 2, 1, '#764024');
    rect(c, x - 1, y + 12, 2, 2, '#764024');
  }
  // 顶砖碰撞火花与冲击闪光（在砖底面精准绽放）
  if (age >= 0 && age < .17) {
    const p = age / .17;
    const spread = Math.round(3 + p * 11);
    const drop = Math.round(p * p * 7);
    c.save();
    c.globalAlpha = clamp(1 - p);
    if (age < .065) {
      rect(c, x - 7, BLOCK_BOTTOM - 1, 14, 2, '#fffef0');
    }
    rect(c, x - spread, BLOCK_BOTTOM + drop - 1, 2, 2, '#ffe066');
    rect(c, x + spread - 1, BLOCK_BOTTOM + drop - 1, 2, 2, '#ffe066');
    rect(c, x - Math.round(spread * .6), BLOCK_BOTTOM + drop + 2, 2, 1, '#ffffff');
    rect(c, x + Math.round(spread * .6), BLOCK_BOTTOM + drop + 2, 2, 1, '#ffffff');
    c.restore();
  }
}

function reward(c, x, age, label) {
  if (age < 0 || age >= .68) return;
  const rise = Math.round(16 * (1 - (1 - clamp(age / .32)) ** 2));
  const y = BLOCK_Y - 12 - rise;
  const coin = Math.max(1, Math.round(Math.abs(Math.cos(age * 25)) * 4));
  c.save();
  c.globalAlpha = clamp((.68 - age) / .14);
  rect(c, x - coin - 1, y - 6, 2 * coin + 2, 11, '#a96226');
  rect(c, x - coin, y - 5, 2 * coin, 9, '#ffce53');
  rect(c, x - coin, y - 4, 1, 6, '#fff4ad');
  c.font = 'bold 8px ui-monospace, "PingFang SC", "Microsoft YaHei", monospace';
  const half = Math.ceil(c.measureText(label).width / 2) + 4;
  rect(c, x - half, y - 20, half * 2, 12, DARK);
  rect(c, x - half + 1, y - 20, half * 2 - 2, 1, '#ffd768');
  print(c, label, x, y - 14, 8, '#fff0ab');
  c.restore();
}

function flag(c, x) {
  rect(c, x, FLOOR - 61, 2, 61, '#533e49');
  rect(c, x - 1, FLOOR - 64, 4, 4, '#ffe48c');
  rect(c, x + 2, FLOOR - 60, 41, 24, '#762a42');
  rect(c, x + 2, FLOOR - 59, 39, 20, '#ac3451');
  print(c, 'CONTEST', x + 21, FLOOR - 54, 7, '#fff7e6');
  print(c, 'ATLAS', x + 21, FLOOR - 45, 7, '#fff7e6');
}

// 水管后沿与管口深邃暗腔（先于角色绘制，让角色真实钻入管口内部）
function pipeBack(c, x) {
  rect(c, x - 17, PIPE_TOP - 3, 34, 5, '#174e3a');
  rect(c, x - 16, PIPE_TOP - 2, 32, 3, '#3ba84a');
  rect(c, x - 12, PIPE_TOP - 1, 24, 4, '#0d2d28');
}

// 水管前沿嘴唇与绿管身（后于裁剪角色绘制，严密遮挡已入管部分）
function pipeFront(c, x) {
  rect(c, x - 14, PIPE_TOP + 6, 28, FLOOR - PIPE_TOP - 6, '#174e3a');
  rect(c, x - 13, PIPE_TOP + 6, 26, FLOOR - PIPE_TOP - 6, '#2a9d50');
  rect(c, x - 10, PIPE_TOP + 6, 5, FLOOR - PIPE_TOP - 6, '#89df65');
  rect(c, x + 8, PIPE_TOP + 6, 5, FLOOR - PIPE_TOP - 6, '#217241');
  rect(c, x - 17, PIPE_TOP + 1, 34, 7, '#174e3a');
  rect(c, x - 16, PIPE_TOP + 1, 32, 5, '#51bf56');
  rect(c, x - 14, PIPE_TOP + 2, 6, 3, '#a2e976');
  rect(c, x + 9, PIPE_TOP + 2, 6, 3, '#2c8444');
}

function progress(c, time) {
  const fraction = clamp(time / PIPE_ENTER_END);
  rect(c, 74, 151, 172, 26, DARK);
  print(c, '正在前往交大竞途营地…', 160, 157, 9, '#fff5df');
  rect(c, 80, 165, 136, 8, '#fff2ce');
  rect(c, 81, 166, 134, 6, '#263653');
  const filled = Math.floor(134 * fraction);
  rect(c, 81, 166, filled, 6, '#ffc34d');
  rect(c, 81, 166, filled, 1, '#fff3a6');
  print(c, `${Math.floor(fraction * 100)}%`, 231, 169, 8, '#ffe090');
}

// 非对称碰撞起跳曲线：疾速冲顶 -> 顶砖瞬间贴合微顿 -> 干脆反弹下落
function computeBrickJump(time) {
  let offset = 0;
  let squashX = 1;
  let squashY = 1;
  let jumpDir = 0; // 1 = 上升, -1 = 下落
  for (const { hit } of BLOCKS) {
    const start = hit - .16;
    const dur = .34;
    if (time < start || time > start + dur) continue;
    const p = (time - start) / dur; // hit 时刻 p ≈ 0.471
    if (p < .44) {
      const u = p / .44;
      offset = JUMP_HEIGHT * (1 - (1 - u) ** 1.55);
      squashX = .96;
      squashY = 1.05;
      jumpDir = 1;
    } else if (p <= .52) {
      offset = JUMP_HEIGHT + 1; // 压缩瞬间头顶严丝合缝顶住砖底 BLOCK_BOTTOM，绝不穿模
      squashX = 1.08;
      squashY = .92;
      jumpDir = 1;
    } else {
      const v = (p - .52) / .48;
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
      if (previous < hit - .16 && this.time >= hit - .16) this.sfx?.playJump?.();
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
    const camera = Math.round(clamp(time / LAND) * 25);
    const pipeX = PIPE_X - camera;

    // 顶砖瞬间的 1.5px 轻微微震，增强扎实物理碰撞手感
    let shakeY = 0;
    for (const { hit } of BLOCKS) {
      const age = time - hit;
      if (age >= 0 && age < .09) {
        shakeY = Math.round(Math.sin(age * 115) * 1.6 * (1 - age / .09));
        break;
      }
    }

    c.save();
    c.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    c.imageSmoothingEnabled = false;
    // 天空与远景交通大学校门完全静止，不受顶砖微震影响
    skyAndFixedGate(c, time, camera, left, right, top, bottom);
    c.translate(0, shakeY);
    foregroundGround(c, camera, left, right, bottom);
    flag(c, Math.min(pipeX + 16, WIDTH - 47));
    for (const block of BLOCKS) {
      questionBlock(c, block.x - camera, time - block.hit);
      reward(c, block.x - camera, time - block.hit, block.label);
    }

    let heroX = 25 + time * (60 / .42);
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
    } else if (time < LAND) {
      const hop = clamp((time - HOP_START) / (LAND - HOP_START));
      heroX = mix(25 + HOP_START * (60 / .42), PIPE_X, hop);
      heroY = mix(FLOOR, PIPE_TOP, hop) - Math.sin(hop * Math.PI) * 32;
      inAir = true;
      jumpDir = hop < .5 ? 1 : -1;
    } else if (time < PIPE_ENTER_START) {
      // 落定管口短暂停顿，面向镜头准备入管
      heroX = PIPE_X;
      heroY = PIPE_TOP;
    } else {
      // 平滑下沉 40px（角色高 29px），确保头顶彻底沉入管口以下 10px 以上、100% 完全进入水管
      const sink = clamp((time - PIPE_ENTER_START) / (PIPE_ENTER_END - PIPE_ENTER_START));
      heroX = PIPE_X;
      heroY = PIPE_TOP + 40 * sink;
    }

    // 地面投影（起跳时仍留在地面上，强化腾空高度感）
    if (time < HOP_START) {
      const shadowScale = clamp(1 - (FLOOR - heroY) / 48);
      c.fillStyle = 'rgba(28, 36, 30, 0.28)';
      c.fillRect(
        Math.round(heroX - camera - 6 * shadowScale),
        FLOOR - 1,
        Math.max(4, Math.round(12 * shadowScale)),
        2
      );
    }

    pipeBack(c, pipeX);

    // 仅在角色未完全消失于管口下方时绘制，并严格裁剪在管口前沿线上方
    const fullyInsidePipe = time >= PIPE_ENTER_START && (heroY - HERO_VISUAL_H > PIPE_TOP + 2);
    if (!fullyInsidePipe) {
      c.save();
      if (time >= LAND) {
        c.beginPath();
        c.rect(pipeX - 18, top, 36, PIPE_TOP + 1 - top);
        c.clip();
      }
      c.translate(Math.round(heroX - camera), Math.round(heroY));
      c.scale(HERO_SCALE * squashX, HERO_SCALE * squashY);
      const runFrame = inAir
        ? (jumpDir >= 0 ? 3 : 5)
        : Math.floor(((heroX - 25) / 42) * 8);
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

    pipeFront(c, pipeX);
    c.translate(0, -shakeY);
    progress(c, time);
    if (time >= IRIS_START) {
      const fraction = clamp((time - IRIS_START) / (END - IRIS_START));
      const eased = fraction * fraction * (3 - 2 * fraction);
      const radius = Math.hypot(Math.max(pipeX - left, right - pipeX),
        Math.max(PIPE_TOP - top, bottom - PIPE_TOP)) * (1 - eased);
      c.fillStyle = DARK;
      c.beginPath();
      c.rect(left - 1, top - 1, right - left + 2, bottom - top + 2);
      if (radius > 0) c.arc(pipeX, PIPE_TOP, radius, 0, Math.PI * 2);
      c.fill('evenodd');
    }
    c.restore();
  }
}
