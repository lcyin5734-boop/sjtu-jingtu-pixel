const ALLOWED_ORIGIN = 'https://lcyin5734-boop.github.io';
const REPO_ISSUES = 'https://api.github.com/repos/lcyin5734-boop/sjtu-jingtu-pixel/issues';
const LABEL_POST = 'jingtu-board';
const LABEL_PINNED = 'jingtu-pinned';
const LABEL_USER = 'jingtu-user';
const LABEL_DELETED = 'jingtu-deleted';

const ADMIN_USERNAME = 'seanluo0813';
const ADMIN_PASS_SALT = '62673ba23978e3560f2837969cfe0f78';
const ADMIN_PASS_HASH = '4a808dd4e30b7921ea23a182e1af7f2b612ed7c898aa0deeffcd4d84c6fb1080';
const PBKDF2_ITERATIONS = 100000;
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const DEFAULT_AVATAR =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAFklEQVR42mNkYGBg+M+ABzAxYBQMBAAAOuQBB2v6k88AAAAASUVORK5CYII=';

const PREFIX_POST = '营地留言\n\n    ';
const PREFIX_THREAD = '营地互动\n\n    ';
const PREFIX_USER = '营地用户\n\n    ';

const BASE_HEADERS = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Cache-Control': 'no-store'
};

const reply = (data, status = 200) => Response.json(data, { status, headers: BASE_HEADERS });

const VALID_HERO_SKINS = new Set(['knight', 'iceblue', 'limebun', 'scholar', 'jufufu']);
const VALID_PET_SKINS = new Set(['tabby', 'shiba', 'snowcat', 'slime', 'corgi', 'duckling', 'piglet']);
const VALID_AVATAR_MODES = new Set(['sync', 'preset', 'custom']);

const isValidUsername = (u) => typeof u === 'string' && /^[a-zA-Z0-9_-]{3,24}$/.test(u.trim());
const isValidPassword = (pw) => typeof pw === 'string' && pw.length >= 6 && pw.length <= 64;
const isValidNickname = (n) => typeof n === 'string' && n.trim().length >= 1 && n.trim().length <= 48;
const isValidAvatar = (a) =>
  typeof a === 'string' &&
  a.length <= 48000 &&
  /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]{16,47900}$/.test(a);
const isValidAvatarPreset = (p) =>
  typeof p === 'string' && /^(?:hero|pet):[a-z0-9_-]{1,24}$/.test(p);

const cleanMessage = (s, max) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

function parseBody(item, prefix) {
  if (!item?.body?.startsWith(prefix)) return null;
  try {
    return JSON.parse(item.body.slice(prefix.length));
  } catch {
    return null;
  }
}

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0) return new Uint8Array();
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function base64UrlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return toHex(new Uint8Array(digest));
}

async function pbkdf2Hex(password, saltHex) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return toHex(new Uint8Array(bits));
}

async function getSigningKey(env) {
  const raw = 'jingtu-auth-hmac-v1:' + (env.AUTH_SECRET || env.GITHUB_TOKEN);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

async function signToken(env, username, role, issueNumber = null) {
  const payload = base64UrlEncode(
    JSON.stringify({ u: username, r: role, i: issueNumber || 0, exp: Date.now() + TOKEN_TTL_MS })
  );
  const key = await getSigningKey(env);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return `${payload}.${toHex(new Uint8Array(sig))}`;
}

async function verifyToken(env, token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sigHex] = parts;
  if (!payload || !/^[a-f0-9]{64}$/.test(sigHex)) return null;
  const key = await getSigningKey(env);
  const expected = toHex(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))));
  if (!safeEqual(sigHex, expected)) return null;
  try {
    const data = JSON.parse(base64UrlDecode(payload));
    if (!data?.u || typeof data.exp !== 'number' || Date.now() > data.exp) return null;
    return {
      username: String(data.u).toLowerCase(),
      role: data.r === 'admin' ? 'admin' : 'user',
      issueNumber: Number.isSafeInteger(data.i) && data.i > 0 ? data.i : null
    };
  } catch {
    return null;
  }
}

function publicUser(record) {
  const isSuperAdmin = record.username === ADMIN_USERNAME;
  return {
    username: record.username,
    role: isSuperAdmin ? 'admin' : (record.role === 'admin' ? 'admin' : 'user'),
    isSuperAdmin,
    nickname: record.nickname,
    avatar: record.avatar,
    avatarMode: VALID_AVATAR_MODES.has(record.avatarMode) ? record.avatarMode : 'sync',
    avatarPreset: isValidAvatarPreset(record.avatarPreset) ? record.avatarPreset : 'hero:knight',
    heroSkin: VALID_HERO_SKINS.has(record.heroSkin) ? record.heroSkin : 'knight',
    petSkin: VALID_PET_SKINS.has(record.petSkin) ? record.petSkin : 'tabby',
    createdAt: record.createdAt || ''
  };
}

function decodeUserIssue(issue) {
  if (!issue || issue.pull_request || issue.state !== 'open') return null;
  if (!issue.labels?.some((l) => l.name === LABEL_USER)) return null;
  const p = parseBody(issue, PREFIX_USER);
  if (!p || !isValidUsername(p.username) || !isValidNickname(p.nickname) || !isValidAvatar(p.avatar)) return null;
  const username = p.username.trim().toLowerCase();
  const isSuperAdmin = username === ADMIN_USERNAME;
  return {
    issueNumber: issue.number,
    username,
    role: isSuperAdmin ? 'admin' : (p.role === 'admin' ? 'admin' : 'user'),
    isSuperAdmin,
    nickname: p.nickname.trim(),
    avatar: p.avatar,
    avatarMode: VALID_AVATAR_MODES.has(p.avatarMode) ? p.avatarMode : 'sync',
    avatarPreset: isValidAvatarPreset(p.avatarPreset) ? p.avatarPreset : 'hero:knight',
    heroSkin: VALID_HERO_SKINS.has(p.heroSkin) ? p.heroSkin : 'knight',
    petSkin: VALID_PET_SKINS.has(p.petSkin) ? p.petSkin : 'tabby',
    passSalt: typeof p.passSalt === 'string' ? p.passSalt : '',
    passHash: typeof p.passHash === 'string' ? p.passHash : '',
    createdAt: p.createdAt || issue.created_at,
    updatedAt: p.updatedAt || issue.updated_at
  };
}

function decodePostIssue(issue, usersMap) {
  if (!issue || issue.pull_request || issue.state !== 'open') return null;
  const labels = issue.labels || [];
  if (!labels.some((l) => l.name === LABEL_POST)) return null;
  const p = parseBody(issue, PREFIX_POST);
  if (!p || typeof p.message !== 'string' || !p.message.trim()) return null;

  const author = typeof p.author === 'string' && isValidUsername(p.author) ? p.author.trim().toLowerCase() : '';
  const liveUser = author ? usersMap.get(author) : null;

  const nickname = liveUser?.nickname || (isValidNickname(p.nickname) ? p.nickname.trim() : '');
  const avatar = liveUser?.avatar || (isValidAvatar(p.avatar) ? p.avatar : '');
  if (!nickname || !avatar) return null;

  const authorRole = liveUser
    ? liveUser.role
    : (author === ADMIN_USERNAME || p.authorRole === 'admin' ? 'admin' : 'user');

  return {
    id: issue.number,
    author,
    authorRole,
    nickname,
    avatar,
    message: p.message.trim(),
    pinned: labels.some((l) => l.name === LABEL_PINNED),
    time: issue.created_at,
    activity: issue.comments || 0,
    updated: issue.updated_at
  };
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: BASE_HEADERS });
    if (!env.GITHUB_TOKEN) return reply({ error: '服务未配置 GITHUB_TOKEN' }, 503);

    const url = new URL(req.url);
    const pathname = url.pathname;
    const cache = caches.default;
    const authHeaders = {
      Authorization: 'Bearer ' + env.GITHUB_TOKEN,
      'User-Agent': 'jingtu-board',
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };

    const ghGet = async (path) => {
      const res = await fetch(REPO_ISSUES + path, { headers: authHeaders });
      if (!res.ok) throw Object.assign(new Error('GitHub read failed'), { status: res.status });
      return {
        rows: await res.json(),
        more: !!res.headers.get('link')?.includes('rel="next"')
      };
    };

    const ghMutate = async (path, method, payload) => {
      const res = await fetch(REPO_ISSUES + path, {
        method,
        headers: authHeaders,
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw Object.assign(new Error('GitHub write failed'), { status: res.status });
      return res.json();
    };

    const usersCacheKey = url.origin + '/__internal/users';

    const writeUsersCache = async (map) => {
      await cache.put(
        usersCacheKey,
        Response.json([...map.values()], { headers: { 'Cache-Control': 'public, max-age=15' } })
      );
    };

    const loadUsersMap = async (bypassCache = false) => {
      if (!bypassCache) {
        const cached = await cache.match(usersCacheKey);
        if (cached) {
          const list = await cached.json();
          return new Map(list.map((u) => [u.username, u]));
        }
      }
      const map = new Map();
      for (let page = 1; page <= 20; page++) {
        const { rows, more } = await ghGet(
          `?state=open&labels=${LABEL_USER}&sort=created&direction=asc&per_page=100&page=${page}`
        );
        for (const issue of rows) {
          const u = decodeUserIssue(issue);
          if (u && !map.has(u.username)) map.set(u.username, u);
        }
        if (!more) break;
      }
      await writeUsersCache(map);
      return map;
    };

    const resolveSessionUser = async (session, bypassCache = false) => {
      if (!session) return null;
      let usersMap = await loadUsersMap(bypassCache);
      let user = usersMap.get(session.username);
      if (!user && !bypassCache) {
        usersMap = await loadUsersMap(true);
        user = usersMap.get(session.username);
      }
      if (!user && session.issueNumber) {
        const issue = await ghGet(`/${session.issueNumber}`).then((r) => r.rows).catch(() => null);
        const decoded = decodeUserIssue(issue);
        if (decoded && decoded.username === session.username) {
          user = decoded;
          usersMap.set(user.username, user);
          await writeUsersCache(usersMap);
        }
      }
      return user ? { user, usersMap } : null;
    };

    const invalidateFeedCaches = async (postId = null) => {
      const tasks = [cache.delete(usersCacheKey)];
      for (let p = 1; p <= 6; p++) {
        tasks.push(cache.delete(`${url.origin}/posts?page=${p}`));
      }
      if (postId) tasks.push(cache.delete(`${url.origin}/posts/${postId}`));
      await Promise.all(tasks);
    };

    const checkWriteGuards = () => {
      if (req.headers.get('Origin') !== ALLOWED_ORIGIN) return reply({ error: '非法来源请求' }, 403);
      if (req.method !== 'DELETE') {
        const ct = (req.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
        if (ct !== 'application/json') return reply({ error: '请求格式须为 JSON' }, 403);
      }
      if (Number(req.headers.get('Content-Length') || 0) > 65536) {
        return reply({ error: '请求内容过大' }, 413);
      }
      return null;
    };

    const getAuthSession = async () => {
      const header = req.headers.get('Authorization') || '';
      if (!header.startsWith('Bearer ')) return null;
      return verifyToken(env, header.slice(7).trim());
    };

    const enforceCooldown = async (bucket, seconds) => {
      const ip = encodeURIComponent(req.headers.get('CF-Connecting-IP') || 'unknown');
      const key = `${url.origin}/__cooldown/${bucket}/${ip}`;
      if (await cache.match(key)) return false;
      await cache.put(key, new Response('1', { headers: { 'Cache-Control': `public, max-age=${seconds}` } }));
      return true;
    };

    const saveUserIssue = async (record, issueNumber = null) => {
      const body = PREFIX_USER + JSON.stringify({
        v: 1,
        username: record.username,
        role: record.username === ADMIN_USERNAME ? 'admin' : (record.role === 'admin' ? 'admin' : 'user'),
        nickname: record.nickname,
        avatar: record.avatar,
        avatarMode: record.avatarMode,
        avatarPreset: record.avatarPreset,
        heroSkin: record.heroSkin,
        petSkin: record.petSkin,
        passSalt: record.passSalt,
        passHash: record.passHash,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt
      });
      if (issueNumber) {
        return ghMutate(`/${issueNumber}`, 'PATCH', { body });
      }
      return ghMutate('', 'POST', {
        title: `营地账号 · ${record.username}`,
        body,
        labels: [LABEL_USER]
      });
    };

    const backfillAuthorPosts = async (user) => {
      try {
        for (let page = 1; page <= 10; page++) {
          const { rows, more } = await ghGet(
            `?state=open&labels=${LABEL_POST}&sort=created&direction=desc&per_page=100&page=${page}`
          );
          for (const issue of rows) {
            const p = parseBody(issue, PREFIX_POST);
            if (!p || typeof p.author !== 'string') continue;
            if (p.author.trim().toLowerCase() !== user.username) continue;
            if (p.nickname === user.nickname && p.avatar === user.avatar && p.authorRole === user.role) continue;
            const nextBody = PREFIX_POST + JSON.stringify({
              ...p,
              nickname: user.nickname,
              avatar: user.avatar,
              authorRole: user.role
            });
            await ghMutate(`/${issue.number}`, 'PATCH', { body: nextBody }).catch(() => {});
            await cache.delete(`${url.origin}/posts/${issue.number}`).catch(() => {});
          }
          if (!more) break;
        }
      } catch {
        // Live profile overlay already serves updated avatar/nickname even if backfill hits rate limits.
      }
    };

    try {
      // ==================== 1. 认证与资料接口 ====================
      if (pathname === '/auth/register' && req.method === 'POST') {
        const guard = checkWriteGuards();
        if (guard) return guard;

        const body = await req.json().catch(() => null);
        if (!body || !isValidUsername(body.username)) {
          return reply({ error: '账号需为 3~24 位字母、数字、下划线或连字符' }, 400);
        }
        if (!isValidPassword(body.password)) {
          return reply({ error: '密码长度需在 6~64 位之间' }, 400);
        }

        const username = body.username.trim().toLowerCase();
        if (username === ADMIN_USERNAME) {
          return reply({ error: '该账号为系统保留账号，请更换其他账号' }, 409);
        }

        if (!(await enforceCooldown('register', 5))) return reply({ error: '注册过于频繁，请稍后再试' }, 429);

        const nickname = isValidNickname(body.nickname) ? body.nickname.trim() : username;
        const avatar = isValidAvatar(body.avatar) ? body.avatar : DEFAULT_AVATAR;
        const avatarMode = VALID_AVATAR_MODES.has(body.avatarMode) ? body.avatarMode : 'sync';
        const avatarPreset = isValidAvatarPreset(body.avatarPreset) ? body.avatarPreset : 'hero:knight';
        const heroSkin = VALID_HERO_SKINS.has(body.heroSkin) ? body.heroSkin : 'knight';
        const petSkin = VALID_PET_SKINS.has(body.petSkin) ? body.petSkin : 'tabby';

        const usersMap = await loadUsersMap(true);
        if (usersMap.has(username)) {
          return reply({ error: '该账号已被注册，请直接登录或更换账号' }, 409);
        }

        const saltBytes = new Uint8Array(16);
        crypto.getRandomValues(saltBytes);
        const passSalt = toHex(saltBytes);
        const passHash = await pbkdf2Hex(body.password, passSalt);
        const now = new Date().toISOString();

        const record = {
          username,
          role: 'user',
          nickname,
          avatar,
          avatarMode,
          avatarPreset,
          heroSkin,
          petSkin,
          passSalt,
          passHash,
          createdAt: now,
          updatedAt: now
        };
        const created = await saveUserIssue(record);
        record.issueNumber = created.number;

        // 并发注册防重：若存在更早的同名账号 Issue，关闭本次重复项
        const verifyMap = await loadUsersMap(true);
        const winner = verifyMap.get(username);
        if (winner && winner.issueNumber !== created.number) {
          await ghMutate(`/${created.number}`, 'PATCH', { state: 'closed', labels: [LABEL_DELETED] }).catch(() => {});
          return reply({ error: '该账号已被注册，请更换账号' }, 409);
        }

        verifyMap.set(username, record);
        await writeUsersCache(verifyMap);
        const token = await signToken(env, username, 'user', created.number);
        return reply({ token, user: publicUser(record) }, 201);
      }

      if (pathname === '/auth/login' && req.method === 'POST') {
        const guard = checkWriteGuards();
        if (guard) return guard;
        if (!(await enforceCooldown('login', 1))) return reply({ error: '操作太快，请稍后再试' }, 429);

        const body = await req.json().catch(() => null);
        if (!body || !isValidUsername(body.username) || typeof body.password !== 'string' || !body.password) {
          return reply({ error: '请输入有效的账号和密码' }, 400);
        }

        const username = body.username.trim().toLowerCase();
        const password = body.password;

        // 管理员账号登录
        if (username === ADMIN_USERNAME) {
          let ok = false;
          if (env.ADMIN_PASSWORD) {
            ok = safeEqual(password, env.ADMIN_PASSWORD);
          } else {
            const candidate = await pbkdf2Hex(password, ADMIN_PASS_SALT);
            ok = safeEqual(candidate, ADMIN_PASS_HASH);
          }
          if (!ok) return reply({ error: '账号或密码错误' }, 401);

          let usersMap = await loadUsersMap(false);
          let adminRecord = usersMap.get(ADMIN_USERNAME);
          if (!adminRecord) {
            usersMap = await loadUsersMap(true);
            adminRecord = usersMap.get(ADMIN_USERNAME);
          }
          if (!adminRecord) {
            const now = new Date().toISOString();
            adminRecord = {
              username: ADMIN_USERNAME,
              role: 'admin',
              nickname: isValidNickname(body.defaultNickname) ? body.defaultNickname.trim() : '营地管理员',
              avatar: isValidAvatar(body.defaultAvatar) ? body.defaultAvatar : DEFAULT_AVATAR,
              avatarMode: VALID_AVATAR_MODES.has(body.avatarMode) ? body.avatarMode : 'sync',
              avatarPreset: isValidAvatarPreset(body.avatarPreset) ? body.avatarPreset : 'hero:knight',
              heroSkin: VALID_HERO_SKINS.has(body.heroSkin) ? body.heroSkin : 'knight',
              petSkin: VALID_PET_SKINS.has(body.petSkin) ? body.petSkin : 'tabby',
              passSalt: '',
              passHash: '',
              createdAt: now,
              updatedAt: now
            };
            const created = await saveUserIssue(adminRecord);
            adminRecord.issueNumber = created.number;
            usersMap.set(ADMIN_USERNAME, adminRecord);
            await writeUsersCache(usersMap);
          }
          const token = await signToken(env, ADMIN_USERNAME, 'admin', adminRecord.issueNumber);
          return reply({ token, user: publicUser({ ...adminRecord, role: 'admin' }) }, 200);
        }

        // 普通账号登录
        let usersMap = await loadUsersMap(false);
        let user = usersMap.get(username);
        if (!user) {
          usersMap = await loadUsersMap(true);
          user = usersMap.get(username);
        }
        if (!user || !user.passSalt || !user.passHash) {
          return reply({ error: '账号或密码错误' }, 401);
        }
        const computed = await pbkdf2Hex(password, user.passSalt);
        if (!safeEqual(computed, user.passHash)) {
          return reply({ error: '账号或密码错误' }, 401);
        }
        const token = await signToken(env, user.username, user.role, user.issueNumber);
        return reply({ token, user: publicUser(user) }, 200);
      }

      if (pathname === '/auth/me' && req.method === 'GET') {
        const session = await getAuthSession();
        if (!session) return reply({ error: '登录已失效，请重新登录' }, 401);
        const resolved = await resolveSessionUser(session, false);
        if (!resolved) return reply({ error: '账号不存在，请重新登录' }, 401);
        return reply({ user: publicUser(resolved.user) }, 200);
      }

      if (pathname === '/profile' && (req.method === 'PUT' || req.method === 'POST')) {
        const guard = checkWriteGuards();
        if (guard) return guard;
        const session = await getAuthSession();
        if (!session) return reply({ error: '请先登录后再同步个人资料' }, 401);

        const body = await req.json().catch(() => null);
        if (!body) return reply({ error: '无效的资料参数' }, 400);

        const resolved = await resolveSessionUser(session, true);
        let usersMap = resolved?.usersMap || (await loadUsersMap(true));
        let user = resolved?.user || null;
        if (!user && session.username === ADMIN_USERNAME) {
          const now = new Date().toISOString();
          user = {
            issueNumber: null,
            username: ADMIN_USERNAME,
            role: 'admin',
            nickname: '营地管理员',
            avatar: DEFAULT_AVATAR,
            avatarMode: 'sync',
            avatarPreset: 'hero:knight',
            heroSkin: 'knight',
            petSkin: 'tabby',
            passSalt: '',
            passHash: '',
            createdAt: now,
            updatedAt: now
          };
        }
        if (!user) return reply({ error: '账号不存在，请重新登录' }, 401);

        if ('nickname' in body) {
          if (!isValidNickname(body.nickname)) return reply({ error: '昵称长度需在 1~48 字之间' }, 400);
          user.nickname = body.nickname.trim();
        }
        if ('avatar' in body) {
          if (!isValidAvatar(body.avatar)) return reply({ error: '头像图片格式无效或体积过大' }, 400);
          user.avatar = body.avatar;
        }
        if (VALID_AVATAR_MODES.has(body.avatarMode)) user.avatarMode = body.avatarMode;
        if (isValidAvatarPreset(body.avatarPreset)) user.avatarPreset = body.avatarPreset;
        if (VALID_HERO_SKINS.has(body.heroSkin)) user.heroSkin = body.heroSkin;
        if (VALID_PET_SKINS.has(body.petSkin)) user.petSkin = body.petSkin;
        user.updatedAt = new Date().toISOString();

        const saved = await saveUserIssue(user, user.issueNumber);
        if (!user.issueNumber && saved?.number) user.issueNumber = saved.number;
        await invalidateFeedCaches();
        usersMap.set(user.username, user);
        await writeUsersCache(usersMap);
        ctx.waitUntil(backfillAuthorPosts(user));
        return reply({ user: publicUser(user) }, 200);
      }

      // ==================== 2. 主管理员任免管理员接口 ====================
      if (pathname === '/admin/users' && req.method === 'GET') {
        const session = await getAuthSession();
        if (!session) return reply({ error: '请先登录主管理员账号' }, 401);
        if (session.username !== ADMIN_USERNAME) return reply({ error: '仅主管理员可查看和任免管理员' }, 403);

        const usersMap = await loadUsersMap(true);
        const users = [...usersMap.values()]
          .map((u) => publicUser(u))
          .sort((a, b) => {
            if (a.isSuperAdmin !== b.isSuperAdmin) return a.isSuperAdmin ? -1 : 1;
            if ((a.role === 'admin') !== (b.role === 'admin')) return a.role === 'admin' ? -1 : 1;
            return (b.createdAt || '').localeCompare(a.createdAt || '');
          });
        return reply({ users }, 200);
      }

      const roleMatch = pathname.match(/^\/admin\/users\/([a-zA-Z0-9_-]{3,24})\/role$/);
      if (roleMatch && (req.method === 'POST' || req.method === 'PUT')) {
        const guard = checkWriteGuards();
        if (guard) return guard;
        const session = await getAuthSession();
        if (!session) return reply({ error: '请先登录主管理员账号' }, 401);
        if (session.username !== ADMIN_USERNAME) return reply({ error: '仅主管理员可任免管理员' }, 403);

        const targetUsername = roleMatch[1].toLowerCase();
        if (targetUsername === ADMIN_USERNAME) {
          return reply({ error: '主管理员权限不可变更' }, 400);
        }

        const body = await req.json().catch(() => null);
        if (!body || !['admin', 'user'].includes(body.role)) {
          return reply({ error: '无效的角色参数，仅支持 admin 或 user' }, 400);
        }

        const usersMap = await loadUsersMap(true);
        const target = usersMap.get(targetUsername);
        if (!target) return reply({ error: '目标账号不存在' }, 404);

        target.role = body.role;
        target.updatedAt = new Date().toISOString();
        await saveUserIssue(target, target.issueNumber);
        await invalidateFeedCaches();
        usersMap.set(target.username, target);
        await writeUsersCache(usersMap);
        ctx.waitUntil(backfillAuthorPosts(target));
        return reply({ user: publicUser(target) }, 200);
      }

      // ==================== 3. 管理员置顶 / 删除接口（实时核验云端角色） ====================
      const pinMatch = pathname.match(/^\/posts\/([1-9]\d{0,8})\/pin$/);
      if (pinMatch && req.method === 'POST') {
        const guard = checkWriteGuards();
        if (guard) return guard;
        const session = await getAuthSession();
        if (!session) return reply({ error: '请先登录管理员账号' }, 401);
        const resolved = await resolveSessionUser(session, false);
        if (!resolved || resolved.user.role !== 'admin') {
          return reply({ error: '仅管理员可执行置顶操作' }, 403);
        }

        const id = pinMatch[1];
        const body = await req.json().catch(() => null);
        if (!body || typeof body.pinned !== 'boolean') return reply({ error: '参数错误' }, 400);

        const issue = (await ghGet(`/${id}`)).rows;
        if (issue.pull_request || issue.state !== 'open' || !issue.labels?.some((l) => l.name === LABEL_POST)) {
          return reply({ error: '帖子不存在或已删除' }, 404);
        }

        const nextLabels = body.pinned ? [LABEL_POST, LABEL_PINNED] : [LABEL_POST];
        await ghMutate(`/${id}`, 'PATCH', { labels: nextLabels });
        await invalidateFeedCaches(id);
        return reply({ id: Number(id), pinned: body.pinned }, 200);
      }

      const deleteMatch = pathname.match(/^\/posts\/([1-9]\d{0,8})(?:\/delete)?$/);
      if (deleteMatch && (req.method === 'DELETE' || (req.method === 'POST' && pathname.endsWith('/delete')))) {
        const guard = checkWriteGuards();
        if (guard) return guard;
        const session = await getAuthSession();
        if (!session) return reply({ error: '请先登录管理员账号' }, 401);
        const resolved = await resolveSessionUser(session, false);
        if (!resolved || resolved.user.role !== 'admin') {
          return reply({ error: '仅管理员可删除帖子' }, 403);
        }

        const id = deleteMatch[1];
        const issue = (await ghGet(`/${id}`)).rows;
        if (issue.pull_request || issue.state !== 'open' || !issue.labels?.some((l) => l.name === LABEL_POST)) {
          return reply({ error: '帖子不存在或已删除' }, 404);
        }

        await ghMutate(`/${id}`, 'PATCH', { state: 'closed', labels: [LABEL_DELETED] });
        await invalidateFeedCaches(id);
        return reply({ id: Number(id), deleted: true }, 200);
      }

      // ==================== 3. 帖子、评论与点赞接口 ====================
      const postMatch = pathname.match(/^\/posts(?:\/([1-9]\d{0,8}))?$/);
      if (!postMatch) return reply({ error: '接口不存在' }, 404);
      const id = postMatch[1];

      if (req.method === 'GET') {
        const page = Number(url.searchParams.get('page') || 1);
        const fresh = url.searchParams.get('fresh') === '1';
        if (!Number.isSafeInteger(page) || page < 1) return reply({ error: '页码无效' }, 400);

        const readKey = id ? `${url.origin}/posts/${id}` : `${url.origin}/posts?page=${page}`;
        if (!fresh) {
          const cached = await cache.match(readKey);
          if (cached) return reply(await cached.json());
        }

        const usersMap = await loadUsersMap(fresh);
        let data;

        if (!id) {
          if (page === 1) {
            const [pinnedRes, normalRes] = await Promise.all([
              ghGet(`?state=open&labels=${LABEL_POST},${LABEL_PINNED}&sort=updated&direction=desc&per_page=50&page=1`),
              ghGet(`?state=open&labels=${LABEL_POST}&sort=created&direction=desc&per_page=20&page=1`)
            ]);
            const pinnedPosts = pinnedRes.rows.map((r) => decodePostIssue(r, usersMap)).filter(Boolean);
            const pinnedIds = new Set(pinnedPosts.map((p) => p.id));
            const normalPosts = normalRes.rows
              .map((r) => decodePostIssue(r, usersMap))
              .filter((p) => p && !pinnedIds.has(p.id));
            data = { posts: [...pinnedPosts, ...normalPosts], more: normalRes.more };
          } else {
            const { rows, more } = await ghGet(
              `?state=open&labels=${LABEL_POST}&sort=created&direction=desc&per_page=20&page=${page}`
            );
            const posts = rows
              .map((r) => decodePostIssue(r, usersMap))
              .filter((p) => p && !p.pinned);
            data = { posts, more };
          }
        } else {
          const issue = (await ghGet(`/${id}`)).rows;
          const decoded = decodePostIssue(issue, usersMap);
          if (!decoded) return reply({ error: '帖子不存在或已下架' }, 404);

          const likes = new Set();
          const comments = [];
          for (let n = 1; issue.comments; n++) {
            const { rows, more } = await ghGet(`/${id}/comments?per_page=100&page=${n}`);
            for (const row of rows) {
              if (row.user?.id !== issue.user.id) continue;
              const p = parseBody(row, PREFIX_THREAD);
              if (p?.type === 'comment' && typeof p.message === 'string' && p.message.trim()) {
                const cAuthor = typeof p.author === 'string' && isValidUsername(p.author)
                  ? p.author.trim().toLowerCase()
                  : '';
                const live = cAuthor ? usersMap.get(cAuthor) : null;
                const cNick = live?.nickname || (isValidNickname(p.nickname) ? p.nickname.trim() : '');
                const cAvatar = live?.avatar || (isValidAvatar(p.avatar) ? p.avatar : '');
                if (cNick && cAvatar) {
                  comments.push({
                    id: row.id,
                    author: cAuthor,
                    authorRole: live ? live.role : (cAuthor === ADMIN_USERNAME || p.authorRole === 'admin' ? 'admin' : 'user'),
                    nickname: cNick,
                    avatar: cAvatar,
                    message: p.message.trim(),
                    time: row.created_at
                  });
                }
              }
              if (p?.type === 'like' && /^[a-f0-9]{64}$/.test(p.voter)) {
                if (p.on === true) likes.add(p.voter);
                if (p.on === false) likes.delete(p.voter);
              }
            }
            if (!more) break;
          }
          data = { likes: [...likes], comments, pinned: decoded.pinned };
        }

        ctx.waitUntil(
          cache.put(readKey, Response.json(data, { headers: { 'Cache-Control': 'public, max-age=8' } }))
        );
        return reply(data);
      }

      if (req.method !== 'POST') return reply({ error: '不支持的请求方法' }, 405);
      const guard = checkWriteGuards();
      if (guard) return guard;

      const p = await req.json().catch(() => null);
      const type = id ? p?.type : 'post';
      if (!['post', 'comment', 'like'].includes(type) || (id && type === 'post')) {
        return reply({ error: '无效的操作类型' }, 400);
      }

      const session = await getAuthSession();

      if (type === 'post' || type === 'comment') {
        if (!session) {
          return reply({ error: type === 'post' ? '请先登录后再发表帖子' : '请先登录后再发表评论' }, 401);
        }
        const maxLen = type === 'comment' ? 300 : 500;
        const msg = cleanMessage(p?.message, maxLen);
        if (!msg) return reply({ error: '内容不能为空' }, 400);

        const cooldownSec = type === 'post' ? 10 : 3;
        if (!(await enforceCooldown(`${type}:${session.username}`, cooldownSec))) {
          return reply({ error: '操作太快，请稍后再试' }, 429);
        }

        const resolved = await resolveSessionUser(session, false);
        if (!resolved) return reply({ error: '登录信息已失效，请重新登录' }, 401);
        const { user: liveUser, usersMap } = resolved;

        if (id) {
          const issue = (await ghGet(`/${id}`)).rows;
          if (!decodePostIssue(issue, usersMap)) return reply({ error: '帖子不存在或已删除' }, 404);
        }

        const record = {
          type,
          author: liveUser.username,
          authorRole: liveUser.role,
          nickname: liveUser.nickname,
          avatar: liveUser.avatar,
          message: msg
        };
        const bodyText = (id ? PREFIX_THREAD : PREFIX_POST) + JSON.stringify(record);
        const payload = id
          ? { body: bodyText }
          : { body: bodyText, title: '营地留言 · ' + new Date().toISOString(), labels: [LABEL_POST] };
        const item = await ghMutate(id ? `/${id}/comments` : '', 'POST', payload);
        await invalidateFeedCaches(id);

        if (id) {
          return reply({ ...record, id: item.id, time: item.created_at }, 201);
        }
        const post = decodePostIssue(item, usersMap);
        return post ? reply(post, 201) : reply({ error: '帖子创建异常' }, 502);
      }

      // 点赞（登录用户按账号统计，游客兼容本地 key）
      if (typeof p?.on !== 'boolean') return reply({ error: '点赞参数无效' }, 400);
      const voterSeed = session
        ? `user:${session.username}`
        : (typeof p.key === 'string' && /^[-a-f0-9]{36}$/.test(p.key) ? p.key : '');
      if (!voterSeed) return reply({ error: '缺少点赞凭证' }, 400);

      if (!(await enforceCooldown('like', 1))) return reply({ error: '操作太快，请稍后再试' }, 429);
      const usersMap = await loadUsersMap(false);
      const issue = (await ghGet(`/${id}`)).rows;
      if (!decodePostIssue(issue, usersMap)) return reply({ error: '帖子不存在或已删除' }, 404);

      const voter = await sha256Hex(`${id}:${voterSeed}`);
      const record = { type: 'like', on: p.on, voter };
      const item = await ghMutate(`/${id}/comments`, 'POST', { body: PREFIX_THREAD + JSON.stringify(record) });
      await invalidateFeedCaches(id);
      return reply({ ...record, id: item.id, time: item.created_at }, 201);
    } catch (err) {
      return reply({ error: '云端同步失败，请稍后重试' }, err?.status === 404 ? 404 : 502);
    }
  }
};
