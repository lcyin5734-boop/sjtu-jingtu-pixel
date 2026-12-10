// 课程技能库 (#learningMatch / #analysis / #gradeRoutes)、交大参考留言板 (#sjtuGuide / #participation)、报名与赛程日历 (#calendar)

import { CONTESTS_49, computeCourseMatches, computeCourseStats, getShanghaiTodayStr } from '../data/contests.js';
import { COURSES_31, DIRECTIONS, DIRECTION_META, GRADE_ROUTES, GRADES, MATCH_EXPERIENCES, MATCH_GOALS } from '../data/courses.js';
import { SJTU_AWARDS_34, SJTU_POLICY_LINKS, SJTU_VERIFIED_13 } from '../data/sjtuAwards.js';
import { renderAwardsDonutSvg, renderCourseMindmapSvg } from './charts.js';
import { escapeHtml, getFilteredContests } from './exploreView.js';

// ==================== 1. 课程技能库：Tab 1 多课程匹配 (#learningMatch) ====================
export function renderLearningMatchView(container, state, actions) {
  const m = state.match;
  const kw = (m.courseQuery || '').trim().toLowerCase();
  const visibleCourses = COURSES_31.filter(c => !kw || c.name.toLowerCase().includes(kw) || c.category.includes(kw));
  const hasAnyPref = m.selectedCourses.length > 0 || m.goals.length > 0 || Boolean(m.experience);
  const results = hasAnyPref
    ? computeCourseMatches({ selectedCourses: m.selectedCourses, direction: m.direction, goals: m.goals, experience: m.experience })
    : [];
  const starterIds = ['lanqiao', 'cumcm', 'jsjds', 'gplt'];
  const starterContests = starterIds.map(id => CONTESTS_49.find(c => c.id === id)).filter(Boolean);

  container.innerHTML = `
    <div class="section-card">
      <div class="section-card-title">
        <span>📖 选择已学课程（覆盖 31 门核心课程）</span>
        <div style="display:flex;gap:8px;align-items:center;">
          <span style="font-size:12px;color:#1b56b8;">已选中 ${m.selectedCourses.length} 门</span>
          ${m.selectedCourses.length ? '<button id="matchClearCourses" class="px-btn px-btn-ghost px-btn-sm" type="button">清空选择</button>' : ''}
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <input id="matchCourseSearch" class="px-input" type="search" placeholder="查找课程（如：算法、嵌入式、软件工程）…" value="${escapeHtml(m.courseQuery)}" />
        <button id="matchPresetCombo" class="px-btn px-btn-amber px-btn-sm" type="button">⚡ 一键代入常见组合（线代+概统+Python）</button>
      </div>

      ${m.selectedCourses.length ? `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding:8px 10px;background:#edf5ff;border-radius:8px;">
          ${m.selectedCourses.map(name => `
            <button type="button" class="pill pill-btn active" data-remove-course="${escapeHtml(name)}">${escapeHtml(name)} ×</button>
          `).join('')}
        </div>
      ` : ''}

      <div class="course-chip-grid">
        ${visibleCourses.map(c => {
          const on = m.selectedCourses.includes(c.name);
          return `<button type="button" class="pill pill-btn ${on ? 'active' : ''}" data-toggle-course="${escapeHtml(c.name)}">${escapeHtml(c.name)}</button>`;
        }).join('')}
      </div>
    </div>

    <div class="section-card">
      <div class="section-card-title">
        <span>🎯 多维偏好与加权推荐（课程覆盖 60 / 目标契合 25 / 经验适配 15）</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:6px;color:#4a5568;">竞赛方向筛选</div>
          <select id="matchDirSelect" class="px-select" style="width:100%;">
            <option value="all">全部方向</option>
            ${DIRECTIONS.map(d => `<option value="${d}" ${m.direction === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:6px;color:#4a5568;">参赛目标（多选）</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${MATCH_GOALS.map(g => `
              <button type="button" class="pill pill-btn ${m.goals.includes(g.id) ? 'active' : ''}" data-toggle-goal="${g.id}" title="${g.tip}">${g.label}</button>
            `).join('')}
          </div>
          ${m.goals.includes('保研加分') ? '<div style="margin-top:6px;font-size:11.5px;color:#a71930;">💡 已选保研加分：可前往东侧「交大参考留言板」查阅 2027 届推免办法。</div>' : ''}
        </div>
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:6px;color:#4a5568;">参赛经验（单选）</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${MATCH_EXPERIENCES.map(ex => `
              <button type="button" class="pill pill-btn ${m.experience === ex.id ? 'active' : ''}" data-set-exp="${ex.id}" title="${ex.desc}">${ex.label}</button>
            `).join('')}
          </div>
        </div>
      </div>
    </div>

    ${!hasAnyPref ? `
      <div class="section-card">
        <div class="section-card-title"><span>🌱 新手起步推荐赛事（未选课时默认引导）</span></div>
        <div class="match-card-grid">
          ${starterContests.map(c => renderStarterCard(c, state)).join('')}
        </div>
      </div>
    ` : `
      <div class="section-card">
        <div class="section-card-title">
          <span>🏆 匹配推荐结果（共 ${results.length} 项，按加权推荐分降序）</span>
        </div>
        <div class="match-card-grid">
          ${results.slice(0, 18).map(({ contest, covered, missing, score }) => {
            const meta = DIRECTION_META[contest.dir];
            const inCmp = state.compareIds.includes(contest.id);
            return `
              <div class="match-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <span class="pill" style="background:${meta.bg};color:${meta.color};">${meta.icon} ${contest.dir}</span>
                  <span class="score-badge-circle">推荐分 ${score} / 100</span>
                </div>
                <button type="button" data-open-detail="${contest.id}" style="background:none;border:none;padding:0;text-align:left;font-size:15px;font-weight:800;color:#182338;cursor:pointer;">
                  ${escapeHtml(contest.name)} →
                </button>
                <div style="font-size:12px;color:#2b8a3e;font-weight:700;">
                  已覆盖（${covered.length} / ${contest.courses.length} 门）：${covered.length ? covered.join('、') : '暂未命中已选课程'}
                </div>
                <div style="font-size:12px;color:#4a5568;">
                  可补充学习：${missing.length ? missing.join('、') : '所需课程已全部覆盖！'}
                </div>
                <div style="margin-top:auto;display:flex;gap:8px;padding-top:6px;">
                  <button type="button" class="px-btn px-btn-sm" data-open-detail="${contest.id}">查看详情</button>
                  <button type="button" class="px-btn px-btn-sm ${inCmp ? 'px-btn-green' : 'px-btn-blue'}" data-cmp-id="${contest.id}">
                    ${inCmp ? '移出对比 ✓' : '＋ 加入对比'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `}
  `;

  const matchSearchEl = container.querySelector('#matchCourseSearch');
  if (matchSearchEl) {
    let composing = false;
    const applyMatchSearch = () => {
      m.courseQuery = matchSearchEl.value;
      renderLearningMatchView(container, state, actions);
      const inp = container.querySelector('#matchCourseSearch');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };
    matchSearchEl.addEventListener('compositionstart', () => { composing = true; });
    matchSearchEl.addEventListener('compositionend', () => { composing = false; applyMatchSearch(); });
    matchSearchEl.addEventListener('input', e => {
      if (composing || e.isComposing) return;
      applyMatchSearch();
    });
  }

  container.querySelector('#matchPresetCombo')?.addEventListener('click', () => {
    m.selectedCourses = ['线性代数', '概率统计', 'Python程序设计'];
    actions.onMatchChanged();
    renderLearningMatchView(container, state, actions);
  });

  container.querySelector('#matchClearCourses')?.addEventListener('click', () => {
    m.selectedCourses = [];
    actions.onMatchChanged();
    renderLearningMatchView(container, state, actions);
  });

  container.querySelectorAll('[data-toggle-course]').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.toggleCourse;
      if (m.selectedCourses.includes(name)) m.selectedCourses = m.selectedCourses.filter(x => x !== name);
      else m.selectedCourses = [...m.selectedCourses, name];
      actions.onMatchChanged();
      renderLearningMatchView(container, state, actions);
    });
  });

  container.querySelectorAll('[data-remove-course]').forEach(btn => {
    btn.addEventListener('click', () => {
      m.selectedCourses = m.selectedCourses.filter(x => x !== btn.dataset.removeCourse);
      actions.onMatchChanged();
      renderLearningMatchView(container, state, actions);
    });
  });

  container.querySelector('#matchDirSelect')?.addEventListener('change', e => {
    m.direction = e.target.value;
    renderLearningMatchView(container, state, actions);
  });

  container.querySelectorAll('[data-toggle-goal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const g = btn.dataset.toggleGoal;
      m.goals = m.goals.includes(g) ? m.goals.filter(x => x !== g) : [...m.goals, g];
      renderLearningMatchView(container, state, actions);
    });
  });

  container.querySelectorAll('[data-set-exp]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ex = btn.dataset.setExp;
      m.experience = m.experience === ex ? '' : ex;
      renderLearningMatchView(container, state, actions);
    });
  });

  bindCommonCardEvents(container, state, actions, () => renderLearningMatchView(container, state, actions));
}

function renderStarterCard(c, state) {
  const meta = DIRECTION_META[c.dir];
  const inCmp = state.compareIds.includes(c.id);
  return `
    <div class="match-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="pill" style="background:${meta.bg};color:${meta.color};">${meta.icon} ${c.dir}</span>
        <span class="pill" style="background:#fff3bf;color:#ad5700;">推荐 ${c.scores.recommend}★</span>
      </div>
      <button type="button" data-open-detail="${c.id}" style="background:none;border:none;padding:0;text-align:left;font-size:15px;font-weight:800;color:#182338;cursor:pointer;">
        ${escapeHtml(c.name)} →
      </button>
      <div style="font-size:12.5px;color:#4a5568;line-height:1.5;">${escapeHtml(c.brief)}</div>
      <div style="margin-top:auto;display:flex;gap:8px;padding-top:6px;">
        <button type="button" class="px-btn px-btn-sm" data-open-detail="${c.id}">查看详情</button>
        <button type="button" class="px-btn px-btn-sm ${inCmp ? 'px-btn-green' : 'px-btn-blue'}" data-cmp-id="${c.id}">
          ${inCmp ? '移出对比 ✓' : '＋ 加入对比'}
        </button>
      </div>
    </div>
  `;
}

// ==================== 2. 课程技能库：Tab 2 课程与赛事关联分析 (#analysis) ====================
export function renderAnalysisView(container, state, actions) {
  const subset = getFilteredContests(state);
  const stats = computeCourseStats(subset);
  const maxCount = Math.max(1, stats[0]?.count || 1);
  const mode = state.analysisMode || 'cloud'; // 'cloud' | 'bar'
  const drillCourse = state.analysisDrillCourse;

  container.innerHTML = `
    <div class="filter-bar">
      <button id="anaModeCloud" class="px-btn px-btn-sm ${mode === 'cloud' ? 'px-btn-blue' : ''}" type="button">☁ 课程云图 / 径向脑图</button>
      <button id="anaModeBar" class="px-btn px-btn-sm ${mode === 'bar' ? 'px-btn-blue' : ''}" type="button">📊 课程关联柱状图</button>
      <span style="margin-left:auto;font-size:12px;font-weight:700;color:#1b56b8;">
        统计随赛事目录筛选实时更新 · 当前基于 ${subset.length} / 49 项赛事
      </span>
    </div>

    ${mode === 'cloud' && drillCourse ? (() => {
      const target = stats.find(s => s.name === drillCourse) || { name: drillCourse, contests: [], practice: '' };
      return `
        <div class="section-card">
          <div class="section-card-title">
            <span>🌌 「${escapeHtml(target.name)}」· 赛事映射径向关联图（点击节点查看详情）</span>
            <button id="anaBackCloud" class="px-btn px-btn-amber px-btn-sm" type="button">← 返回课程云图</button>
          </div>
          ${renderCourseMindmapSvg(target.name, target.contests)}
          ${target.practice ? `<div style="margin-top:10px;padding:10px 12px;background:#fff9db;border-radius:8px;font-size:12.5px;"><strong>技能库实操建议：</strong>${escapeHtml(target.practice)}</div>` : ''}
        </div>
      `;
    })() : mode === 'cloud' ? `
      <div class="section-card course-cloud-card">
        <div class="section-card-title">
          <span>☁ 从课程走向赛场 · 31 门课程交互词云（点击课程下钻脑图）</span>
          <button id="cloudResetViewBtn" class="px-btn px-btn-ghost px-btn-sm" type="button">↺ 重置视角</button>
        </div>
        ${renderCircularCourseCloud(stats, maxCount)}
      </div>
    ` : `
      <div class="section-card">
        <div class="section-card-title">
          <span>📊 课程关联赛事频次排行（点击任意条柱自动展开径向脑图）</span>
        </div>
        <div class="bar-chart-list">
          ${stats.map((s, idx) => {
            const pct = (s.count / maxCount) * 100;
            const tier = pct >= 65 ? 'is-top' : pct >= 35 ? 'is-mid' : 'is-low';
            return `
              <button type="button" class="bar-row ${tier}" data-bar-course="${escapeHtml(s.name)}" style="--bar-idx:${idx};" aria-label="${s.name}：${s.count}项关联赛事, 点击筛选">
                <span class="bar-label">${escapeHtml(s.name)}</span>
                <div class="bar-track">
                  <div class="bar-fill" style="--bar-w:${pct.toFixed(1)}%;">
                    <span class="bar-shimmer"></span>
                  </div>
                </div>
                <strong class="bar-count" data-count-target="${s.count}">0 项</strong>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `}
  `;

  container.querySelector('#anaModeCloud')?.addEventListener('click', () => {
    state.analysisMode = 'cloud';
    renderAnalysisView(container, state, actions);
  });
  container.querySelector('#anaModeBar')?.addEventListener('click', () => {
    state.analysisMode = 'bar';
    renderAnalysisView(container, state, actions);
  });
  container.querySelector('#anaBackCloud')?.addEventListener('click', () => {
    state.analysisDrillCourse = null;
    renderAnalysisView(container, state, actions);
  });
  container.querySelectorAll('[data-drill-course]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.analysisDrillCourse = btn.dataset.drillCourse;
      renderAnalysisView(container, state, actions);
    });
  });
  container.querySelectorAll('[data-bar-course]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.analysisMode = 'cloud';
      state.analysisDrillCourse = btn.dataset.barCourse;
      renderAnalysisView(container, state, actions);
    });
  });
  container.querySelectorAll('.mindmap-node').forEach(node => {
    node.addEventListener('click', () => {
      actions.openContestDetail(node.dataset.contestId);
    });
  });

  const cloudStage = container.querySelector('.course-cloud-circle-stage');
  if (cloudStage) {
    layoutCompactWordCloud(cloudStage, container.querySelector('#cloudResetViewBtn'));
  }

  // 柱状图数字动态递增滚动动效
  const barCounts = container.querySelectorAll('.bar-count[data-count-target]');
  if (barCounts.length) {
    const startTs = performance.now();
    const animDur = 540;
    const stepCount = (now) => {
      const t = Math.min(1, (now - startTs) / animDur);
      const eased = 1 - Math.pow(1 - t, 3);
      barCounts.forEach(el => {
        const target = Number(el.dataset.countTarget || 0);
        const cur = t >= 1 ? target : Math.max(0, Math.round(target * eased));
        el.textContent = `${cur} 项`;
      });
      if (t < 1 && container.isConnected) requestAnimationFrame(stepCount);
    };
    requestAnimationFrame(stepCount);
  }
}

function renderCircularCourseCloud(stats, maxCount) {
  // 3D 球面交互词云（斐波那契球面分布 + 经纬球体光影 + 拖动 3D 旋转 + 悬停聚焦 + 严格边框内防溢出）
  const items = stats.map((s, idx) => {
    const weight = s.count / Math.max(1, maxCount);
    const fontSize = Math.round(13 + Math.pow(weight, 0.85) * 17); // 13px ~ 30px，球面立体层次清晰且永不拥挤
    let color = '#8e7e75';
    if (weight >= 0.68) color = '#9e1b32';
    else if (weight >= 0.42) color = '#a33747';
    else if (weight >= 0.24) color = '#945256';
    else if (s.count > 0) color = '#8a726c';
    return `
      <button type="button" class="cloud-word-bare" data-drill-course="${escapeHtml(s.name)}"
        style="left:0px;top:0px;font-size:${fontSize}px;color:${color};--w-idx:${idx};--w-weight:${weight.toFixed(3)};"
        title="${escapeHtml(s.name)} · 关联 ${s.count} 项赛事（点击查看径向脑图）">
        <span class="cloud-word-float"><span class="cloud-word-text">${escapeHtml(s.name)}</span><sup class="cloud-word-sup">${s.count}</sup></span>
      </button>
    `;
  });

  return `
    <div class="course-cloud-circle-stage" role="region" aria-label="31门课程 3D 球面交互云图：拖动旋转球面，悬停聚焦放大，滚轮缩放，点击查看赛事关联">
      <svg class="cloud-sphere-backdrop" viewBox="0 0 400 400" aria-hidden="true">
        <defs>
          <radialGradient id="cloudGlobeGrad" cx="36%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
            <stop offset="56%" stop-color="#fcf4ea" stop-opacity="0.62" />
            <stop offset="88%" stop-color="#eadbc8" stop-opacity="0.46" />
            <stop offset="100%" stop-color="#c9a896" stop-opacity="0.32" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="186" fill="url(#cloudGlobeGrad)" stroke="rgba(158, 27, 50, 0.18)" stroke-width="1.6" />
        <ellipse cx="200" cy="200" rx="186" ry="64" fill="none" stroke="rgba(158, 27, 50, 0.11)" stroke-width="1.1" stroke-dasharray="4 5" />
        <ellipse cx="200" cy="200" rx="186" ry="126" fill="none" stroke="rgba(158, 27, 50, 0.08)" stroke-width="1" stroke-dasharray="3 6" />
        <ellipse cx="200" cy="200" rx="68" ry="186" fill="none" stroke="rgba(158, 27, 50, 0.11)" stroke-width="1.1" stroke-dasharray="4 5" />
        <ellipse cx="200" cy="200" rx="132" ry="186" fill="none" stroke="rgba(158, 27, 50, 0.08)" stroke-width="1" stroke-dasharray="3 6" />
      </svg>
      <div class="course-cloud-inner">
        ${items.join('')}
      </div>
      <div class="cloud-stage-hint">🌐 拖动 3D 旋转球面 · 悬停聚焦 · 滚轮缩放 · 点击下钻脑图</div>
    </div>
  `;
}

function layoutCompactWordCloud(stage, resetBtn) {
  const inner = stage.querySelector('.course-cloud-inner');
  const globeSvg = stage.querySelector('.cloud-sphere-backdrop');
  const words = Array.from(stage.querySelectorAll('.cloud-word-bare'));
  if (!inner || !words.length) return;

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  let nodes = [];
  let stageW = 0;
  let stageH = 0;
  let sphereRx = 160;
  let sphereRy = 148;
  let rotX = 0.08;
  let rotY = 0;
  let velX = 0;
  let velY = 0.0028; // 舒缓优雅的 3D 球面自转
  let userZoom = 1;
  let dragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let hoveredNode = null;
  let rafId = null;

  const measureAndInit = () => {
    stageW = stage.clientWidth;
    stageH = stage.clientHeight || 440;
    if (!stageW) {
      requestAnimationFrame(measureAndInit);
      return;
    }

    const n = words.length;
    let maxHalfW = 46;
    let maxHalfH = 16;
    nodes = words.map((el, i) => {
      const w = el.offsetWidth || 76;
      const h = el.offsetHeight || 24;
      if (w / 2 > maxHalfW) maxHalfW = w / 2;
      if (h / 2 > maxHalfH) maxHalfH = h / 2;
      // 斐波那契球面以 +Z 为北极，让权重最高的交大核心课程天然位于正对用户的球面中央！
      const z = 1 - ((i + 0.5) * 2) / n;
      const ringR = Math.sqrt(Math.max(0, 1 - z * z));
      const theta = i * goldenAngle;
      return {
        el,
        w,
        h,
        x0: Math.cos(theta) * ringR,
        y0: Math.sin(theta) * ringR,
        z0: z
      };
    });

    // 严格根据容器尺寸与最长词宽计算球体半径，确保旋转与悬停放大均 100% 不超出边框！
    const padX = 18;
    const padTop = 18;
    const padBottom = 38; // 为底部提示条留出干净空间
    const safeHalfW = Math.max(110, stageW / 2 - padX);
    const safeHalfH = Math.max(110, (stageH - padTop - padBottom) / 2);
    const maxRy = Math.max(88, safeHalfH - maxHalfH * 1.15);
    const maxRx = Math.max(105, safeHalfW - maxHalfW * 1.05);
    sphereRy = Math.min(168, maxRy);
    sphereRx = Math.min(sphereRy * 1.28, maxRx);

    if (globeSvg) {
      const gW = Math.round(sphereRx * 2 + 24);
      const gH = Math.round(sphereRy * 2 + 24);
      globeSvg.style.width = `${gW}px`;
      globeSvg.style.height = `${gH}px`;
    }

    stage.classList.add('is-ready');
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const renderSphere = () => {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const rx = sphereRx * userZoom;
    const ry = sphereRy * userZoom;
    const focal = 2.65; // 适度透视张力，强化近大远小的真实球面感
    const centerOffsetY = -8; // 略微上移，避开底部操作提示条

    const minBoundX = -stageW / 2 + 12;
    const maxBoundX = stageW / 2 - 12;
    const minBoundY = -stageH / 2 + 14;
    const maxBoundY = stageH / 2 - 34;

    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i];
      // 先绕 Y 轴旋转，再绕 X 轴俯仰
      const x1 = nd.x0 * cosY - nd.z0 * sinY;
      const z1 = nd.x0 * sinY + nd.z0 * cosY;
      const y2 = nd.y0 * cosX - z1 * sinX;
      const z2 = nd.y0 * sinX + z1 * cosX;

      const persp = focal / (focal - z2);
      const depth = (z2 + 1) * 0.5; // 0（背面最远）.. 1（正面最近）
      const isHovered = hoveredNode === nd;

      // 正面放大清晰，背面微缩柔化，形成强立体球面纵深
      const baseSc = 0.64 + depth * 0.44;
      const sc = isHovered ? Math.min(1.24, Math.max(1.12, baseSc * 1.18)) : baseSc;
      const opacity = isHovered ? 1 : (0.32 + Math.pow(depth, 1.35) * 0.68);
      const zIdx = isHovered ? 80 : Math.round(10 + depth * 50);

      let sx = x1 * rx * (0.86 + 0.14 * persp);
      let sy = centerOffsetY + y2 * ry * (0.86 + 0.14 * persp);

      // 逐词实时边框硬夹紧：无论旋转到何角度或悬停放大，文字边缘均 100% 落在容器边框内！
      const effHalfW = (nd.w * sc) / 2;
      const effHalfH = (nd.h * sc) / 2;
      if (minBoundX + effHalfW < maxBoundX - effHalfW) {
        sx = Math.max(minBoundX + effHalfW, Math.min(maxBoundX - effHalfW, sx));
      } else {
        sx = 0;
      }
      if (minBoundY + effHalfH < maxBoundY - effHalfH) {
        sy = Math.max(minBoundY + effHalfH, Math.min(maxBoundY - effHalfH, sy));
      } else {
        sy = centerOffsetY;
      }

      nd.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      nd.el.style.opacity = opacity.toFixed(3);
      nd.el.style.zIndex = String(zIdx);
      nd.el.style.filter = isHovered
        ? 'drop-shadow(0 3px 8px rgba(158, 27, 50, 0.28))'
        : (depth < 0.28 ? 'blur(0.45px)' : 'none');
      nd.el.style.pointerEvents = depth > 0.18 || isHovered ? 'auto' : 'none';
    }
  };

  const tick = () => {
    if (!stage.isConnected) {
      rafId = null;
      return;
    }
    if (!dragging) {
      if (hoveredNode) {
        // 悬停时阻尼平稳减速，方便精准点击
        velX *= 0.82;
        velY *= 0.82;
      } else {
        // 惯性衰减后维持柔和 3D 球面慢速自转
        velX *= 0.94;
        velY = velY * 0.94 + 0.0026 * 0.06;
      }
      rotY += velY;
      rotX = Math.max(-0.95, Math.min(0.95, rotX + velX));
    }
    renderSphere();
    rafId = requestAnimationFrame(tick);
  };

  words.forEach((el, idx) => {
    el.addEventListener('pointerenter', () => {
      hoveredNode = nodes[idx] || null;
    });
    el.addEventListener('pointerleave', () => {
      if (hoveredNode === nodes[idx]) hoveredNode = null;
    });
    // 防止拖动旋转松手时误触点击下钻
    el.addEventListener('click', e => {
      if (dragMoved) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  });

  // 鼠标拖动 3D 自由旋转球面 + 滚轮柔和缩放（缩放受边框硬限制保护）
  stage.addEventListener('pointerdown', e => {
    dragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    velX = 0;
    velY = 0;
    stage.classList.add('is-dragging');
  });

  const onMove = e => {
    if (!dragging || !stage.isConnected) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    velY = dx * 0.0068;
    velX = -dy * 0.0058;
    rotY += velY;
    rotX = Math.max(-1.05, Math.min(1.05, rotX + velX));
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    if (dragMoved) {
      setTimeout(() => { dragMoved = false; }, 60);
    }
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.07 : 0.93;
    userZoom = Math.max(0.78, Math.min(1.16, userZoom * factor));
  }, { passive: false });

  resetBtn?.addEventListener('click', () => {
    rotX = 0.08;
    rotY = 0;
    velX = 0;
    velY = 0.0028;
    userZoom = 1;
    hoveredNode = null;
  });

  measureAndInit();
}

// ==================== 3. 课程技能库：Tab 3 年级备赛路线 (#gradeRoutes) ====================
export function renderGradeRoutesView(container, state, actions) {
  const g = state.gradeRoute;
  const info = GRADE_ROUTES[g.grade];
  const matched = CONTESTS_49.filter(c => {
    if (!c.grades.includes(g.grade)) return false;
    if (g.direction !== 'all' && c.dir !== g.direction) return false;
    if (g.course !== 'all' && !c.courses.includes(g.course)) return false;
    return true;
  });
  const showCount = g.expanded ? matched.length : 6;

  container.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
      ${GRADES.map(gr => `
        <button type="button" class="px-btn ${g.grade === gr ? 'px-btn-blue' : ''}" data-route-grade="${gr}">
          🎓 ${gr} · ${GRADE_ROUTES[gr].slogan}
        </button>
      `).join('')}
    </div>

    <div class="section-card" style="background:linear-gradient(135deg,#eef6ff,#ffffff);border-color:#a5d8ff;">
      <div class="section-card-title">
        <span>🧭 ${g.grade}阶段策略：${info.slogan}</span>
        <span class="pill" style="background:#2d7ff9;color:#fff;">${info.badge}</span>
      </div>
      <ol style="margin:6px 0 10px;padding-left:20px;line-height:1.8;font-size:13.5px;font-weight:600;">
        ${info.steps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
      </ol>
      <div style="font-size:12.5px;color:#4a5568;">💡 ${escapeHtml(info.tip)}</div>
    </div>

    <div class="filter-bar">
      <select id="routeDirSel" class="px-select">
        <option value="all">全部感兴趣的方向</option>
        ${DIRECTIONS.map(d => `<option value="${d}" ${g.direction === d ? 'selected' : ''}>${d}</option>`).join('')}
      </select>
      <select id="routeCourseSel" class="px-select">
        <option value="all">全部已学课程</option>
        ${COURSES_31.map(c => `<option value="${c.name}" ${g.course === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
      </select>
      <span style="margin-left:auto;font-size:12px;font-weight:800;color:#1b56b8;">适配 ${matched.length} 项竞赛</span>
    </div>

    <div class="match-card-grid">
      ${matched.slice(0, showCount).map(c => {
        const meta = DIRECTION_META[c.dir];
        const inCmp = state.compareIds.includes(c.id);
        return `
          <div class="match-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="pill" style="background:${meta.bg};color:${meta.color};">${meta.icon} ${c.dir}</span>
              <span class="pill">${c.format} · 推荐 ${c.scores.recommend}★</span>
            </div>
            <button type="button" data-open-detail="${c.id}" style="background:none;border:none;padding:0;text-align:left;font-size:15px;font-weight:800;color:#182338;cursor:pointer;">
              ${escapeHtml(c.name)} →
            </button>
            <div style="font-size:12px;color:#4a5568;">关联课程：${c.courses.join('、')}</div>
            <div style="font-size:12px;color:#1b56b8;font-weight:700;">${c.regEdition}报名：${c.regWindow}</div>
            <div style="margin-top:auto;display:flex;gap:8px;padding-top:6px;">
              <button type="button" class="px-btn px-btn-sm" data-open-detail="${c.id}">查看详情</button>
              <button type="button" class="px-btn px-btn-sm ${inCmp ? 'px-btn-green' : 'px-btn-blue'}" data-cmp-id="${c.id}">
                ${inCmp ? '移出对比 ✓' : '＋ 加入对比'}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    ${matched.length > showCount ? `
      <div style="text-align:center;margin-top:14px;">
        <button id="routeExpandBtn" class="px-btn px-btn-amber" type="button">查看其余 ${matched.length - showCount} 项 ▾</button>
      </div>
    ` : ''}
  `;

  container.querySelectorAll('[data-route-grade]').forEach(btn => {
    btn.addEventListener('click', () => {
      g.grade = btn.dataset.routeGrade;
      g.expanded = false;
      renderGradeRoutesView(container, state, actions);
    });
  });
  container.querySelector('#routeDirSel')?.addEventListener('change', e => {
    g.direction = e.target.value;
    g.expanded = false;
    renderGradeRoutesView(container, state, actions);
  });
  container.querySelector('#routeCourseSel')?.addEventListener('change', e => {
    g.course = e.target.value;
    g.expanded = false;
    renderGradeRoutesView(container, state, actions);
  });
  container.querySelector('#routeExpandBtn')?.addEventListener('click', () => {
    g.expanded = true;
    renderGradeRoutesView(container, state, actions);
  });

  bindCommonCardEvents(container, state, actions, () => renderGradeRoutesView(container, state, actions));
}

// ==================== 4. 报名与赛程日历 (#calendar) ====================
export function renderCalendarView(container, state, actions) {
  const cal = state.calendar;
  const year = cal.year;
  const mode = cal.mode; // 'reg' | 'match'
  const selectedMonth = cal.month; // 0 = 全年, 1..12

  const records = [];
  CONTESTS_49.forEach(c => {
    if (mode === 'reg') {
      const startY = Number(c.regStart.slice(0, 4));
      const endY = Number(c.regEnd.slice(0, 4));
      if (startY === year || endY === year) {
        const startM = startY < year ? 1 : Number(c.regStart.slice(5, 7));
        const endM = endY > year ? 12 : Number(c.regEnd.slice(5, 7));
        records.push({
          contest: c, startDate: c.regStart, endDate: c.regEnd,
          startM, endM, badge: '报名窗口', stage: `${c.regEdition}报名`, kind: 'reg'
        });
      }
    } else {
      c.matchDates.filter(m => m.year === year).forEach(m => {
        const mon = Number(m.date.slice(5, 7));
        records.push({
          contest: c, startDate: m.date, endDate: m.date,
          startM: mon, endM: mon, badge: m.kind === 'final' ? '决赛 / 答辩' : '比赛节点',
          stage: m.stage, kind: m.kind
        });
      });
    }
  });

  const monthCounts = Array(13).fill(0);
  records.forEach(r => {
    for (let m = r.startM; m <= r.endM; m++) monthCounts[m]++;
  });
  const maxM = Math.max(1, ...monthCounts.slice(1));

  const visible = selectedMonth === 0
    ? records
    : records.filter(r => selectedMonth >= r.startM && selectedMonth <= r.endM);
  visible.sort((a, b) => a.startDate.localeCompare(b.startDate));

  // 动态计算精确到“日”的时间轴区间（全年按 365/366 天精准定位；选中单月时自动放大为该月 1 日～月末的逐日刻度！）
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInYear = isLeap ? 366 : 365;
  const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const toUtcDayMs = (iso) => {
    const [yy, mm, dd] = iso.split('-').map(Number);
    return Date.UTC(yy, (mm || 1) - 1, dd || 1);
  };
  const fmtShortDate = (iso) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;

  const viewStartMs = selectedMonth === 0
    ? Date.UTC(year, 0, 1)
    : Date.UTC(year, selectedMonth - 1, 1);
  const viewDays = selectedMonth === 0 ? daysInYear : daysInMonth(year, selectedMonth);
  const viewEndMs = viewStartMs + viewDays * 86400000;

  const todayStr = getShanghaiTodayStr();
  const [todayY, todayM, todayD] = todayStr.split('-').map(Number);
  const todayMs = Date.UTC(todayY, todayM - 1, todayD);
  const todayPercent = (todayMs >= viewStartMs && todayMs < viewEndMs)
    ? ((todayMs - viewStartMs) / (viewEndMs - viewStartMs)) * 100
    : null;

  const monthTickLabels = selectedMonth === 0
    ? Array.from({ length: 12 }, (_, i) => `<span>${i + 1}月</span>`).join('')
    : (() => {
        const ticks = [1, 5, 10, 15, 20, 25, viewDays];
        return ticks.map(d => {
          const pct = ((d - 0.5) / viewDays) * 100;
          return `<span class="gantt-day-tick" style="left:${pct.toFixed(1)}%;">${d}日</span>`;
        }).join('');
      })();

  container.innerHTML = `
    <div class="filter-bar">
      <button id="calModeReg" class="px-btn px-btn-sm ${mode === 'reg' ? 'px-btn-blue' : ''}" type="button">📝 报名时间</button>
      <button id="calModeMatch" class="px-btn px-btn-sm ${mode === 'match' ? 'px-btn-blue' : ''}" type="button">🏁 比赛时间</button>
      <select id="calYearSel" class="px-select">
        <option value="2026" ${year === 2026 ? 'selected' : ''}>2026 年日期记录</option>
        <option value="2025" ${year === 2025 ? 'selected' : ''}>2025 年日期记录</option>
      </select>
      <span style="margin-left:auto;font-size:12px;font-weight:800;color:#1b56b8;">
        当前展示 ${visible.length} 条记录（上海时间基准 · 今天 ${todayStr}）
      </span>
    </div>

    <div style="font-size:12px;font-weight:700;color:#4a5568;margin-bottom:6px;">月份分布 · 点击单月可自动放大至「逐日刻度视图」</div>
    <div class="month-heat-grid">
      <button type="button" class="heat-pill ${selectedMonth === 0 ? 'active' : ''}" data-cal-month="0">
        全年<br/><span style="color:#1b56b8;">${records.length}</span>
      </button>
      ${Array.from({ length: 12 }, (_, idx) => {
        const m = idx + 1;
        const cnt = monthCounts[m];
        const alpha = cnt === 0 ? 0.05 : 0.14 + (cnt / maxM) * 0.65;
        return `
          <button type="button" class="heat-pill ${selectedMonth === m ? 'active' : ''}" data-cal-month="${m}"
            style="background:rgba(45,127,249,${alpha.toFixed(2)});color:${alpha > 0.45 ? '#fff' : '#1e2430'};">
            ${String(m).padStart(2, '0')}月<br/>${cnt}
          </button>
        `;
      }).join('')}
    </div>

    <div class="gantt-wrap">
      <div style="font-weight:800;font-size:13.5px;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
        <span>${year} 年${selectedMonth === 0 ? '全年（精确到日）' : ` ${selectedMonth} 月逐日精细`}${mode === 'reg' ? '报名窗口' : '比赛节点'}时间轴</span>
        <span style="font-size:11.5px;color:#e03131;">${todayPercent !== null ? `| 垂直红线：今天 ${todayStr}` : `上海时间今天：${todayStr}`}</span>
      </div>
      <div class="gantt-grid">
        <div class="gantt-row" style="font-size:11px;font-weight:800;color:#4a5568;">
          <span>赛事名称（点击进详情）</span>
          ${selectedMonth === 0
            ? `<div style="display:grid;grid-template-columns:repeat(12,1fr);text-align:center;">${monthTickLabels}</div>`
            : `<div class="gantt-day-header">${monthTickLabels}</div>`}
        </div>
        ${visible.slice(0, 26).map(r => {
          const sMs = Math.max(viewStartMs, toUtcDayMs(r.startDate));
          const eMs = Math.min(viewEndMs, toUtcDayMs(r.endDate) + 86400000);
          const leftPct = Math.max(0, Math.min(99, ((sMs - viewStartMs) / (viewEndMs - viewStartMs)) * 100));
          const spanDays = Math.max(1, Math.round((eMs - sMs) / 86400000));
          const widthPct = Math.max(selectedMonth === 0 ? 0.9 : 2.8, Math.min(100 - leftPct, (spanDays / viewDays) * 100));
          const isSingleDay = r.startDate === r.endDate;
          const color = r.kind === 'final' ? '#c92a2a' : (r.kind === 'reg' ? '#2b6cb0' : '#d97706');
          const dateLabel = isSingleDay
            ? fmtShortDate(r.startDate)
            : `${fmtShortDate(r.startDate)}–${fmtShortDate(r.endDate)}`;
          const labelRightSide = (leftPct + (isSingleDay ? 0 : widthPct)) < 78;
          return `
            <div class="gantt-row">
              <button type="button" data-open-detail="${r.contest.id}" style="background:none;border:none;padding:0;text-align:left;font-size:12px;font-weight:700;color:#1b56b8;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(r.contest.name)}">
                ${escapeHtml(r.contest.name)}
              </button>
              <div class="gantt-track ${selectedMonth === 0 ? 'gantt-track-year' : 'gantt-track-month'}" style="${selectedMonth > 0 ? `--days:${viewDays};` : ''}">
                ${todayPercent !== null ? `<div class="gantt-today-line" style="left:${todayPercent.toFixed(2)}%"></div>` : ''}
                ${isSingleDay ? `
                  <span class="gantt-pin" style="left:${leftPct.toFixed(2)}%;--pin-c:${color};"
                    title="${escapeHtml(r.contest.name)} · ${escapeHtml(r.stage)} (${r.startDate})"
                    aria-label="${escapeHtml(r.contest.name)} ${escapeHtml(r.stage)} ${r.startDate}"></span>
                  <span class="gantt-date-tag ${labelRightSide ? '' : 'is-left'}" style="left:${leftPct.toFixed(2)}%;color:${color};">${dateLabel}</span>
                ` : `
                  <div class="gantt-bar" style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;background:${color};"
                    title="${escapeHtml(r.contest.name)} · ${escapeHtml(r.stage)} (${r.startDate} ~ ${r.endDate}，共 ${spanDays} 天)"
                    aria-label="${escapeHtml(r.contest.name)} ${escapeHtml(r.stage)} ${r.startDate} 至 ${r.endDate}"></div>
                  <span class="gantt-date-tag ${labelRightSide ? '' : 'is-left'}" style="left:${(labelRightSide ? (leftPct + widthPct) : leftPct).toFixed(2)}%;color:${color};">${dateLabel}</span>
                `}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="match-card-grid">
      ${visible.map(r => `
        <div class="match-card" style="padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="pill" style="background:${r.kind === 'final' ? '#ffe3e3' : '#e7f5ff'};color:${r.kind === 'final' ? '#c92a2a' : '#1864ab'};">${r.badge}</span>
            <strong style="font-size:12px;color:#4a5568;">${r.startDate === r.endDate ? r.startDate : `${r.startDate} ~ ${r.endDate}`}</strong>
          </div>
          <div style="font-weight:800;font-size:14px;">${escapeHtml(r.contest.name)}</div>
          <div style="font-size:12px;color:#4a5568;">${escapeHtml(r.stage)} · ${r.contest.dir}</div>
          <div style="display:flex;gap:8px;margin-top:4px;">
            <button type="button" class="px-btn px-btn-sm" data-open-detail="${r.contest.id}">赛事详情 →</button>
            <a class="px-btn px-btn-ghost px-btn-sm" href="${r.contest.website}" target="_blank" rel="noopener noreferrer">赛程来源 ↗</a>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.querySelector('#calModeReg')?.addEventListener('click', () => { cal.mode = 'reg'; renderCalendarView(container, state, actions); });
  container.querySelector('#calModeMatch')?.addEventListener('click', () => { cal.mode = 'match'; renderCalendarView(container, state, actions); });
  container.querySelector('#calYearSel')?.addEventListener('change', e => { cal.year = Number(e.target.value); renderCalendarView(container, state, actions); });
  container.querySelectorAll('[data-cal-month]').forEach(btn => {
    btn.addEventListener('click', () => { cal.month = Number(btn.dataset.calMonth); renderCalendarView(container, state, actions); });
  });
  bindCommonCardEvents(container, state, actions, () => renderCalendarView(container, state, actions));
}

// ==================== 5. 交大参考留言板：Tab 1 交大参赛参考 (#sjtuGuide) ====================
export function renderSjtuGuideView(container, state, actions) {
  const years = ['全部年份', 2026, 2025, 2024, 2023, 2021];
  const selYear = state.sjtuYear;
  const filteredAwards = selYear === '全部年份'
    ? SJTU_AWARDS_34
    : SJTU_AWARDS_34.filter(a => a.year === selYear);

  container.innerHTML = `
    <div class="bulletin-board-banner">
      <div style="font-weight:900;font-size:15px;color:#7c4a12;margin-bottom:4px;">📌 交大计算机学院 · 竞赛公告与学长留言板</div>
      <div style="font-size:12.5px;color:#5c3a14;">聚合交大校内科创平台、2027 届推免特长生与学院认定政策、34 条可核实全国赛战绩与 13 项溯源档案。</div>
    </div>

    <div class="policy-cards-grid">
      ${SJTU_POLICY_LINKS.map(p => `
        <div class="policy-note-card">
          <div class="policy-pin"></div>
          <span class="pill" style="background:#ffe3e3;color:#a71930;margin-bottom:6px;">${escapeHtml(p.badge)}</span>
          <h4 style="margin:4px 0 6px;font-size:14.5px;">${escapeHtml(p.title)}</h4>
          <p style="margin:0 0 10px;font-size:12.5px;color:#4a5568;line-height:1.5;">${escapeHtml(p.desc)}</p>
          <a class="px-btn px-btn-amber px-btn-sm" href="${p.url}" target="_blank" rel="noopener noreferrer">官方直达 ↗</a>
        </div>
      `).join('')}
    </div>

    <div class="section-card">
      <div class="section-card-title">
        <span>🏆 交大历年全国竞赛获奖统计（共 34 条公开记录）</span>
        <select id="sjtuYearSel" class="px-select">
          ${years.map(y => `<option value="${y}" ${String(selYear) === String(y) ? 'selected' : ''}>${y === '全部年份' ? '全部年份（34条）' : `${y} 年`}</option>`).join('')}
        </select>
      </div>
      <div class="sjtu-stats-split">
        <div style="background:#fbf9f2;border:1.5px solid #e6dec8;border-radius:10px;padding:12px;">
          ${renderAwardsDonutSvg(filteredAwards)}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow-y:auto;">
          ${filteredAwards.map(a => `
            <div style="padding:10px 12px;border:1.5px solid #e9ecef;border-radius:8px;background:#fff;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                <span class="pill" style="background:#fff3bf;color:#ad5700;">${a.year} 年</span>
                <strong style="font-size:12.5px;color:#a71930;">${escapeHtml(a.award)}</strong>
              </div>
              <div style="font-weight:800;font-size:13.5px;margin-bottom:3px;">${escapeHtml(a.contestName)}</div>
              <div style="font-size:12px;color:#4a5568;margin-bottom:6px;">队伍：${escapeHtml(a.team)} · ${escapeHtml(a.note)}</div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="px-btn px-btn-sm" data-open-detail="${a.contestId}">查看赛事目录 →</button>
                <a class="px-btn px-btn-ghost px-btn-sm" href="${a.source}" target="_blank" rel="noopener noreferrer">公开来源 ↗</a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="section-card">
      <div class="section-card-title"><span>📜 已核实的交大参赛记录索引（13 项可溯源赛事）</span></div>
      <div class="match-card-grid">
        ${SJTU_VERIFIED_13.map(v => `
          <div class="match-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="pill" style="background:#d3f9d8;color:#2b8a3e;">已核实 ${v.years.join('、')}</span>
            </div>
            <div style="font-weight:800;font-size:14px;">${escapeHtml(v.name)}</div>
            <div style="font-size:12.5px;color:#4a5568;line-height:1.5;">${escapeHtml(v.summary)}</div>
            <div style="margin-top:auto;display:flex;gap:8px;padding-top:6px;">
              <button type="button" class="px-btn px-btn-sm" data-open-detail="${v.contestId}">赛事详情 →</button>
              <a class="px-btn px-btn-ghost px-btn-sm" href="${v.evidenceUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.evidenceTitle)} ↗</a>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  container.querySelector('#sjtuYearSel')?.addEventListener('change', e => {
    state.sjtuYear = e.target.value === '全部年份' ? '全部年份' : Number(e.target.value);
    renderSjtuGuideView(container, state, actions);
  });
  bindCommonCardEvents(container, state, actions, () => renderSjtuGuideView(container, state, actions));
}

// ==================== 6. 交大参考留言板：Tab 2 全国竞赛成绩核查 (#participation) ====================
export function renderParticipationView(container, state, actions) {
  const kw = (state.participationQuery || '').trim().toLowerCase();
  const list = CONTESTS_49.filter(c => !kw || `${c.name} ${c.dir} ${c.resultStatus} ${c.sjtuAwardSummary}`.toLowerCase().includes(kw));

  container.innerHTML = `
    <div class="filter-bar">
      <input id="partSearch" class="px-input" type="search" placeholder="查找赛事名称或关键词…" value="${escapeHtml(state.participationQuery)}" />
      <button id="downloadJsonBtn" class="px-btn px-btn-blue px-btn-sm" type="button">⬇ 下载成绩资料 (JSON)</button>
      <button id="downloadAuditBtn" class="px-btn px-btn-amber px-btn-sm" type="button">⬇ 核对记录 (Markdown)</button>
      <span style="margin-left:auto;font-size:12px;font-weight:800;color:#1b56b8;">
        核对至 2026-12-09 · 显示 ${list.length} / 49 项赛事
      </span>
    </div>

    ${list.length === 0 ? '<div class="section-card" style="text-align:center;padding:30px;">没有匹配的赛事。</div>' : `
      <div class="match-card-grid">
        ${list.map(c => `
          <div class="match-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="pill" style="background:#d3f9d8;color:#2b8a3e;">${escapeHtml(c.resultStatus)}</span>
              <span style="font-size:11.5px;color:#6c757d;">#${c.catalogNo}</span>
            </div>
            <div style="font-weight:800;font-size:14px;">${escapeHtml(c.name)}</div>
            <div style="font-size:12.5px;color:#4a5568;line-height:1.5;">${escapeHtml(c.sjtuAwardSummary)}</div>
            <div style="margin-top:auto;display:flex;gap:8px;padding-top:6px;">
              <button type="button" class="px-btn px-btn-sm" data-open-detail="${c.id}">赛事详情 →</button>
              <a class="px-btn px-btn-ghost px-btn-sm" href="${c.website}" target="_blank" rel="noopener noreferrer">成绩来源/官网 ↗</a>
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;

  const partSearchEl = container.querySelector('#partSearch');
  if (partSearchEl) {
    let composing = false;
    const applyPartSearch = () => {
      state.participationQuery = partSearchEl.value;
      renderParticipationView(container, state, actions);
      const inp = container.querySelector('#partSearch');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };
    partSearchEl.addEventListener('compositionstart', () => { composing = true; });
    partSearchEl.addEventListener('compositionend', () => { composing = false; applyPartSearch(); });
    partSearchEl.addEventListener('input', e => {
      if (composing || e.isComposing) return;
      applyPartSearch();
    });
  }

  container.querySelector('#downloadJsonBtn')?.addEventListener('click', () => {
    const payload = JSON.stringify({
      verifiedAt: '2026-12-09',
      totalContests: CONTESTS_49.length,
      sjtuAwardsCount: SJTU_AWARDS_34.length,
      contests: CONTESTS_49.map(c => ({ id: c.id, name: c.name, dir: c.dir, resultStatus: c.resultStatus, sjtuAwardSummary: c.sjtuAwardSummary, website: c.website })),
      sjtuAwards: SJTU_AWARDS_34
    }, null, 2);
    actions.downloadFile('competition-results.json', payload, 'application/json;charset=utf-8');
  });

  container.querySelector('#downloadAuditBtn')?.addEventListener('click', () => {
    const md = [
      '# 竞途 · 全国竞赛成绩核对记录（2026-12-09）',
      '',
      `共核对 **${CONTESTS_49.length}** 项竞赛与 **${SJTU_AWARDS_34.length}** 条上海交通大学公开获奖记录。`,
      '',
      '| 序号 | 赛事名称 | 方向 | 成绩发布核查状态 | 交大记录摘要 |',
      '| :---: | :--- | :--- | :--- | :--- |',
      ...CONTESTS_49.map(c => `| ${c.catalogNo} | ${c.name} | ${c.dir} | ${c.resultStatus} | ${c.sjtuAwardSummary} |`)
    ].join('\n');
    actions.downloadFile('results-audit.md', md, 'text/markdown;charset=utf-8');
  });

  bindCommonCardEvents(container, state, actions, () => renderParticipationView(container, state, actions));
}

function bindCommonCardEvents(container, state, actions, rerender) {
  container.querySelectorAll('[data-open-detail]').forEach(btn => {
    btn.addEventListener('click', () => actions.openContestDetail(btn.dataset.openDetail));
  });
  container.querySelectorAll('[data-cmp-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      actions.toggleCompare(btn.dataset.cmpId);
      rerender();
    });
  });
}
