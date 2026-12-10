// 纯 SVG 交互图表组件：六维能力雷达图、课程-赛事径向脑图、交大获奖环形图、左上角像素骑士头像

import { RADAR_AXES } from '../data/courses.js';
import { drawHero, drawPet } from '../engine/pixelArt.js';

const customImgCache = new Map();

function drawHeroPortraitGrid(ctx, size, skin) {
  const s = size / 22;
  const px = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.ceil(w * s), Math.ceil(h * s));
  };

  if (skin === 'jufufu') {
    // 橘福福像素头像（金橘长发 + 圆虎耳 + 翠绿大眼 + 藏蓝蝴蝶结虎尾 + 鹅黄外套木牌）
    px(0, 0, 22, 22, '#fff1d0');
    px(1, 1, 20, 20, '#fffaf0');

    // 右上背景露出的蓬松虎尾与藏蓝蝴蝶结
    px(17, 1, 4, 9, '#6b421c');
    px(18, 2, 2, 7, '#f4b038');
    px(19, 2, 2, 3, '#f7f2e8');
    px(18, 6, 2, 1, '#6a3818');
    px(16, 4, 5, 3, '#252d4a');
    px(17, 5, 3, 1, '#43507d');

    // 蓬松长发底摆（带乳白毛尖）
    px(2, 13, 17, 7, '#6b421c');
    px(3, 13, 15, 6, '#f4b038');
    px(3, 16, 4, 3, '#f7f2e8');
    px(14, 16, 4, 3, '#f7f2e8');

    // 头顶标志性一对圆虎耳
    px(3, 2, 5, 4, '#3a2d28');
    px(4, 3, 3, 2, '#f7f2e8');
    px(5, 3, 1, 2, '#eba8b0');
    px(13, 2, 5, 4, '#3a2d28');
    px(14, 3, 3, 2, '#f7f2e8');
    px(15, 3, 1, 2, '#eba8b0');

    // 头部金橘长发与高光
    px(5, 4, 11, 2, '#6b421c');
    px(3, 6, 15, 10, '#6b421c');
    px(5, 5, 11, 10, '#f4b038');
    px(4, 6, 13, 9, '#f4b038');
    px(6, 5, 9, 3, '#ffe078');
    // 两侧鬓角虎纹与白尖
    px(4, 10, 2, 1, '#6a3818');
    px(15, 10, 2, 1, '#6a3818');
    px(4, 13, 2, 2, '#f7f2e8');
    px(15, 13, 2, 2, '#f7f2e8');

    // 脸庞与齐刘海
    px(6, 9, 9, 6, '#fff0e6');
    px(6, 8, 9, 2, '#f4b038');
    px(7, 9, 2, 1, '#cf7b20');
    px(12, 9, 2, 1, '#cf7b20');

    // 明亮翠绿像素大眼 + 白色高光 + 腮红 + 开口笑
    px(6, 10, 3, 1, '#2b3328');
    px(6, 11, 3, 1, '#369c2c');
    px(6, 12, 3, 1, '#79e038');
    px(6, 13, 3, 1, '#d4ff7a');
    px(6, 11, 1, 1, '#ffffff');
    px(12, 10, 3, 1, '#2b3328');
    px(12, 11, 3, 1, '#369c2c');
    px(12, 12, 3, 1, '#79e038');
    px(12, 13, 3, 1, '#d4ff7a');
    px(12, 11, 1, 1, '#ffffff');
    px(5, 13, 1, 1, '#f8b2c0');
    px(15, 13, 1, 1, '#f8b2c0');
    px(9, 13, 3, 2, '#c84b58');
    px(10, 14, 1, 1, '#f79aa8');

    // 炭灰内衫 + 鹅黄短外套 + 胸前木牌
    px(6, 16, 9, 5, '#3a3d46');
    px(8, 16, 5, 5, '#585c68');
    px(6, 16, 2, 4, '#f2be3a');
    px(13, 16, 2, 4, '#f2be3a');
    px(9, 16, 3, 1, '#f2be3a');
    px(9, 17, 3, 3, '#c8823c');
    px(10, 18, 1, 1, '#6e3d1a');
    return;
  }

  if (skin === 'iceblue') {
    // 冰蓝星发少女像素头像（淡蓝长发 + 金色发卡 + 清澈青瞳）
    px(0, 0, 22, 22, '#eef5ff');
    px(1, 1, 20, 20, '#f7fbff');
    // 轮廓与冰蓝长发
    px(6, 2, 10, 1, '#586c8c');
    px(4, 3, 14, 2, '#586c8c');
    px(3, 5, 16, 11, '#586c8c');
    px(4, 15, 14, 5, '#586c8c');
    px(3, 18, 3, 2, '#586c8c');
    px(16, 18, 3, 2, '#586c8c');

    px(6, 3, 10, 13, '#bdd4f4');
    px(4, 5, 14, 11, '#bdd4f4');
    px(5, 4, 12, 3, '#dcebff');
    px(5, 15, 3, 5, '#bdd4f4');
    px(14, 15, 3, 5, '#bdd4f4');
    px(5, 16, 2, 3, '#e5f1ff');
    px(15, 16, 2, 3, '#e5f1ff');

    // 金色双发卡 + 淡青刘海高光
    px(12, 6, 4, 1, '#dfb050');
    px(14, 7, 2, 1, '#dfb050');
    px(11, 8, 4, 1, '#e8bc5e');
    px(14, 9, 2, 1, '#dfb050');
    px(12, 9, 2, 1, '#9be3d8');

    // 脸庞
    px(7, 10, 8, 6, '#fff1e7');
    px(10, 9, 2, 4, '#bdd4f4');
    px(11, 10, 1, 3, '#97b2dc');
    // 清澈青蓝大眼 + 粉腮红
    px(7, 11, 3, 1, '#2d3138');
    px(7, 12, 3, 1, '#4dbad8');
    px(7, 13, 3, 1, '#b5eefc');
    px(12, 11, 3, 1, '#2d3138');
    px(12, 12, 3, 1, '#4dbad8');
    px(12, 13, 3, 1, '#b5eefc');
    px(6, 13, 2, 2, '#fbc4d2');
    px(14, 13, 2, 2, '#fbc4d2');

    // 暖棕领口与奶油衣饰
    px(7, 16, 8, 5, '#4b3826');
    px(8, 16, 6, 3, '#f3e7c8');
    px(9, 16, 4, 2, '#cfa563');
    px(8, 19, 6, 2, '#4b3826');
    return;
  }

  if (skin === 'limebun') {
    // 柠绿双丸子像素头像（淡青双丸子 + 紫蝶金穗 + 蓝紫粉渐变大眼 + 红腰黑和服）
    px(0, 0, 22, 22, '#f2faea');
    px(1, 1, 20, 20, '#fbfff6');

    // 两侧玫红飘带
    px(1, 11, 2, 7, '#cc1b6d');
    px(0, 16, 2, 2, '#9c1654');
    px(19, 11, 2, 7, '#cc1b6d');
    px(20, 16, 2, 2, '#9c1654');

    // 蓬松散落长发底摆
    px(3, 13, 16, 7, '#5e8264');
    px(4, 13, 14, 6, '#dcf4b8');
    px(4, 14, 3, 4, '#eefcd4');
    px(15, 14, 3, 4, '#eefcd4');

    // 玫红缠带双丸子
    px(2, 4, 5, 6, '#5e8264');
    px(3, 5, 4, 4, '#dcf4b8');
    px(2, 4, 3, 2, '#cc1b6d');
    px(2, 6, 1, 2, '#ed4290');
    px(15, 4, 5, 6, '#5e8264');
    px(15, 5, 4, 4, '#dcf4b8');
    px(17, 4, 3, 2, '#cc1b6d');
    px(19, 6, 1, 2, '#ed4290');

    // 头部淡青薄荷发丝
    px(6, 2, 10, 2, '#5e8264');
    px(4, 4, 14, 12, '#5e8264');
    px(6, 3, 10, 11, '#dcf4b8');
    px(5, 5, 12, 10, '#dcf4b8');
    px(6, 4, 9, 3, '#eefcd4');
    px(5, 10, 2, 5, '#a6d29a');
    px(15, 10, 2, 5, '#a6d29a');

    // 标志性紫蝶发簪 + 垂坠金珠流苏（带紫粉尾珠）
    px(13, 5, 4, 3, '#cc1b6d');
    px(14, 6, 2, 1, '#7c2ea8');
    px(15, 8, 2, 5, '#ffe066');
    px(15, 10, 2, 1, '#f2b830');
    px(15, 13, 2, 1, '#7c2ea8');
    px(15, 14, 2, 1, '#cc1b6d');

    // 脸颊与层次刘海
    px(7, 9, 8, 6, '#fff0ea');
    px(7, 8, 8, 2, '#dcf4b8');
    px(8, 9, 2, 1, '#a6d29a');
    px(11, 9, 2, 1, '#a6d29a');

    // 蓝紫→玫粉渐变大眼 + 白色高光 + 粉腮红
    px(7, 10, 3, 1, '#5a3428');
    px(7, 11, 3, 1, '#442b96');
    px(7, 12, 3, 1, '#c92478');
    px(7, 13, 3, 1, '#f77bb5');
    px(7, 12, 1, 1, '#ffffff');
    px(12, 10, 3, 1, '#5a3428');
    px(12, 11, 3, 1, '#442b96');
    px(12, 12, 3, 1, '#c92478');
    px(12, 13, 3, 1, '#f77bb5');
    px(12, 12, 1, 1, '#ffffff');
    px(6, 13, 1, 1, '#f8b2c0');
    px(15, 13, 1, 1, '#f8b2c0');
    px(10, 14, 2, 1, '#f295a8');

    // 黑羽织和服 + 白领 + 绯红腰带
    px(7, 16, 8, 5, '#2e2730');
    px(8, 16, 6, 2, '#ffffff');
    px(10, 16, 2, 1, '#2e2730');
    px(8, 18, 6, 2, '#cf2b3a');
    px(10, 18, 2, 1, '#f0a83a');
    px(8, 20, 6, 1, '#463b4a');
    return;
  }

  if (skin === 'scholar') {
    // 银杏极客学霸头像（圆框眼镜 + 金黄银杏围巾）
    px(0, 0, 22, 22, '#fff5d6');
    px(2, 2, 18, 18, '#fffbec');

    // 深蓝卫衣与银杏围巾
    px(4, 15, 14, 6, '#1b2232');
    px(5, 16, 12, 5, '#2b4772');
    px(5, 14, 12, 3, '#f2b830');
    px(6, 15, 10, 1, '#ffe382');
    px(12, 17, 3, 4, '#f2b830');

    // 头部与黑发
    px(5, 4, 12, 11, '#1b2232');
    px(6, 5, 10, 4, '#2e2b36');
    px(5, 6, 2, 5, '#2e2b36');
    px(15, 6, 2, 5, '#2e2b36');
    // 银杏发卡
    px(13, 4, 3, 2, '#f2b830');
    px(14, 3, 2, 1, '#ffe382');

    // 脸庞与圆框眼镜
    px(7, 9, 8, 5, '#ffe0bd');
    px(7, 10, 4, 3, '#1b2232');
    px(8, 11, 2, 1, '#c5f6fa');
    px(11, 11, 1, 1, '#1b2232');
    px(12, 10, 4, 3, '#1b2232');
    px(13, 11, 2, 1, '#c5f6fa');
    px(10, 13, 2, 1, '#b56c50');
    return;
  }

  // 默认：交大像素骑士头像
  px(0, 0, 22, 22, '#dceeff');
  px(2, 2, 18, 18, '#eef7ff');

  px(4, 15, 14, 6, '#1b2232');
  px(5, 16, 12, 5, '#b8243a');
  px(7, 16, 8, 5, '#d6334a');
  px(8, 15, 6, 2, '#fff5d6');
  px(10, 17, 2, 2, '#ffd43b');

  px(5, 4, 12, 11, '#1b2232');
  px(6, 5, 10, 4, '#2f3648');
  px(5, 6, 2, 4, '#2f3648');
  px(15, 6, 2, 4, '#2f3648');
  px(6, 6, 10, 2, '#22b8cf');
  px(7, 6, 3, 1, '#99e9f2');
  px(12, 6, 3, 1, '#99e9f2');

  px(7, 9, 8, 5, '#ffe0bd');
  px(8, 10, 2, 2, '#1b2232');
  px(12, 10, 2, 2, '#1b2232');
  px(8, 10, 1, 1, '#ffffff');
  px(12, 10, 1, 1, '#ffffff');
  px(7, 12, 1, 1, '#ff9a9e');
  px(14, 12, 1, 1, '#ff9a9e');
  px(10, 13, 2, 1, '#b56c50');
}

function drawPetAvatarCanvas(ctx, size, petSkin) {
  ctx.fillStyle = '#f5f0db';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#fffdf2';
  ctx.fillRect(Math.round(size * 0.08), Math.round(size * 0.08), Math.round(size * 0.84), Math.round(size * 0.84));
  ctx.save();
  const scale = size / 34;
  ctx.scale(scale, scale);
  drawPet(ctx, 17, 29, { dir: 'right', moving: false, time: 0, skin: petSkin });
  ctx.restore();
}

/**
 * 绘制左上角 HUD 像素头像（支持同步主角形象、独立选择人物/宠物头像或自定义上传图片）
 */
export function drawHudAvatar(canvas, opts = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = Math.min(canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const mode = opts.avatarMode || 'sync';
  const heroSkin = opts.heroSkin || 'knight';
  const preset = opts.avatarPreset || `hero:${heroSkin}`;
  const customUrl = opts.customAvatarDataUrl || '';

  if (mode === 'custom' && customUrl) {
    const paintImg = (img) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
    };
    const cached = customImgCache.get(customUrl);
    if (cached && cached.complete) {
      paintImg(cached);
    } else {
      drawHeroPortraitGrid(ctx, size, heroSkin);
      const img = new Image();
      img.onload = () => {
        customImgCache.set(customUrl, img);
        paintImg(img);
      };
      img.src = customUrl;
    }
    return;
  }

  if (mode === 'preset' && preset.startsWith('pet:')) {
    drawPetAvatarCanvas(ctx, size, preset.slice(4));
    return;
  }

  const targetHero = mode === 'preset' && preset.startsWith('hero:') ? preset.slice(5) : heroSkin;
  drawHeroPortraitGrid(ctx, size, targetHero);
}

/**
 * 绘制换装面板中的主角全身预览
 */
export function drawHeroPreview(canvas, skin = 'knight') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e7f2d6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#c89655';
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
  ctx.save();
  const scale = Math.min(canvas.width, canvas.height) / 50;
  ctx.scale(scale, scale);
  drawHero(ctx, canvas.width / (2 * scale), (canvas.height - 7) / scale, {
    dir: 'down',
    state: 'idle',
    frame: 0,
    time: 0.2,
    skin
  });
  ctx.restore();
}

/**
 * 绘制换装面板中的宠物预览
 */
export function drawPetPreview(canvas, skin = 'tabby') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f5f1de';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#85bc44';
  ctx.fillRect(0, canvas.height - 12, canvas.width, 12);
  ctx.save();
  const scale = Math.min(canvas.width, canvas.height) / 36;
  ctx.scale(scale, scale);
  drawPet(ctx, canvas.width / (2 * scale), (canvas.height - 6) / scale, {
    dir: 'right',
    moving: false,
    time: 0.1,
    skin
  });
  ctx.restore();
}

/**
 * 绘制顶部实景同框预览（主角 + 随行宠物在像素草地小路漫步）
 */
export function drawCampDuoPreview(canvas, heroSkin = 'knight', petSkin = 'tabby', time = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // 阳光草地与暖沙土小路
  ctx.fillStyle = '#82b843';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#73a638';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#c89655';
  ctx.fillRect(0, h - 24, w, 18);
  ctx.fillStyle = '#b48345';
  ctx.fillRect(0, h - 24, w, 2);
  ctx.fillRect(0, h - 8, w, 2);

  ctx.save();
  ctx.scale(1.65, 1.65);
  drawPet(ctx, w / (1.65 * 2) - 24, (h - 11) / 1.65, {
    dir: 'right',
    moving: true,
    time,
    skin: petSkin
  });
  drawHero(ctx, w / (1.65 * 2) + 16, (h - 11) / 1.65, {
    dir: 'down',
    state: 'walk',
    frame: Math.floor(time * 5) % 4,
    time,
    skin: heroSkin
  });
  ctx.restore();
}

/**
 * 渲染 0–100 分制六维赛事能力对比雷达图（支持 1–3 项赛事叠加）
 */
export function renderRadarSvg(items) {
  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const rMax = 112;
  const palette = [
    { stroke: '#2d7ff9', fill: 'rgba(45,127,249,0.22)' },
    { stroke: '#e64980', fill: 'rgba(230,73,128,0.20)' },
    { stroke: '#2f9e44', fill: 'rgba(47,158,68,0.20)' }
  ];

  const pt = (axisIdx, ratio) => {
    const angle = -Math.PI / 2 + (axisIdx * Math.PI * 2) / 6;
    return [cx + Math.cos(angle) * rMax * ratio, cy + Math.sin(angle) * rMax * ratio];
  };

  // 同心网格
  const rings = [0.25, 0.5, 0.75, 1.0].map(ratio => {
    const pts = Array.from({ length: 6 }, (_, i) => pt(i, ratio).map(v => v.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="#d0d7e2" stroke-width="1.2" />`;
  }).join('');

  // 轴线与文字标签
  const axes = RADAR_AXES.map((label, i) => {
    const [x, y] = pt(i, 1);
    const [lx, ly] = pt(i, 1.24);
    return `
      <line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#cbd5e1" stroke-width="1.2" />
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle"
        font-size="11.5" font-weight="700" fill="#1e2430">${label}</text>
    `;
  }).join('');

  // 各赛事多边形
  const polys = items.map((item, idx) => {
    const style = palette[idx % palette.length];
    const pts = item.radar.scores.map((s, i) => pt(i, s / 100).map(v => v.toFixed(1)).join(',')).join(' ');
    const dots = item.radar.scores.map((s, i) => {
      const [x, y] = pt(i, s / 100);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${style.stroke}" stroke="#fff" stroke-width="1.5" />`;
    }).join('');
    return `<polygon points="${pts}" fill="${style.fill}" stroke="${style.stroke}" stroke-width="2.4" />${dots}`;
  }).join('');

  const legend = items.map((item, idx) => {
    const style = palette[idx % palette.length];
    return `<span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;">
      <i style="width:12px;height:12px;border-radius:3px;background:${style.stroke};display:inline-block;"></i>
      ${item.contest.name}
    </span>`;
  }).join('');

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
      <svg viewBox="0 0 ${size} ${size}" width="330" height="330" role="img" aria-label="六维赛事能力雷达图">
        ${rings}
        ${axes}
        ${polys}
      </svg>
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">${legend}</div>
    </div>
  `;
}

/**
 * 渲染单门课程下钻径向关联脑图（点击赛事节点可直达详情）
 */
export function renderCourseMindmapSvg(courseName, contests) {
  const count = contests.length;
  const twoRings = count > 11;
  const w = twoRings ? 920 : 780;
  const h = twoRings ? 540 : 420;
  const cx = w / 2;
  const cy = h / 2;

  const lines = [];
  const nodes = [];

  contests.forEach((c, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / Math.max(1, count);
    const isOuter = twoRings && i % 2 === 1;
    const rx = twoRings ? (isOuter ? 355 : 225) : Math.min(275, 175 + count * 9);
    const ry = twoRings ? (isOuter ? 225 : 132) : Math.min(165, 118 + count * 5);
    const nx = cx + Math.cos(angle) * rx;
    const ny = cy + Math.sin(angle) * ry;
    const shortName = c.name.length > 13 ? c.name.slice(0, 12) + '…' : c.name;

    lines.push(`<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#9ec5fe" stroke-width="1.8" stroke-dasharray="4 3" />`);
    nodes.push(`
      <g class="mindmap-node" data-contest-id="${c.id}" style="cursor:pointer;" role="button" tabindex="0" aria-label="查看${c.name}详情">
        <rect x="${(nx - 78).toFixed(1)}" y="${(ny - 17).toFixed(1)}" width="156" height="34" rx="17"
          fill="#ffffff" stroke="#2d7ff9" stroke-width="2" />
        <text x="${nx.toFixed(1)}" y="${(ny - 2).toFixed(1)}" text-anchor="middle" dominant-baseline="middle"
          font-size="11" font-weight="700" fill="#1e2430">${shortName}</text>
        <text x="${nx.toFixed(1)}" y="${(ny + 10).toFixed(1)}" text-anchor="middle" dominant-baseline="middle"
          font-size="9.5" fill="#4a5568">${c.dir} · 推荐 ${c.scores.recommend}★</text>
      </g>
    `);
  });

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;max-height:500px;background:radial-gradient(circle,#f8fbff,#eef3fb);border:2px solid #d0dfef;border-radius:12px;">
      ${lines.join('')}
      ${nodes.join('')}
      <g>
        <circle cx="${cx}" cy="${cy}" r="56" fill="#2d7ff9" stroke="#182338" stroke-width="3.5" />
        <text x="${cx}" y="${cy - 7}" text-anchor="middle" dominant-baseline="middle" font-size="14" font-weight="800" fill="#fff">${courseName}</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="700" fill="#ffd43b">关联 ${count} 项竞赛</text>
      </g>
    </svg>
  `;
}

/**
 * 渲染交大历年全国竞赛获奖统计环形图
 */
export function renderAwardsDonutSvg(awards) {
  const counts = new Map();
  awards.forEach(a => counts.set(a.contestName, (counts.get(a.contestName) || 0) + 1));
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const total = awards.length || 1;
  const colors = ['#2d7ff9', '#f08c00', '#2f9e44', '#e03131', '#862e9c', '#15aabf', '#d9480f', '#4c6ef5', '#5c940d', '#c2255c'];

  const r = 74;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const segments = entries.map(([name, val], idx) => {
    const frac = val / total;
    const dash = frac * circ;
    const seg = `<circle cx="105" cy="105" r="${r}" fill="none" stroke="${colors[idx % colors.length]}"
      stroke-width="26" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}"
      stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 105 105)">
      <title>${name}：${val} 条</title>
    </circle>`;
    offset += dash;
    return seg;
  }).join('');

  const legend = entries.map(([name, val], idx) => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;">
      <span style="display:flex;align-items:center;gap:6px;overflow:hidden;">
        <i style="width:10px;height:10px;border-radius:3px;background:${colors[idx % colors.length]};flex-shrink:0;"></i>
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${name}</span>
      </span>
      <strong style="flex-shrink:0;">${val} 条</strong>
    </div>
  `).join('');

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:12px;">
      <svg viewBox="0 0 210 210" width="205" height="205" role="img" aria-label="交大历年获奖分布环形图">
        <circle cx="105" cy="105" r="${r}" fill="none" stroke="#e9ecef" stroke-width="26" />
        ${segments}
        <text x="105" y="99" text-anchor="middle" font-size="24" font-weight="900" fill="#1e2430">${awards.length}</text>
        <text x="105" y="121" text-anchor="middle" font-size="11.5" font-weight="700" fill="#4a5568">已收录获奖记录</text>
      </svg>
      <div style="width:100%;max-height:220px;overflow-y:auto;">${legend}</div>
    </div>
  `;
}
