import { sfx } from '../engine/sfx.js';
import {
  apiRequest,
  clearSession,
  friendlyError,
  getAuthUser,
  isAdmin,
  isLoggedIn,
  isSuperAdmin
} from './auth.js?v=20261212f';
import { drawHudAvatar } from './charts.js?v=20261212e';
import { escapeHtml } from './exploreView.js';

const drafts = new Map();
let guestKey;
try {
  guestKey = localStorage.getItem('jingtu_wall_key') || crypto.randomUUID();
  localStorage.setItem('jingtu_wall_key', guestKey);
} catch {
  guestKey ||= crypto.randomUUID();
}

const icons = {
  heart: 'M2 2h4v2h2V2h4v2h2v5h-2v2h-2v2H8v2H6v-2H4v-2H2V9H0V4h2z',
  chat: 'M0 1h15v10H7l-4 4v-4H0z M3 4v1h9V4z M3 7v1h6V7z',
  flag: 'M1 0h2v1h6v2h6l-2 3 2 3H8V7H3v8H1z',
  refresh: 'M4 1h7v2h2V1h2v7H8V6h3V5H9V4H5v2H3v5h2v1h5v-2h3v3h-2v2H4v-2H2v-2H0V5h2V3h2z',
  send: 'M0 1l16 7-16 7 2-6 8-1-8-1z',
  star: 'M6 0h3v5h6v3h-3v2h-2v5H8v-2H6v2H4v-5H2V8H0V5h6z',
  pin: 'M5 1h6v2h-1v4l2 2v2H9v4H7v-4H4V9l2-2V3H5z',
  trash: 'M5 1h6v2h3v2H2V3h3z M3 6h10v9H3z M6 8v5h1V8z M9 8v5h1V8z'
};
const icon = (name) =>
  `<svg aria-hidden="true" class="wall-icon i-${name}" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="${icons[name]}"/></svg>`;

function voterHash(postId) {
  const user = getAuthUser();
  const seed = user?.username ? `user:${user.username}` : guestKey;
  return crypto.subtle
    .digest('SHA-256', new TextEncoder().encode(`${postId}:${seed}`))
    .then((buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join(''));
}

function celebrate(el) {
  sfx.playCoin();
  const star = document.createElement('span');
  star.className = 'wall-burst';
  star.innerHTML = icon('star');
  el.append(star);
  setTimeout(() => star.remove(), 850);
}

function formatTime(iso) {
  return new Date(iso).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

function applyIdentity(row, p) {
  const isAdminAuthor = p.authorRole === 'admin' || p.author === 'seanluo0813';
  row.classList.toggle('is-admin-author', isAdminAuthor);
  const img = row.querySelector('.wall-author-avatar');
  if (img) img.src = p.avatar;
  const nameEl = row.querySelector('.wall-author-name');
  if (nameEl) nameEl.textContent = p.nickname;
  const roleEl = row.querySelector('.wall-role-pill');
  if (roleEl) roleEl.hidden = !isAdminAuthor;
  const pinEl = row.querySelector('.wall-pin-pill');
  if (pinEl) pinEl.hidden = !p.pinned;
  const time = row.querySelector('time');
  if (time) {
    time.dateTime = p.time;
    time.textContent = formatTime(p.time);
  }
  const body = row.querySelector('.wall-body-text');
  if (body) body.textContent = p.message;
}

const authorMarkup = (isPost) => `
  <div class="wall-line wall-author-row">
    <img class="wall-author-avatar" alt="">
    <span class="wall-role-pill" hidden>管理员</span>
    <div class="wall-author-meta">
      <strong class="wall-author-name"></strong>
      ${isPost ? '<span class="wall-pin-pill" hidden>📌 置顶</span>' : ''}
    </div>
    <time></time>
  </div>
  <p class="wall-body-text"></p>
`;

export function renderBoard(root, prefs, actions = {}) {
  root.innerHTML = `<section class="camp-board">
    <div class="wall-editor section-card"></div>
    <div class="wall-line wall-heading">
      <b>${icon('flag')} 营地动态</b>
      <span class="wall-admin-indicator" hidden>管理员模式</span>
      <button type="button" class="px-btn px-btn-sm px-btn-amber wall-manage-admins" hidden>🛡 任免管理员</button>
      <span class="wall-heading-rule"></span>
      <button type="button" class="px-btn wall-refresh">${icon('refresh')} 刷新</button>
    </div>
    <div class="wall-state" role="status"></div>
    <div class="wall-posts"></div>
    <button type="button" class="px-btn wall-more" hidden>查看更多 ↓</button>
  </section>`;

  const wall = root.firstElementChild;
  const find = (s) => wall.querySelector(s);
  const editorHost = find('.wall-editor');
  const list = find('.wall-posts');
  const more = find('.wall-more');
  const refresh = find('.wall-refresh');
  const stateEl = find('.wall-state');
  const adminBadge = find('.wall-admin-indicator');
  const manageAdminsBtn = find('.wall-manage-admins');

  const cards = new Map();
  let disposed = false;
  let page = 1;
  let seq = 0;

  wall.addEventListener('click', (e) => {
    if (e.target.closest('button')) sfx.playClick();
  });

  manageAdminsBtn?.addEventListener('click', () => {
    actions.openAdminManageModal?.();
  });

  function syncAdminHeader() {
    if (adminBadge) adminBadge.hidden = !isAdmin();
    if (manageAdminsBtn) manageAdminsBtn.hidden = !isSuperAdmin();
  }

  function renderComposer(host, postId, done) {
    const reply = Boolean(postId);
    const user = getAuthUser();

    if (!isLoggedIn() || !user) {
      host.innerHTML = reply
        ? `<div class="wall-auth-gate wall-auth-gate-inline">
            <span>🔒 登录后可发表评论并同步头像与昵称</span>
            <button type="button" class="px-btn px-btn-blue px-btn-sm" data-open-auth="login">🔑 立即登录</button>
            <button type="button" class="px-btn px-btn-amber px-btn-sm" data-open-auth="register">✨ 注册账号</button>
          </div>`
        : `<div class="wall-auth-gate">
            <div class="wall-auth-gate-icon" aria-hidden="true">🔐</div>
            <div class="wall-auth-gate-copy">
              <strong>发表帖子前请先登录营地账号</strong>
              <p>注册或登录后可发帖、评论；你在个人中心修改的头像与昵称将自动上传云端，并同步更新到你发过的所有帖子。</p>
            </div>
            <div class="wall-auth-gate-btns">
              <button type="button" class="px-btn px-btn-blue" data-open-auth="login">🔑 立即登录</button>
              <button type="button" class="px-btn px-btn-amber" data-open-auth="register">✨ 注册新账号</button>
            </div>
          </div>`;

      host.querySelectorAll('[data-open-auth]').forEach((btn) => {
        btn.addEventListener('click', () => {
          actions.openAuthModal?.({
            mode: btn.dataset.openAuth,
            reason: reply ? '登录后即可参与帖子评论' : '发表帖子必须先登录营地账号'
          });
        });
      });
      return;
    }

    const limit = reply ? 300 : 500;
    const nickname = (user.nickname || prefs.nickname || '').trim().slice(0, 48) || user.username;
    host.innerHTML = `<form>
      <div class="wall-line">
        <canvas width="48" height="48"></canvas>
        ${user.role === 'admin' ? '<span class="wall-role-pill">管理员</span>' : ''}
        <div class="wall-editor-identity">
          <div class="wall-editor-name-line">
            <strong>${escapeHtml(nickname)}</strong>
            <span class="wall-user-handle">@${escapeHtml(user.username)}</span>
          </div>
          ${!reply ? '<small class="wall-cloud-hint">☁ 头像与昵称已云端绑定，修改后将自动同步历史帖子</small>' : ''}
        </div>
        ${!reply ? `
          <div class="wall-editor-shortcuts">
            <button type="button" class="px-btn px-btn-sm" data-go-customize>🎨 改头像/昵称</button>
            <button type="button" class="px-btn px-btn-sm px-btn-ghost" data-wall-logout>退出</button>
          </div>
        ` : `<b class="wall-tag">我的评论</b>`}
      </div>
      <textarea required maxlength="${limit}" aria-label="${reply ? '评论内容' : '留言内容'}" placeholder="${reply ? '写下你的评论…' : '寻找队友、交流备赛经验，或向营地里的伙伴打个招呼…'}"></textarea>
      <div class="wall-line wall-actions">
        <small>以云端账号「${escapeHtml(nickname)}」身份公开同步</small>
        <output></output>
        <button class="px-btn px-btn-blue">${icon('send')}${reply ? '发送评论' : '发布帖子'}</button>
      </div>
      <div role="status"></div>
    </form>`;

    const form = host.querySelector('form');
    const input = form.querySelector('textarea');
    const send = form.querySelector('button:not([type="button"])');
    const status = form.querySelector('[role=status]');
    const canvas = form.querySelector('canvas');
    drawHudAvatar(canvas, prefs);

    host.querySelector('[data-go-customize]')?.addEventListener('click', () => {
      actions.openCustomizeTab?.();
    });
    host.querySelector('[data-wall-logout]')?.addEventListener('click', () => {
      clearSession();
      actions.onAuthChanged?.(null);
      actions.showToast?.('已退出登录');
    });

    input.value = drafts.get(postId) || '';
    input.oninput = () => {
      if (input.value) drafts.set(postId, input.value);
      else drafts.delete(postId);
      form.querySelector('output').value = `${input.value.length}/${limit}`;
      send.disabled = input.readOnly || !input.value.trim();
    };
    input.oninput();

    form.onsubmit = async (e) => {
      e.preventDefault();
      if (send.disabled) return;
      if (!isLoggedIn()) {
        actions.openAuthModal?.({ mode: 'login', reason: '登录状态已失效，请重新登录后发布' });
        return;
      }
      send.disabled = input.readOnly = true;
      status.textContent = reply ? '正在发送评论…' : '正在同步到营地留言墙…';
      try {
        const posted = await apiRequest(reply ? `/posts/${postId}` : '/posts', {
          method: 'POST',
          auth: true,
          body: reply
            ? { type: 'comment', message: input.value.trim() }
            : { message: input.value.trim() }
        });
        if (drafts.get(postId) === input.value) drafts.delete(postId);
        if (disposed) return;
        input.value = '';
        done(posted);
        status.textContent = reply ? '评论已发送。' : '帖子已发布，全站可见。';
        celebrate(send);
      } catch (err) {
        status.textContent = `${friendlyError(err)} 草稿已保留。`;
        if (err?.status === 401) {
          actions.onAuthChanged?.(null);
          renderComposer(host, postId, done);
        }
      } finally {
        input.readOnly = false;
        if (!disposed && input.isConnected) input.oninput();
      }
    };
  }

  function placeCard(entry) {
    const { el, data } = entry;
    el.dataset.id = String(data.id);
    el.dataset.pinned = data.pinned ? '1' : '0';
    el.classList.toggle('is-pinned', Boolean(data.pinned));

    const target = [...list.children].find((node) => {
      if (node === el) return false;
      const nodePinned = node.dataset.pinned === '1';
      if (data.pinned && !nodePinned) return true;
      if (!data.pinned && nodePinned) return false;
      return Number(node.dataset.id) < data.id;
    });
    list.insertBefore(el, target || null);
  }

  function showEmptyIfNeeded() {
    if (!cards.size) {
      stateEl.innerHTML = `<div class="wall-empty">${icon('flag')}<b>营地等你发出第一帖</b><span>登录后在上方写下想说的话，邀请伙伴一起冒险。</span></div>`;
    } else {
      stateEl.replaceChildren();
    }
  }

  function createCard(initialPost) {
    let post = { ...initialPost };
    const el = document.createElement('article');
    el.className = 'section-card wall-post';
    el.innerHTML =
      authorMarkup(true) +
      `<div class="wall-line wall-tools">
        <button type="button" class="px-btn wall-like" aria-pressed="false">${icon('heart')}<span>点赞 0</span></button>
        <button type="button" class="px-btn wall-toggle" aria-expanded="false">${icon('chat')}<span>评论 0</span></button>
        <div class="wall-admin-actions" hidden>
          <button type="button" class="px-btn px-btn-sm wall-pin-btn">${icon('pin')}<span>置顶</span></button>
          <button type="button" class="px-btn px-btn-sm px-btn-danger wall-del-btn">${icon('trash')}<span>删除</span></button>
        </div>
      </div>
      <div class="wall-card-status" role="status"></div>
      <section class="wall-thread" hidden>
        <div class="wall-comments"></div>
        <div class="wall-reply"></div>
      </section>`;

    applyIdentity(el, post);

    const $ = (s) => el.querySelector(s);
    const likeBtn = $('.wall-like');
    const toggleBtn = $('.wall-toggle');
    const panel = $('.wall-thread');
    const status = $('.wall-card-status');
    const commentsHost = $('.wall-comments');
    const replyHost = $('.wall-reply');
    const adminBox = $('.wall-admin-actions');
    const pinBtn = $('.wall-pin-btn');
    const delBtn = $('.wall-del-btn');

    let likes = new Set();
    let replies = [];
    let mine = '';
    let revision = 0;
    let loaded = false;
    let pending = false;
    let confirmDelete = false;
    let confirmTimer = null;
    let version;

    const resetDeleteConfirm = () => {
      confirmDelete = false;
      clearTimeout(confirmTimer);
      delBtn.classList.remove('is-confirming');
      delBtn.querySelector('span').textContent = '删除';
    };

    function refreshAdminControls() {
      const admin = isAdmin();
      adminBox.hidden = !admin;
      if (!admin) {
        resetDeleteConfirm();
        return;
      }
      pinBtn.classList.toggle('is-active', Boolean(post.pinned));
      pinBtn.querySelector('span').textContent = post.pinned ? '取消置顶' : '置顶';
    }

    function draw() {
      const on = likes.has(mine);
      likeBtn.setAttribute('aria-pressed', String(on));
      likeBtn.querySelector('span').textContent = (on ? '已赞 ' : '点赞 ') + likes.size;
      toggleBtn.querySelector('span').textContent = (panel.hidden ? '评论 ' : '收起评论 ') + replies.length;
      refreshAdminControls();
      if (panel.hidden) return;
      commentsHost.replaceChildren();
      if (!replies.length) {
        commentsHost.textContent = '还没有评论，来接第一句话吧！';
      }
      replies.forEach((r) => {
        const row = document.createElement('div');
        row.className = 'wall-comment';
        row.innerHTML = authorMarkup(false);
        applyIdentity(row, r);
        commentsHost.append(row);
      });
    }

    async function sync(nextPost, force = false) {
      post = { ...post, ...nextPost };
      entry.data = post;
      applyIdentity(el, post);
      placeCard(entry);
      refreshAdminControls();

      if (pending || (!force && loaded && version === post.updated)) return;
      const token = ++revision;
      try {
        mine = await voterHash(post.id);
        const data = post.activity || force
          ? await apiRequest(`/posts/${post.id}${force ? '?fresh=1' : ''}`)
          : { likes: [], comments: [] };
        if (disposed || token !== revision) return;
        likes = new Set(data.likes || []);
        replies = data.comments || [];
        if (typeof data.pinned === 'boolean') {
          post.pinned = data.pinned;
          applyIdentity(el, post);
          placeCard(entry);
        }
        loaded = true;
        version = post.updated;
        status.textContent = '';
        draw();
      } catch (err) {
        status.textContent = friendlyError(err);
      }
    }

    function applyLiveUserUpdate(user) {
      if (!user?.username) return;
      if (post.author === user.username) {
        post.nickname = user.nickname;
        post.avatar = user.avatar;
        post.authorRole = user.role;
        applyIdentity(el, post);
      }
      let touchedReply = false;
      replies = replies.map((r) => {
        if (r.author === user.username) {
          touchedReply = true;
          return { ...r, nickname: user.nickname, avatar: user.avatar, authorRole: user.role };
        }
        return r;
      });
      if (touchedReply && !panel.hidden) draw();
    }

    function refreshAuthState() {
      voterHash(post.id).then((h) => {
        if (disposed) return;
        mine = h;
        draw();
      });
      if (!panel.hidden) {
        renderComposer(replyHost, post.id, (r) => {
          revision++;
          replies.push(r);
          draw();
        });
      }
    }

    likeBtn.onclick = async () => {
      if (pending) return;
      pending = likeBtn.disabled = true;
      revision++;
      status.textContent = '';
      try {
        mine = await voterHash(post.id);
        const res = await apiRequest(`/posts/${post.id}`, {
          method: 'POST',
          auth: isLoggedIn(),
          body: { type: 'like', on: !likes.has(mine), key: guestKey }
        });
        if (disposed) return;
        if (res.on) {
          likes.add(res.voter);
          celebrate(likeBtn);
        } else {
          likes.delete(res.voter);
        }
        draw();
      } catch (err) {
        status.textContent = friendlyError(err);
      } finally {
        pending = likeBtn.disabled = false;
      }
    };

    toggleBtn.onclick = () => {
      panel.hidden = !panel.hidden;
      toggleBtn.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) {
        renderComposer(replyHost, post.id, (r) => {
          revision++;
          replies.push(r);
          draw();
        });
        if (!loaded) sync(post, true);
      }
      draw();
    };

    pinBtn.onclick = async () => {
      if (!isAdmin() || pinBtn.disabled) return;
      pinBtn.disabled = true;
      status.textContent = post.pinned ? '正在取消置顶…' : '正在置顶帖子…';
      try {
        const nextPinned = !post.pinned;
        await apiRequest(`/posts/${post.id}/pin`, {
          method: 'POST',
          auth: true,
          body: { pinned: nextPinned }
        });
        if (disposed) return;
        post.pinned = nextPinned;
        entry.data = post;
        applyIdentity(el, post);
        placeCard(entry);
        refreshAdminControls();
        status.textContent = nextPinned ? '已置顶至留言墙顶部。' : '已取消置顶。';
        if (nextPinned) celebrate(pinBtn);
      } catch (err) {
        status.textContent = friendlyError(err);
      } finally {
        pinBtn.disabled = false;
      }
    };

    delBtn.onclick = async () => {
      if (!isAdmin() || delBtn.disabled) return;
      if (!confirmDelete) {
        confirmDelete = true;
        delBtn.classList.add('is-confirming');
        delBtn.querySelector('span').textContent = '确认删除?';
        status.textContent = '再次点击「确认删除?」将永久删除该帖子（5 秒后自动取消）。';
        clearTimeout(confirmTimer);
        confirmTimer = setTimeout(() => {
          resetDeleteConfirm();
          if (status.textContent.includes('确认删除')) status.textContent = '';
        }, 5000);
        return;
      }
      clearTimeout(confirmTimer);
      delBtn.disabled = pinBtn.disabled = true;
      status.textContent = '正在删除帖子…';
      try {
        await apiRequest(`/posts/${post.id}`, { method: 'DELETE', auth: true });
        if (disposed) return;
        el.remove();
        cards.delete(post.id);
        showEmptyIfNeeded();
        actions.showToast?.('已删除该帖子');
      } catch (err) {
        status.textContent = friendlyError(err);
        delBtn.disabled = pinBtn.disabled = false;
        resetDeleteConfirm();
      }
    };

    const entry = { el, data: post, sync, applyLiveUserUpdate, refreshAuthState };
    refreshAdminControls();
    return entry;
  }

  function put(p, force = false) {
    let entry = cards.get(p.id);
    if (!entry) {
      entry = createCard(p);
      cards.set(p.id, entry);
      placeCard(entry);
    }
    entry.sync(p, force);
  }

  function mountTopComposer() {
    syncAdminHeader();
    renderComposer(editorHost, 0, (p) => {
      seq++;
      refresh.disabled = more.disabled = false;
      put(p);
      showEmptyIfNeeded();
    });
  }

  mountTopComposer();

  async function load(n = 1, force = false) {
    const token = ++seq;
    refresh.disabled = more.disabled = true;
    if (!cards.size) stateEl.textContent = '正在读取营地动态…';
    try {
      const data = await apiRequest(`/posts?page=${n}${force ? '&fresh=1' : ''}`);
      if (disposed || token !== seq) return;
      const posts = data.posts || [];
      if (n === 1 && page === 1) {
        const current = new Set(posts.map((p) => p.id));
        for (const [id, c] of cards) {
          if (!current.has(id)) {
            c.el.remove();
            cards.delete(id);
          }
        }
      }
      posts.forEach((p) => put(p, force && p.activity > 0));
      if (n >= page) {
        page = n;
        more.hidden = !data.more;
      }
      showEmptyIfNeeded();
    } catch (err) {
      if (token === seq) stateEl.textContent = friendlyError(err);
    } finally {
      if (token === seq) refresh.disabled = more.disabled = false;
    }
  }

  const onAuthChanged = () => {
    if (disposed) return;
    mountTopComposer();
    for (const c of cards.values()) c.refreshAuthState();
  };

  const onProfileSynced = (e) => {
    if (disposed) return;
    const user = e.detail?.user;
    mountTopComposer();
    if (user) {
      for (const c of cards.values()) c.applyLiveUserUpdate(user);
    }
  };

  window.addEventListener('jingtu:auth-changed', onAuthChanged);
  window.addEventListener('jingtu:profile-synced', onProfileSynced);

  refresh.onclick = () => load(1, true);
  more.onclick = () => load(page + 1);
  load(1, true);

  const timer = setInterval(() => {
    if (!document.hidden && !refresh.disabled) load();
  }, 30000);

  return () => {
    disposed = true;
    clearInterval(timer);
    window.removeEventListener('jingtu:auth-changed', onAuthChanged);
    window.removeEventListener('jingtu:profile-synced', onProfileSynced);
  };
}
