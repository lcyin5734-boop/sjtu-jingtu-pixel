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
            const totalCells = 80;
            const filledCells = s.count > 0 ? Math.max(3, Math.min(totalCells, Math.round((pct / 100) * totalCells))) : 0;
            const cellsHtml = Array.from({ length: totalCells }, () => '<span class="bar-cell"></span>').join('');
            return `
              <button type="button" class="bar-row ${tier}" data-bar-course="${escapeHtml(s.name)}" data-filled-cells="${filledCells}" aria-label="${s.name}：${s.count}项关联赛事, 点击筛选">
                <span class="bar-label">${escapeHtml(s.name)}</span>
                <div class="bar-track" aria-hidden="true">
                  ${cellsHtml}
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

  // 柱状图确定性逐粒点亮加载动效（rAF 精确逐格点亮，无半粒、无闪动、绝不漏格）
  const barRows = Array.from(container.querySelectorAll('.bar-row[data-filled-cells]'));
  if (barRows.length) {
    const rowMeta = barRows.map((row, idx) => ({
      cells: Array.from(row.querySelectorAll('.bar-cell')),
      targetCells: Number(row.dataset.filledCells || 0),
      lit: 0,
      countEl: row.querySelector('.bar-count[data-count-target]'),
      targetCount: Number(row.querySelector('.bar-count[data-count-target]')?.dataset.countTarget || 0),
      delay: Math.min(idx * 16, 260)
    }));
    const startTs = performance.now();
    const rowDur = 640;
    const stepBars = (now) => {
      if (!container.isConnected) return;
      const elapsed = now - startTs;
      let allDone = true;
      for (const r of rowMeta) {
        const localT = Math.max(0, Math.min(1, (elapsed - r.delay) / rowDur));
        if (localT < 1) allDone = false;
        const wantCells = localT >= 1 ? r.targetCells : Math.floor(localT * r.targetCells);
        while (r.lit < wantCells && r.lit < r.cells.length) {
          r.cells[r.lit].classList.add('is-lit');
          r.lit += 1;
        }
        if (r.countEl) {
          const cur = localT >= 1 ? r.targetCount : Math.round(r.targetCount * localT);
          r.countEl.textContent = `${cur} 项`;
        }
      }
      if (!allDone) requestAnimationFrame(stepBars);
    };
    requestAnimationFrame(stepBars);
  }
}

// 31 门课程专属设计师色板（复古矿物颜料与宝石色系，31 色互不重复、层次鲜明、与暖羊皮纸底色高级协调）
const COURSE_PALETTE_31 = [
  '#a61b34', '#1d4e89', '#1f7a5c', '#c85a17', '#6c3b9c', '#0f6e8c', '#b33951', '#2f6f3e',
  '#b87814', '#3b4fa8', '#8c2f4b', '#197278', '#9b4d26', '#5a4294', '#2c6e8a', '#a84432',
  '#3d7c47', '#8a5a19', '#45588c', '#9e3568', '#1e7e6c', '#b55e2c', '#63488a', '#2b6b78',
  '#8f3b3b', '#4e7a34', '#a16c24', '#3f6396', '#7d3c6a', '#2a7866', '#7a4f38'
];

function renderCircularCourseCloud(stats, maxCount) {
  // 上一版本全横向优雅词云 + 31 门课程专属独立配色 + 鱼眼聚焦防越界夹紧 + 轻量高级底纹设计
  const items = stats.map((s, idx) => {
    const weight = s.count / Math.max(1, maxCount);
    const fontSize = Math.round(14 + Math.pow(weight, 0.86) * 23); // 14px ~ 37px
    const color = COURSE_PALETTE_31[idx % COURSE_PALETTE_31.length];
    const floatDur = (3.9 + (idx % 7) * 0.44).toFixed(2);
    const floatDelay = (-((idx * 0.63) % 4.6)).toFixed(2);
    const floatAmp = (1.5 + (idx % 3) * 0.7).toFixed(1);
    return `
      <button type="button" class="cloud-word-bare" data-drill-course="${escapeHtml(s.name)}"
        style="left:0px;top:0px;font-size:${fontSize}px;color:${color};--word-color:${color};--w-idx:${idx};--w-weight:${weight.toFixed(3)};--float-dur:${floatDur}s;--float-delay:${floatDelay}s;--float-amp:${floatAmp}px;"
        title="${escapeHtml(s.name)} · 关联 ${s.count} 项赛事（点击查看径向脑图）">
        <span class="cloud-word-float"><span class="cloud-word-text">${escapeHtml(s.name)}</span><sup class="cloud-word-sup">${s.count}</sup></span>
      </button>
    `;
  });

  return `
    <div class="course-cloud-circle-stage" role="region" aria-label="31门课程交互云图：悬停触发鱼眼聚焦，拖动平移，滚轮缩放，点击查看赛事关联">
      <div class="cloud-stage-ornament" aria-hidden="true"></div>
      <div class="course-cloud-inner">
        ${items.join('')}
      </div>
      <div class="cloud-stage-hint">✦ 悬停鱼眼放大 · 拖动平移 · 滚轮缩放 · 点击下钻脑图</div>
    </div>
  `;
}

function layoutCompactWordCloud(stage, resetBtn) {
  const inner = stage.querySelector('.course-cloud-inner');
  const words = Array.from(stage.querySelectorAll('.cloud-word-bare'));
  if (!inner || !words.length) return;

  let baseScale = 1;
  let maxSafeZoom = 1.15;
  let panX = 0;
  let panY = 0;
  let userZoom = 1;
  let cloudW = 500;
  let cloudH = 300;
  let placed = [];

  const clampPan = () => {
    const stageW = stage.clientWidth || 720;
    const stageH = stage.clientHeight || 440;
    const s = baseScale * userZoom;
    const halfSpanW = (cloudW * s) / 2;
    const halfSpanH = (cloudH * s) / 2;
    const maxPanX = Math.max(0, stageW / 2 - halfSpanW - 16);
    const maxPanYTop = Math.max(0, stageH / 2 - halfSpanH - 16);
    const maxPanYBot = Math.max(0, stageH / 2 - halfSpanH - 36);
    panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
    panY = Math.max(-maxPanYTop, Math.min(maxPanYBot, panY));
  };

  const applyTransform = () => {
    clampPan();
    const s = baseScale * userZoom;
    inner.style.transform = `translate(${panX.toFixed(1)}px, ${panY.toFixed(1)}px) scale(${s.toFixed(3)})`;
  };

  const run = () => {
    const stageW = stage.clientWidth;
    if (!stageW) {
      requestAnimationFrame(run);
      return;
    }

    const padX = 12;
    const padY = 7;
    const aspect = Math.max(1.24, Math.min(1.62, stageW / 540));
    const goldenAngle = 2.399963229728653;
    placed = [];

    const overlaps = (x, y, hw, hh) => {
      for (let i = 0; i < placed.length; i += 1) {
        const b = placed[i];
        if (Math.abs(x - b.x) < hw + b.hw && Math.abs(y - b.y) < hh + b.hh) {
          return true;
        }
      }
      return false;
    };

    words.forEach((el, idx) => {
      const w = el.offsetWidth || 72;
      const h = el.offsetHeight || 24;
      const hw = w / 2 + padX;
      const hh = h / 2 + padY;

      let px = 0;
      let py = 0;
      if (idx > 0) {
        const theta0 = idx * goldenAngle + 0.35;
        let found = false;
        for (let step = 0; step < 2600; step += 1) {
          const t = step * 0.22;
          const r = 2.38 * t;
          const cx = Math.cos(theta0 + t) * r * aspect;
          const cy = Math.sin(theta0 + t) * r;
          if (!overlaps(cx, cy, hw, hh)) {
            px = cx;
            py = cy;
            found = true;
            break;
          }
        }
        if (!found) {
          px = Math.cos(theta0) * 280;
          py = Math.sin(theta0) * 160;
        }
      }

      placed.push({ el, x: px, y: py, hw, hh, w, h });
    });

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    placed.forEach(b => {
      minX = Math.min(minX, b.x - b.w / 2);
      maxX = Math.max(maxX, b.x + b.w / 2);
      minY = Math.min(minY, b.y - b.h / 2);
      maxY = Math.max(maxY, b.y + b.h / 2);
    });

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    cloudW = Math.max(1, maxX - minX);
    cloudH = Math.max(1, maxY - minY);

    placed.forEach(b => {
      b.cx = b.x - centerX;
      b.cy = b.y - centerY;
      b.el.style.left = `${b.cx.toFixed(1)}px`;
      b.el.style.top = `${b.cy.toFixed(1)}px`;
    });

    const stageH = stage.clientHeight || 440;
    // 默认留出充裕四周安全边距，滚轮放大与悬停放大时均严格约束在边框内部！
    const availW = Math.max(260, stageW - 92);
    const availH = Math.max(240, stageH - 84);
    baseScale = Math.min(1.04, availW / cloudW, availH / cloudH);
    const fitMaxScale = Math.min((stageW - 34) / cloudW, (stageH - 54) / cloudH);
    maxSafeZoom = Math.max(1.02, Math.min(1.22, fitMaxScale / Math.max(0.01, baseScale)));
    panX = 0;
    panY = -6;
    userZoom = 1;
    applyTransform();
    requestAnimationFrame(() => stage.classList.add('is-ready'));
  };

  // 实时鼠标鱼眼聚焦 + 邻近词柔顺排斥 + 逐词屏幕坐标硬夹紧（无论放大或推开，绝不超出容器边框！）
  let lensRaf = null;
  let ptrX = 0;
  let ptrY = 0;
  let ptrActive = false;

  const updateLens = () => {
    lensRaf = null;
    if (!placed.length) return;
    const rect = stage.getBoundingClientRect();
    const s = baseScale * userZoom;
    const localX = (ptrX - rect.left - rect.width / 2 - panX) / s;
    const localY = (ptrY - rect.top - rect.height / 2 - panY) / s;
    const radius = 152;
    const halfStageW = rect.width / 2;
    const halfStageH = rect.height / 2;
    const padEdge = 14;
    const padBottom = 36;

    for (const b of placed) {
      let tx = 0;
      let ty = 0;
      let sc = 1;
      let focusVal = 0;

      if (ptrActive) {
        const dx = b.cx - localX;
        const dy = b.cy - localY;
        const dist = Math.hypot(dx, dy);
        if (dist < radius) {
          const proximity = 1 - dist / radius;
          const focus = Math.pow(proximity, 2.1);
          const isCore = dist < Math.max(b.w * 0.48, 34);
          const push = isCore ? 0 : Math.sin(proximity * Math.PI) * 13;
          tx = dist > 0.5 ? (dx / dist) * push : 0;
          ty = dist > 0.5 ? (dy / dist) * push : 0;
          sc = isCore ? (1 + focus * 0.24) : (1 - proximity * 0.05);
          focusVal = isCore ? Math.min(1, focus * 1.45) : 0;
        }
      }

      // 将放大与偏移后的词条外接框严格限制在 stage 四周边框内（超出时自动向内柔顺收拢）
      const effHW = (b.w * sc * s) / 2;
      const effHH = (b.h * sc * s) / 2;
      const curScreenX = panX + (b.cx + tx) * s;
      const curScreenY = panY + (b.cy + ty) * s;
      const minSX = -halfStageW + padEdge + effHW;
      const maxSX = halfStageW - padEdge - effHW;
      const minSY = -halfStageH + padEdge + effHH;
      const maxSY = halfStageH - padBottom - effHH;

      if (minSX <= maxSX) {
        const clampedSX = Math.max(minSX, Math.min(maxSX, curScreenX));
        tx += (clampedSX - curScreenX) / s;
      }
      if (minSY <= maxSY) {
        const clampedSY = Math.max(minSY, Math.min(maxSY, curScreenY));
        ty += (clampedSY - curScreenY) / s;
      }

      b.el.style.setProperty('--lens-tx', `${tx.toFixed(1)}px`);
      b.el.style.setProperty('--lens-ty', `${ty.toFixed(1)}px`);
      b.el.style.setProperty('--lens-scale', sc.toFixed(3));
      b.el.style.setProperty('--lens-focus', focusVal.toFixed(3));
    }
  };

  stage.addEventListener('pointermove', e => {
    ptrX = e.clientX;
    ptrY = e.clientY;
    ptrActive = true;
    if (!lensRaf) lensRaf = requestAnimationFrame(updateLens);
  });
  stage.addEventListener('pointerleave', () => {
    ptrActive = false;
    if (!lensRaf) lensRaf = requestAnimationFrame(updateLens);
  });

  // 鼠标拖动平移 + 滚轮缩放（严格约束在容器边框内，永不截断）
  let dragging = false;
  let dragStartX = 0, dragStartY = 0, origPanX = 0, origPanY = 0;
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('.cloud-word-bare')) return;
    dragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    origPanX = panX;
    origPanY = panY;
    stage.classList.add('is-dragging');
  });
  window.addEventListener('pointermove', e => {
    if (!dragging || !stage.isConnected) return;
    panX = origPanX + (e.clientX - dragStartX);
    panY = origPanY + (e.clientY - dragStartY);
    applyTransform();
    if (ptrActive && !lensRaf) lensRaf = requestAnimationFrame(updateLens);
  });
  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
  });
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.07 : 0.93;
    userZoom = Math.max(0.78, Math.min(maxSafeZoom, userZoom * factor));
    applyTransform();
    if (!lensRaf) lensRaf = requestAnimationFrame(updateLens);
  }, { passive: false });

  resetBtn?.addEventListener('click', () => {
    panX = 0;
    panY = -6;
    userZoom = 1;
    applyTransform();
    if (!lensRaf) lensRaf = requestAnimationFrame(updateLens);
  });

  run();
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

// ==================== 7. 南侧「荣誉长廊」专属殿堂视图 (#honorCorridor) ====================
export function renderHonorCorridorView(container, state, actions) {
  const years = ['全部年份', ...[...new Set(SJTU_AWARDS_34.map(a => a.year))].sort((a, b) => b - a)];
  const selYear = state.honorYear || '全部年份';
  const list = selYear === '全部年份'
    ? SJTU_AWARDS_34
    : SJTU_AWARDS_34.filter(a => a.year === selYear);
  const goldCount = list.filter(a => /冠军|特等|一等|金奖|第一/.test(a.award)).length;
  const uniqueContests = new Set(list.map(a => a.contestId)).size;

  container.innerHTML = `
    <div class="honor-hall-hero">
      <div class="honor-hall-crest" aria-hidden="true">🏛</div>
      <div class="honor-hall-meta">
        <div class="honor-hall-kicker">SJTU CS · HALL OF HONOR · 穿过交大庙门 · 荣耀之路</div>
        <h3 class="honor-hall-title">上海交通大学计算机学院 · 学科竞赛荣誉长廊</h3>
        <p class="honor-hall-desc">收录交大学子在全国顶尖学科竞赛中的公开获奖铭牌档案，点击任意铭牌可直达对应竞赛副本与备赛资料。</p>
      </div>
      <div class="honor-hall-stats">
        <div class="honor-stat-box"><strong>${list.length}</strong><span>荣耀铭牌</span></div>
        <div class="honor-stat-box"><strong>${goldCount}</strong><span>金/一等/特等</span></div>
        <div class="honor-stat-box"><strong>${uniqueContests}</strong><span>覆盖赛事</span></div>
      </div>
    </div>

    <div class="filter-bar">
      <div class="honor-year-pills">
        ${years.map(y => `
          <button type="button" class="px-btn px-btn-sm ${String(selYear) === String(y) ? 'px-btn-amber' : 'px-btn-ghost'}" data-honor-year="${y}">
            ${y === '全部年份' ? '全部年份' : `${y} 年`}
          </button>
        `).join('')}
      </div>
      <span style="margin-left:auto;font-size:12px;font-weight:800;color:#8a4f12;">
        当前陈列 ${list.length} / ${SJTU_AWARDS_34.length} 枚公开荣誉铭牌
      </span>
    </div>

    <div class="honor-corridor-grid">
      ${list.map((a, idx) => {
        const isGold = /冠军|特等|一等|金奖|第一/.test(a.award);
        return `
          <article class="honor-plaque-card ${isGold ? 'is-gold' : ''}">
            <div class="honor-plaque-top">
              <span class="honor-plaque-medal">${isGold ? '🏆' : '🎖'} ${escapeHtml(a.award)}</span>
              <span class="honor-plaque-year">${a.year}</span>
            </div>
            <h4 class="honor-plaque-name">${escapeHtml(a.contestName)}</h4>
            <div class="honor-plaque-team">获奖队伍：${escapeHtml(a.team)}</div>
            <p class="honor-plaque-note">${escapeHtml(a.note)}</p>
            <div class="honor-plaque-actions">
              <button type="button" class="px-btn px-btn-sm px-btn-blue" data-open-detail="${a.contestId}">进入对应副本 →</button>
              <a class="px-btn px-btn-ghost px-btn-sm" href="${a.source}" target="_blank" rel="noopener noreferrer">溯源新闻 ↗</a>
            </div>
            <span class="honor-plaque-no">#${String(idx + 1).padStart(2, '0')}</span>
          </article>
        `;
      }).join('')}
    </div>
  `;

  container.querySelectorAll('[data-honor-year]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.honorYear;
      state.honorYear = val === '全部年份' ? '全部年份' : Number(val);
      renderHonorCorridorView(container, state, actions);
    });
  });

  bindCommonCardEvents(container, state, actions, () => renderHonorCorridorView(container, state, actions));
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
