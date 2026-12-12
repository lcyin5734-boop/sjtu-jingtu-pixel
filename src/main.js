import {
  applyCloudUserToPrefs,
  friendlyError,
  getAuthUser,
  isLoggedIn,
  openAccountModal,
  openAdminManageModal,
  openAuthModal,
  restoreCloudSession,
  syncCloudProfile
} from './ui/auth.js?v=20261212h';
import { renderBoard } from './ui/board.js?v=20261212h';
import { CONTESTS_49, getLatestMilestone, getShanghaiTodayStr } from './data/contests.js';
import { DIRECTION_META } from './data/courses.js';
import { sfx } from './engine/sfx.js';
import { MarioLoader } from './engine/marioLoader.js?v=20261212e';
import { CampScene, HOTSPOTS } from './engine/campScene.js?v=20261212e';
import { drawHudAvatar } from './ui/charts.js?v=20261212e';
import { renderCompareModalHtml, renderExploreView } from './ui/exploreView.js?v=20261211a';
import {
  renderAnalysisView,
  renderCalendarView,
  renderGradeRoutesView,
  renderLearningMatchView,
  renderParticipationView,
  renderSjtuGuideView
} from './ui/skillAndSjtuViews.js?v=20261212e';
import {
  renderCustomizeView,
  renderGlobalFilterView,
  renderMinimapHtml,
  renderProgressAndSettingsView,
  renderSavedContestsView
} from './ui/personalViews.js?v=20261212h';
import {
  closeAllPixelSelects,
  initPixelSelectObserver,
  upgradePixelSelects
} from './ui/pixelSelect.js?v=20261212e';

const STORAGE_SAVED = 'jingtu_pixel_saved_v1';
const STORAGE_CHECKS = 'jingtu_pixel_checks_v1';
const STORAGE_PREFS = 'jingtu_pixel_prefs_v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const state = {
  savedIds: new Set(loadJson(STORAGE_SAVED, ['icpc', 'gplt', 'cumcm'])),
  checklists: loadJson(STORAGE_CHECKS, {}),
  prefs: Object.assign({
    sfxEnabled: true,
    skipLoader: false,
    heroSkin: 'knight',
    petSkin: 'tabby',
    avatarMode: 'sync',
    avatarPreset: 'hero:knight',
    customAvatarDataUrl: '',
    nickname: '交大 CS · 探索者'
  }, loadJson(STORAGE_PREFS, {})),
  compareIds: [],
  filters: { keyword: '', direction: 'all', grade: 'all', format: 'all', savedOnly: false },
  selectedContestId: 'icpc',
  inlineCourseExpanded: null,
  match: { courseQuery: '', selectedCourses: [], direction: 'all', goals: [], experience: '' },
  analysisMode: 'cloud',
  analysisDrillCourse: null,
  gradeRoute: { grade: '大一', direction: 'all', course: 'all', expanded: false },
  calendar: { mode: 'reg', year: 2026, month: 0 },
  sjtuYear: 2026,
  participationQuery: '',
  savedSearch: '',
  savedDir: 'all',
  activeModal: null // { group, tab }
};

sfx.setEnabled(state.prefs.sfxEnabled);

// DOM 引用
const gameStage = document.getElementById('gameStage');
const canvas = document.getElementById('gameCanvas');
const loaderOverlay = document.getElementById('loaderOverlay');
const skipLoaderBtn = document.getElementById('skipLoaderBtn');
const campHud = document.getElementById('campHud');

const hudSavedFill = document.getElementById('hudSavedFill');
const hudSavedText = document.getElementById('hudSavedText');
const hudPrepFill = document.getElementById('hudPrepFill');
const hudPrepText = document.getElementById('hudPrepText');
const hudFilterBadge = document.getElementById('hudFilterBadge');
const hudSavedBadge = document.getElementById('hudSavedBadge');
const hudSprintBtn = document.getElementById('hudSprintBtn');

const compareTray = document.getElementById('compareTray');
const compareSlots = document.getElementById('compareSlots');
const compareCountLabel = document.getElementById('compareCountLabel');

const modalBackdrop = document.getElementById('modalBackdrop');
const modalIcon = document.getElementById('modalIcon');
const modalTitle = document.getElementById('modalTitle');
const modalTabs = document.getElementById('modalTabs');
const modalBody = document.getElementById('modalBody');

const subModalBackdrop = document.getElementById('subModalBackdrop');
const subModalWindow = document.getElementById('subModalWindow');
const subModalIcon = document.getElementById('subModalIcon');
const subModalSubtitle = document.getElementById('subModalSubtitle');
const subModalTitle = document.getElementById('subModalTitle');
const subModalBody = document.getElementById('subModalBody');

const toastHost = document.getElementById('toastHost');

let loader = null;
let campScene = null;
let lastFocusedBeforeModal = null;
let lastFocusedBeforeSubModal = null;

function syncDialogInertState() {
  const mainOpen = !modalBackdrop.classList.contains('hidden');
  const subOpen = !subModalBackdrop.classList.contains('hidden');
  gameStage.inert = mainOpen || subOpen;
  modalBackdrop.inert = subOpen;
}

// ==================== 持久化与 Toast ====================
function saveState() {
  try {
    localStorage.setItem(STORAGE_SAVED, JSON.stringify([...state.savedIds]));
    localStorage.setItem(STORAGE_CHECKS, JSON.stringify(state.checklists));
    localStorage.setItem(STORAGE_PREFS, JSON.stringify(state.prefs));
  } catch { /* ignore quota */ }
}

function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'toast-msg';
  el.textContent = msg;
  toastHost.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==================== HUD 刷新 ====================
function updateHud() {
  const savedCount = state.savedIds.size;
  if (hudSavedFill) hudSavedFill.style.width = `${Math.max(8, Math.min(100, (savedCount / 49) * 100))}%`;
  if (hudSavedText) hudSavedText.textContent = `收藏 ${savedCount} / 49`;
  hudSavedBadge.textContent = String(savedCount);
  hudSavedBadge.classList.toggle('hidden', savedCount === 0);

  // 备赛进度：统计已收藏与已打卡赛事的「起步/练习/自验」完成步骤数
  const trackedIds = new Set(state.savedIds);
  for (const [cid, arr] of Object.entries(state.checklists || {})) {
    if (Array.isArray(arr) && arr.some(Boolean)) trackedIds.add(cid);
  }
  let prepDone = 0;
  for (const cid of trackedIds) {
    const arr = state.checklists[cid];
    if (Array.isArray(arr)) prepDone += arr.filter(Boolean).length;
  }
  const prepTotal = trackedIds.size * 3;
  const prepPct = prepTotal > 0 ? Math.round((prepDone / prepTotal) * 100) : 0;
  if (hudPrepFill) hudPrepFill.style.width = prepDone > 0 ? `${Math.max(8, Math.min(100, prepPct))}%` : '0%';
  if (hudPrepText) hudPrepText.textContent = prepTotal > 0 ? `备赛进度 ${prepDone} / ${prepTotal}` : '备赛进度 0 / 0';

  const activeFilterCount = [
    Boolean(state.filters.keyword.trim()),
    state.filters.direction !== 'all',
    state.filters.grade !== 'all',
    state.filters.format !== 'all',
    state.filters.savedOnly
  ].filter(Boolean).length;
  hudFilterBadge.textContent = String(activeFilterCount);
  hudFilterBadge.classList.toggle('hidden', activeFilterCount === 0);

  renderCompareTray();
}

function renderCompareTray() {
  const ids = state.compareIds;
  compareTray.classList.toggle('hidden', ids.length === 0);
  compareCountLabel.textContent = `对比 ${ids.length} / 3`;

  const slotsHtml = [];
  for (let i = 0; i < 3; i++) {
    const id = ids[i];
    if (id) {
      const c = CONTESTS_49.find(x => x.id === id);
      slotsHtml.push(`
        <div class="compare-slot" title="${c?.name || id}">
          <span class="compare-slot-name">${c?.name || id}</span>
          <button type="button" class="compare-slot-remove" data-remove-cmp="${id}" aria-label="移出对比">×</button>
        </div>
      `);
    } else {
      slotsHtml.push(`<div class="compare-slot empty" title="空对比槽位">＋</div>`);
    }
  }
  compareSlots.innerHTML = slotsHtml.join('');
  compareSlots.querySelectorAll('[data-remove-cmp]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.compareIds = state.compareIds.filter(x => x !== btn.dataset.removeCmp);
      updateHud();
      if (state.activeModal) renderActiveModal();
    });
  });
}

// ==================== 全局业务动作（供所有子视图回调） ====================
const actions = {
  toggleSave(id) {
    if (state.savedIds.has(id)) {
      state.savedIds.delete(id);
      showToast('已移出我的收藏');
    } else {
      state.savedIds.add(id);
      showToast('已加入我的收藏 ★');
    }
    sfx.playClick();
    saveState();
    updateHud();
  },
  toggleCompare(id) {
    if (state.compareIds.includes(id)) {
      state.compareIds = state.compareIds.filter(x => x !== id);
      showToast('已移出对比队列');
    } else {
      if (state.compareIds.length >= 3) {
        showToast('最多同时并排对比 3 项赛事，请先移出 1 项');
        return;
      }
      state.compareIds.push(id);
      showToast(`已加入对比（${state.compareIds.length} / 3）`);
    }
    sfx.playClick();
    updateHud();
  },
  toggleChecklist(contestId, idx, checked) {
    const arr = state.checklists[contestId] ? [...state.checklists[contestId]] : [false, false, false];
    arr[idx] = checked;
    state.checklists[contestId] = arr;
    sfx.playClick();
    saveState();
    updateHud();
  },
  onFiltersChanged() {
    updateHud();
  },
  onMatchChanged() {
    updateHud();
  },
  syncContestHash(id) {
    if (id && location.hash !== `#contest/${id}`) {
      history.replaceState(null, '', `#contest/${id}`);
    }
  },
  openContestDetail(contestId) {
    state.selectedContestId = contestId;
    state.inlineCourseExpanded = null;
    // 确保显式跳转目标赛事不会被旧筛选条件隐藏
    const target = CONTESTS_49.find(c => c.id === contestId);
    if (target) {
      if (state.filters.direction !== 'all' && state.filters.direction !== target.dir) state.filters.direction = 'all';
      if (state.filters.grade !== 'all' && !target.grades.includes(state.filters.grade)) state.filters.grade = 'all';
      if (state.filters.format !== 'all' && state.filters.format !== target.format) state.filters.format = 'all';
      if (state.filters.savedOnly && !state.savedIds.has(target.id)) state.filters.savedOnly = false;
      if (state.filters.keyword.trim()) {
        const hay = `${target.name} ${target.dir} ${target.brief} ${target.csFocus} ${target.courses.join(' ')} ${target.level}`.toLowerCase();
        if (!hay.includes(state.filters.keyword.trim().toLowerCase())) state.filters.keyword = '';
      }
      updateHud();
    }
    closeSubModal();
    openModal('dungeon', 'explore', `#contest/${contestId}`);
  },
  openSubModal({ icon, subtitle, title, html, onMount, wide = false, compact = false }) {
    lastFocusedBeforeSubModal = document.activeElement;
    subModalIcon.textContent = icon || '◈';
    subModalSubtitle.textContent = subtitle || 'DETAIL';
    subModalTitle.textContent = title || '详情';
    subModalWindow.classList.toggle('sub-modal-wide', Boolean(wide));
    subModalWindow.classList.toggle('sub-modal-compact', Boolean(compact));
    subModalBody.innerHTML = html;
    subModalBackdrop.classList.remove('hidden');
    syncDialogInertState();
    subModalTitle.focus();
    sfx.playOpenModal();
    if (onMount) onMount(subModalBody);
  },
  downloadFile,
  showToast,
  setPref(key, value) {
    state.prefs[key] = value;
    if (key === 'sfxEnabled') sfx.setEnabled(value);
    saveState();
    showToast('偏好设置已保存');
  },
  closeSubModal,
  openAuthModal(opts = {}) {
    openAuthModal({ actions, state, ...opts });
  },
  openAccountModal() {
    openAccountModal({ actions, state });
  },
  openAdminManageModal() {
    openAdminManageModal({ actions });
  },
  openBoardModal() {
    openModal('board', 'board', '#board');
  },
  onAuthChanged(user) {
    if (user) {
      applyCloudUserToPrefs(user, state.prefs);
      campScene?.setHeroSkin(state.prefs.heroSkin);
      campScene?.setPetSkin(state.prefs.petSkin);
      saveState();
    }
    refreshHudProfile();
    refreshHudAuth();
    if (state.activeModal?.tab === 'customize') {
      renderActiveModal();
    }
  },
  setAppearance(patch, toastMsg) {
    Object.assign(state.prefs, patch);
    if ('heroSkin' in patch) campScene?.setHeroSkin(state.prefs.heroSkin);
    if ('petSkin' in patch) campScene?.setPetSkin(state.prefs.petSkin);
    refreshHudProfile();
    saveState();
    sfx.playClick();
    if (isLoggedIn()) {
      const affectsCloudIdentity =
        'nickname' in patch ||
        'avatarMode' in patch ||
        'avatarPreset' in patch ||
        'customAvatarDataUrl' in patch ||
        'heroSkin' in patch ||
        'petSkin' in patch;
      if (affectsCloudIdentity) {
        if (toastMsg) showToast(`${toastMsg}（正在同步云端…）`);
        syncCloudProfile(state.prefs)
          .then((cloudUser) => {
            if (cloudUser) {
              refreshHudProfile();
              refreshHudAuth();
              showToast('☁ 头像与昵称已同步云端，历史帖子已更新');
            }
          })
          .catch((err) => {
            showToast(`云端同步失败：${friendlyError(err)}`);
          });
        return;
      }
    }
    if (toastMsg) showToast(toastMsg);
  },
  openCustomizeTab() {
    openModal('profile', 'customize', '#customize');
  },
  replayLoader() {
    closeModal();
    closeSubModal();
    startMarioLoader();
  },
  walkToHotspotAndOpen(hotspotId) {
    closeModal();
    closeSubModal();
    if (campScene) {
      campScene.navigateToHotspot(hotspotId, { fast: campScene.getSprint() });
    }
  }
};

// ==================== 主功能弹窗系统 ====================
const MODAL_CONFIGS = {
  dungeon: {
    icon: '🌀',
    subtitle: 'DUNGEON PORTAL · 竞赛副本',
    title: '竞赛副本大厅（49 项赛事）',
    tabs: [
      { id: 'explore', label: '⚔ 赛事目录与详情', hash: '#explore' }
    ]
  },
  calendar: {
    icon: '🗓',
    subtitle: 'CALENDAR · 独立赛程日历',
    title: '报名与赛程日历（2025 / 2026）',
    tabs: [
      { id: 'calendar', label: '🗓 全年报名与比赛', hash: '#calendar' }
    ]
  },
  skill: {
    icon: '📚',
    subtitle: 'SKILL LIBRARY · 课程技能库',
    title: '课程技能库（31 门映射课程）',
    tabs: [
      { id: 'learningMatch', label: '✨ 多课程匹配', hash: '#learningMatch' },
      { id: 'analysis', label: '🌌 课程与赛事分析', hash: '#analysis' },
      { id: 'gradeRoutes', label: '🎓 年级备赛路线', hash: '#gradeRoutes' }
    ]
  },
  board: {
    icon: '📌', title: '营地留言墙',
    tabs: [{ id: 'board', label: '全站动态', hash: '#board' }]
  },
  sjtu: {
    icon: '🏆',
    subtitle: 'HONORS · 荣誉奖杯柜',
    title: '荣誉奖杯柜 · 交大参考与全国成绩',
    tabs: [
      { id: 'sjtuGuide', label: '🏛 交大参赛参考', hash: '#sjtuGuide' },
      { id: 'participation', label: '🏆 全国成绩核查', hash: '#participation' }
    ]
  },
  profile: {
    icon: '🎒',
    subtitle: 'PLAYER HUD · 个人形象、收藏与偏好',
    title: '个人中心 · 形象换装与收藏',
    tabs: [
      { id: 'customize', label: '🎨 形象与宠物', hash: '#customize' },
      { id: 'saved', label: '★ 我的收藏与导出', hash: '#savedContests' },
      { id: 'filter', label: '⚙ 我的全局筛选', hash: '#savedContests' },
      { id: 'progress', label: '✓ 打卡进度与设置', hash: '#savedContests' }
    ]
  }
};

function openModal(group, tab, explicitHash) {
  const cfg = MODAL_CONFIGS[group];
  if (!cfg) return;
  if (!state.activeModal) {
    lastFocusedBeforeModal = document.activeElement;
  }
  state.activeModal = { group, tab: tab || cfg.tabs[0].id };
  modalIcon.textContent = cfg.icon;
  modalTitle.textContent = cfg.title;

  const activeTabObj = cfg.tabs.find(t => t.id === state.activeModal.tab) || cfg.tabs[0];
  const nextHash = explicitHash || activeTabObj.hash;
  if (nextHash && location.hash !== nextHash) {
    history.replaceState(null, '', nextHash);
  }

  modalBackdrop.classList.remove('hidden');
  syncDialogInertState();
  campScene?.setModalOpen(true);
  sfx.playOpenModal();
  renderActiveModal();
  modalTitle.focus();
}

let stopBoard;
function renderActiveModal() {
  stopBoard?.();
  stopBoard = null;
  if (!state.activeModal) return;
  const { group, tab } = state.activeModal;
  const cfg = MODAL_CONFIGS[group];

  modalTabs.innerHTML = cfg.tabs.map(t => `
    <button type="button" class="modal-tab-btn ${t.id === tab ? 'active' : ''}" data-modal-tab="${t.id}">
      ${t.label}
    </button>
  `).join('');

  modalTabs.querySelectorAll('[data-modal-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.playClick();
      state.activeModal.tab = btn.dataset.modalTab;
      const tObj = cfg.tabs.find(x => x.id === state.activeModal.tab);
      if (tObj?.hash) history.replaceState(null, '', tObj.hash);
      renderActiveModal();
    });
  });

  modalBody.scrollTop = 0;
  if (tab === 'board') stopBoard = renderBoard(modalBody, state.prefs, actions);
  else if (tab === 'explore') renderExploreView(modalBody, state, actions);
  else if (tab === 'calendar') renderCalendarView(modalBody, state, actions);
  else if (tab === 'learningMatch') renderLearningMatchView(modalBody, state, actions);
  else if (tab === 'analysis') renderAnalysisView(modalBody, state, actions);
  else if (tab === 'gradeRoutes') renderGradeRoutesView(modalBody, state, actions);
  else if (tab === 'sjtuGuide') renderSjtuGuideView(modalBody, state, actions);
  else if (tab === 'participation') renderParticipationView(modalBody, state, actions);
  else if (tab === 'customize') renderCustomizeView(modalBody, state, actions);
  else if (tab === 'saved') renderSavedContestsView(modalBody, state, actions);
  else if (tab === 'filter') renderGlobalFilterView(modalBody, state, actions);
  else if (tab === 'progress') renderProgressAndSettingsView(modalBody, state, actions);
  upgradePixelSelects(modalBody);
}

function closeModal() {
  if (!state.activeModal) return;
  closeAllPixelSelects();
  stopBoard?.();
  stopBoard = null;
  state.activeModal = null;
  modalBackdrop.classList.add('hidden');
  syncDialogInertState();
  campScene?.setModalOpen(false);
  sfx.playCloseModal();
  if (location.hash && location.hash !== '#top') {
    history.replaceState(null, '', '#top');
  }
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
  lastFocusedBeforeModal = null;
}

function closeSubModal() {
  if (subModalBackdrop.classList.contains('hidden')) return;
  closeAllPixelSelects();
  subModalBackdrop.classList.add('hidden');
  subModalWindow.classList.remove('sub-modal-wide', 'sub-modal-compact');
  syncDialogInertState();
  sfx.playCloseModal();
  if (lastFocusedBeforeSubModal && typeof lastFocusedBeforeSubModal.focus === 'function') {
    lastFocusedBeforeSubModal.focus();
  }
  lastFocusedBeforeSubModal = null;
}

// ==================== 热点到达回调（小人走到位且做完到达动作后才触发！） ====================
function handleArriveHotspot(hotspot) {
  if (!hotspot) return;
  if (hotspot.id === 'portal-all') {
    state.filters.direction = 'all';
    updateHud();
    openModal('dungeon', 'explore', '#explore');
  } else if (hotspot.id.startsWith('portal-') && hotspot.direction) {
    state.filters.direction = hotspot.direction;
    updateHud();
    openModal('dungeon', 'explore', '#explore');
  } else if (hotspot.id === 'skill-match') {
    openModal('skill', 'learningMatch', '#learningMatch');
  } else if (hotspot.id === 'skill-analysis') {
    openModal('skill', 'analysis', '#analysis');
  } else if (hotspot.id === 'skill-routes') {
    openModal('skill', 'gradeRoutes', '#gradeRoutes');
  } else if (hotspot.id === 'sjtu-board') {
    openModal('board', 'board', '#board');
  } else if (hotspot.id === 'sjtu-results') {
    openModal('sjtu', 'participation', '#participation');
  }
}

// ==================== Hash 深链接解析 ====================
function applyInitialHash() {
  const hash = location.hash || '#top';
  if (hash === '#top' || hash === '') return;

  if (hash.startsWith('#contest/')) {
    const id = hash.slice('#contest/'.length);
    if (CONTESTS_49.some(c => c.id === id)) {
      state.selectedContestId = id;
      campScene?.navigateToHotspot('portal-all', { instant: true });
      openModal('dungeon', 'explore', hash);
      return;
    }
  }
  const map = {
    '#explore': ['portal-all', 'dungeon', 'explore'],
    '#calendar': [null, 'calendar', 'calendar'],
    '#learningMatch': ['skill-match', 'skill', 'learningMatch'],
    '#analysis': ['skill-analysis', 'skill', 'analysis'],
    '#gradeRoutes': ['skill-routes', 'skill', 'gradeRoutes'],
    '#board': ['sjtu-board', 'board', 'board'],
    '#sjtuGuide': ['sjtu-results', 'sjtu', 'sjtuGuide'],
    '#participation': ['sjtu-results', 'sjtu', 'participation'],
    '#customize': [null, 'profile', 'customize'],
    '#savedContests': [null, 'profile', 'saved']
  };
  const entry = map[hash];
  if (entry) {
    const [hotspotId, group, tab] = entry;
    if (hotspotId) campScene?.navigateToHotspot(hotspotId, { instant: true });
    openModal(group, tab, hash);
  }
}

// ==================== 启动超级玛丽加载页 & 像素营地主场景 ====================
function enterCampScene() {
  if (loader) {
    loader.destroy();
    loader = null;
  }
  loaderOverlay.classList.add('hidden');
  campHud.classList.remove('hidden');

  if (!campScene) {
    campScene = new CampScene(canvas, {
      onArriveHotspot: handleArriveHotspot,
      onHoverHotspot: (h) => {
        canvas.style.cursor = h ? 'pointer' : 'default';
      },
      sfx,
      heroSkin: state.prefs.heroSkin,
      petSkin: state.prefs.petSkin
    });
    campScene.start();
    applyInitialHash();
  } else {
    campScene.resume();
  }
}

function startMarioLoader() {
  campScene?.pause();
  campHud.classList.add('hidden');
  loaderOverlay.classList.remove('hidden');
  if (loader) loader.destroy();
  loader = new MarioLoader(canvas, {
    sfx,
    heroSkin: state.prefs.heroSkin,
    onComplete: () => enterCampScene()
  });
  loader.start();
}

// ==================== 全局按钮与事件绑定 ====================
function refreshHudProfile() {
  drawHudAvatar(document.getElementById('hudAvatarCanvas'), state.prefs);
  const nameEl = document.getElementById('hudProfileName');
  if (nameEl) {
    const user = getAuthUser();
    const baseName = (state.prefs.nickname || '').trim() || '交大 CS · 探索者';
    nameEl.textContent = user?.role === 'admin' ? `👑 ${baseName}` : baseName;
  }
}

function refreshHudAuth() {
  const loginBtn = document.getElementById('hudLoginBtn');
  const regBtn = document.getElementById('hudRegisterBtn');
  const acctBtn = document.getElementById('hudAccountBtn');
  const user = getAuthUser();
  const loggedIn = Boolean(user?.username);
  loginBtn?.classList.toggle('hidden', loggedIn);
  regBtn?.classList.toggle('hidden', loggedIn);
  if (acctBtn) {
    acctBtn.classList.toggle('hidden', !loggedIn);
    if (loggedIn) {
      const admin = user.role === 'admin';
      acctBtn.classList.toggle('is-admin', admin);
      acctBtn.textContent = admin ? `👑 ${user.username}` : `👤 ${user.username}`;
      acctBtn.title = admin
        ? `已登录管理员账号 @${user.username}（点击查看通行证或退出）`
        : `已登录账号 @${user.username}（点击查看通行证或退出）`;
    }
  }
}

refreshHudProfile();
refreshHudAuth();
updateHud();
initPixelSelectObserver([modalBody, subModalBody], { sfx });

document.getElementById('hudLoginBtn')?.addEventListener('click', () => {
  sfx.playClick();
  actions.openAuthModal({ mode: 'login' });
});
document.getElementById('hudRegisterBtn')?.addEventListener('click', () => {
  sfx.playClick();
  actions.openAuthModal({ mode: 'register' });
});
document.getElementById('hudAccountBtn')?.addEventListener('click', () => {
  sfx.playClick();
  actions.openAccountModal();
});

window.addEventListener('jingtu:auth-changed', () => {
  refreshHudProfile();
  refreshHudAuth();
});

// 页面加载时恢复并校验云端登录态，同步最新头像与昵称
restoreCloudSession().then((cloudUser) => {
  if (cloudUser) {
    applyCloudUserToPrefs(cloudUser, state.prefs);
    campScene?.setHeroSkin(state.prefs.heroSkin);
    campScene?.setPetSkin(state.prefs.petSkin);
    saveState();
  }
  refreshHudProfile();
  refreshHudAuth();
  if (state.activeModal?.tab === 'customize') renderActiveModal();
});

// 填充右上角独立日历卡片的上海当日日期与最近赛程节点
{
  const todayStr = getShanghaiTodayStr();
  const [, mm, dd] = todayStr.split('-');
  const monthEl = document.getElementById('hudCalMonth');
  const dayEl = document.getElementById('hudCalDay');
  const nextEl = document.getElementById('hudCalNext');
  if (monthEl) monthEl.textContent = `${Number(mm)}月`;
  if (dayEl) dayEl.textContent = dd;
  const milestone = getLatestMilestone(todayStr);
  if (nextEl && milestone) {
    nextEl.textContent = `近期：${milestone.date.slice(5)} ${milestone.stage}`;
  }
}

document.getElementById('hudCalendarBtn')?.addEventListener('click', () => {
  openModal('calendar', 'calendar', '#calendar');
});

skipLoaderBtn.addEventListener('click', () => {
  sfx.playClick();
  if (loader) loader.skip();
  else enterCampScene();
});

document.getElementById('hudProfileBtn').addEventListener('click', () => openModal('profile', 'customize', '#customize'));
document.getElementById('hudFilterBtn').addEventListener('click', () => openModal('profile', 'filter', '#savedContests'));
document.getElementById('hudSavedBtn').addEventListener('click', () => openModal('profile', 'saved', '#savedContests'));
document.getElementById('hudSettingsBtn').addEventListener('click', () => openModal('profile', 'progress', '#savedContests'));

document.getElementById('hudMapBtn').addEventListener('click', () => {
  actions.openSubModal({
    icon: '🗺',
    subtitle: 'SJTU CAMP TREASURE MAP · 点击地标前往',
    title: '交大竞途营地藏宝图',
    html: renderMinimapHtml(HOTSPOTS),
    wide: true,
    onMount: (body) => {
      const nodes = [...body.querySelectorAll('[data-walk-hotspot]')];
      const setLinked = (id, active) => {
        nodes.forEach(el => {
          if (el.dataset.walkHotspot === id) el.classList.toggle('is-linked', active);
        });
      };
      nodes.forEach(btn => {
        const id = btn.dataset.walkHotspot;
        btn.addEventListener('click', () => {
          actions.walkToHotspotAndOpen(id);
        });
        btn.addEventListener('mouseenter', () => setLinked(id, true));
        btn.addEventListener('mouseleave', () => setLinked(id, false));
        btn.addEventListener('focus', () => setLinked(id, true));
        btn.addEventListener('blur', () => setLinked(id, false));
      });
    }
  });
});

hudSprintBtn.addEventListener('click', () => {
  if (!campScene) return;
  const next = !campScene.getSprint();
  campScene.setSprint(next);
  hudSprintBtn.classList.toggle('active', next);
  hudSprintBtn.setAttribute('aria-pressed', String(next));
  sfx.playClick();
  showToast(next ? '已开启冲刺奔跑模式 »' : '已切回常规漫步速度');
});

document.getElementById('closeHintBtn').addEventListener('click', () => {
  document.getElementById('campHintBanner').classList.add('hidden');
});

document.getElementById('openCompareBtn').addEventListener('click', () => {
  actions.openSubModal({
    icon: '⚖',
    subtitle: 'COMPARE / YOUR CHOICES · 并排看，选得更清楚',
    title: `赛事并排对比（${state.compareIds.length} / 3 项）`,
    html: renderCompareModalHtml(state.compareIds)
  });
});

document.getElementById('clearCompareBtn').addEventListener('click', () => {
  state.compareIds = [];
  sfx.playClick();
  updateHud();
  if (state.activeModal) renderActiveModal();
});

document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });

document.getElementById('subModalCloseBtn').addEventListener('click', closeSubModal);
subModalBackdrop.addEventListener('click', e => { if (e.target === subModalBackdrop) closeSubModal(); });

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!subModalBackdrop.classList.contains('hidden')) closeSubModal();
    else if (state.activeModal) closeModal();
  } else if (e.key === ' ' && loader && !loaderOverlay.classList.contains('hidden')) {
    e.preventDefault();
    loader.skip();
  }
});

// 移动端虚拟摇杆绑定
const joystickEl = document.getElementById('mobileJoystick');
const knobEl = document.getElementById('joystickKnob');
if (joystickEl && knobEl) {
  let activePointer = null;
  const maxR = 32;
  const updateJoy = (clientX, clientY) => {
    const rect = joystickEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
    campScene?.setJoystickVector(dx / maxR, dy / maxR);
  };
  joystickEl.addEventListener('pointerdown', e => {
    activePointer = e.pointerId;
    joystickEl.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joystickEl.addEventListener('pointermove', e => {
    if (e.pointerId === activePointer) updateJoy(e.clientX, e.clientY);
  });
  const resetJoy = () => {
    activePointer = null;
    knobEl.style.transform = 'translate(0, 0)';
    campScene?.setJoystickVector(0, 0);
  };
  joystickEl.addEventListener('pointerup', resetJoy);
  joystickEl.addEventListener('pointercancel', resetJoy);
}

window.addEventListener('resize', () => campScene?.resize());

// 启动入口
if (state.prefs.skipLoader) {
  enterCampScene();
} else {
  startMarioLoader();
}
