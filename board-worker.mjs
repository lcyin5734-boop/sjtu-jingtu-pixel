const origin = 'https://lcyin5734-boop.github.io';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
};

export default {
  async fetch(request, env) {
    const reply = status => Response.json({ ok: status === 201 }, { status, headers });
    const path = new URL(request.url).pathname;
    if (path === '/feedback/ready' && request.method === 'GET') {
      return Response.json({ ready: Boolean(env.FEEDBACK) }, { headers });
    }
    if (path !== '/feedback') return reply(404);
    if (request.headers.get('Origin') !== origin) return reply(403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply(415);
    const length = Number(request.headers.get('Content-Length'));
    if (!length || length > 8192) return reply(413);
    const data = await request.json().catch(() => null);
    const message = typeof data?.message === 'string' ? data.message.trim() : '';
    if (!message || message.length > 1000) return reply(400);
    try {
      await env.FEEDBACK.put(new Date().toISOString() + '-' + crypto.randomUUID(), message);
      return reply(201);
    } catch {
      return reply(503);
    }
  }
};
