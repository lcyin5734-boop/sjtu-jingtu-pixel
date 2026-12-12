import { drawHudAvatar } from './charts.js?v=20261212c';

const endpoint = 'https://jingtu-board.t5472k6b62.workers.dev/posts'; // Cloudflare Worker URL ending in /posts
let draft = '';

export function renderBoard(root, prefs) {
  root.innerHTML = `<section class="camp-board">
    <form>
      <div class="post-line"><canvas width="48" height="48"></canvas><strong></strong></div>
      <textarea maxlength="500" required aria-label="留言内容" placeholder="找队友、分享比赛经验，或跟大家打个招呼…"></textarea>
      <div class="post-line"><small>头像、昵称和留言将公开同步到 GitHub</small><output></output><button>发布留言</button></div>
      <div role="status"></div>
    </form>
    <div class="post-line"><b>最新留言</b><button type="button" id="refreshPosts">刷新</button></div>
    <div id="boardHint" role="status"></div><div id="postList"></div>
    <button type="button" id="morePosts" hidden>查看更多</button>
  </section>`;
  const $ = s => root.querySelector(s);
  const form = $('form'), input = $('textarea'), send = $('form button'), status = $('form [role=status]');
  const list = $('#postList'), hint = $('#boardHint'), more = $('#morePosts'), canvas = $('canvas');
  const nickname = (prefs.nickname || '').trim().slice(0,48) || '交大 CS · 探索者';
  $('strong').textContent = nickname;
  drawHudAvatar(canvas,prefs);
  input.value = draft;
  const count = $('output');
  input.oninput = () => {
    draft = input.value;
    count.value = draft.length + '/500';
    send.disabled = !endpoint || !draft.trim() || input.readOnly;
  };
  input.oninput();
  if (!endpoint) {
    hint.textContent = '全站留言服务尚未连接，暂时无法发布。';
    $('#refreshPosts').disabled = true;
    return;
  }
  let page = 1, sequence = 0, disposed = false;
  const posts = new Map();
  function paint() {
    list.replaceChildren();
    for (const p of [...posts.values()].sort((a,b)=>b.id-a.id)) {
      const el = document.createElement('article');
      el.innerHTML = '<div class="post-line"><img alt=""><strong></strong><time></time></div><p></p>';
      el.querySelector('img').src = p.avatar;
      el.querySelector('strong').textContent = p.nickname;
      el.querySelector('time').textContent = new Date(p.time).toLocaleString('zh-CN',{hour12:false});
      el.querySelector('p').textContent = p.message;
      list.append(el);
    }
    hint.textContent = posts.size ? '' : '还没有留言，来发第一帖吧！';
  }
  async function load(n) {
    const seq = ++sequence;
    more.disabled = true;
    if (!posts.size) hint.textContent = '正在读取留言…';
    try {
      const res = await fetch(endpoint + '?page=' + n, {signal:AbortSignal.timeout(15000)});
      if (!res.ok) throw Error();
      const data = await res.json();
      if (disposed || seq !== sequence) return;
      if (n === 1 && page === 1) posts.clear();
      data.posts.forEach(p=>posts.set(p.id,p));
      if (n >= page) { page = n; more.hidden = !data.more; }
      paint();
    } catch {
      if (seq === sequence) hint.textContent = '暂时无法读取留言，请稍后刷新。';
    } finally { if (seq === sequence) more.disabled = false; }
  }
  $('#refreshPosts').onclick = () => load(1);
  more.onclick = () => load(page+1);
  form.onsubmit = async e => {
    e.preventDefault();
    if (send.disabled) return;
    send.disabled = input.readOnly = true;
    status.textContent = '正在同步到 GitHub…';
    try {
      if (prefs.avatarMode === 'custom' && prefs.customAvatarDataUrl) {
        const img = new Image();
        img.src = prefs.customAvatarDataUrl;
        await img.decode();
        const side = Math.min(img.width,img.height);
        canvas.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,48,48);
      }
      const res = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({nickname,avatar:canvas.toDataURL(),message:input.value.trim()}),signal:AbortSignal.timeout(20000)});
      if (res.status === 429) { status.textContent = '发布过于频繁，请稍后再试。'; return; }
      if (!res.ok) throw Error();
      const post = await res.json();
      if (disposed) { if (draft === input.value) draft = ''; return; }
      sequence++;
      more.disabled = false;
      posts.set(post.id,post);
      paint();
      input.value = '';
      status.textContent = '已发布，全站可见。';
    } catch { status.textContent = '未能确认发布，请先刷新查看。草稿已保留。'; }
    finally { input.readOnly = false; if (!disposed) input.oninput(); }
  };
  load(1);
  const timer = setInterval(()=>{ if (!document.hidden && !more.disabled) load(1); },30000);
  return () => { disposed = true; clearInterval(timer); };
}
