const origin = 'https://lcyin5734-boop.github.io';
const repo = 'https://api.github.com/repos/lcyin5734-boop/sjtu-jingtu-pixel/issues';
const label = 'jingtu-board';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
};
const reply = (data, status = 200) => Response.json(data, { status, headers });
const intro = '营地留言\n\n    ';
const thread = '营地互动\n\n    ';
const clean = p => ({nickname:p.nickname.trim(), avatar:p.avatar, message:p.message.trim()});
function valid(p) {
  return typeof p?.nickname === 'string' && p.nickname.trim() && p.nickname.length <= 48 &&
    typeof p.message === 'string' && p.message.trim() && p.message.length <= 500 &&
    typeof p.avatar === 'string' && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]{10,20000}$/.test(p.avatar);
}
function parse(item, prefix) {
  if (!item.body?.startsWith(prefix)) return null;
  try { return JSON.parse(item.body.slice(prefix.length)); } catch { return null; }
}
function decode(issue) {
  const p = parse(issue,intro);
  if (issue.pull_request || issue.state !== 'open' || !issue.labels?.some(l=>l.name===label) || !valid(p)) return [];
  return [{...clean(p),id:issue.number,time:issue.created_at,activity:issue.comments||0,updated:issue.updated_at}];
}
async function fingerprint(id, key) {
  const bytes = new TextEncoder().encode(id + ':' + key);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.match(/^\/posts(?:\/([1-9]\d{0,8}))?$/);
    if (!path) return reply({},404);
    if (req.method === 'OPTIONS') return new Response(null,{headers});
    if (!env.GITHUB_TOKEN) return reply({},503);
    const auth = { Authorization:'Bearer '+env.GITHUB_TOKEN, 'User-Agent':'jingtu-board',
      Accept:'application/vnd.github+json','Content-Type':'application/json' };
    const id = path[1];
    const cache = caches.default;
    const get = async path => {
      const res = await fetch(repo+path,{headers:auth});
      if (!res.ok) throw Error();
      return {rows:await res.json(),more:!!res.headers.get('link')?.includes('rel="next"')};
    };
    const first=url.origin+'/posts?page=1';
    const key=url.origin+url.pathname;
    try {
      if (req.method === 'GET') {
        const page = Number(url.searchParams.get('page')||1);
        if (!Number.isSafeInteger(page)||page<1) return reply({},400);
        const readKey=id?key:key+'?page='+page;
        const cached=await cache.match(readKey);
        if(cached) return reply(await cached.json());
        let data;
        if(!id){
          const {rows,more}=await get('?state=open&labels='+label+'&sort=created&direction=desc&per_page=20&page='+page);
          data={posts:rows.flatMap(decode),more};
        } else {
          const issue=(await get('/'+id)).rows;
          if(!decode(issue).length)return reply({},404);
          const likes=new Set(), comments=[];
          for(let n=1;issue.comments;n++){
            const {rows,more}=await get('/'+id+'/comments?per_page=100&page='+n);
            for(const row of rows){
              if(row.user?.id!==issue.user.id)continue;
              const p=parse(row,thread);
              if(p?.type==='comment' && valid(p)) comments.push({...clean(p),id:row.id,time:row.created_at});
              if(p?.type==='like' && /^[a-f0-9]{64}$/.test(p.voter)){
                if(p.on===true)likes.add(p.voter);
                if(p.on===false)likes.delete(p.voter);
              }
            }
            if(!more)break;
          }
          data={likes:[...likes],comments};
        }
        ctx.waitUntil(cache.put(readKey,Response.json(data,{headers:{'Cache-Control':'public, max-age=8'}})));
        return reply(data);
      }
      if(req.method!=='POST')return reply({},405);
      if(req.headers.get('Origin')!==origin||req.headers.get('Content-Type')!=='application/json')return reply({},403);
      if(Number(req.headers.get('Content-Length')||Infinity)>30000)return reply({},413);
      const p=await req.json().catch(()=>null);
      const type=id?p?.type:'post';
      if(!['post','comment','like'].includes(type)||(id&&type==='post'))return reply({},400);
      if(type==='like'){
        if(typeof p.on!=='boolean'||typeof p.key!=='string'||!/^[-a-f0-9]{36}$/.test(p.key))return reply({},400);
      } else if(!valid(p))return reply({},400);
      const limit=url.origin+'/cooldown/'+type+'/'+encodeURIComponent(req.headers.get('CF-Connecting-IP')||'unknown');
      if(await cache.match(limit))return reply({},429);
      await cache.put(limit,new Response('1',{headers:{'Cache-Control':'public, max-age='+({post:20,comment:5,like:2})[type]}}));
      if(id&&!decode((await get('/'+id)).rows).length)return reply({},404);
      const record=type==='like'?{type,on:p.on,voter:await fingerprint(id,p.key)}:{...clean(p),type};
      const body=(id?thread:intro)+JSON.stringify(record);
      const payload=id?{body}:{body,title:'营地留言 · '+new Date().toISOString(),labels:[label]};
      const res=await fetch(repo+(id?'/'+id+'/comments':''),{method:'POST',headers:auth,body:JSON.stringify(payload)});
      if(!res.ok)return reply({},502);
      const item=await res.json();
      await Promise.all([cache.delete(first),cache.delete(key)]);
      if(id)return reply({...record,id:item.id,time:item.created_at},201);
      const post=decode(item)[0];
      return post?reply(post,201):reply({},502);
    } catch { return reply({},502); }
  }
};
