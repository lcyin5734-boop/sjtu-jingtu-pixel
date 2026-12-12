// 弹窗式账号注册登录、会话持久化与云端头像/昵称同步模块

import { getHeroSprite, onHeroSpriteReady } from '../engine/pixelArt.js?v=20261212e';
import { sfx } from '../engine/sfx.js';
import { drawHudAvatar } from './charts.js?v=20261212e';
import { escapeHtml } from './exploreView.js';

const PROD_API_ORIGIN = 'https://jingtu-board.t5472k6b62.workers.dev';
const STORAGE_TOKEN = 'jingtu_auth_token_v1';
const STORAGE_USER = 'jingtu_auth_user_v1';

export function getApiOrigin() {
  try {
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (isLocal) {
      const override = new URLSearchParams(location.search).get('api');
      if (override && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(override)) {
        return override.replace(/\/$/, '');
      }
    }
  } catch { /* ignore */ }
  return PROD_API_ORIGIN;
}

let cachedToken = '';
let cachedUser = null;

function loadStoredSession() {
  try {
    cachedToken = localStorage.getItem(STORAGE_TOKEN) || '';
    const rawUser = localStorage.getItem(STORAGE_USER);
    cachedUser = rawUser ? JSON.parse(rawUser) : null;
    if (!cachedToken || !cachedUser?.username) {
      cachedToken = '';
      cachedUser = null;
    }
  } catch {
    cachedToken = '';
    cachedUser = null;
  }
}

loadStoredSession();

export function getAuthToken() {
  return cachedToken;
}

export function getAuthUser() {
  return cachedUser;
}

export function isLoggedIn() {
  return Boolean(cachedToken && cachedUser?.username);
}

export function isAdmin() {
  return isLoggedIn() && cachedUser?.role === 'admin';
}

export function isSuperAdmin() {
  return isLoggedIn() && (cachedUser?.isSuperAdmin === true || cachedUser?.username === 'seanluo0813');
}

export function setSession(token, user) {
  cachedToken = token || '';
  cachedUser = user || null;
  try {
    if (cachedToken && cachedUser) {
      localStorage.setItem(STORAGE_TOKEN, cachedToken);
      localStorage.setItem(STORAGE_USER, JSON.stringify(cachedUser));
    } else {
      localStorage.removeItem(STORAGE_TOKEN);
      localStorage.removeItem(STORAGE_USER);
    }
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('jingtu:auth-changed', { detail: { user: cachedUser } }));
}

export function updateCachedUser(user) {
  if (!user || !cachedToken) return;
  cachedUser = user;
  try {
    localStorage.setItem(STORAGE_USER, JSON.stringify(cachedUser));
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('jingtu:profile-synced', { detail: { user: cachedUser } }));
}

export function clearSession() {
  setSession('', null);
}

export async function apiRequest(path, { method = 'GET', body = undefined, auth = false, timeout = 20000 } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getAuthToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(getApiOrigin() + path, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(timeout),
    cache: 'no-store'
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 404 && (path.startsWith('/auth/') || path.startsWith('/admin/') || path === '/profile' || path.endsWith('/pin'))) {
      throw Object.assign(
        new Error('云端认证接口尚未启用：请先将新版 board-worker.mjs 部署至 Cloudflare Worker。'),
        { status: 404, code: 'WORKER_OUTDATED' }
      );
    }
    if (res.status === 401 && auth && token) {
      clearSession();
    }
    if (res.status === 429) {
      throw Object.assign(new Error(data.error || '操作太快，请稍后再试。'), { status: 429 });
    }
    throw Object.assign(new Error(data.error || '云端请求失败，请稍后重试。'), { status: res.status });
  }
  return data;
}

export function friendlyError(err, fallback = '网络连接中断，请稍后重试。') {
  if (err && typeof err.message === 'string' && err.name === 'Error') return err.message;
  return fallback;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = src;
  });
}

function waitHeroSprite(skin) {
  const existing = getHeroSprite(skin, 'front');
  if (existing && existing.complete && existing.naturalWidth > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      off();
      resolve();
    }, 1500);
    const off = onHeroSpriteReady((loadedSkin, loadedView) => {
      if (loadedSkin === skin && loadedView === 'front') {
        clearTimeout(timer);
        off();
        resolve();
      }
    });
  });
}

/**
 * 将当前头像（主角同步、预设像素角色/宠物或自定义上传图）渲染为标准 48×48 DataURL 用于上传云端
 */
export async function renderAvatarDataUrl(prefs = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');

  if (prefs.avatarMode === 'custom' && prefs.customAvatarDataUrl) {
    try {
      const img = await loadImage(prefs.customAvatarDataUrl);
      ctx.imageSmoothingEnabled = true;
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, 48, 48);
      const png = canvas.toDataURL('image/png');
      if (png.length <= 45000) return png;
      return canvas.toDataURL('image/webp', 0.88);
    } catch {
      // 回退到默认像素头像
    }
  }

  const mode = prefs.avatarMode || 'sync';
  const preset = prefs.avatarPreset || `hero:${prefs.heroSkin || 'knight'}`;
  if (!(mode === 'preset' && preset.startsWith('pet:'))) {
    const targetHero = mode === 'preset' && preset.startsWith('hero:') ? preset.slice(5) : (prefs.heroSkin || 'knight');
    await waitHeroSprite(targetHero);
  }
  drawHudAvatar(canvas, prefs);
  return canvas.toDataURL('image/png');
}

export function applyCloudUserToPrefs(user, prefs) {
  if (!user || !prefs) return;
  if (user.nickname) prefs.nickname = user.nickname;
  if (user.heroSkin) prefs.heroSkin = user.heroSkin;
  if (user.petSkin) prefs.petSkin = user.petSkin;
  if (user.avatarMode) prefs.avatarMode = user.avatarMode;
  if (user.avatarPreset) prefs.avatarPreset = user.avatarPreset;
  if (user.avatarMode === 'custom' && typeof user.avatar === 'string' && user.avatar.startsWith('data:image/')) {
    prefs.customAvatarDataUrl = user.avatar;
  }
}

export async function restoreCloudSession() {
  if (!getAuthToken()) return null;
  try {
    const { user } = await apiRequest('/auth/me', { method: 'GET', auth: true, timeout: 12000 });
    if (user?.username) {
      updateCachedUser(user);
      return user;
    }
  } catch (err) {
    if (err?.status === 401) clearSession();
  }
  return getAuthUser();
}

let pendingSyncPrefs = null;
let syncInFlight = null;

/**
 * 将当前登录用户的昵称、头像与形象偏好同步上传至云端（自动合并连续修改）
 */
export function syncCloudProfile(prefs) {
  if (!isLoggedIn()) return Promise.resolve(null);
  pendingSyncPrefs = { ...prefs };
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    let lastUser = null;
    while (pendingSyncPrefs && isLoggedIn()) {
      const snap = pendingSyncPrefs;
      pendingSyncPrefs = null;
      const avatar = await renderAvatarDataUrl(snap);
      const nickname = (snap.nickname || '').trim().slice(0, 48) || getAuthUser()?.username || '交大 CS · 探索者';
      const { user } = await apiRequest('/profile', {
        method: 'PUT',
        auth: true,
        body: {
          nickname,
          avatar,
          avatarMode: snap.avatarMode || 'sync',
          avatarPreset: snap.avatarPreset || `hero:${snap.heroSkin || 'knight'}`,
          heroSkin: snap.heroSkin || 'knight',
          petSkin: snap.petSkin || 'tabby'
        }
      });
      if (user?.username) {
        lastUser = user;
        updateCachedUser(user);
      }
    }
    return lastUser;
  })().finally(() => {
    syncInFlight = null;
  });

  return syncInFlight;
}

/**
 * 弹窗式登录 / 注册界面
 */
export function openAuthModal({ actions, state, mode = 'login', reason = '', onAuthSuccess } = {}) {
  let activeMode = mode === 'register' ? 'register' : 'login';

  const renderHtml = () => {
    const defaultNick = (state?.prefs?.nickname || '').trim() || '交大 CS · 探索者';
    return `
      <div class="auth-modal">
        ${reason ? `<div class="auth-reason-banner">🔒 ${escapeHtml(reason)}</div>` : ''}
        <div class="auth-tab-row" role="tablist" aria-label="登录或注册">
          <button type="button" class="auth-tab-btn ${activeMode === 'login' ? 'active' : ''}" data-auth-tab="login" role="tab" aria-selected="${activeMode === 'login'}">
            🔑 账号登录
          </button>
          <button type="button" class="auth-tab-btn ${activeMode === 'register' ? 'active' : ''}" data-auth-tab="register" role="tab" aria-selected="${activeMode === 'register'}">
            ✨ 注册新账号
          </button>
        </div>

        ${activeMode === 'login' ? `
          <form id="authLoginForm" class="auth-form" autocomplete="on">
            <label class="auth-field">
              <span>账号</span>
              <input id="authLoginUser" name="username" class="px-input" type="text" required minlength="3" maxlength="24"
                autocomplete="username" placeholder="请输入账号（字母/数字/下划线）" />
            </label>
            <label class="auth-field">
              <span>密码</span>
              <input id="authLoginPass" name="password" class="px-input" type="password" required minlength="6" maxlength="64"
                autocomplete="current-password" placeholder="请输入密码" />
            </label>
            <div id="authFormError" class="auth-form-status" role="alert"></div>
            <div class="auth-submit-row">
              <button id="authSubmitBtn" type="submit" class="px-btn px-btn-blue auth-submit-btn">🔑 立即登录</button>
            </div>
            <div class="auth-switch-tip">
              还没有营地账号？<button type="button" class="auth-link-btn" data-auth-tab="register">去注册一个 →</button>
            </div>
          </form>
        ` : `
          <form id="authRegisterForm" class="auth-form" autocomplete="on">
            <div class="auth-avatar-preview-bar">
              <canvas id="authRegAvatarCanvas" width="48" height="48"></canvas>
              <div>
                <strong>注册将同步当前营地头像</strong>
                <small>登录后在「个人中心」修改头像与昵称，将自动上传云端并同步到你发过的所有帖子。</small>
              </div>
            </div>
            <label class="auth-field">
              <span>登录账号 <small>（3~24位字母、数字、下划线或连字符）</small></span>
              <input id="authRegUser" name="username" class="px-input" type="text" required minlength="3" maxlength="24"
                pattern="[A-Za-z0-9_-]{3,24}" autocomplete="username" placeholder="例如：sjtu_cs2026" />
            </label>
            <label class="auth-field">
              <span>营地昵称 <small>（显示在头像旁和留言墙中）</small></span>
              <input id="authRegNick" name="nickname" class="px-input" type="text" required maxlength="18"
                value="${escapeHtml(defaultNick)}" placeholder="输入你的昵称" />
            </label>
            <label class="auth-field">
              <span>设置密码 <small>（6~64位）</small></span>
              <input id="authRegPass" name="password" class="px-input" type="password" required minlength="6" maxlength="64"
                autocomplete="new-password" placeholder="至少 6 位字符" />
            </label>
            <label class="auth-field">
              <span>确认密码</span>
              <input id="authRegPass2" name="password2" class="px-input" type="password" required minlength="6" maxlength="64"
                autocomplete="new-password" placeholder="再次输入密码" />
            </label>
            <div id="authFormError" class="auth-form-status" role="alert"></div>
            <div class="auth-submit-row">
              <button id="authSubmitBtn" type="submit" class="px-btn px-btn-green auth-submit-btn">✨ 完成注册并登录</button>
            </div>
            <div class="auth-switch-tip">
              已有账号？<button type="button" class="auth-link-btn" data-auth-tab="login">直接登录 →</button>
            </div>
          </form>
        `}
      </div>
    `;
  };

  const mount = (bodyEl) => {
    bodyEl.innerHTML = renderHtml();
    bodyEl.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playClick();
        activeMode = btn.dataset.authTab;
        mount(bodyEl);
      });
    });

    const errEl = bodyEl.querySelector('#authFormError');
    const submitBtn = bodyEl.querySelector('#authSubmitBtn');
    const showErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.toggle('is-error', Boolean(msg));
      }
    };

    if (activeMode === 'login') {
      const form = bodyEl.querySelector('#authLoginForm');
      const userInput = bodyEl.querySelector('#authLoginUser');
      const passInput = bodyEl.querySelector('#authLoginPass');
      userInput?.focus();
      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = (userInput?.value || '').trim();
        const password = passInput?.value || '';
        if (!/^[A-Za-z0-9_-]{3,24}$/.test(username)) {
          showErr('账号格式需为 3~24 位字母、数字、下划线或连字符。');
          return;
        }
        if (password.length < 6) {
          showErr('密码长度至少为 6 位。');
          return;
        }
        showErr('');
        submitBtn.disabled = true;
        submitBtn.textContent = '登录验证中…';
        try {
          const defaultAvatar = await renderAvatarDataUrl(state.prefs);
          const defaultNickname = (state.prefs.nickname || '').trim() || username;
          const res = await apiRequest('/auth/login', {
            method: 'POST',
            body: {
              username,
              password,
              defaultNickname,
              defaultAvatar,
              avatarMode: state.prefs.avatarMode,
              avatarPreset: state.prefs.avatarPreset,
              heroSkin: state.prefs.heroSkin,
              petSkin: state.prefs.petSkin
            }
          });
          setSession(res.token, res.user);
          sfx.playCoin();
          actions.onAuthChanged?.(res.user);
          actions.closeSubModal?.();
          actions.showToast(
            res.user.role === 'admin'
              ? `欢迎管理员 ${res.user.nickname}（可置顶/删除帖子）`
              : `登录成功，欢迎回来 ${res.user.nickname}！`
          );
          onAuthSuccess?.(res.user);
        } catch (err) {
          showErr(friendlyError(err));
          submitBtn.disabled = false;
          submitBtn.textContent = '🔑 立即登录';
        }
      });
    } else {
      const avCanvas = bodyEl.querySelector('#authRegAvatarCanvas');
      if (avCanvas) drawHudAvatar(avCanvas, state.prefs);
      const form = bodyEl.querySelector('#authRegisterForm');
      const userInput = bodyEl.querySelector('#authRegUser');
      const nickInput = bodyEl.querySelector('#authRegNick');
      const passInput = bodyEl.querySelector('#authRegPass');
      const pass2Input = bodyEl.querySelector('#authRegPass2');
      userInput?.focus();
      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = (userInput?.value || '').trim();
        const nickname = (nickInput?.value || '').trim() || username;
        const password = passInput?.value || '';
        const password2 = pass2Input?.value || '';
        if (!/^[A-Za-z0-9_-]{3,24}$/.test(username)) {
          showErr('账号需为 3~24 位字母、数字、下划线或连字符。');
          return;
        }
        if (password.length < 6 || password.length > 64) {
          showErr('密码长度需在 6~64 位之间。');
          return;
        }
        if (password !== password2) {
          showErr('两次输入的密码不一致，请重新检查。');
          return;
        }
        showErr('');
        submitBtn.disabled = true;
        submitBtn.textContent = '正在创建云端账号…';
        try {
          const avatar = await renderAvatarDataUrl(state.prefs);
          const res = await apiRequest('/auth/register', {
            method: 'POST',
            body: {
              username,
              password,
              nickname,
              avatar,
              avatarMode: state.prefs.avatarMode || 'sync',
              avatarPreset: state.prefs.avatarPreset || `hero:${state.prefs.heroSkin || 'knight'}`,
              heroSkin: state.prefs.heroSkin || 'knight',
              petSkin: state.prefs.petSkin || 'tabby'
            }
          });
          setSession(res.token, res.user);
          sfx.playCoin();
          actions.onAuthChanged?.(res.user);
          actions.closeSubModal?.();
          actions.showToast(`注册成功！欢迎加入竞途营地，${res.user.nickname}`);
          onAuthSuccess?.(res.user);
        } catch (err) {
          showErr(friendlyError(err));
          submitBtn.disabled = false;
          submitBtn.textContent = '✨ 完成注册并登录';
        }
      });
    }
  };

  actions.openSubModal({
    icon: '🔐',
    subtitle: 'CAMP ACCOUNT · 云端通行证',
    title: '营地账号登录与注册',
    html: '<div class="auth-modal"></div>',
    compact: true,
    onMount: mount
  });
}

/**
 * 已登录用户的账号信息弹窗（支持快速编辑资料或退出登录）
 */
export function openAccountModal({ actions, state } = {}) {
  const user = getAuthUser();
  if (!user) {
    openAuthModal({ actions, state, mode: 'login' });
    return;
  }
  const superAdmin = isSuperAdmin();
  const adminBadge = superAdmin
    ? '<span class="auth-role-badge is-admin">👑 主管理员</span>'
    : user.role === 'admin'
      ? '<span class="auth-role-badge is-admin">管理员</span>'
      : '<span class="auth-role-badge">🎒 营地探索者</span>';

  actions.openSubModal({
    icon: user.role === 'admin' ? '👑' : '🪪',
    subtitle: 'CLOUD PROFILE · 已连接云端同步',
    title: '我的营地通行证',
    compact: true,
    html: `
      <div class="auth-account-card">
        <div class="auth-account-head">
          <canvas id="accountModalAvatar" width="60" height="60"></canvas>
          <div class="auth-account-info">
            <div class="auth-account-name-row">
              <strong>${escapeHtml(user.nickname)}</strong>
              ${adminBadge}
            </div>
            <div class="auth-account-sub">账号：@${escapeHtml(user.username)}</div>
            <div class="auth-account-sync">☁ 头像与昵称修改将自动同步至云端并更新全部历史帖子</div>
          </div>
        </div>
        ${user.role === 'admin' ? `
          <div class="auth-admin-tip">
            👑 当前已启用${superAdmin ? '<strong>主管理员</strong>' : '<strong>管理员</strong>'}权限：可在「营地留言墙」对任意帖子执行<strong>置顶 / 取消置顶</strong>与<strong>删除</strong>操作${superAdmin ? '，并可<strong>任免其他账号成为管理员</strong>' : ''}。
          </div>
        ` : ''}
        <div class="auth-account-actions">
          ${superAdmin ? '<button id="acctManageAdminsBtn" type="button" class="px-btn px-btn-amber">🛡 任免管理员</button>' : ''}
          <button id="acctEditProfileBtn" type="button" class="px-btn px-btn-blue">🎨 修改头像与昵称</button>
          <button id="acctGoBoardBtn" type="button" class="px-btn">📌 前往留言墙</button>
          <button id="acctLogoutBtn" type="button" class="px-btn px-btn-danger">🚪 退出登录</button>
        </div>
      </div>
    `,
    onMount: (body) => {
      drawHudAvatar(body.querySelector('#accountModalAvatar'), state.prefs);
      body.querySelector('#acctManageAdminsBtn')?.addEventListener('click', () => {
        openAdminManageModal({ actions });
      });
      body.querySelector('#acctEditProfileBtn')?.addEventListener('click', () => {
        actions.closeSubModal?.();
        actions.openCustomizeTab?.();
      });
      body.querySelector('#acctGoBoardBtn')?.addEventListener('click', () => {
        actions.closeSubModal?.();
        actions.openBoardModal?.();
      });
      body.querySelector('#acctLogoutBtn')?.addEventListener('click', () => {
        clearSession();
        actions.onAuthChanged?.(null);
        actions.closeSubModal?.();
        actions.showToast('已退出登录');
      });
    }
  });
}

/**
 * 主管理员专属：任免其他注册账号成为或取消管理员
 */
export function openAdminManageModal({ actions } = {}) {
  if (!isSuperAdmin()) {
    actions.showToast?.('仅主管理员可执行管理员任免');
    return;
  }

  let allUsers = [];
  let keyword = '';

  const renderRows = (body) => {
    const listEl = body.querySelector('#adminMgrList');
    const summaryEl = body.querySelector('#adminMgrSummary');
    if (!listEl) return;

    const kw = keyword.trim().toLowerCase();
    const filtered = allUsers.filter((u) => {
      if (!kw) return true;
      return `${u.username} ${u.nickname}`.toLowerCase().includes(kw);
    });

    const adminCount = allUsers.filter((u) => u.role === 'admin').length;
    if (summaryEl) summaryEl.textContent = `共 ${allUsers.length} 个云端账号 · 管理员 ${adminCount} 人`;

    if (!filtered.length) {
      listEl.innerHTML = '<div class="admin-mgr-empty">暂无匹配的注册账号</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((u) => {
        const isSuper = Boolean(u.isSuperAdmin || u.username === 'seanluo0813');
        const isAdm = u.role === 'admin';
        const badge = isSuper
          ? '<span class="auth-role-badge is-admin">主管理员</span>'
          : isAdm
            ? '<span class="wall-role-pill">管理员</span>'
            : '<span class="auth-role-badge">普通成员</span>';

        const actionBtn = isSuper
          ? '<span class="admin-mgr-locked">固定主管理员</span>'
          : isAdm
            ? `<button type="button" class="px-btn px-btn-sm px-btn-danger" data-set-role="${escapeHtml(u.username)}" data-next-role="user">罢免管理员</button>`
            : `<button type="button" class="px-btn px-btn-sm px-btn-amber" data-set-role="${escapeHtml(u.username)}" data-next-role="admin">设为管理员</button>`;

        return `
          <div class="admin-mgr-row">
            <img class="admin-mgr-avatar" src="${escapeHtml(u.avatar)}" alt="" />
            <div class="admin-mgr-info">
              <div class="admin-mgr-name-line">
                ${badge}
                <strong>${escapeHtml(u.nickname)}</strong>
                <span class="wall-user-handle">@${escapeHtml(u.username)}</span>
              </div>
            </div>
            <div class="admin-mgr-action">${actionBtn}</div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-set-role]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = btn.dataset.setRole;
        const nextRole = btn.dataset.nextRole;
        const statusEl = body.querySelector('#adminMgrStatus');
        btn.disabled = true;
        btn.textContent = '同步中…';
        if (statusEl) statusEl.textContent = '';
        try {
          const res = await apiRequest(`/admin/users/${encodeURIComponent(target)}/role`, {
            method: 'POST',
            auth: true,
            body: { role: nextRole }
          });
          const updated = res.user;
          allUsers = allUsers.map((u) => (u.username === updated.username ? { ...u, ...updated } : u));
          allUsers.sort((a, b) => {
            if (Boolean(a.isSuperAdmin) !== Boolean(b.isSuperAdmin)) return a.isSuperAdmin ? -1 : 1;
            if ((a.role === 'admin') !== (b.role === 'admin')) return a.role === 'admin' ? -1 : 1;
            return (b.createdAt || '').localeCompare(a.createdAt || '');
          });
          sfx.playCoin();
          window.dispatchEvent(new CustomEvent('jingtu:profile-synced', { detail: { user: updated } }));
          actions.showToast?.(
            nextRole === 'admin'
              ? `已任命 @${updated.username} 为管理员`
              : `已罢免 @${updated.username} 的管理员权限`
          );
          renderRows(body);
        } catch (err) {
          if (statusEl) {
            statusEl.textContent = friendlyError(err);
            statusEl.classList.add('is-error');
          }
          btn.disabled = false;
          btn.textContent = nextRole === 'admin' ? '设为管理员' : '罢免管理员';
        }
      });
    });
  };

  actions.openSubModal({
    icon: '🛡',
    subtitle: 'SUPER ADMIN · 管理员任免中心',
    title: '任免营地管理员',
    compact: true,
    html: `
      <div class="admin-mgr-shell">
        <div class="admin-mgr-bar">
          <input id="adminMgrSearch" class="px-input" type="search" placeholder="搜索账号或昵称…" />
          <button id="adminMgrRefresh" type="button" class="px-btn px-btn-sm">↻ 刷新列表</button>
        </div>
        <div id="adminMgrSummary" class="admin-mgr-summary">正在从 GitHub 云端加载账号列表…</div>
        <div id="adminMgrStatus" class="auth-form-status" role="status"></div>
        <div id="adminMgrList" class="admin-mgr-list"></div>
      </div>
    `,
    onMount: (body) => {
      const searchEl = body.querySelector('#adminMgrSearch');
      const refreshBtn = body.querySelector('#adminMgrRefresh');
      const statusEl = body.querySelector('#adminMgrStatus');
      const loadUsers = async () => {
        if (refreshBtn) refreshBtn.disabled = true;
        if (statusEl) {
          statusEl.textContent = '';
          statusEl.classList.remove('is-error');
        }
        try {
          const res = await apiRequest('/admin/users', { method: 'GET', auth: true });
          allUsers = res.users || [];
          renderRows(body);
        } catch (err) {
          if (statusEl) {
            statusEl.textContent = friendlyError(err);
            statusEl.classList.add('is-error');
          }
        } finally {
          if (refreshBtn) refreshBtn.disabled = false;
        }
      };
      searchEl?.addEventListener('input', () => {
        keyword = searchEl.value || '';
        renderRows(body);
      });
      refreshBtn?.addEventListener('click', () => {
        sfx.playClick();
        loadUsers();
      });
      loadUsers();
    }
  });
}
