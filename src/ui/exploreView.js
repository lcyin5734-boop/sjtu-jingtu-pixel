// 赛事目录 (#explore)、14区块完整赛事详情 (#contest/<id>)、往届赛题弹窗、评分口径浮层、赛事并排对比弹窗

import { CONTESTS_49, computeContestRadar } from '../data/contests.js';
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
            const checks = state.checklists[c.id] || [false, false, false];
            const doneCount = checks.filter(Boolean).length;
            const totalNodes = Math.max(1, c.matchDates.length);
            const activeNodes = Math.min(totalNodes, Math.max(1, doneCount));
            const shortDeadline = c.regEnd ? c.regEnd.slice(5).replace('-', '.') : '见官网';

            if (isSel) {
              return `
                <div class="dir-focused-card" data-select-contest="${c.id}" role="button" tabindex="0" aria-current="true">
                  <span class="px-rivet tl"></span><span class="px-rivet tr"></span>
                  <span class="px-rivet bl"></span><span class="px-rivet br"></span>
                  <div class="dir-focused-top">
                    <div class="dir-focused-tags">
                      <span class="dir-tag-outline">${escapeHtml(c.dir)}</span>
                      <span class="dir-tag-outline">${escapeHtml(c.gradeLabel)}</span>
                      ${c.inRankingList ? '<span class="dir-tag-gold">榜单内</span>' : ''}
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

                  <div class="dir-focused-path">
                    <div class="dir-path-top">
                      <span>备赛路径</span>
                      <span>节点 ${activeNodes} / ${totalNodes}${isSaved ? ' · ★ 已收藏' : ''}</span>
                    </div>
                    <div class="dir-path-blocks" aria-hidden="true">
                      ${Array.from({ length: 5 }, (_, bi) => `<span class="dir-path-sq ${bi <= doneCount ? 'lit' : ''}"></span>`).join('')}
                    </div>
                  </div>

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
                  ${isPrevNeighbor ? `<span class="dir-status-box">${escapeHtml(c.regEdition.slice(0, 4))}</span>` : '<span class="dir-chevron">›</span>'}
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
      state.inlineCourseExpanded = null;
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
      state.inlineCourseExpanded = null;
      actions.syncContestHash(state.selectedContestId);
      renderExploreView(container, state, actions);
      container.querySelector('#arcadeRoller')?.focus();
    }
  });

  if (activeContest) {
    bindDetailEvents(container, activeContest, state, actions);
  }
}

function renderContestDetailHtml(c, state) {
  const meta = DIRECTION_META[c.dir];
  const isSaved = state.savedIds.has(c.id);
  const inCompare = state.compareIds.includes(c.id);
  const checks = state.checklists[c.id] || [false, false, false];
  const doneCount = checks.filter(Boolean).length;
  const stageLabels = ['起步', '练习', '自验'];
  const expandedCourse = state.inlineCourseExpanded;
  const peerContests = expandedCourse
    ? CONTESTS_49.filter(item => item.courses.includes(expandedCourse))
    : [];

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
        <h3 style="margin:4px 0;font-size:20px;font-weight:900;color:#182338;">${escapeHtml(c.name)}</h3>
        <p style="margin:6px 0 10px;font-size:13.5px;color:#4a5568;line-height:1.55;">${escapeHtml(c.brief)}</p>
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
      ${['赛制介绍','赛事经验谈','发展参考','备赛资源','报名渠道','关联课程'].map((label, i) =>
        `<button type="button" class="px-btn" data-detail-jump="${i}">${label}</button>`).join('')}
    </nav>
    <!-- 2. 关键参赛信息四宫格 -->
    <h4 id="contest-section-0" tabindex="-1">赛制介绍</h4>
    <div class="info-quad-grid">
      <div class="info-quad-card"><div class="q-label">报名时间（${c.regEdition}）</div><div class="q-val">${escapeHtml(c.regWindow)}</div></div>
      <div class="info-quad-card"><div class="q-label">建议备赛起点</div><div class="q-val">${escapeHtml(c.startHint)}</div></div>
      <div class="info-quad-card"><div class="q-label">组队与赛制</div><div class="q-val">${escapeHtml(c.teamSize)} · ${escapeHtml(c.mode)}</div></div>
      <div class="info-quad-card"><div class="q-label">参赛资格</div><div class="q-val">${escapeHtml(c.eligibility)}</div></div>
    </div>

    <!-- 5. 交互式备赛练习清单（本机持久化） -->
    <div id="contest-section-1" tabindex="-1" class="section-card">
      <div class="section-card-title">
        <span>赛事经验谈 · 备赛练习清单</span>
        <span style="font-size:12px;color:#2b8a3e;">进度 ${doneCount} / 3 · 已保存于本机浏览器</span>
      </div>
      ${c.checklist.map((step, i) => `
        <label class="checklist-item ${checks[i] ? 'checked' : ''}">
          <input type="checkbox" data-check-idx="${i}" ${checks[i] ? 'checked' : ''} />
          <span><strong>[${stageLabels[i]}]</strong> ${escapeHtml(step)}</span>
        </label>
      `).join('')}
    </div>

    <section class="section-card" id="contest-section-2" tabindex="-1">
      <h4 class="section-card-title">发展参考</h4>
      <p>${escapeHtml(c.positioning)} · ${escapeHtml(c.csFocus)}</p>
    </section>

    <!-- 7. 往届赛题与答案 -->
    <div id="contest-section-3" tabindex="-1" class="section-card">
      <h4 class="section-card-title">备赛资源 · 往届原题</h4>
      ${c.id === 'icpc' ? `
        <p>第 47 届 ICPC 全球总决赛 · 卢克索</p>
        <a class="px-btn px-btn-sm" target="_blank" rel="noopener noreferrer"
          href="https://icpc.global/worldfinals/problems/2023-ICPC-World-Finals/icpc2023.pdf#page=1">A · Riddle of the Sphinx ↗</a>
        <a class="px-btn px-btn-sm" target="_blank" rel="noopener noreferrer"
          href="https://icpc.global/worldfinals/problems/2023-ICPC-World-Finals/icpc2023.pdf#page=19">J · Bridging the Gap ↗</a>
      ` : `<p>暂无已核实出处的原题。</p>
        <a class="px-btn px-btn-sm" href="${escapeHtml(c.website)}" target="_blank" rel="noopener noreferrer">查看赛事官网 ↗</a>`}

    </div>

    <!-- 6. 交大计算机学院 · 报名与推免提示 -->
    <div id="contest-section-4" tabindex="-1" class="section-card" style="background:#fff9f5;border-color:#c98a8a;">
      <div class="section-card-title">
        <span style="color:#a71930;">报名渠道 · 交大计算机学院</span>
      </div>
      <p style="margin:0 0 8px;font-size:13px;line-height:1.55;">${escapeHtml(c.sjtuTip)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;">
        <span style="font-weight:700;color:#495057;">认定参考：${escapeHtml(c.sjtuRecognition)}</span>
        <a class="px-btn px-btn-sm" href="https://scscontest.sjtu.edu.cn/" target="_blank" rel="noopener noreferrer">计算机学院科创赛事平台 ↗</a>
      </div>
    </div>

    <!-- 9. 赛程时间轴（上海时间） -->
    <div class="section-card">
      <div class="section-card-title">
        <span>🗓 赛程时间轴（上海时间基准）</span>
        <a href="${c.website}" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:#1b56b8;">日程来源 ↗</a>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        <div style="font-size:12.5px;"><strong>报名窗口：</strong>${escapeHtml(c.regWindow)}</div>
        ${c.matchDates.map(m => `
          <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;">
            <span class="pill" style="background:${m.kind === 'final' ? '#ffe3e3' : '#e7f5ff'};color:${m.kind === 'final' ? '#c92a2a' : '#1864ab'};">${m.date}</span>
            <span>${escapeHtml(m.stage)}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- 10. 官方参考入口 -->
    <div class="section-card">
      <div class="section-card-title"><span>🔗 官方参考与校内政策入口</span></div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${c.externalRefs.map(r => `
          <a href="${r.url}" target="_blank" rel="noopener noreferrer" style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;border-radius:2px;background:#f5f1e0;border:1.5px solid #d7cfb5;text-decoration:none;color:#1e2430;font-size:12.5px;">
            <span><strong>[${r.platform}]</strong> ${escapeHtml(r.title)}</span>
            <span style="color:#4a5568;font-weight:700;">${r.metric} ↗</span>
          </a>
        `).join('')}
      </div>
    </div>
    <!-- 8. 关联课程与同课赛事原位展开 -->
    <div id="contest-section-5" tabindex="-1" class="section-card">
      <div class="section-card-title">
        <span>📚 关联课程（点击课程原位展开同课竞赛）</span>
        <span style="font-size:12px;color:#4a5568;">共关联 ${c.courses.length} 门</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:7px;">
        ${c.courses.map(course => `
          <button type="button" class="pill pill-btn ${expandedCourse === course ? 'active' : ''}"
            data-inline-course="${escapeHtml(course)}" aria-pressed="${expandedCourse === course}">
            ${escapeHtml(course)}
          </button>
        `).join('')}
      </div>
      ${expandedCourse ? `
        <div class="inline-course-panel">
          <div style="font-size:12.5px;font-weight:800;color:#1b56b8;margin-bottom:8px;">
            同样用到「${escapeHtml(expandedCourse)}」的赛事（${peerContests.length} 项）：
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${peerContests.map(p => `
              <button type="button" class="px-btn px-btn-sm ${p.id === c.id ? 'px-btn-amber' : ''}" data-jump-contest="${p.id}">
                ${escapeHtml(p.name)}
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

  `;
}

function bindDetailEvents(container, c, state, actions) {
  container.querySelectorAll('[data-detail-jump]').forEach(button => {
    button.addEventListener('click', () => {
      const section = container.querySelector(`#contest-section-${button.dataset.detailJump}`);
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
    });
  });

  container.querySelector('#detailSaveBtn')?.addEventListener('click', () => {
    actions.toggleSave(c.id);
    renderExploreView(container, state, actions);
  });

  container.querySelector('#detailCompareBtn')?.addEventListener('click', () => {
    actions.toggleCompare(c.id);
    renderExploreView(container, state, actions);
  });

  container.querySelectorAll('[data-check-idx]').forEach(cb => {
    cb.addEventListener('change', () => {
      actions.toggleChecklist(c.id, Number(cb.dataset.checkIdx), cb.checked);
      renderExploreView(container, state, actions);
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

  container.querySelectorAll('[data-inline-course]').forEach(btn => {
    btn.addEventListener('click', () => {
      const course = btn.dataset.inlineCourse;
      state.inlineCourseExpanded = state.inlineCourseExpanded === course ? null : course;
      renderExploreView(container, state, actions);
    });
  });

  container.querySelectorAll('[data-jump-contest]').forEach(btn => {
    btn.addEventListener('click', () => {
      actions.openContestDetail(btn.dataset.jumpContest);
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
    ['已收录赛程', c => c.matchDates.map(m => `${m.date} ${m.stage}`).join('<br/>')],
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
