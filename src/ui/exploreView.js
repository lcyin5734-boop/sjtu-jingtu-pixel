// 赛事目录 (#explore)、14区块完整赛事详情 (#contest/<id>)、往届赛题弹窗、评分口径浮层、赛事并排对比弹窗

import { registrationReferences } from '../data/registrationReferences.js?v=cover1216';
import { CONTESTS_49, computeContestRadar, getShanghaiTodayStr } from '../data/contests.js?v=sched1216g';
import { DIRECTIONS, DIRECTION_META, GRADES, RADAR_AXES, SCORE_RUBRICS } from '../data/courses.js';
import { renderRadarSvg } from './charts.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const STAR_FULL_PATH = 'M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z';
const STAR_LEFT_HALF_PATH = 'M12 2 L9.1 8.6 L2 9.3 L7.4 14 L5.8 21 L12 17.3 Z';

function starSvg(kind) {
  if (kind === 'full') {
    return `<svg class="rating-star-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_FULL_PATH}" fill="#d97706" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  }
  if (kind === 'half') {
    return `<svg class="rating-star-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_FULL_PATH}" fill="#e6dec3" stroke="#c8a86b" stroke-width="1.4" stroke-linejoin="round"/><path d="${STAR_LEFT_HALF_PATH}" fill="#d97706"/><path d="${STAR_LEFT_HALF_PATH}" fill="none" stroke="#b45309" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
  }
  return `<svg class="rating-star-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_FULL_PATH}" fill="#e6dec3" stroke="#c8a86b" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}

export function renderStars(score) {
  const rounded = Math.round(score * 2) / 2;
  const full = Math.floor(rounded);
  const half = rounded - full >= 0.5 ? 1 : 0;
  const empty = Math.max(0, 5 - full - half);
  const icons = [
    ...Array.from({ length: full }, () => starSvg('full')),
    ...(half ? [starSvg('half')] : []),
    ...Array.from({ length: empty }, () => starSvg('empty'))
  ].join('');
  return `<span class="star-rating-row" aria-label="${score.toFixed(1)} 星">${icons}<span class="star-rating-num">${score.toFixed(1)}</span></span>`;
}

export function getFilteredContests(state) {
  const { keyword, direction, grade, format, savedOnly } = state.filters;
  const kw = (keyword || '').trim().toLowerCase();
  return CONTESTS_49.filter(c => {
    if (direction !== 'all' && c.dir !== direction) return false;
    if (grade !== 'all' && !c.grades.includes(grade)) return false;
    if (format !== 'all' && c.format !== format) return false;
    if (savedOnly && !state.savedIds.has(c.id)) return false;
    if (kw) {
      const hay = `${c.name} ${c.dir} ${c.brief} ${c.csFocus} ${c.courses.join(' ')} ${c.level}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
}

export function renderExploreView(container, state, actions) {
  const filtered = getFilteredContests(state);
  if (!filtered.some(c => c.id === state.selectedContestId)) {
    state.selectedContestId = filtered[0]?.id || null;
  }
  const activeContest = filtered.find(c => c.id === state.selectedContestId) || null;
  const activeIndex = activeContest ? filtered.findIndex(c => c.id === activeContest.id) : -1;

  container.innerHTML = `
    <div class="filter-bar px-filter-bar" role="search" aria-label="赛事多维筛选">
      <input id="expKeyword" class="px-input" type="search" placeholder="搜索赛事、课程或关键词…" value="${escapeHtml(state.filters.keyword)}" />
      <select id="expDir" class="px-select" aria-label="竞赛方向">
        <option value="all">所有方向</option>
        ${DIRECTIONS.map(d => `<option value="${d}" ${state.filters.direction === d ? 'selected' : ''}>${d}</option>`).join('')}
      </select>
      <select id="expGrade" class="px-select" aria-label="适合年级">
        <option value="all">所有年级</option>
        ${GRADES.map(g => `<option value="${g}" ${state.filters.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
      </select>
      <select id="expFormat" class="px-select" aria-label="参赛形式">
        <option value="all">所有形式</option>
        <option value="个人" ${state.filters.format === '个人' ? 'selected' : ''}>个人</option>
        <option value="团队" ${state.filters.format === '团队' ? 'selected' : ''}>团队</option>
      </select>
      <label class="px-check-inline">
        <input id="expSavedOnly" type="checkbox" ${state.filters.savedOnly ? 'checked' : ''} /> 仅看收藏
      </label>
      <button id="expResetBtn" class="px-btn px-btn-ghost px-btn-sm" type="button">重置筛选</button>
      <span class="px-count-tag">匹配 ${filtered.length} / 49</span>
    </div>

    <div class="explore-split">
      <!-- 左侧：复古羊皮纸像素风「滚动边栏」 -->
      <aside class="explore-list-col dir-sidebar" aria-label="赛事目录滚动边栏">
        <div class="dir-sidebar-header">
          <div class="dir-title-row">
            <h3 class="dir-pixel-title">赛事目录</h3>
            <div class="dir-total-num">
              ${filtered.length ? `<span class="dir-idx-chip">${String(activeIndex + 1).padStart(2, '0')} / ${filtered.length}</span>` : ''}
              <span>${filtered.length}</span> 项赛事
            </div>
          </div>
        </div>

        <div id="arcadeRoller" class="arcade-roller dir-roller" tabindex="0">
          ${filtered.length === 0 ? `
            <div class="dir-empty-box">
              <p style="font-weight:800;margin:0 0 10px;">没有符合当前筛选条件的赛事</p>
              <button id="expEmptyReset" class="px-btn px-btn-amber px-btn-sm" type="button">重置筛选</button>
            </div>
          ` : filtered.map((c, idx) => {
            const isSel = c.id === state.selectedContestId;
            const isSaved = state.savedIds.has(c.id);
            const shortDeadline = /^\d{4}-\d{2}-\d{2}$/.test(c.regEnd || '')
              ? c.regEnd.slice(5).replace('-', '.')
              : (c.scheduleStatus === '2026 年不举办'
                  ? '2026不举办'
                  : (c.scheduleStatus?.includes('滚动')
                      ? '滚动开放'
                      : (c.scheduleStatus === '未查到官方 2026 通知' ? '待官方公布' : '见官网')));

            if (isSel) {
              return `
                <div class="dir-focused-card" data-select-contest="${c.id}" role="button" tabindex="0" aria-current="true">
                  <span class="px-rivet tl"></span><span class="px-rivet tr"></span>
                  <span class="px-rivet bl"></span><span class="px-rivet br"></span>
                  <div class="dir-focused-top">
                    <div class="dir-focused-tags">
                      <span class="dir-tag-outline">${escapeHtml(c.dir)}</span>
                      <span class="dir-tag-outline">${escapeHtml(c.gradeLabel)}</span>
                    </div>
                    <span class="dir-focused-edition">${escapeHtml(c.regEdition)}</span>
                  </div>

                  <div class="dir-focused-title">${escapeHtml(c.name)}</div>

                  <div class="dir-focused-divider"></div>

                  <div class="dir-focused-metrics">
                    <div>
                      <div class="m-label">参赛规模</div>
                      <div class="m-val">${escapeHtml(c.format)} · ${escapeHtml(c.teamSize.split('（')[0])}</div>
                    </div>
                    <div>
                      <div class="m-label">报名截止</div>
                      <div class="m-val">${escapeHtml(shortDeadline)}</div>
                    </div>
                    <div>
                      <div class="m-label">关联课程</div>
                      <div class="m-val">${c.courses.length} 门</div>
                    </div>
                  </div>

                  ${isSaved ? '<div class="dir-focused-path">★ 已收藏</div>' : ''}

                  <div class="dir-focused-cta">当前查看此赛事详情 →</div>
                </div>
              `;
            }

            const isPrevNeighbor = idx === activeIndex - 1;
            return `
              <div class="dir-compact-item ${isPrevNeighbor ? 'is-prev-dashed' : ''}" data-select-contest="${c.id}" role="button" tabindex="0">
                <span class="dir-item-no">${c.catalogNo}</span>
                <div class="dir-item-main">
                  <div class="dir-item-name">${escapeHtml(c.name)}</div>
                  <div class="dir-item-sub">${escapeHtml(c.dir)} · ${escapeHtml(c.format)} · ${escapeHtml(c.gradeLabel)}</div>
                </div>
                <div class="dir-item-right">
                  ${isSaved ? '<span class="dir-saved-star" title="已收藏">★</span>' : ''}
                  ${isPrevNeighbor ? `<span class="dir-status-box">${escapeHtml(c.regEdition.match(/\d{4}/)?.[0] || c.regEdition.slice(0, 4))}</span>` : '<span class="dir-chevron">›</span>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="dir-sidebar-footer">
          <span>■ 已收录 ${filtered.length} / 49 项赛事</span>
          <button id="dirResetFooterBtn" class="dir-footer-link" type="button">查看全部 →</button>
        </div>
      </aside>

      <!-- 右侧：像素RPG风单项赛完整详情 -->
      <section class="explore-detail-col px-detail-pane" aria-label="赛事完整详情">
        ${activeContest ? renderContestDetailHtml(activeContest, state) : `
          <div style="padding:60px 20px;text-align:center;color:#526152;">
            <h3>暂无赛事详情</h3>
            <p>请调整左侧筛选条件或重置筛选查看全部 49 项竞赛。</p>
          </div>
        `}
      </section>
    </div>
  `;

  // 自动将当前聚焦卡片柔和滚动到边栏视野内
  const focusedEl = container.querySelector('.dir-focused-card');
  if (focusedEl) {
    focusedEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }

  // 绑定筛选控件（兼容中文 IME 输入法合成，不打断拼音输入）
  const kwEl = container.querySelector('#expKeyword');
  if (kwEl) {
    let composing = false;
    const applyKw = () => {
      state.filters.keyword = kwEl.value;
      actions.onFiltersChanged();
      renderExploreView(container, state, actions);
      const inp = container.querySelector('#expKeyword');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };
    kwEl.addEventListener('compositionstart', () => { composing = true; });
    kwEl.addEventListener('compositionend', () => { composing = false; applyKw(); });
    kwEl.addEventListener('input', e => {
      if (composing || e.isComposing) return;
      applyKw();
    });
  }
  container.querySelector('#expDir')?.addEventListener('change', e => {
    state.filters.direction = e.target.value;
    actions.onFiltersChanged();
    renderExploreView(container, state, actions);
  });
  container.querySelector('#expGrade')?.addEventListener('change', e => {
    state.filters.grade = e.target.value;
    actions.onFiltersChanged();
    renderExploreView(container, state, actions);
  });
  container.querySelector('#expFormat')?.addEventListener('change', e => {
    state.filters.format = e.target.value;
    actions.onFiltersChanged();
    renderExploreView(container, state, actions);
  });
  container.querySelector('#expSavedOnly')?.addEventListener('change', e => {
    state.filters.savedOnly = e.target.checked;
    actions.onFiltersChanged();
    renderExploreView(container, state, actions);
  });

  const doReset = () => {
    state.filters = { keyword: '', direction: 'all', grade: 'all', format: 'all', savedOnly: false };
    actions.onFiltersChanged();
    renderExploreView(container, state, actions);
  };
  container.querySelector('#expResetBtn')?.addEventListener('click', doReset);
  container.querySelector('#expEmptyReset')?.addEventListener('click', doReset);
  container.querySelector('#dirResetFooterBtn')?.addEventListener('click', doReset);

  // 左侧滚动边栏项选择 & 键盘上下方向键支持
  container.querySelectorAll('[data-select-contest]').forEach(el => {
    el.addEventListener('click', () => {
      state.selectedContestId = el.dataset.selectContest;
      actions.syncContestHash(state.selectedContestId);
      renderExploreView(container, state, actions);
    });
  });

  container.querySelector('#arcadeRoller')?.addEventListener('keydown', e => {
    if (!filtered.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = filtered.findIndex(c => c.id === state.selectedContestId);
      const next = e.key === 'ArrowDown'
        ? Math.min(filtered.length - 1, idx + 1)
        : Math.max(0, idx - 1);
      state.selectedContestId = filtered[next].id;
      actions.syncContestHash(state.selectedContestId);
      renderExploreView(container, state, actions);
      container.querySelector('#arcadeRoller')?.focus();
    }
  });

  if (activeContest) {
    bindDetailEvents(container, activeContest, state, actions);
  }
}

function visibleMilestones(matchDates) {
  return [...(matchDates || [])].sort((a, b) => a.date.localeCompare(b.date));
}

function formatMilestoneDate(m) {
  if (m.dateLabel) return m.dateLabel;
  if (!m.endDate || m.endDate === m.date) return m.date;
  return m.endDate.slice(0, 4) === m.date.slice(0, 4)
    ? `${m.date} ~ ${m.endDate.slice(5)}`
    : `${m.date} ~ ${m.endDate}`;
}

function scheduleStatusBadgeStyle(status) {
  if (status === '官方已公布') return 'background:#ebfbee;color:#2b8a3e;';
  if (status?.includes('滚动')) return 'background:#e7f5ff;color:#1864ab;';
  if (status === '部分公布') return 'background:#fff3bf;color:#9c6500;';
  if (status === '2026 年不举办' || status === '未查到官方 2026 通知') return 'background:#ffe3e3;color:#c92a2a;';
  return 'background:#f1f3f5;color:#495057;';
}

function renderContestDetailHtml(c, state) {
  const meta = DIRECTION_META[c.dir];
  const isSaved = state.savedIds.has(c.id);
  const inCompare = state.compareIds.includes(c.id);
  const checks = state.checklists[c.id] || [false, false, false];
  const doneCount = checks.filter(Boolean).length;
  const stageLabels = ['起步', '练习', '自验'];

  return `
    <!-- 1. 头部元信息（左侧标题简介 + 右侧合并后的三维评分块） -->
    <div class="detail-hero-row">
      <div class="detail-hero-main">
        <div class="detail-meta-cards">
          <div class="detail-meta-card detail-meta-card-cat">
            <span class="dmc-accent" style="background:${meta.bg};color:${meta.color};">${meta.icon} ${c.dir}</span>
            <span class="dmc-sep" aria-hidden="true">·</span>
            <span class="dmc-code">${c.catalogNo}</span>
            <span class="dmc-sep" aria-hidden="true">·</span>
            <span class="dmc-level">${escapeHtml(c.level)}</span>
          </div>
          <div class="detail-meta-card detail-meta-card-scope">
            <span class="dmc-grades">${escapeHtml(c.grades.join(' / '))}</span>
            <span class="dmc-sep" aria-hidden="true">·</span>
            <span class="dmc-format">${escapeHtml(c.format)}</span>
          </div>
        </div>
        <h3 style="margin:4px 0 10px;font-size:20px;font-weight:900;color:#182338;">${escapeHtml(c.name)}</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <button id="detailSaveBtn" class="px-btn px-btn-sm ${isSaved ? 'px-btn-amber' : ''}" type="button" aria-pressed="${isSaved}">
            ${isSaved ? '★ 已收藏' : '☆ 收藏'}
          </button>
          <button id="detailCompareBtn" class="px-btn px-btn-sm ${inCompare ? 'px-btn-green' : 'px-btn-blue'}" type="button">
            ${inCompare ? '已加入对比 ✓' : '＋ 加入对比'}
          </button>
          <a class="px-btn px-btn-sm" href="${c.website}" target="_blank" rel="noopener noreferrer">前往赛事官网 ↗</a>
          <span style="font-size:11.5px;color:#2b8a3e;font-weight:700;">● 官网${c.webStatus} · ${c.webVerifyDate}</span>
        </div>
      </div>

      <!-- 合并后的三维星级评分单板块（置于赛事名称右侧） -->
      <div class="detail-merged-scores" aria-label="三维星级评分">
        <div class="merged-score-row">
          <span class="merged-score-label">难度系数 <button class="score-info-btn" data-rubric="difficulty" type="button" title="查看难度系数计算口径">ⓘ</button></span>
          <span class="merged-score-stars">${renderStars(c.scores.difficulty)}</span>
        </div>
        <div class="merged-score-row">
          <span class="merged-score-label">含金量 <button class="score-info-btn" data-rubric="value" type="button" title="查看含金量计算口径">ⓘ</button></span>
          <span class="merged-score-stars">${renderStars(c.scores.value)}</span>
        </div>
        <div class="merged-score-row">
          <span class="merged-score-label">推荐指数 <button class="score-info-btn" data-rubric="recommend" type="button" title="查看推荐指数计算口径">ⓘ</button></span>
          <span class="merged-score-stars">${renderStars(c.scores.recommend)}</span>
        </div>
      </div>
    </div>

    <section class="section-card">
      <h4 class="section-card-title">赛事介绍</h4>
      <p class="contest-summary">${escapeHtml(c.brief)}</p>
    </section>
    <nav class="contest-jumps" aria-label="赛事详情板块">
      ${['赛制介绍','备赛参考','赛程时间轴','关联课程'].map((label, i) =>
        `<button type="button" class="px-btn contest-jump-card jump-card-${i}" data-detail-jump="${i}">${label}</button>`).join('')}
    </nav>
    <!-- 2. 关键参赛信息四宫格 -->
    <h4 id="contest-section-0" tabindex="-1">赛制介绍</h4>
    <div class="info-quad-grid">
      <div class="info-quad-card"><div class="q-label">报名时间（${c.regEdition}）</div><div class="q-val">${escapeHtml(c.regWindow)}</div></div>
      <div class="info-quad-card"><div class="q-label">建议备赛起点</div><div class="q-val">${escapeHtml(c.startHint)}</div></div>
      <div class="info-quad-card"><div class="q-label">组队与赛制</div><div class="q-val">${escapeHtml(c.teamSize)} · ${escapeHtml(c.mode)}</div></div>
      <div class="info-quad-card"><div class="q-label">参赛资格</div><div class="q-val">${escapeHtml(c.eligibility)}</div></div>
    </div>

    <!-- 5. 交互式备赛练习清单 + 往届原题 + 相关视频参考（本机持久化） -->
    <div id="contest-section-1" tabindex="-1" class="section-card">
      <div class="section-card-title">
        <span>备赛参考</span>
        <span id="detailChecklistProgress" style="font-size:12.5px;color:#2b8a3e;">进度 ${doneCount} / 3 · 已保存于本机浏览器</span>
      </div>
      ${c.checklist.map((step, i) => `
        <label class="checklist-item ${checks[i] ? 'checked' : ''}">
          <input type="checkbox" data-check-idx="${i}" ${checks[i] ? 'checked' : ''} />
          <span class="checklist-copy"><strong class="checklist-stage">[${stageLabels[i]}]</strong> <span class="checklist-desc">${escapeHtml(step)}</span></span>
        </label>
      `).join('')}
      <h4 class="section-card-title" style="margin-top:16px;">往届原题</h4>
      ${c.id === 'icpc' ? `
        <p>第 47 届 ICPC 全球总决赛 · 卢克索</p>
        <a class="px-btn px-btn-sm" target="_blank" rel="noopener noreferrer"
          href="https://icpc.global/worldfinals/problems/2023-ICPC-World-Finals/icpc2023.pdf#page=1">A · Riddle of the Sphinx ↗</a>
        <a class="px-btn px-btn-sm" target="_blank" rel="noopener noreferrer"
          href="https://icpc.global/worldfinals/problems/2023-ICPC-World-Finals/icpc2023.pdf#page=19">J · Bridging the Gap ↗</a>
      ` : `<p>暂无已核实出处的原题。</p>
        <a class="px-btn px-btn-sm" href="${escapeHtml(c.website)}" target="_blank" rel="noopener noreferrer">查看赛事官网 ↗</a>`}
      ${(registrationReferences[c.id] || []).length > 0 ? `
        <h5 class="section-card-title" style="margin-top:16px;">相关视频与平台参考</h5>
        <div style="display:grid;gap:8px;">
          ${(registrationReferences[c.id] || []).map(ref => `
            <a class="px-btn px-btn-sm" style="justify-content:flex-start;text-align:left;white-space:normal;line-height:1.5;gap:8px;"
               href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">
              ${ref.cover ? `
                <img src="${escapeHtml(ref.cover)}" alt="" width="120" height="68"
                     loading="lazy" decoding="async" referrerpolicy="no-referrer"
                     style="width:min(30%,120px);height:auto;aspect-ratio:16/9;object-fit:cover;border:2px solid #354739;border-radius:2px;">
              ` : ''}
              ${ref.platform === '哔哩哔哩' ? `
                <svg role="img" aria-label="哔哩哔哩" width="24" height="24" viewBox="0 0 24 24"
                     style="flex:none" fill="none" stroke="#e54b80" stroke-width="2.2" stroke-linecap="round">
                  <path d="M6 2l4 4m8-4-4 4"/>
                  <rect x="1.5" y="6" width="21" height="15" rx="4"/>
                  <path d="M8 12v3m8-3v3" stroke-width="2.8"/>
                </svg>
              ` : `<span class="pill" style="flex-shrink:0;">${escapeHtml(ref.platform)}</span>`}
              <span>${escapeHtml(ref.title)} ↗</span>
            </a>
          `).join('')}
        </div>
        <p style="margin:10px 0 0;font-size:12px;color:#4a5568;">往届视频与经验仅供参考，报名时间和规则以当届官方通知为准。</p>
      ` : ''}
    </div>

    <!-- 9. 赛程时间轴（上海时间，整合报名窗口与官方报名入口） -->
    <section id="contest-section-2" tabindex="-1" class="section-card">
      <div class="section-card-title">
        <span style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>🗓 赛程时间轴（上海时间基准）</span>
          ${c.scheduleStatus ? `<span class="pill" style="${scheduleStatusBadgeStyle(c.scheduleStatus)}">${escapeHtml(c.scheduleStatus)}</span>` : ''}
        </span>
        <span style="display:inline-flex;align-items:center;gap:10px;font-size:12px;">
          <span style="color:#6c757d;">核查至 ${escapeHtml(c.webVerifyDate || '2026-12-16')}</span>
          <a href="${c.website}" target="_blank" rel="noopener noreferrer" style="color:#1b56b8;">日程来源 ↗</a>
        </span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 10px;margin-bottom:10px;background:#f5f1e0;border:1.5px solid #d7cfb5;border-radius:2px;">
        <span style="font-size:13px;"><strong>报名窗口（${escapeHtml(c.regEdition)}）：</strong>${escapeHtml(c.regWindow)}</span>
        <a class="px-btn px-btn-sm px-btn-blue" href="${escapeHtml(c.website)}" target="_blank" rel="noopener noreferrer">查看官网报名通知 ↗</a>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        ${(() => {
          const today = getShanghaiTodayStr();
          const items = visibleMilestones(c.matchDates);
          if (items.length === 0) {
            return `<div style="padding:10px 12px;background:#fff8eb;border:1.5px dashed #d7cfb5;border-radius:2px;font-size:12.5px;color:#5c4d2e;">当前状态：<strong>${escapeHtml(c.scheduleStatus || '待公布')}</strong> · 暂无官方已公布的 2026 精确比赛日，不填报推测日期。</div>`;
          }
          return items.map(m => {
            const isUpcoming = (m.endDate || m.date) >= today;
            return `
              <div style="display:flex;align-items:flex-start;gap:8px;font-size:12.5px;line-height:1.45;">
                <span class="pill" style="flex-shrink:0;background:${m.kind === 'final' ? '#ffe3e3' : '#e7f5ff'};color:${m.kind === 'final' ? '#c92a2a' : '#1864ab'};">${escapeHtml(formatMilestoneDate(m))}</span>
                <span style="flex:1;">${escapeHtml(m.stage)}</span>
                ${isUpcoming ? '<span class="pill" style="flex-shrink:0;background:#d3f9d8;color:#2b8a3e;font-size:11px;">近期</span>' : ''}
              </div>
            `;
          }).join('');
        })()}
      </div>
      ${c.scheduleNote ? `<p style="margin:10px 0 0;padding-top:8px;border-top:1px dashed #d7cfb5;font-size:12px;color:#4a5568;line-height:1.55;">📌 赛程备注：${escapeHtml(c.scheduleNote)}</p>` : ''}
    </section>

    <div id="contest-section-3" tabindex="-1" class="section-card">
      <div class="section-card-title">
        <span>📚 关联课程</span>
        <span style="font-size:12px;color:#4a5568;">共关联 ${c.courses.length} 门</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:7px;">
        ${c.courses.map(course => `
          <span class="pill">${escapeHtml(course)}</span>
        `).join('')}
      </div>
    </div>

  `;
}

function bindDetailEvents(container, c, state, actions) {
  container.querySelectorAll('#contest-section-1 img').forEach(image => {
    if (image.complete && !image.naturalWidth) image.remove();
    else image.addEventListener('error', () => image.remove(), { once: true });
  });
  container.querySelectorAll('[data-detail-jump]').forEach(button => {
    button.addEventListener('click', () => {
      const section = container.querySelector(`#contest-section-${button.dataset.detailJump}`);
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
    });
  });

  const rerenderPreservingScroll = () => {
    const detailTop = container.querySelector('.px-detail-pane')?.scrollTop ?? 0;
    const rollerTop = container.querySelector('#arcadeRoller')?.scrollTop ?? 0;
    const modalTop = container.scrollTop;
    renderExploreView(container, state, actions);
    const nextDetail = container.querySelector('.px-detail-pane');
    const nextRoller = container.querySelector('#arcadeRoller');
    if (nextDetail) nextDetail.scrollTop = detailTop;
    if (nextRoller) nextRoller.scrollTop = rollerTop;
    container.scrollTop = modalTop;
  };

  container.querySelector('#detailSaveBtn')?.addEventListener('click', () => {
    actions.toggleSave(c.id);
    rerenderPreservingScroll();
  });

  container.querySelector('#detailCompareBtn')?.addEventListener('click', () => {
    actions.toggleCompare(c.id);
    rerenderPreservingScroll();
  });

  // 勾选备赛练习清单时原地更新状态与进度，不重绘整个弹窗、避免页面跳转回顶部
  container.querySelectorAll('[data-check-idx]').forEach(cb => {
    cb.addEventListener('change', () => {
      const idx = Number(cb.dataset.checkIdx);
      actions.toggleChecklist(c.id, idx, cb.checked);
      const itemEl = cb.closest('.checklist-item');
      if (itemEl) itemEl.classList.toggle('checked', cb.checked);
      const checksNow = state.checklists[c.id] || [false, false, false];
      const doneNow = checksNow.filter(Boolean).length;
      const progEl = container.querySelector('#detailChecklistProgress');
      if (progEl) progEl.textContent = `进度 ${doneNow} / 3 · 已保存于本机浏览器`;
    });
  });

  container.querySelectorAll('[data-rubric]').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = SCORE_RUBRICS[btn.dataset.rubric];
      if (!r) return;
      actions.openSubModal({
        icon: 'ⓘ',
        subtitle: 'TRANSPARENT SCORING RUBRIC',
        title: r.title,
        html: `
          <div class="section-card">
            <h4 style="margin:0 0 8px;">透明加权计算公式</h4>
            <p style="font-weight:700;color:#1b56b8;background:#edf5ff;padding:10px 12px;border-radius:8px;">${escapeHtml(r.formula)}</p>
            <p style="font-size:13.5px;color:#4a5568;line-height:1.6;">${escapeHtml(r.note)}</p>
            <p style="font-size:13px;margin:10px 0 0;"><strong>当前赛事（${escapeHtml(c.name)}）：</strong>难度 ${c.scores.difficulty}★ · 含金量 ${c.scores.value}★ · 推荐指数 ${c.scores.recommend}★</p>
          </div>
        `
      });
    });
  });
}

/**
 * 渲染并排对比弹窗（最多 3 项：课程交集差异 + 六维能力雷达图 + 11 行对比表）
 */
export function renderCompareModalHtml(compareIds) {
  const contests = compareIds.map(id => CONTESTS_49.find(c => c.id === id)).filter(Boolean);
  if (contests.length === 0) {
    return '<div class="section-card">当前尚未加入任何待对比赛事，请在赛事详情或推荐卡片点击「＋ 加入对比」。</div>';
  }

  const items = contests.map(contest => ({ contest, radar: computeContestRadar(contest) }));
  const commonCourses = contests.length > 1
    ? contests[0].courses.filter(course => contests.every(c => c.courses.includes(course)))
    : contests[0].courses;

  const rows = [
    ['竞赛方向', c => c.dir],
    ['目录收录', c => `${c.level}${c.inRankingList ? '（权威榜单内）' : ''}`],
    ['建议备赛起点', c => c.startHint],
    ['已收录赛程', c => c.matchDates.length ? c.matchDates.map(m => `${formatMilestoneDate(m)} ${m.stage}`).join('<br/>') : (c.scheduleStatus || '暂未公布')],
    ['报名窗口', c => `${c.regEdition}：${c.regWindow}`],
    ['参赛形式', c => `${c.format} · ${c.teamSize}`],
    ['参赛资格', c => c.eligibility],
    ['交大计算机学院报名提示', c => c.sjtuTip],
    ['课程关联', c => c.courses.join('、')],
    ['备赛难点自测', c => `难度 ${c.scores.difficulty}★ / 含金量 ${c.scores.value}★ / 推荐 ${c.scores.recommend}★`],
    ['官方入口', c => `<a href="${c.website}" target="_blank" rel="noopener noreferrer">访问官网 ↗</a>`]
  ];

  return `
    <!-- 区块 1：课程交集与差异 -->
    <div class="section-card">
      <div class="section-card-title">
        <span>1. 课程交集与差异</span>
        <span class="pill" style="background:#e7f5ff;color:#1864ab;">共同课程 · ${commonCourses.length} 门</span>
      </div>
      <div style="margin-bottom:10px;display:flex;flex-wrap:wrap;gap:6px;">
        ${commonCourses.length
          ? commonCourses.map(name => `<span class="pill" style="background:#d3f9d8;color:#2b8a3e;">✓ ${escapeHtml(name)}</span>`).join('')
          : '<span style="font-size:13px;color:#4a5568;">所选赛事暂无完全重合的共同课程。</span>'}
      </div>
      <div style="display:grid;grid-template-columns:repeat(${contests.length},1fr);gap:10px;">
        ${contests.map(c => {
          const unique = c.courses.filter(name => !commonCourses.includes(name));
          return `
            <div style="background:#f8f9fa;border:1.5px solid #e9ecef;border-radius:8px;padding:10px;">
              <div style="font-weight:800;font-size:13px;margin-bottom:6px;">${escapeHtml(c.name)}（仅此项关联）</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px;">
                ${unique.length ? unique.map(u => `<span class="pill">${escapeHtml(u)}</span>`).join('') : '<span style="font-size:12px;color:#868e96;">所列课程均与其他选项重合</span>'}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- 区块 2：六维雷达图与透明估算公式 -->
    <div class="section-card">
      <div class="section-card-title"><span>2. 六维赛事能力雷达图与透明算法</span></div>
      ${renderRadarSvg(items)}
      <details style="margin-top:12px;background:#fbf9f2;border:1.5px solid #e6dec8;border-radius:8px;padding:10px 12px;font-size:12.5px;">
        <summary style="font-weight:800;cursor:pointer;">查看雷达精确数据与公开计算方法</summary>
        <p style="margin:8px 0;color:#4a5568;">估算公式：<code>方向基础分 + 每门相关课程 3 分（上限 10 分） + 简介关键词命中 2 分，总分上限 100 分</code>（选赛参考估计，非组委会评分）。</p>
        <table class="compare-table" style="margin-top:8px;">
          <thead>
            <tr>
              <th>能力维度</th>
              ${items.map(it => `<th>${escapeHtml(it.contest.name)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${RADAR_AXES.map((axis, idx) => `
              <tr>
                <td><strong>${axis}</strong></td>
                ${items.map(it => {
                  const b = it.radar.breakdown[idx];
                  return `<td><strong>${b.total}</strong> <span style="color:#6c757d;">(基础${b.base} + 课${b.courseBonus} + 词${b.keywordBonus})</span></td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </details>
    </div>

    <!-- 区块 3：11 行并排对比表 -->
    <div class="section-card" style="overflow-x:auto;">
      <div class="section-card-title"><span>3. 11 行并排对比表</span></div>
      <table class="compare-table">
        <thead>
          <tr>
            <th>对比维度</th>
            ${contests.map(c => `<th>${escapeHtml(c.name)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map(([label, fn]) => `
            <tr>
              <th>${label}</th>
              ${contests.map(c => `<td>${fn(c)}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}
