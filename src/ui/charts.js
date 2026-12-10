// 纯 SVG 交互图表组件：六维能力雷达图、课程-赛事径向脑图、交大获奖环形图、左上角像素骑士头像

import { RADAR_AXES } from '../data/courses.js';

/**
 * 绘制左上角 HUD 像素骑士小头像（与营地主角视觉呼应）
 */
export function drawHudAvatar(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const s = 2; // 22x22 逻辑像素网格放大 2 倍 -> 44x44
  const px = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * s, y * s, w * s, h * s);
  };

  // 背景淡蓝光晕
  px(0, 0, 22, 22, '#dceeff');
  px(2, 2, 18, 18, '#eef7ff');

  // 交大红披风肩部
  px(4, 15, 14, 6, '#1b2232');
  px(5, 16, 12, 5, '#b8243a');
  px(7, 16, 8, 5, '#d6334a');
  // 白色衣领与金扣
  px(8, 15, 6, 2, '#fff5d6');
  px(10, 17, 2, 2, '#ffd43b');

  // 头部与深色描边
  px(5, 4, 12, 11, '#1b2232');
  // 头发（深棕/墨黑像素发丝）
  px(6, 5, 10, 4, '#2f3648');
  px(5, 6, 2, 4, '#2f3648');
  px(15, 6, 2, 4, '#2f3648');
  // 护目镜/像素头带（青蓝发光）
  px(6, 6, 10, 2, '#22b8cf');
  px(7, 6, 3, 1, '#99e9f2');
  px(12, 6, 3, 1, '#99e9f2');

  // 脸颊与表情
  px(7, 9, 8, 5, '#ffe0bd');
  // 像素眼睛
  px(8, 10, 2, 2, '#1b2232');
  px(12, 10, 2, 2, '#1b2232');
  px(8, 10, 1, 1, '#ffffff');
  px(12, 10, 1, 1, '#ffffff');
  // 腮红与微笑
  px(7, 12, 1, 1, '#ff9a9e');
  px(14, 12, 1, 1, '#ff9a9e');
  px(10, 13, 2, 1, '#b56c50');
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
