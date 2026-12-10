// 个人中心（我的收藏 + 34列CSV导出 / 我的筛选 / 备赛打卡进度与设置）、营地小地图快捷导航

import { CONTESTS_49, buildSavedContestsCSV } from '../data/contests.js';
import { DIRECTIONS, DIRECTION_META, GRADES } from '../data/courses.js';
import { escapeHtml } from './exploreView.js';

export function renderSavedContestsView(container, state, actions) {
  const allSaved = CONTESTS_49.filter(c => state.savedIds.has(c.id));
  const kw = (state.savedSearch || '').trim().toLowerCase();
  const dirFilter = state.savedDir || 'all';
  const filtered = allSaved.filter(c => {
    if (dirFilter !== 'all' && c.dir !== dirFilter) return false;
    if (kw && !`${c.name} ${c.courses.join(' ')} ${c.dir}`.toLowerCase().includes(kw)) return false;
    return true;
  });

  // 按方向分组
  const grouped = new Map();
  filtered.forEach(c => {
    if (!grouped.has(c.dir)) grouped.set(c.dir, []);
    grouped.get(c.dir).push(c);
  });

  container.innerHTML = `
    <div class="filter-bar">
      ${allSaved.length > 0 ? `
        <input id="savedSearchInput" class="px-input" type="search" placeholder="在收藏中搜索赛事或课程…" value="${escapeHtml(state.savedSearch)}" />
        <select id="savedDirSelect" class="px-select">
          <option value="all">全部方向</option>
          ${DIRECTIONS.map(d => `<option value="${d}" ${dirFilter === d ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
        <span style="font-size:12px;font-weight:800;color:#1b56b8;">显示 ${filtered.length} / ${allSaved.length} 项收藏</span>
      ` : '<span style="font-size:13px;font-weight:700;color:#4a5568;">当前暂未收藏赛事（数据保存在本机浏览器）</span>'}
      <button id="exportCsvBtn" class="px-btn px-btn-amber px-btn-sm" type="button" style="margin-left:auto;" ${allSaved.length === 0 ? 'disabled' : ''}>
        ⬇ 导出收藏 CSV（34列 UTF-8）
      </button>
    </div>

    ${allSaved.length === 0 ? `
      <div class="section-card" style="text-align:center;padding:42px 20px;">
        <div style="font-size:34px;margin-bottom:8px;">🎒</div>
        <h3 style="margin:0 0 8px;">你的竞赛背包还是空的</h3>
        <p style="margin:0 0 14px;font-size:13.5px;color:#4a5568;">在赛事详情点击「☆ 收藏」，即可在这里按方向整理、对比并一键导出 34 列完整 CSV 档案。</p>
        <button id="goExploreFromSaved" class="px-btn px-btn-blue" type="button">前往竞赛主副本探索 →</button>
      </div>
    ` : filtered.length === 0 ? `
      <div class="section-card" style="text-align:center;padding:28px;">
        <p style="margin:0 0 10px;">没有匹配的收藏。</p>
        <button id="clearSavedFilterBtn" class="px-btn px-btn-sm" type="button">清除筛选</button>
      </div>
    ` : [...grouped.entries()].map(([dir, list]) => {
      const meta = DIRECTION_META[dir];
      return `
        <div class="section-card">
          <div class="section-card-title">
            <span style="color:${meta.color};">${meta.icon} ${dir}（${list.length} 项）</span>
          </div>
          <div class="match-card-grid">
            ${list.map(c => {
              const inCmp = state.compareIds.includes(c.id);
              return `
                <div class="match-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="pill" style="background:#fff3bf;color:#ad5700;">推荐 ${c.scores.recommend}★</span>
                    <button type="button" class="px-btn px-btn-ghost px-btn-sm" data-unsave-id="${c.id}" title="取消收藏">取消收藏</button>
                  </div>
                  <button type="button" data-open-detail="${c.id}" style="background:none;border:none;padding:0;text-align:left;font-size:14.5px;font-weight:800;color:#182338;cursor:pointer;">
                    ${escapeHtml(c.name)} →
                  </button>
                  <div style="font-size:12px;color:#4a5568;">关联课程：${c.courses.join('、')}</div>
                  <div style="font-size:12px;color:#1b56b8;">报名窗口：${c.regWindow}</div>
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
        </div>
      `;
    }).join('')}
  `;

  const savedSearchEl = container.querySelector('#savedSearchInput');
  if (savedSearchEl) {
    let composing = false;
    const applySavedSearch = () => {
      state.savedSearch = savedSearchEl.value;
      renderSavedContestsView(container, state, actions);
      const inp = container.querySelector('#savedSearchInput');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };
    savedSearchEl.addEventListener('compositionstart', () => { composing = true; });
    savedSearchEl.addEventListener('compositionend', () => { composing = false; applySavedSearch(); });
    savedSearchEl.addEventListener('input', e => {
      if (composing || e.isComposing) return;
      applySavedSearch();
    });
  }
  container.querySelector('#savedDirSelect')?.addEventListener('change', e => {
    state.savedDir = e.target.value;
    renderSavedContestsView(container, state, actions);
  });
  container.querySelector('#clearSavedFilterBtn')?.addEventListener('click', () => {
    state.savedSearch = '';
    state.savedDir = 'all';
    renderSavedContestsView(container, state, actions);
  });
  container.querySelector('#goExploreFromSaved')?.addEventListener('click', () => {
    actions.walkToHotspotAndOpen('portal-all');
  });
  container.querySelector('#exportCsvBtn')?.addEventListener('click', () => {
    const csv = buildSavedContestsCSV(allSaved);
    actions.downloadFile('竞途-已收藏赛事.csv', csv, 'text/csv;charset=utf-8');
    actions.showToast(`已导出 ${allSaved.length} 项收藏赛事（34 列 UTF-8 CSV）`);
  });
  container.querySelectorAll('[data-unsave-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      actions.toggleSave(btn.dataset.unsaveId);
      renderSavedContestsView(container, state, actions);
    });
  });
  container.querySelectorAll('[data-open-detail]').forEach(btn => {
    btn.addEventListener('click', () => actions.openContestDetail(btn.dataset.openDetail));
  });
  container.querySelectorAll('[data-cmp-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      actions.toggleCompare(btn.dataset.cmpId);
      renderSavedContestsView(container, state, actions);
    });
  });
}

export function renderGlobalFilterView(container, state, actions) {
  const f = state.filters;
  container.innerHTML = `
    <div class="section-card">
      <div class="section-card-title">
        <span>⚙ 我的全局筛选预设（实时同步至「竞赛副本」与「技能库课程分析」）</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">关键词</div>
          <input id="gfKeyword" class="px-input" style="width:100%;" type="search" placeholder="如：算法、嵌入式、ICPC…" value="${escapeHtml(f.keyword)}" />
        </div>
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">竞赛方向</div>
          <select id="gfDir" class="px-select" style="width:100%;">
            <option value="all">所有方向</option>
            ${DIRECTIONS.map(d => `<option value="${d}" ${f.direction === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">适合年级</div>
          <select id="gfGrade" class="px-select" style="width:100%;">
            <option value="all">所有年级</option>
            ${GRADES.map(g => `<option value="${g}" ${f.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">参赛形式</div>
          <select id="gfFormat" class="px-select" style="width:100%;">
            <option value="all">所有形式</option>
            <option value="个人" ${f.format === '个人' ? 'selected' : ''}>个人</option>
            <option value="团队" ${f.format === '团队' ? 'selected' : ''}>团队</option>
          </select>
        </div>
      </div>
      <div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <label style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px;cursor:pointer;">
          <input id="gfSaved" type="checkbox" ${f.savedOnly ? 'checked' : ''} /> 仅查看已收藏赛事
        </label>
        <div style="display:flex;gap:8px;">
          <button id="gfReset" class="px-btn px-btn-ghost px-btn-sm" type="button">重置全部筛选</button>
          <button id="gfApplyWalk" class="px-btn px-btn-blue px-btn-sm" type="button">应用并步行前往竞赛副本 →</button>
        </div>
      </div>
    </div>
  `;

  const sync = () => {
    state.filters.keyword = container.querySelector('#gfKeyword')?.value || '';
    state.filters.direction = container.querySelector('#gfDir')?.value || 'all';
    state.filters.grade = container.querySelector('#gfGrade')?.value || 'all';
    state.filters.format = container.querySelector('#gfFormat')?.value || 'all';
    state.filters.savedOnly = Boolean(container.querySelector('#gfSaved')?.checked);
    actions.onFiltersChanged();
  };

  ['#gfKeyword', '#gfDir', '#gfGrade', '#gfFormat', '#gfSaved'].forEach(sel => {
    container.querySelector(sel)?.addEventListener('change', sync);
  });
  container.querySelector('#gfKeyword')?.addEventListener('input', sync);

  container.querySelector('#gfReset')?.addEventListener('click', () => {
    state.filters = { keyword: '', direction: 'all', grade: 'all', format: 'all', savedOnly: false };
    actions.onFiltersChanged();
    renderGlobalFilterView(container, state, actions);
    actions.showToast('已重置全部全局筛选条件');
  });

  container.querySelector('#gfApplyWalk')?.addEventListener('click', () => {
    sync();
    const portalId = state.filters.direction !== 'all'
      ? (DIRECTION_META[state.filters.direction]?.portalId || 'portal-all')
      : 'portal-all';
    actions.walkToHotspotAndOpen(portalId);
  });
}

export function renderProgressAndSettingsView(container, state, actions) {
  const activeEntries = Object.entries(state.checklists)
    .map(([id, arr]) => ({ contest: CONTESTS_49.find(c => c.id === id), done: arr.filter(Boolean).length, arr }))
    .filter(x => x.contest && x.done > 0);

  container.innerHTML = `
    <div class="section-card">
      <div class="section-card-title"><span>⚙ 营地交互与体验偏好</span></div>
      <div style="display:flex;flex-direction:column;gap:10px;font-size:13.5px;">
        <label style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#f8f9fa;border-radius:8px;cursor:pointer;">
          <span><strong>🔊 8-bit 像素复古音效</strong>（跳跃、顶金币、脚步、互动提示音）</span>
          <input id="prefSfx" type="checkbox" ${state.prefs.sfxEnabled ? 'checked' : ''} />
        </label>
        <label style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#f8f9fa;border-radius:8px;cursor:pointer;">
          <span><strong>⏭ 下次访问自动跳过超级玛丽加载页</strong></span>
          <input id="prefSkipLoader" type="checkbox" ${state.prefs.skipLoader ? 'checked' : ''} />
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px;">
          <button id="replayMarioBtn" class="px-btn px-btn-amber px-btn-sm" type="button">🍄 重新观看超级玛丽加载动画</button>
        </div>
      </div>
    </div>

    <div class="section-card">
      <div class="section-card-title">
        <span>✅ 我的备赛练习清单进度（本机浏览器持久化）</span>
        <span class="pill" style="background:#d3f9d8;color:#2b8a3e;">已启动 ${activeEntries.length} 项赛事</span>
      </div>
      ${activeEntries.length === 0 ? `
        <p style="font-size:13px;color:#4a5568;margin:6px 0;">还没有勾选任何备赛练习步骤。前往任意赛事详情即可勾选「起步 / 练习 / 自验」三步打卡。</p>
      ` : activeEntries.map(({ contest, done }) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eceff4;">
          <div>
            <strong>${escapeHtml(contest.name)}</strong>
            <span class="pill" style="margin-left:6px;">${contest.dir}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <strong style="color:#2b8a3e;">${done} / 3</strong>
            <button type="button" class="px-btn px-btn-sm" data-open-detail="${contest.id}">继续打卡 →</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.querySelector('#prefSfx')?.addEventListener('change', e => {
    actions.setPref('sfxEnabled', e.target.checked);
  });
  container.querySelector('#prefSkipLoader')?.addEventListener('change', e => {
    actions.setPref('skipLoader', e.target.checked);
  });
  container.querySelector('#replayMarioBtn')?.addEventListener('click', () => {
    actions.replayLoader();
  });
  container.querySelectorAll('[data-open-detail]').forEach(btn => {
    btn.addEventListener('click', () => actions.openContestDetail(btn.dataset.openDetail));
  });
}

export function renderMinimapHtml(hotspots) {
  const groups = [
    { title: '🌀 探索 · 北侧竞赛副本', filter: h => h.id.startsWith('portal-') },
    { title: '📚 技能库 · 西侧课程与路线', filter: h => h.id.startsWith('skill-') },
    { title: '📌 交大参考 · 东侧公告板与战绩', filter: h => h.id.startsWith('sjtu-') }
  ];

  return `
    <div style="margin-bottom:12px;font-size:13px;color:#4a5568;background:#fff9db;border:1.5px solid #ffd43b;border-radius:8px;padding:10px 12px;">
      💡 点击下方任意营地地标后，弹窗会收起并<strong>驱动小人沿土路走向该建筑</strong>，走到门口后再自动打开对应功能界面！
    </div>
    ${groups.map(g => `
      <div class="section-card">
        <div class="section-card-title"><span>${g.title}</span></div>
        <div class="minimap-grid">
          ${hotspots.filter(g.filter).map(h => `
            <button type="button" class="minimap-loc-btn" data-walk-hotspot="${h.id}">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <strong style="font-size:14px;color:#182338;">${escapeHtml(h.label)}</strong>
                <span style="width:10px;height:10px;border-radius:50%;background:${h.color || '#2d7ff9'};"></span>
              </div>
              <span style="font-size:12px;color:#4a5568;">${escapeHtml(h.sublabel || '')}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `).join('')}
    <div style="text-align:center;font-size:12px;color:#6c757d;margin-top:8px;">
      竞途 CONTEST ATLAS · 2026 ｜ 课程作品 · 非学校官方服务
    </div>
  `;
}
