import { drawHero, drawSiyuanGate } from './pixelArt.js';

const WIDTH = 320;
const HEIGHT = 180;
const FLOOR = 148;
const PIPE_X = 280;
const PIPE_TOP = 117;
const HOP_START = 1.49;
const LAND = 1.91;
const IRIS_START = 2.13;
const END = 2.5;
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

function backdrop(c, time, camera, left, right, top, bottom) {
  rect(c, left - 1, top - 1, right - left + 2, bottom - top + 2, SKY);
  const cloudOffset = Math.round(time * 8 + camera * .2);
  for (let x = Math.floor((left + cloudOffset - 50) / 110) * 110; x < right + cloudOffset; x += 110) {
    cloud(c, x - cloudOffset, 30 + (Math.abs(x / 110) % 3) * 12);
  }
  c.save();
  c.translate(158 - Math.round(camera * .35), FLOOR);
  c.scale(.75, .75);
  c.globalAlpha = .4;
  drawSiyuanGate(c, 0, 0);
  c.restore();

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

function questionBlock(c, x, age) {
  const y = 77 - (age >= 0 && age < .14 ? Math.round(Math.sin(age / .14 * Math.PI) * 5) : 0);
  const flashing = Math.sin(age * 18) > 0;
  rect(c, x - 9, y - 1, 19, 19, flashing ? '#ffe68f' : '#ffb967');
  rect(c, x - 8, y, 17, 17, '#7d412e');
  rect(c, x - 7, y + 1, 15, 15, age < 0 ? '#ffc552' : '#be7953');
  rect(c, x - 6, y + 2, 13, 2, '#fff0a9');
  for (const dx of [-5, 5]) rect(c, x + dx, y + 13, 1, 1, '#7d412e');
  if (age < 0) {
    rect(c, x - 3, y + 5, 6, 1, '#764024');
    rect(c, x + 2, y + 6, 2, 3, '#764024');
    rect(c, x - 1, y + 9, 4, 1, '#764024');
    rect(c, x - 1, y + 10, 2, 1, '#764024');
    rect(c, x - 1, y + 12, 2, 2, '#764024');
  }
}

function reward(c, x, age, label) {
  if (age < 0 || age >= .68) return;
  const rise = Math.round(15 * (1 - (1 - clamp(age / .34)) ** 2));
  const y = 64 - rise;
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

function pipe(c, x) {
  rect(c, x - 12, PIPE_TOP + 6, 24, FLOOR - PIPE_TOP - 6, '#174e3a');
  rect(c, x - 11, PIPE_TOP + 6, 22, FLOOR - PIPE_TOP - 6, '#2a9d50');
  rect(c, x - 8, PIPE_TOP + 6, 4, FLOOR - PIPE_TOP - 6, '#89df65');
  rect(c, x + 7, PIPE_TOP + 6, 4, FLOOR - PIPE_TOP - 6, '#217241');
  rect(c, x - 15, PIPE_TOP - 2, 30, 10, '#174e3a');
  rect(c, x - 14, PIPE_TOP - 1, 28, 7, '#51bf56');
  rect(c, x - 10, PIPE_TOP, 20, 2, '#133d38');
  rect(c, x - 12, PIPE_TOP + 3, 5, 2, '#a2e976');
}

function progress(c, time) {
  const fraction = clamp(time / LAND);
  rect(c, 74, 151, 172, 26, DARK);
  print(c, '正在前往交大竞途营地…', 160, 157, 9, '#fff5df');
  rect(c, 80, 165, 136, 8, '#fff2ce');
  rect(c, 81, 166, 134, 6, '#263653');
  const filled = Math.floor(134 * fraction);
  rect(c, 81, 166, filled, 6, '#ffc34d');
  rect(c, 81, 166, filled, 1, '#fff3a6');
  print(c, `${Math.floor(fraction * 100)}%`, 231, 169, 8, '#ffe090');
}

export class MarioLoader {
  constructor(canvas, { onComplete, sfx } = {}) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.onComplete = onComplete;
    this.sfx = sfx;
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
    if (previous < LAND && this.time >= LAND) this.sfx?.playPipe?.();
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
    c.save();
    c.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    c.imageSmoothingEnabled = false;
    backdrop(c, time, camera, left, right, top, bottom);
    flag(c, Math.min(pipeX + 16, WIDTH - 47));
    for (const block of BLOCKS) {
      questionBlock(c, block.x - camera, time - block.hit);
      reward(c, block.x - camera, time - block.hit, block.label);
    }

    let heroX = 25 + time * (60 / .42);
    let heroY = FLOOR;
    for (const { hit } of BLOCKS) {
      const phase = clamp((time - hit + .16) / .32);
      heroY -= Math.round(Math.sin(phase * Math.PI) * 22);
    }
    const hop = clamp((time - HOP_START) / (LAND - HOP_START));
    if (time >= HOP_START) {
      heroX = mix(25 + HOP_START * (60 / .42), PIPE_X, hop);
      heroY = mix(FLOOR, PIPE_TOP, hop) - Math.sin(hop * Math.PI) * 27;
    }
    if (time >= LAND) heroY = PIPE_TOP + 36 * clamp((time - LAND) / (IRIS_START - LAND));

    c.save();
    // The pipe mouth clips the runner as it drops behind the front rim.
    if (time >= LAND) {
      c.beginPath();
      c.rect(pipeX - 24, top, 48, PIPE_TOP + 1 - top);
      c.clip();
    }
    drawHero(c, heroX - camera, heroY, {
      dir: 'right',
      state: time < LAND ? 'run' : 'idle',
      frame: Math.floor(time * 20),
      time,
    });
    c.restore();
    pipe(c, pipeX);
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
