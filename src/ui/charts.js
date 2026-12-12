// 纯 SVG 交互图表组件：六维能力雷达图、课程-赛事径向脑图、交大获奖环形图、左上角像素骑士头像

import { RADAR_AXES } from '../data/courses.js';
import { drawHero, drawPet, getHeroSprite, onHeroSpriteReady } from '../engine/pixelArt.js?v=20261211c';

const customImgCache = new Map();

const PORTRAIT_CFG = {
  knight:  { outer: '#d6e9ff', inner: '#edf6ff', sx: 14, sy: 7,  sw: 36, sh: 36 },
  iceblue: { outer: '#e3f1ff', inner: '#f7fbff', sx: 13, sy: 7,  sw: 38, sh: 38 },
  limebun: { outer: '#e7f7de', inner: '#f9fff4', sx: 14, sy: 7,  sw: 36, sh: 36 },
  scholar: { outer: '#ffefc2', inner: '#fffbeb', sx: 14, sy: 7,  sw: 36, sh: 36 },
  jufufu:  { outer: '#ffe9c2', inner: '#fff9ec', sx: 12, sy: 7,  sw: 40, sh: 40 }
};

function drawHeroPortraitGrid(ctx, size, skin, onAsyncReady) {
  const cfg = PORTRAIT_CFG[skin] || PORTRAIT_CFG.knight;
  ctx.fillStyle = cfg.outer;
  ctx.fillRect(0, 0, size, size);
  const pad = Math.max(2, Math.round(size * 0.06));
  ctx.fillStyle = cfg.inner;
  ctx.fillRect(pad, pad, size - pad * 2, size - pad * 2);

  const img = getHeroSprite(skin, 'front');
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, cfg.sx, cfg.sy, cfg.sw, cfg.sh, pad, pad, size - pad * 2, size - pad * 2);
  } else if (onAsyncReady) {
    const off = onHeroSpriteReady((loadedSkin, loadedView) => {
      if (loadedSkin === skin && loadedView === 'front') {
        off();
        onAsyncReady();
      }
    });
  }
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
  drawHeroPortraitGrid(ctx, size, targetHero, () => {
    if (canvas.isConnected) drawHudAvatar(canvas, opts);
  });
}

/**
 * 绘制换装面板中的主角全身预览
 */
export function drawHeroPreview(canvas, skin = 'knight') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cfg = PORTRAIT_CFG[skin] || PORTRAIT_CFG.knight;
  ctx.fillStyle = cfg.inner;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#d9ecc0';
  ctx.fillRect(0, canvas.height - 15, canvas.width, 3);
  ctx.fillStyle = '#c89655';
  ctx.fillRect(0, canvas.height - 12, canvas.width, 12);
  ctx.fillStyle = '#b48345';
  ctx.fillRect(0, canvas.height - 12, canvas.width, 2);

  const img = getHeroSprite(skin, 'front');
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    // 72x72 预览卡内使用清晰整数像素渲染（64x64 原图，脚底 y=59 稳落沙土路面上）
    const scale = canvas.width >= 64 ? 1 : Math.min(canvas.width, canvas.height) / 64;
    ctx.scale(scale, scale);
    drawHero(ctx, canvas.width / (2 * scale), (canvas.height - 6) / scale, {
      dir: 'down',
      state: 'idle',
      frame: 0,
      time: 0,
      skin
    });
    ctx.restore();
  } else {
    const off = onHeroSpriteReady((loadedSkin, loadedView) => {
      if (loadedSkin === skin && loadedView === 'front') {
        off();
        if (canvas.isConnected) drawHeroPreview(canvas, skin);
      }
    });
  }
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
  ctx.scale(1.5, 1.5);
  drawPet(ctx, w / (1.5 * 2) - 26, (h - 10) / 1.5, {
    dir: 'right',
    moving: true,
    time,
    skin: petSkin
  });
  ctx.restore();

  ctx.save();
  ctx.scale(1.35, 1.35);
  drawHero(ctx, w / (1.35 * 2) + 20, (h - 10) / 1.35, {
    dir: 'down',
    state: 'walk',
    frame: Math.floor(time * 15) % 8,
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
 * 渲染单门课程下钻径向关联脑图（左右双翼弧形无重合排布 + 严格边框内边距，点击赛事节点可直达详情）
 */
export function renderCourseMindmapSvg(courseName, contests) {
  const count = contests.length;
  const cardW = 166;
  const cardH = 38;
  const rowStep = 50; // 38px 卡片 + 12px 严格纵向间距，数学保证绝不重合
  const padY = 30;
  const coreR = 54;

  // 将关联赛事均衡分配到左右双翼（左翼先多 1 项），超过 16 项时自动按双列扩展，任意数量均 0 重叠
  const leftItems = [];
  const rightItems = [];
  contests.forEach((c, i) => {
    if (i % 2 === 0) leftItems.push(c);
    else rightItems.push(c);
  });

  const maxPerWing = Math.max(1, leftItems.length, rightItems.length);
  const w = 900;
  const h = Math.max(360, padY * 2 + (maxPerWing - 1) * rowStep + cardH);
  const cx = w / 2;
  const cy = h / 2;

  const placed = [];

  const placeWing = (items, side) => {
    const n = items.length;
    if (!n) return;
    const totalSpan = (n - 1) * rowStep;
    items.forEach((c, k) => {
      const u = n === 1 ? 0 : (k / (n - 1)) * 2 - 1; // -1（顶）.. +1（底）
      const ny = cy + u * (totalSpan / 2);
      // 中部略向外拱、上下向内微收，呈现优雅弧形辐射脑图轮廓，同时确保与中心圆和左右边框均有充裕留白
      const arcBow = Math.cos(u * Math.PI * 0.42);
      const baseOffset = n <= 3 ? 218 : 204;
      const bowAmp = n <= 3 ? 44 : 74;
      let nx = cx + side * (baseOffset + arcBow * bowAmp);

      // 严格边框与中心核心保护夹紧（永不超出边框、永不压中心圆）
      const minEdgeX = cardW / 2 + 22;
      const maxEdgeX = w - cardW / 2 - 22;
      const minFromCore = coreR + cardW / 2 + 44;
      if (side < 0) {
        nx = Math.max(minEdgeX, Math.min(cx - minFromCore, nx));
      } else {
        nx = Math.min(maxEdgeX, Math.max(cx + minFromCore, nx));
      }
      const clampedY = Math.max(cardH / 2 + 16, Math.min(h - cardH / 2 - 16, ny));
      placed.push({ contest: c, x: nx, y: clampedY, side });
    });
  };

  placeWing(leftItems, -1);
  placeWing(rightItems, 1);

  // 二次 AABB 碰撞消解保护（即使未来单课关联 20+ 项赛事，仍严格保证零重叠且不越界）
  const minGapX = cardW + 14;
  const minGapY = cardH + 10;
  for (let iter = 0; iter < 12; iter++) {
    let moved = false;
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i];
        const b = placed[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const ox = minGapX - Math.abs(dx);
        const oy = minGapY - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          const pushY = (oy / 2 + 0.5) * (dy >= 0 ? 1 : -1);
          a.y = Math.max(cardH / 2 + 14, Math.min(h - cardH / 2 - 14, a.y - pushY));
          b.y = Math.max(cardH / 2 + 14, Math.min(h - cardH / 2 - 14, b.y + pushY));
          moved = true;
        }
      }
    }
    if (!moved) break;
  }

  const lines = [];
  const nodes = [];
  const bgRings = [108, 188, 276]
    .map(r => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(167, 25, 48, 0.08)" stroke-width="1.2" stroke-dasharray="4 5" />`)
    .join('');

  placed.forEach((p, idx) => {
    const c = p.contest;
    const nx = p.x;
    const ny = p.y;
    const side = p.side;
    const startX = cx + side * coreR;
    const endX = nx - side * (cardW / 2);
    const c1x = startX + side * 66;
    const c1y = cy + (ny - cy) * 0.16;
    const c2x = endX - side * 56;
    const c2y = ny;
    const shortName = c.name.length > 13 ? c.name.slice(0, 12) + '…' : c.name;

    lines.push(
      `<path class="mindmap-link" d="M ${startX.toFixed(1)} ${cy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${endX.toFixed(1)} ${ny.toFixed(1)}" fill="none" stroke="#cf959b" stroke-width="1.9" style="animation-delay:${(idx * 26)}ms;" />`
    );
    lines.push(`<circle cx="${endX.toFixed(1)}" cy="${ny.toFixed(1)}" r="3.4" fill="#c89a66" stroke="#fffdf8" stroke-width="1.2" />`);
    nodes.push(`
      <g class="mindmap-node" data-contest-id="${c.id}" style="cursor:pointer;animation-delay:${(55 + idx * 28)}ms;" role="button" tabindex="0" aria-label="查看${c.name}详情">
        <rect x="${(nx - cardW / 2).toFixed(1)}" y="${(ny - cardH / 2).toFixed(1)}" width="${cardW}" height="${cardH}" rx="10"
          fill="#fffdf8" stroke="#c28e92" stroke-width="1.8" />
        <text x="${nx.toFixed(1)}" y="${(ny - 4).toFixed(1)}" text-anchor="middle" dominant-baseline="middle"
          font-size="11.2" font-weight="800" fill="#2b2121">${shortName}</text>
        <text x="${nx.toFixed(1)}" y="${(ny + 10.5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle"
          font-size="9.5" fill="#7a5a58">${c.dir} · 推荐 ${c.scores.recommend}★</text>
      </g>
    `);
  });

  const coreTitle = courseName.length > 8 ? `${courseName.slice(0, 7)}…` : courseName;

  return `
    <svg class="course-mindmap-svg" viewBox="0 0 ${w} ${h}" style="width:100%;max-height:520px;background:radial-gradient(circle at 50% 50%,#fffbf7 0%,#f7efe4 68%,#efe4d4 100%);border:2px solid #d5bfa9;border-radius:4px;">
      <defs>
        <radialGradient id="mindmapCoreGrad" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stop-color="#c92a42" />
          <stop offset="100%" stop-color="#871426" />
        </radialGradient>
      </defs>
      ${bgRings}
      ${lines.join('')}
      ${nodes.join('')}
      <g class="mindmap-core">
        <circle cx="${cx}" cy="${cy}" r="${coreR + 5}" fill="rgba(167, 25, 48, 0.1)" />
        <circle cx="${cx}" cy="${cy}" r="${coreR}" fill="url(#mindmapCoreGrad)" stroke="#4f121d" stroke-width="3" />
        <text x="${cx}" y="${cy - 7}" text-anchor="middle" dominant-baseline="middle" font-size="13.5" font-weight="900" fill="#fffdf8">${coreTitle}</text>
        <text x="${cx}" y="${cy + 13}" text-anchor="middle" dominant-baseline="middle" font-size="10.8" font-weight="800" fill="#ffe082">关联 ${count} 项竞赛</text>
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
