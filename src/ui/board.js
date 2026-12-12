import { drawHudAvatar } from './charts.js?v=20261212c';
import { sfx } from '../engine/sfx.js';

const endpoint = 'https://jingtu-board.t5472k6b62.workers.dev/posts';
const drafts = new Map();
let key;
try {
  key = localStorage.getItem('jingtu_wall_key') || crypto.randomUUID();
  localStorage.setItem('jingtu_wall_key',key);
} catch { key ||= crypto.randomUUID(); }

const icons = {
  heart:'M2 2h4v2h2V2h4v2h2v5h-2v2h-2v2H8v2H6v-2H4v-2H2V9H0V4h2z',
  chat:'M0 1h15v10H7l-4 4v-4H0z M3 4v1h9V4z M3 7v1h6V7z',
  flag:'M1 0h2v1h6v2h6l-2 3 2 3H8V7H3v8H1z',
  refresh:'M4 1h7v2h2V1h2v7H8V6h3V5H9V4H5v2H3v5h2v1h5v-2h3v3h-2v2H4v-2H2v-2H0V5h2V3h2z',
  send:'M0 1l16 7-16 7 2-6 8-1-8-1z',
  star:'M6 0h3v5h6v3h-3v2h-2v5H8v-2H6v2H4v-5H2V8H0V5h6z'
};
const icon = name => `<svg aria-hidden="true" class="wall-icon i-${name}" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="${icons[name]}"/></svg>`;
function idFor(id) {
  return crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+':'+key))
    .then(buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join(''));
}
async function api(path='', body) {
  const response=await fetch(endpoint+path,{
    ...(body && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),
    signal:AbortSignal.timeout(20000), cache:'no-store'
  });
  if(response.status===429)throw Error('操作太快，请稍后再试。');
  if(response.status===404)throw Error('帖子已下架，请刷新留言墙。');
  if(!response.ok)throw Error('暂时无法同步，请稍后刷新。');
  return response.json();
}
const message = err => err.name==='Error'?err.message:'网络连接中断，请刷新后重试。';
function identity(row,p) {
  row.querySelector('img').src=p.avatar;
  row.querySelector('strong').textContent=p.nickname;
  const time=row.querySelector('time');
  time.dateTime=p.time;
  time.textContent=new Date(p.time).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  row.querySelector('p').textContent=p.message;
}
const author = '<div class="wall-line"><img alt=""><strong></strong><time></time></div><p></p>';
function celebrate(el) {
  sfx.playCoin();
  const star=document.createElement('span');
  star.className='wall-burst';
  star.innerHTML=icon('star');
  el.append(star);
  setTimeout(()=>star.remove(),850);
}

export function renderBoard(root,prefs){
  root.innerHTML=`<section class="camp-board">
    <div class="wall-editor section-card"></div>
    <div class="wall-line wall-heading"><b>${icon('flag')} 营地动态</b><span></span>
      <button type="button" class="px-btn wall-refresh">${icon('refresh')} 刷新</button></div>
    <div class="wall-state" role="status"></div><div class="wall-posts"></div>
    <button type="button" class="px-btn wall-more" hidden>查看更多 ↓</button>
  </section>`;
  const wall=root.firstElementChild, find=s=>wall.querySelector(s);
  const list=find('.wall-posts'), more=find('.wall-more'), refresh=find('.wall-refresh'), state=find('.wall-state');
  const cards=new Map();
  let disposed=false, page=1, seq=0;
  wall.addEventListener('click',e=>{if(e.target.closest('button'))sfx.playClick()});
  const nickname=(prefs.nickname||'').trim().slice(0,48)||'交大 CS · 探索者';
  function composer(host,id,done) {
    const reply=!!id, limit=reply?300:500;
    host.innerHTML=`<form>
      <div class="wall-line"><canvas width="48" height="48"></canvas><strong></strong>
      <b class="wall-tag">${reply?'我的评论':'发布新帖'}</b></div>
      <textarea required maxlength="${limit}" aria-label="${reply?'评论内容':'留言内容'}" placeholder="${reply?'写下你的评论…':'寻找队友、交流备赛经验，或向营地里的伙伴打个招呼…'}"></textarea>
      <div class="wall-line wall-actions"><small>头像、昵称和内容将公开同步到 GitHub</small>
      <output></output><button class="px-btn px-btn-blue">${icon('send')}${reply?'发送评论':'发布帖子'}</button></div>
      <div role="status"></div></form>`;
    const form=host.querySelector('form'), input=form.querySelector('textarea'), send=form.querySelector('button');
    const status=form.querySelector('[role=status]'), canvas=form.querySelector('canvas');
    form.querySelector('strong').textContent=nickname;
    drawHudAvatar(canvas,prefs);
    input.value=drafts.get(id)||'';
    input.oninput=()=>{
      if(input.value)drafts.set(id,input.value);else drafts.delete(id);
      form.querySelector('output').value=input.value.length+'/'+limit;
      send.disabled=input.readOnly||!input.value.trim();
    };
    input.oninput();
    form.onsubmit=async e=>{
      e.preventDefault();
      if(send.disabled)return;
      send.disabled=input.readOnly=true;
      status.textContent='正在同步到 GitHub…';
      try {
        if(prefs.avatarMode==='custom'&&prefs.customAvatarDataUrl){
          const img=new Image();
          img.src=prefs.customAvatarDataUrl;
          await img.decode();
          const side=Math.min(img.width,img.height);
          canvas.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,48,48);
        }
        const posted=await api(reply?'/'+id:'',{type:reply?'comment':'post',nickname,avatar:canvas.toDataURL(),message:input.value.trim()});
        if(drafts.get(id)===input.value)drafts.delete(id);
        if(disposed)return;
        input.value='';
        done(posted);
        status.textContent=reply?'评论已发送。':'帖子已发布，全站可见。';
        celebrate(send);
      }catch(err){status.textContent=message(err)+' 草稿已保留。'}
      finally{input.readOnly=false;if(!disposed)input.oninput()}
    };
  }
  function card(p) {
    const el=document.createElement('article');
    el.className='section-card wall-post';
    el.innerHTML=author+`<div class="wall-line wall-tools">
      <button class="px-btn wall-like" aria-pressed="false">${icon('heart')}<span>点赞 0</span></button>
      <button class="px-btn wall-toggle" aria-expanded="false">${icon('chat')}<span>评论 0</span></button>
      <small>#${p.id}</small></div><div role="status"></div>
      <section class="wall-thread" hidden><div class="wall-comments"></div><div class="wall-reply"></div></section>`;
    identity(el,p);
    const $=s=>el.querySelector(s), like=$('.wall-like'), toggle=$('.wall-toggle'), panel=$('.wall-thread');
    const status=$('[role=status]'), comments=$('.wall-comments');
    let likes=new Set(), replies=[], mine='', revision=0, loaded=false, pending=false, version;
    function draw() {
      const on=likes.has(mine);
      like.setAttribute('aria-pressed',String(on));
      like.querySelector('span').textContent=(on?'已赞 ':'点赞 ')+likes.size;
      toggle.querySelector('span').textContent=(panel.hidden?'评论 ':'收起评论 ')+replies.length;
      if(panel.hidden)return;
      comments.replaceChildren();
      if(!replies.length)comments.textContent='还没有评论，来接第一句话吧！';
      replies.forEach(r=>{
        const row=document.createElement('div');
        row.className='wall-comment';
        row.innerHTML=author;
        identity(row,r);
        comments.append(row);
      });
    }
    async function sync(post,force=false){
      if(pending||(!force&&loaded&&version===post.updated))return;
      const token=++revision;
      try{
        mine ||= await idFor(p.id);
        const data=post.activity||force?await api('/'+p.id):{likes:[],comments:[]};
        if(disposed||token!==revision)return;
        likes=new Set(data.likes);replies=data.comments;loaded=true;version=post.updated;
        status.textContent='';draw();
      }catch(err){status.textContent=message(err)}
    }
    like.onclick=async()=>{
      if(pending)return;
      pending=like.disabled=true;revision++;
      status.textContent='';
      try{
        mine ||= await idFor(p.id);
        const res=await api('/'+p.id,{type:'like',on:!likes.has(mine),key});
        if(disposed)return;
        if(res.on){likes.add(res.voter);celebrate(like)}else likes.delete(res.voter);
        draw();
      }catch(err){status.textContent=message(err)}
      finally{pending=like.disabled=false}
    };
    toggle.onclick=()=>{
      panel.hidden=!panel.hidden;
      toggle.setAttribute('aria-expanded',String(!panel.hidden));
      if(!panel.hidden){
        if(!$('.wall-reply form'))composer($('.wall-reply'),p.id,r=>{
          revision++;replies.push(r);draw();
        });
        if(!loaded)sync(p,true);
      }
      draw();
    };
    return {el,sync};
  }
  function put(p,force=false){
    let entry=cards.get(p.id);
    if(!entry){
      entry=card(p);cards.set(p.id,entry);
      entry.el.dataset.id=p.id;
      list.insertBefore(entry.el,[...list.children].find(x=>Number(x.dataset.id)<p.id)||null);
    }
    entry.sync(p,force);
  }
  composer(find('.wall-editor'),0,p=>{
    seq++;refresh.disabled=more.disabled=false;put(p);state.replaceChildren();
  });
  function empty(){
    state.innerHTML=`<div class="wall-empty">${icon('flag')}<b>营地等你发出第一帖</b><span>在上方写下想说的话，邀请伙伴一起冒险。</span></div>`;
  }
  async function load(n=1,force=false){
    const token=++seq;
    refresh.disabled=more.disabled=true;
    if(!cards.size)state.textContent='正在读取营地动态…';
    try{
      const data=await api('?page='+n);
      if(disposed||token!==seq)return;
      if(n===1&&page===1){
        const current=new Set(data.posts.map(p=>p.id));
        for(const [id,c] of cards)if(!current.has(id)){c.el.remove();cards.delete(id)}
      }
      data.posts.forEach(p=>put(p,force&&p.activity>0));
      if(n>=page){page=n;more.hidden=!data.more}
      state.replaceChildren();
      if(!cards.size)empty();
    }catch(err){if(token===seq)state.textContent=message(err)}
    finally{if(token===seq)refresh.disabled=more.disabled=false}
  }
  refresh.onclick=()=>load(1,true);
  more.onclick=()=>load(page+1);
  load();
  const timer=setInterval(()=>{if(!document.hidden&&!refresh.disabled)load()},30000);
  return ()=>{disposed=true;clearInterval(timer)};
}
