// 个人中心（我的收藏 + 34列CSV导出 / 我的筛选 / 备赛打卡进度与设置）、营地小地图快捷导航

import { CONTESTS_49, buildSavedContestsCSV } from '../data/contests.js?v=sched1216g';
import { DIRECTIONS, DIRECTION_META, GRADES } from '../data/courses.js';
import { HERO_SKINS, PET_SKINS } from '../engine/pixelArt.js?v=20261212e';
import { drawCampDuoPreview, drawHeroPreview, drawHudAvatar, drawPetPreview } from './charts.js?v=20261212e';
import { escapeHtml } from './exploreView.js?v=sched1216g';

const PREP_STAGE_LABELS = ['起步', '练习', '自验'];

function getContestChecks(state, contestId) {
  const raw = state.checklists?.[contestId];
  return Array.isArray(raw) ? [Boolean(raw[0]), Boolean(raw[1]), Boolean(raw[2])] : [false, false, false];
}

function getPrepProgressSnapshot(state) {
  const dismissed = state.prepDismissed || new Set();
  const trackedIds = new Set();
  for (const cid of state.savedIds) {
    if (!dismissed.has(cid)) trackedIds.add(cid);
  }
  for (const [cid, arr] of Object.entries(state.checklists || {})) {
    if (Array.isArray(arr) && !dismissed.has(cid)) trackedIds.add(cid);
  }
  const dismissedSavedCount = [...state.savedIds].filter(cid => dismissed.has(cid)).length;
  const entries = [];
  let totalDone = 0;
  let totalTasks = 0;

  for (const contest of CONTESTS_49) {
    if (!trackedIds.has(contest.id)) continue;
    const checks = getContestChecks(state, contest.id);
    const steps = Array.isArray(contest.checklist) ? contest.checklist : [];
    const tasks = steps.map((text, idx) => ({
      idx,
      stage: PREP_STAGE_LABELS[idx] || `步骤${idx + 1}`,
      text,
      done: Boolean(checks[idx])
    }));
    const done = tasks.filter(t => t.done).length;
    const total = tasks.length;
    totalDone += done;
    totalTasks += total;
    entries.push({
      contest,
      isSaved: state.savedIds.has(contest.id),
      checks,
      tasks,
      done,
      total,
      pending: total - done
    });
  }

  return {
    entries,
    dismissedSavedCount,
    totalDone,
    totalTasks,
    totalPending: totalTasks - totalDone,
    pct: totalTasks > 0 ? Math.round((totalDone / totalTasks) * 100) : 0
  };
}

function renderPrepProgressSectionHtml(prep, filterMode = 'all', { title, showShortcuts = false, showList = true } = {}) {
  const mode = filterMode === 'done' || filterMode === 'pending' ? filterMode : 'all';
  const filteredEntries = prep.entries
    .map(entry => ({
      ...entry,
      visibleTasks: entry.tasks.filter(t => (mode === 'done' ? t.done : mode === 'pending' ? !t.done : true))
    }))
    .filter(entry => entry.visibleTasks.length > 0);

  return `
    <div class="section-card prep-sync-card">
      <div class="section-card-title">
        <span>${title || '📋 我的备赛进度（已完成 / 未完成任务）'}</span>
        <div class="prep-summary-pills">
          <span class="pill prep-pill-total">总进度 ${prep.totalDone} / ${prep.totalTasks}</span>
          <span class="pill prep-pill-done">✓ 已完成 ${prep.totalDone}</span>
          <span class="pill prep-pill-pending">○ 未完成 ${prep.totalPending}</span>
        </div>
      </div>

      <div class="prep-overall-bar-row">
        <div class="prep-bar-track" role="progressbar" aria-valuenow="${prep.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="备赛总进度">
          <div class="prep-bar-fill" style="width:${prep.pct}%"></div>
        </div>
        <span class="prep-bar-pct">${prep.pct}%</span>
      </div>

      ${showList ? `
        <div class="prep-toolbar">
          <div class="prep-filter-pills" role="group" aria-label="按任务完成状态筛选">
            <button type="button" class="pill pill-btn ${mode === 'all' ? 'active' : ''}" data-prep-filter="all">全部任务 (${prep.totalTasks})</button>
            <button type="button" class="pill pill-btn ${mode === 'pending' ? 'active' : ''}" data-prep-filter="pending">未完成 (${prep.totalPending})</button>
            <button type="button" class="pill pill-btn ${mode === 'done' ? 'active' : ''}" data-prep-filter="done">已完成 (${prep.totalDone})</button>
          </div>
          <div class="prep-shortcuts">
            ${prep.dismissedSavedCount > 0 ? `
              <button type="button" class="px-btn px-btn-amber px-btn-sm" data-restore-prep>↺ 恢复已取消打卡 (${prep.dismissedSavedCount})</button>
            ` : ''}
            ${showShortcuts ? `
              <button type="button" class="px-btn px-btn-ghost px-btn-sm" data-switch-profile-tab="saved">★ 同步看收藏</button>
              <button type="button" class="px-btn px-btn-ghost px-btn-sm" data-switch-profile-tab="progress">✓ 备赛进度页</button>
            ` : ''}
          </div>
        </div>

        ${prep.entries.length === 0 ? `
          <div class="prep-empty-box">
            <p style="margin:0 0 10px;">暂无跟踪中的备赛任务。收藏任意赛事或前往赛事详情勾选「起步 / 练习 / 自验」后，这里会自动同步展示。</p>
            <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
              ${prep.dismissedSavedCount > 0 ? `<button type="button" class="px-btn px-btn-amber px-btn-sm" data-restore-prep>↺ 恢复已取消打卡 (${prep.dismissedSavedCount})</button>` : ''}
              <button type="button" class="px-btn px-btn-blue px-btn-sm" data-go-explore-prep>前往竞赛主副本探索 →</button>
            </div>
          </div>
        ` : filteredEntries.length === 0 ? `
          <div class="prep-empty-box">
            <p style="margin:0;">${mode === 'done' ? '当前还没有已完成的任务，勾选下方或任意赛事的备赛步骤即可开始打卡。' : '太棒了！所有跟踪赛事的备赛任务都已全部完成 🎉'}</p>
          </div>
        ` : `
          <div class="prep-contest-list">
            ${filteredEntries.map(({ contest, isSaved, visibleTasks, done, total, pending }) => {
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              const statusClass = done === total ? 'is-complete' : done > 0 ? 'is-active' : 'is-idle';
              return `
                <div class="prep-contest-card ${statusClass}">
                  <div class="prep-contest-head">
                    <div class="prep-contest-title-wrap">
                      <button type="button" class="prep-contest-name-btn" data-open-detail="${contest.id}">
                        ${escapeHtml(contest.name)} →
                      </button>
                      <span class="pill">${escapeHtml(contest.dir)}</span>
                      ${isSaved ? '<span class="pill prep-saved-chip">★ 已收藏</span>' : ''}
                    </div>
                    <div class="prep-contest-meta">
                      <span class="prep-contest-ratio ${statusClass}">
                        ${done === total ? `全部完成 ${done} / ${total} ✓` : `已完成 ${done} · 未完成 ${pending}`}
                      </span>
                      <button type="button" class="px-btn px-btn-sm" data-open-detail="${contest.id}">查看详情</button>
                      <button type="button" class="px-btn px-btn-ghost px-btn-sm" data-cancel-prep="${contest.id}" title="取消该赛事的备赛打卡卡片并清空已打卡步骤">取消打卡</button>
                    </div>
                  </div>
                  <div class="prep-mini-track" aria-hidden="true">
                    <div class="prep-mini-fill" style="width:${pct}%"></div>
                  </div>
                  <div class="prep-task-list">
                    ${visibleTasks.map(t => `
                      <label class="prep-task-item ${t.done ? 'is-done' : 'is-pending'}">
                        <input type="checkbox" data-prep-contest="${contest.id}" data-prep-idx="${t.idx}" ${t.done ? 'checked' : ''} />
                        <span class="prep-task-badge ${t.done ? 'done' : 'pending'}">${t.done ? '已完成' : '未完成'}</span>
                        <span class="prep-task-text"><strong>[${t.stage}]</strong> ${escapeHtml(t.text)}</span>
                      </label>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      ` : showShortcuts ? `
        <div class="prep-toolbar" style="margin-bottom:0;">
          <span style="font-size:12.5px;color:#5b6d5b;font-weight:700;">当前跟踪 ${prep.entries.length} 项赛事的备赛清单，可在「我的打卡进度」或「我的收藏」中逐项勾选或取消打卡。</span>
          <div class="prep-shortcuts">
            <button type="button" class="px-btn px-btn-ghost px-btn-sm" data-switch-profile-tab="saved">★ 同步看收藏</button>
            <button type="button" class="px-btn px-btn-blue px-btn-sm" data-switch-profile-tab="progress">✓ 管理打卡进度 →</button>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function bindPrepProgressEvents(container, state, actions, rerender) {
  container.querySelectorAll('[data-prep-contest]').forEach(cb => {
    cb.addEventListener('change', () => {
      const prevScroll = container.scrollTop;
      actions.toggleChecklist(cb.dataset.prepContest, Number(cb.dataset.prepIdx), cb.checked);
      rerender();
      container.scrollTop = prevScroll;
    });
  });

  container.querySelectorAll('[data-cancel-prep]').forEach(btn => {
    btn.addEventListener('click', () => {
      const prevScroll = container.scrollTop;
      actions.cancelPrepCard?.(btn.dataset.cancelPrep);
      rerender();
      container.scrollTop = prevScroll;
    });
  });

  container.querySelectorAll('[data-restore-prep]').forEach(btn => {
    btn.addEventListener('click', () => {
      const prevScroll = container.scrollTop;
      actions.restoreDismissedPrep?.();
      rerender();
      container.scrollTop = prevScroll;
    });
  });

  container.querySelectorAll('[data-prep-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      const prevScroll = container.scrollTop;
      state.prepFilter = btn.dataset.prepFilter;
      rerender();
      container.scrollTop = prevScroll;
    });
  });

  container.querySelectorAll('[data-switch-profile-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      actions.openProfileTab?.(btn.dataset.switchProfileTab);
    });
  });

  container.querySelectorAll('[data-go-explore-prep]').forEach(btn => {
    btn.addEventListener('click', () => {
      actions.walkToHotspotAndOpen('portal-all');
    });
  });
}

export function renderCustomizeView(container, state, actions) {
  const p = state.prefs;
  const activeHero = HERO_SKINS.find(h => h.id === p.heroSkin) || HERO_SKINS[0];
  const activePet = PET_SKINS.find(pet => pet.id === p.petSkin) || PET_SKINS[0];
  const prep = getPrepProgressSnapshot(state);
  const avatarPresets = [
    ...HERO_SKINS.map(h => ({ key: `hero:${h.id}`, label: h.name })),
    ...PET_SKINS.map(pet => ({ key: `pet:${pet.id}`, label: pet.name }))
  ];

  container.innerHTML = `

    <div class="customize-hero-banner">
      <div class="customize-profile-preview">
        <div class="customize-avatar-box">
          <canvas id="customAvatarPreview" width="64" height="64"></canvas>
        </div>
        <div class="customize-profile-meta">
          <div class="customize-meta-kicker">当前营地形象 · 实时生效并自动保存</div>
          <div class="customize-nick-row">
            <input id="customNicknameInput" class="px-input customize-nick-input" type="text" maxlength="18"
              placeholder="输入你的营地昵称…" value="${escapeHtml(p.nickname || '交大 CS · 探索者')}" />
            <button id="saveNicknameBtn" class="px-btn px-btn-sm px-btn-blue" type="button">保存昵称</button>
          </div>
          <div class="customize-active-tags">
            <span class="pill" style="background:#e7f1ff;color:#1b56b8;">主角：${escapeHtml(activeHero.name)}</span>
            <span class="pill" style="background:#fff3bf;color:#8c4a00;">宠物：${escapeHtml(activePet.name)}</span>
            <span class="pill" style="background:#e8f5e9;color:#2b7a4b;">头像：${p.avatarMode === 'custom' ? '自定义上传' : p.avatarMode === 'preset' ? '独立精选' : '跟随主角'}</span>
            <span class="pill prep-pill-total">✓ 备赛进度：${prep.totalDone} / ${prep.totalTasks}（待完成 ${prep.totalPending}）</span>
          </div>
        </div>
      </div>

      <div class="customize-duo-stage">
        <canvas id="customDuoCanvas" width="220" height="96" aria-label="主角与宠物营地漫步实时预览"></canvas>
        <div class="customize-duo-caption">营地同框实景预览</div>
      </div>
    </div>

    ${renderPrepProgressSectionHtml(prep, state.prepFilter || 'all', {
      title: '📋 我的备赛进度（与「我的收藏」「打卡进度」实时同步）',
      showShortcuts: true,
      showList: false
    })}

    <div class="section-card">
      <div class="section-card-title">
        <span>🧑 更改主角形象（实时切换营地探索小人）</span>
        <span style="font-size:12px;color:#5b6d5b;font-weight:700;">${HERO_SKINS.length} 款像素角色 · 含八方向步行与专属衣摆冲刺动画</span>
      </div>
      <div class="skin-card-grid">
        ${HERO_SKINS.map(h => {
          const active = p.heroSkin === h.id;
          return `
            <button type="button" class="skin-select-card ${active ? 'active' : ''}" data-pick-hero="${h.id}" aria-pressed="${active}">
              <canvas class="skin-preview-canvas" data-hero-canvas="${h.id}" width="72" height="72"></canvas>
              <div class="skin-card-name">${escapeHtml(h.name)}</div>
              <div class="skin-card-tag">${escapeHtml(h.tag)}</div>
              <div class="skin-card-desc">${escapeHtml(h.desc)}</div>
              ${active ? '<span class="skin-active-badge">使用中 ✓</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="section-card">
      <div class="section-card-title">
        <span>🐾 更改随行宠物形象（${PET_SKINS.length} 款像素萌宠小伙伴）</span>
        <span style="font-size:12px;color:#5b6d5b;font-weight:700;">专属像素外观 + 个性互动气泡</span>
      </div>
      <div class="pet-card-grid">
        ${PET_SKINS.map(pet => {
          const active = p.petSkin === pet.id;
          return `
            <button type="button" class="skin-select-card pet-card ${active ? 'active' : ''}" data-pick-pet="${pet.id}" aria-pressed="${active}">
              <canvas class="skin-preview-canvas" data-pet-canvas="${pet.id}" width="64" height="64"></canvas>
              <div class="skin-card-name">${escapeHtml(pet.name)}</div>
              <div class="skin-card-tag">${escapeHtml(pet.tag)}</div>
              ${active ? '<span class="skin-active-badge">使用中 ✓</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="section-card">
      <div class="section-card-title">
        <span>🖼 左上角 HUD 头像个性化</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button id="avatarSyncBtn" class="px-btn px-btn-sm ${p.avatarMode === 'sync' ? 'px-btn-green' : ''}" type="button">
            ${p.avatarMode === 'sync' ? '✓ 头像已跟随主角' : '恢复跟随主角头像'}
          </button>
          <label class="px-btn px-btn-sm px-btn-amber" style="cursor:pointer;">
            📷 上传本地图片
            <input id="customAvatarFile" type="file" accept="image/*" style="display:none;" />
          </label>
          ${p.customAvatarDataUrl ? '<button id="clearCustomAvatarBtn" class="px-btn px-btn-sm px-btn-ghost" type="button">清除上传图</button>' : ''}
        </div>
      </div>
      <div style="font-size:12px;color:#5b6d5b;margin-bottom:10px;">
        默认随主角自动切换，也可下方任选 ${HERO_SKINS.length + PET_SKINS.length} 款像素角色/宠物作为独立头像，或上传自己的图片（仅保存在本机浏览器）。
      </div>
      <div class="avatar-preset-grid">
        ${avatarPresets.map(item => {
          const active = p.avatarMode === 'preset' && p.avatarPreset === item.key;
          return `
            <button type="button" class="avatar-preset-btn ${active ? 'active' : ''}" data-pick-avatar="${item.key}" title="设为左上角头像：${escapeHtml(item.label)}">
              <canvas data-avatar-canvas="${item.key}" width="44" height="44"></canvas>
              <span>${escapeHtml(item.label)}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div id="campPrefsSection" class="section-card">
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
  `;

  // 渲染所有静态预览画布
  drawHudAvatar(container.querySelector('#customAvatarPreview'), p);
  container.querySelectorAll('[data-hero-canvas]').forEach(cv => {
    drawHeroPreview(cv, cv.dataset.heroCanvas);
  });
  container.querySelectorAll('[data-pet-canvas]').forEach(cv => {
    drawPetPreview(cv, cv.dataset.petCanvas);
  });
  container.querySelectorAll('[data-avatar-canvas]').forEach(cv => {
    drawHudAvatar(cv, { avatarMode: 'preset', avatarPreset: cv.dataset.avatarCanvas, heroSkin: p.heroSkin });
  });

  // 顶部实景双人漫步动态预览（DOM 卸载后自动停止）
  const duoCanvas = container.querySelector('#customDuoCanvas');
  if (duoCanvas) {
    const startTs = performance.now();
    const tick = (now) => {
      if (!duoCanvas.isConnected) return;
      drawCampDuoPreview(duoCanvas, state.prefs.heroSkin, state.prefs.petSkin, (now - startTs) / 1000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }


  // 事件绑定：切换主角
  container.querySelectorAll('[data-pick-hero]').forEach(btn => {
    btn.addEventListener('click', () => {
      const heroId = btn.dataset.pickHero;
      const meta = HERO_SKINS.find(h => h.id === heroId);
      actions.setAppearance({ heroSkin: heroId }, `已切换主角形象：${meta?.name || heroId}`);
      renderCustomizeView(container, state, actions);
    });
  });

  // 事件绑定：切换宠物
  container.querySelectorAll('[data-pick-pet]').forEach(btn => {
    btn.addEventListener('click', () => {
      const petId = btn.dataset.pickPet;
      const meta = PET_SKINS.find(item => item.id === petId);
      actions.setAppearance({ petSkin: petId }, `已切换随行宠物：${meta?.name || petId}`);
      renderCustomizeView(container, state, actions);
    });
  });

  // 事件绑定：头像跟随主角
  container.querySelector('#avatarSyncBtn')?.addEventListener('click', () => {
    actions.setAppearance({ avatarMode: 'sync' }, '左上角头像已设为跟随主角形象');
    renderCustomizeView(container, state, actions);
  });

  // 事件绑定：独立像素头像
  container.querySelectorAll('[data-pick-avatar]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.pickAvatar;
      const found = avatarPresets.find(x => x.key === key);
      actions.setAppearance({ avatarMode: 'preset', avatarPreset: key }, `已更换头像：${found?.label || key}`);
      renderCustomizeView(container, state, actions);
    });
  });

  // 事件绑定：上传自定义图片头像（前端居中裁剪压缩至 88×88）
  container.querySelector('#customAvatarFile')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      actions.showToast('请选择图片文件（PNG / JPG / WebP）');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const out = document.createElement('canvas');
        out.width = 88;
        out.height = 88;
        const octx = out.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        octx.drawImage(img, sx, sy, side, side, 0, 0, 88, 88);
        const dataUrl = out.toDataURL('image/png');
        actions.setAppearance({ avatarMode: 'custom', customAvatarDataUrl: dataUrl }, '已上传并应用自定义头像');
        renderCustomizeView(container, state, actions);
      };
      img.onerror = () => actions.showToast('图片解析失败，请换一张图片重试');
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });

  container.querySelector('#clearCustomAvatarBtn')?.addEventListener('click', () => {
    actions.setAppearance({ avatarMode: 'sync', customAvatarDataUrl: '' }, '已清除自定义头像并恢复像素头像');
    renderCustomizeView(container, state, actions);
  });

  // 事件绑定：保存昵称
  const saveNick = () => {
    const raw = (container.querySelector('#customNicknameInput')?.value || '').trim();
    const nickname = raw || '交大 CS · 探索者';
    actions.setAppearance({ nickname }, `昵称已更新为「${nickname}」`);
  };
  container.querySelector('#saveNicknameBtn')?.addEventListener('click', saveNick);
  container.querySelector('#customNicknameInput')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveNick();
    }
  });

  // 事件绑定：个人主页备赛进度快捷跳转 & 营地交互偏好
  bindPrepProgressEvents(container, state, actions, () => renderCustomizeView(container, state, actions));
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

export function renderSavedContestsView(container, state, actions) {
  const allSaved = CONTESTS_49.filter(c => state.savedIds.has(c.id));
  const kw = (state.savedSearch || '').trim().toLowerCase();
  const dirFilter = state.savedDir || 'all';
  const filtered = allSaved.filter(c => {
    if (dirFilter !== 'all' && c.dir !== dirFilter) return false;
    if (kw && !`${c.name} ${c.courses.join(' ')} ${c.dir}`.toLowerCase().includes(kw)) return false;
    return true;
  });

  // 汇总已收藏赛事的备赛任务进度（与个人主页、打卡进度、HUD 完全同源）
  let savedTasksDone = 0;
  let savedTasksTotal = 0;
  allSaved.forEach(c => {
    const checks = getContestChecks(state, c.id);
    const steps = Array.isArray(c.checklist) ? c.checklist.length : 3;
    savedTasksDone += checks.slice(0, steps).filter(Boolean).length;
    savedTasksTotal += steps;
  });
  const savedTasksPending = savedTasksTotal - savedTasksDone;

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
        <span class="pill prep-pill-total">📋 备赛进度 ${savedTasksDone} / ${savedTasksTotal}（已完成 ${savedTasksDone} · 未完成 ${savedTasksPending}）</span>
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
              const checks = getContestChecks(state, c.id);
              const steps = Array.isArray(c.checklist) ? c.checklist : [];
              const doneCount = checks.slice(0, steps.length).filter(Boolean).length;
              const pendingCount = steps.length - doneCount;
              const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;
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
                  <div class="saved-prep-box">
                    <div class="saved-prep-head">
                      <span>📋 备赛任务</span>
                      <span class="saved-prep-stat ${doneCount === steps.length ? 'is-complete' : ''}">
                        ${doneCount} / ${steps.length}（已完成 ${doneCount} · 未完成 ${pendingCount}）
                      </span>
                    </div>
                    <div class="prep-mini-track" aria-hidden="true">
                      <div class="prep-mini-fill" style="width:${pct}%"></div>
                    </div>
                    <div class="saved-prep-list">
                      ${steps.map((step, idx) => {
                        const isDone = Boolean(checks[idx]);
                        const stage = PREP_STAGE_LABELS[idx] || `步骤${idx + 1}`;
                        return `
                          <label class="prep-task-item prep-task-compact ${isDone ? 'is-done' : 'is-pending'}">
                            <input type="checkbox" data-prep-contest="${c.id}" data-prep-idx="${idx}" ${isDone ? 'checked' : ''} />
                            <span class="prep-task-badge ${isDone ? 'done' : 'pending'}">${isDone ? '已完成' : '未完成'}</span>
                            <span class="prep-task-text"><strong>[${stage}]</strong> ${escapeHtml(step)}</span>
                          </label>
                        `;
                      }).join('')}
                    </div>
                  </div>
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
      const prevScroll = container.scrollTop;
      actions.toggleSave(btn.dataset.unsaveId);
      renderSavedContestsView(container, state, actions);
      container.scrollTop = prevScroll;
    });
  });
  container.querySelectorAll('[data-open-detail]').forEach(btn => {
    btn.addEventListener('click', () => actions.openContestDetail(btn.dataset.openDetail));
  });
  container.querySelectorAll('[data-cmp-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const prevScroll = container.scrollTop;
      actions.toggleCompare(btn.dataset.cmpId);
      renderSavedContestsView(container, state, actions);
      container.scrollTop = prevScroll;
    });
  });
  bindPrepProgressEvents(container, state, actions, () => renderSavedContestsView(container, state, actions));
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
  const prep = getPrepProgressSnapshot(state);

  container.innerHTML = `
    ${renderPrepProgressSectionHtml(prep, state.prepFilter || 'all', {
      title: '✅ 我的备赛练习清单进度（与「个人主页」「我的收藏」实时同步）',
      showShortcuts: false,
      showList: true
    })}
  `;

  container.querySelectorAll('[data-open-detail]').forEach(btn => {
    btn.addEventListener('click', () => actions.openContestDetail(btn.dataset.openDetail));
  });
  bindPrepProgressEvents(container, state, actions, () => renderProgressAndSettingsView(container, state, actions));
}

/* ==================== 营地藏宝图（小地图） ==================== */
const TREASURE_GROUPS = [
  {
    id: 'dungeon',
    title: '北岭 · 竞赛副本群',
    subtitle: '7 座副本传送门',
    color: '#22b8cf',
    filter: h => h.id.startsWith('portal-')
  },
  {
    id: 'skill',
    title: '西林 · 技能库',
    subtitle: '3 处课程与路线营地',
    color: '#9c36b5',
    filter: h => h.id.startsWith('skill-')
  },
  {
    id: 'sjtu',
    title: '东岗 · 反馈与荣誉',
    subtitle: '意见反馈与荣誉奖杯柜',
    color: '#d9480f',
    filter: h => h.id.startsWith('sjtu-')
  }
];

const TREASURE_PIN_SHORT = {
  'portal-all': '主副本',
  'portal-algo': '算法',
  'portal-data': '数据',
  'portal-hw': '硬件',
  'portal-eng': '工程',
  'portal-sec': '网安',
  'portal-innov': '科创',
  'skill-match': '书摊',
  'skill-analysis': '星图',
  'skill-routes': '导师',
  'sjtu-board': '意见反馈',
  'sjtu-results': '奖杯柜'
};

function treasurePinIcon(h) {
  const c = h.color || '#2d7ff9';
  const common = 'class="tm-svg" viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges"';
  if (h.id === 'skill-match') {
    return `<svg ${common}>
      <rect x="1" y="15" width="18" height="3" fill="#3b2a18"/>
      <polygon points="10,2 2,15 18,15" fill="#8f3fb0"/>
      <polygon points="10,2 10,15 2,15" fill="#b25ac9"/>
      <rect x="9" y="8" width="2" height="7" fill="#3d1d4f"/>
      <rect x="9" y="1" width="2" height="4" fill="#f2cf66"/>
      <rect x="2" y="14" width="16" height="2" fill="#3d1d4f"/>
      <rect x="12" y="6" width="3" height="1" fill="#f6e6ff" opacity=".45"/>
    </svg>`;
  }
  if (h.id === 'skill-analysis') {
    return `<svg ${common}>
      <rect x="2" y="13" width="2" height="5" fill="#4e3520"/>
      <rect x="16" y="13" width="2" height="5" fill="#4e3520"/>
      <rect x="1" y="9" width="18" height="4" fill="#6b4a2d"/>
      <rect x="2" y="8" width="16" height="3" fill="#2d7ff9"/>
      <rect x="3" y="9" width="14" height="1" fill="#74c0fc"/>
      <circle cx="10" cy="9" r="3" fill="#1b56b8"/>
      <polygon points="10,6.4 10.7,8.2 12.6,8.2 11.1,9.4 11.7,11.3 10,10.1 8.3,11.3 8.9,9.4 7.4,8.2 9.3,8.2" fill="#f5d36c"/>
      <rect x="9" y="12" width="2" height="2" fill="#6b4a2d"/>
    </svg>`;
  }
  if (h.id === 'skill-routes') {
    return `<svg ${common}>
      <rect x="3" y="15" width="14" height="4" fill="#3b5bdb"/>
      <rect x="4" y="7" width="12" height="9" fill="#f1c27d"/>
      <rect x="3" y="4" width="14" height="5" fill="#5c7cfa"/>
      <rect x="5" y="2" width="10" height="3" fill="#3b5bdb"/>
      <rect x="6" y="10" width="2" height="2" fill="#26332a"/>
      <rect x="12" y="10" width="2" height="2" fill="#26332a"/>
      <rect x="8" y="13" width="4" height="1" fill="#b5651d"/>
      <rect x="9" y="16" width="2" height="3" fill="#f2cf66"/>
    </svg>`;
  }
  if (h.id === 'sjtu-board') {
    return `<svg ${common}>
      <rect x="3" y="14" width="3" height="5" fill="#5b3b1e"/>
      <rect x="14" y="14" width="3" height="5" fill="#5b3b1e"/>
      <rect x="1" y="3" width="18" height="12" fill="#5b3b1e"/>
      <rect x="2" y="4" width="16" height="10" fill="#c99a5b"/>
      <rect x="4" y="6" width="5" height="4" fill="#fff9e6"/>
      <rect x="11" y="5" width="5" height="5" fill="#ffe066"/>
      <rect x="6" y="11" width="7" height="2" fill="#e8f5e9"/>
      <rect x="6" y="6" width="1" height="1" fill="#e03131"/>
      <rect x="13" y="5" width="1" height="1" fill="#2d7ff9"/>
    </svg>`;
  }
  if (h.id === 'sjtu-results') {
    return `<svg ${common}>
      <rect x="3" y="16" width="14" height="3" fill="#5b3b1e"/>
      <rect x="5" y="14" width="10" height="2" fill="#8a5a2b"/>
      <rect x="7" y="11" width="6" height="3" fill="#f2cf66"/>
      <path d="M5 4h10v4c0 3.2-2 5.5-5 5.5S5 11.2 5 8z" fill="#f5d36c" stroke="#8a5a2b" stroke-width="1"/>
      <rect x="3" y="4" width="2" height="4" fill="#f5d36c" stroke="#8a5a2b" stroke-width="1"/>
      <rect x="15" y="4" width="2" height="4" fill="#f5d36c" stroke="#8a5a2b" stroke-width="1"/>
      <rect x="8" y="5" width="4" height="2" fill="#fff8d0"/>
    </svg>`;
  }
  return `<svg ${common}>
    <rect x="2" y="7" width="16" height="12" fill="#3b3a44"/>
    <rect x="3" y="8" width="14" height="11" fill="#8a8798"/>
    <rect x="4" y="9" width="12" height="10" fill="#6b6878"/>
    <rect x="6" y="9" width="8" height="10" fill="${c}"/>
    <rect x="8" y="10" width="4" height="9" fill="#fff" opacity=".28"/>
    <rect x="6" y="12" width="8" height="2" fill="#fff" opacity=".2"/>
    <rect x="1" y="5" width="18" height="2" fill="#2a2933"/>
    <rect x="5" y="3" width="10" height="2" fill="#2a2933"/>
    <rect x="7" y="1" width="6" height="2" fill="#2a2933"/>
  </svg>`;
}

function treasureLandmarkIcon(kind) {
  const common = 'class="tm-svg tm-svg-lg" viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges"';
  if (kind === 'gate') {
    return `<svg ${common}>
      <rect x="1" y="14" width="4" height="5" fill="#c9a065" stroke="#5b3b1e"/>
      <rect x="15" y="14" width="4" height="5" fill="#c9a065" stroke="#5b3b1e"/>
      <polygon points="1,8 19,8 16,5 4,5" fill="#d63b4a"/>
      <rect x="1" y="8" width="18" height="3" fill="#a71930"/>
      <rect x="7" y="11" width="6" height="8" fill="#5b1a26"/>
      <rect x="9" y="9" width="2" height="3" fill="#f2cf66"/>
      <rect x="2" y="6" width="16" height="1" fill="#f2cf66"/>
      <rect x="3" y="12" width="3" height="2" fill="#f2cf66"/>
      <rect x="14" y="12" width="3" height="2" fill="#f2cf66"/>
    </svg>`;
  }
  return `<svg ${common}>
    <rect x="1" y="16" width="18" height="3" fill="#3b2a18"/>
    <polygon points="10,3 2,16 18,16" fill="#d9822b"/>
    <polygon points="10,3 10,16 2,16" fill="#f0a04b"/>
    <rect x="9" y="9" width="2" height="7" fill="#6b3a16"/>
    <rect x="2" y="15" width="16" height="2" fill="#6b3a16"/>
    <rect x="12" y="6" width="3" height="1" fill="#ffe8c9" opacity=".55"/>
  </svg>`;
}

const TREASURE_PIN_POS = {
  'skill-match': { left: 20.5, top: 47.0 },
  'skill-analysis': { left: 20.5, top: 62.5 },
  'skill-routes': { left: 26.5, top: 75.5 }
};

export function renderMinimapHtml(hotspots) {
  let serial = 0;
  const numbered = new Map();
  for (const group of TREASURE_GROUPS) {
    for (const h of hotspots.filter(group.filter)) {
      serial += 1;
      numbered.set(h.id, String(serial).padStart(2, '0'));
    }
  }

  const pins = hotspots.map(h => {
    const customPos = TREASURE_PIN_POS[h.id];
    const leftNum = customPos ? customPos.left : (h.tileX + 0.5) / 40 * 100;
    const topNum = customPos ? customPos.top : (h.tileY + 0.5) / 26 * 100;
    const left = leftNum.toFixed(2);
    const top = topNum.toFixed(2);
    const num = numbered.get(h.id) || '--';
    const short = TREASURE_PIN_SHORT[h.id] || h.label;
    const posCls = [
      h.id === 'portal-all' ? 'tm-pin-main' : '',
      topNum >= 62 ? 'tm-pin-low' : '',
      leftNum <= 24 ? 'tm-pin-edge-l' : leftNum >= 76 ? 'tm-pin-edge-r' : ''
    ].filter(Boolean).join(' ');
    return `
      <button type="button" class="tm-pin ${posCls}"
        style="left:${left}%;top:${top}%;--pin:${h.color || '#2d7ff9'};"
        data-walk-hotspot="${h.id}"
        aria-label="${escapeHtml(h.label)}：${escapeHtml(h.sublabel || '')}，点击让小人前往">
        <span class="tm-pin-icon">${treasurePinIcon(h)}</span>
        <span class="tm-pin-name">${escapeHtml(short)}</span>
        <span class="tm-pin-num">${num}</span>
        <span class="tm-pin-tip" role="tooltip">
          <strong>${escapeHtml(h.label)}</strong>
          <em>${escapeHtml(h.sublabel || '')}</em>
          <span>点击，小人沿土路前往 →</span>
        </span>
      </button>`;
  }).join('');

  const indexGroups = TREASURE_GROUPS.map(group => {
    const items = hotspots.filter(group.filter);
    const singleCol = group.id !== 'dungeon';
    return `
      <div class="tm-index-group" style="--gc:${group.color};">
        <div class="tm-index-group-head">
          <span>${group.title}</span>
          <em>${group.subtitle}</em>
        </div>
        <div class="tm-index-items ${singleCol ? 'tm-index-items-single' : ''}">
          ${items.map(h => `
            <button type="button" class="tm-index-item ${h.id === 'portal-all' ? 'tm-index-item-main' : ''}" data-walk-hotspot="${h.id}" style="--c:${h.color || '#2d7ff9'};"
              aria-label="${escapeHtml(h.label)}，点击让小人前往">
              <span class="tm-index-num">${numbered.get(h.id)}</span>
              <span class="tm-index-copy">
                <strong>${escapeHtml(h.label)}</strong>
                <small>${escapeHtml(h.sublabel || '')}</small>
              </span>
            </button>
          `).join('')}
        </div>
      </div>`;
  }).join('');

  return `
    <div class="tm-shell">
      <div class="tm-layout">
        <div class="tm-map-frame">
          <div class="tm-map-canvas">
            <svg class="tm-map-art" viewBox="0 0 40 26" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <pattern id="tmRoadTex" width="1.5" height="1.5" patternUnits="userSpaceOnUse">
                  <rect width="1.5" height="1.5" fill="#cba268"/>
                  <rect x="0.25" y="0.35" width="0.22" height="0.22" fill="#b3864f"/>
                  <rect x="1.02" y="0.98" width="0.22" height="0.22" fill="#ddba83"/>
                  <rect x="0.72" y="0.62" width="0.14" height="0.14" fill="#a77a45"/>
                </pattern>
                <pattern id="tmPineTex" width="1.8" height="1.8" patternUnits="userSpaceOnUse">
                  <rect width="1.8" height="1.8" fill="#7c9058"/>
                  <polygon points="0.9,0.08 0.22,1.3 1.58,1.3" fill="#3f592c"/>
                  <polygon points="0.9,0.42 0.45,1.18 1.35,1.18" fill="#557539"/>
                  <rect x="0.78" y="1.26" width="0.24" height="0.36" fill="#5b3b1e"/>
                </pattern>
                <pattern id="tmGrassTex" width="3" height="3" patternUnits="userSpaceOnUse">
                  <path d="M0.8 2.4l0.4-0.9M1.5 2.5l0.2-0.6M2.3 2.2l-0.3-0.7" stroke="#87975a" stroke-width="0.16" opacity="0.55"/>
                </pattern>
              </defs>

              <rect width="40" height="26" fill="#e9d6a8"/>
              <path d="M3 3h34v20H3z" fill="#dfc895" opacity="0.4"/>
              <rect x="3" y="2.5" width="34" height="21" fill="url(#tmGrassTex)" opacity="0.42"/>

              <!-- 四周茂密森林环绕：加厚像素松林带 -->
              <rect x="0" y="0" width="40" height="2.45" fill="url(#tmPineTex)"/>
              <rect x="0" y="23.55" width="40" height="2.45" fill="url(#tmPineTex)"/>
              <rect x="0" y="2.2" width="2.9" height="21.6" fill="url(#tmPineTex)"/>
              <rect x="37.1" y="2.2" width="2.9" height="21.6" fill="url(#tmPineTex)"/>

              <!-- 草地色块 -->
              <path d="M3.2 4h11l-1.5 2.5 1.5 2.5-1 2.5H3.2z" fill="#b6c384" opacity="0.32"/>
              <path d="M26 4h11v6.5h-4.5l-1.5 1.8-2.5-1.5H26z" fill="#b6c384" opacity="0.32"/>
              <path d="M3.2 12h6l1.5 1.8-1 3.5H3.2z" fill="#b6c384" opacity="0.26"/>
              <path d="M21 17.5h16v5.8H21z" fill="#b6c384" opacity="0.26"/>

              <!-- 暖沙土路网（与紧凑 40×26 营地首页同布局） -->
              <g stroke="#8a6335" stroke-width="0.24" shape-rendering="crispEdges">
                <rect x="19" y="8" width="3" height="12" fill="url(#tmRoadTex)"/>
                <rect x="8" y="8" width="25" height="2" fill="url(#tmRoadTex)"/>
                <rect x="10" y="15" width="22" height="2" fill="url(#tmRoadTex)"/>
                <rect x="10" y="14" width="3" height="7" fill="url(#tmRoadTex)"/>
                <rect x="28" y="14" width="4" height="6" fill="url(#tmRoadTex)"/>
                <rect x="18" y="14" width="5" height="4" fill="url(#tmRoadTex)"/>
              </g>

              <!-- 主干道上的碎石与路标 -->
              <g fill="#9a7242" opacity="0.75">
                <rect x="19.4" y="8.8" width="0.28" height="0.28"/>
                <rect x="21.0" y="11.5" width="0.28" height="0.28"/>
                <rect x="19.5" y="14.2" width="0.28" height="0.28"/>
                <rect x="21.0" y="17.8" width="0.28" height="0.28"/>
                <rect x="10.2" y="8.5" width="0.28" height="0.28"/>
                <rect x="15.2" y="9.2" width="0.28" height="0.28"/>
                <rect x="25.6" y="8.6" width="0.28" height="0.28"/>
                <rect x="13.2" y="15.4" width="0.28" height="0.28"/>
                <rect x="25.2" y="16.2" width="0.28" height="0.28"/>
              </g>

              <!-- 虚线引导路径 -->
              <g fill="none" stroke="#8d3b2f" stroke-width="0.2" stroke-dasharray="0.55 0.45" opacity="0.66">
                <path d="M20.5 16V9"/>
                <path d="M20.5 16H11.5"/>
                <path d="M20.5 16H30"/>
              </g>

              <!-- 区域名水印 -->
              <g fill="#6b4a2d" opacity="0.42" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-weight="700">
                <text x="23.4" y="12.2" font-size="0.88" letter-spacing="0.18">北岭 · 副本回廊</text>
                <text x="4.7" y="15.2" font-size="0.78" letter-spacing="0.14" transform="rotate(-90 4.7 15.2)">西林 · 技能库</text>
                <text x="35.6" y="17.6" font-size="0.78" letter-spacing="0.14" transform="rotate(90 35.6 17.6)">东岗 · 反馈区</text>
                <text x="23.8" y="18.9" font-size="0.72" letter-spacing="0.12">思源广场</text>
              </g>

              <!-- 指南针 -->
              <g transform="translate(36.1,4.4)" stroke="#6b4a2d" stroke-width="0.16">
                <circle r="2.05" fill="#f2e3b9" opacity="0.95"/>
                <circle r="1.55" fill="none" stroke-dasharray="0.32 0.25"/>
                <polygon points="0,-2.65 0.48,-0.44 1.95,0 0.48,0.44 0,2.65 -0.48,0.44 -1.95,0 -0.48,-0.44" fill="#9e1b32"/>
                <polygon points="0,-2.65 0.48,-0.44 0,0" fill="#f5d36c"/>
                <polygon points="0,2.65 -0.48,0.44 0,0" fill="#c98a63"/>
                <text x="0" y="-2.25" font-size="0.52" text-anchor="middle" fill="#6b4a2d" stroke="none" font-weight="900">N</text>
              </g>

              <!-- 地图铭牌 -->
              <g transform="translate(3.1,22.25)">
                <rect x="0" y="0" width="13.2" height="2.65" fill="#f2e3b9" fill-opacity="0.94" stroke="#6b4a2d" stroke-width="0.2"/>
                <rect x="0.26" y="0.24" width="12.68" height="2.17" fill="none" stroke="#b08a55" stroke-width="0.1"/>
                <text x="0.58" y="1.02" font-size="0.66" font-weight="800" fill="#5a3a1e" font-family="PingFang SC, Microsoft YaHei, sans-serif" letter-spacing="0.06">交大竞途 · 营地藏宝图</text>
                <text x="0.58" y="2.06" font-size="0.36" fill="#7a5a3a" font-family="ui-monospace, Consolas, monospace" letter-spacing="0.1">CONTEST ATLAS · SJTU CAMP · 2026</text>
              </g>

              <!-- 手绘小树点缀（银杏/松树） -->
              <g shape-rendering="crispEdges">
                <g transform="translate(4.4,4.5)">
                  <rect x="0.7" y="1.2" width="0.36" height="1.05" fill="#6b4a2d"/>
                  <rect x="0.22" y="0.3" width="1.3" height="1.1" fill="#c9a63c"/>
                  <rect x="0.48" y="0.05" width="0.78" height="1.35" fill="#e0bf52"/>
                </g>
                <g transform="translate(33.2,19.4)">
                  <rect x="0.7" y="1.2" width="0.36" height="1.05" fill="#6b4a2d"/>
                  <rect x="0.22" y="0.3" width="1.3" height="1.1" fill="#c9a63c"/>
                  <rect x="0.48" y="0.05" width="0.78" height="1.35" fill="#e0bf52"/>
                </g>
                <g transform="translate(4.6,18.8)">
                  <polygon points="0.85,0 0.12,1.55 1.58,1.55" fill="#4f6337"/>
                  <rect x="0.72" y="1.45" width="0.26" height="0.6" fill="#5b3b1e"/>
                </g>
                <g transform="translate(34.0,9.4)">
                  <polygon points="0.85,0 0.12,1.55 1.58,1.55" fill="#4f6337"/>
                  <rect x="0.72" y="1.45" width="0.26" height="0.6" fill="#5b3b1e"/>
                </g>
              </g>
            </svg>

            <div class="tm-you" style="left:51.25%;top:59.62%;">
              <span class="tm-you-ring"></span>
              <span class="tm-you-x">✕</span>
              <span class="tm-you-label">你在这里</span>
            </div>

            ${pins}

            <div class="tm-landmark" style="left:51.25%;top:83.50%;">
              <span class="tm-landmark-icon">${treasureLandmarkIcon('gate')}</span>
              <span class="tm-landmark-label">思源门</span>
            </div>
            <div class="tm-landmark" style="left:68.50%;top:80.50%;">
              <span class="tm-landmark-icon">${treasureLandmarkIcon('tent')}</span>
              <span class="tm-landmark-label">营地帐篷</span>
            </div>

            <div class="tm-map-note">🗺 点击地标 → 小人沿土路出发 · 双击地图可加速</div>
          </div>
        </div>

        <aside class="tm-index">
          <div class="tm-index-head">
            <span class="tm-index-compass">✦</span>
            <span>
              <strong>藏宝图索引</strong>
              <em>点击任意入口，即刻启程</em>
            </span>
          </div>
          <p class="tm-index-tip">弹窗会收起，小人沿土路走到门口后，自动打开对应功能界面。</p>
          ${indexGroups}
          <div class="tm-index-foot">竞途 CONTEST ATLAS · 2026<br><span>课程作品 · 非学校官方服务</span></div>
        </aside>
      </div>
    </div>
  `;
}
