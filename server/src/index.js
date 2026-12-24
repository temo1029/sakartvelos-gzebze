// Rooms for "საქართველოს გზებზე". A room only introduces players to each other; races then run
// directly between them. It passes game messages on only for pairs that can't reach each other.
import { DurableObject } from 'cloudflare:workers';

const MAX = 4, CODE = /^[A-HJ-NP-Z2-9]{5}$/, ID = /^[a-z0-9]{10}$/, KEY = /^[a-z0-9]{16}$/;
const ORIGINS = /^(game:\/\/app|https:\/\/game\.invalid|https:\/\/gzebze-rooms\.temokotorashvili\.workers\.dev|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), code = url.pathname.slice(1);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('ok');
    if (!ORIGINS.test(req.headers.get('Origin') || '') || !CODE.test(code)) return new Response('no', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.load = new Map();
    // Keep-alives are answered without waking the room, so an idle room uses no compute time.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  members(except) {
    return this.ctx.getWebSockets().filter((w) => w !== except && w.readyState === 1)
      .map((w) => ({ w, a: w.deserializeAttachment() })).filter((m) => m.a);
  }

  async fetch(req) {
    const q = new URL(req.url).searchParams, id = q.get('id') || '', key = q.get('key') || '', make = q.get('new') === '1', back = q.get('back') === '1';
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    const out = new Response(null, { status: 101, webSocket: client });
    const no = (why) => { server.send(JSON.stringify({ k: 'no', why })); server.close(4000, why); return out; };
    if (!ID.test(id) || !KEY.test(key)) return no('bad');
    let all = this.members(server);
    const same = all.find((m) => m.a.id === id);
    if (same) {
      if (same.a.key !== key) return no('bad');
      same.w.serializeAttachment(null);
      same.w.close(4001, 'replaced');
      all = all.filter((m) => m !== same);
    }
    if (make && all.length) return no('taken');
    if (!make && !back && !all.length) return no('none');
    if (all.length >= MAX) return no('full');
    // The longest-standing player is the host; a returning player keeps their place.
    const now = Date.now(), j = back ? Math.min(now, Number(q.get('j')) || now) : now;
    server.serializeAttachment({ id, key, j });
    server.send(JSON.stringify({ k: 'hi', j, peers: all.map((m) => ({ id: m.a.id, j: m.a.j })) }));
    this.say(all, { k: 'join', id, j });
    return out;
  }

  say(list, msg) {
    const s = JSON.stringify(msg);
    for (const m of list) { try { m.w.send(s); } catch { /* closing */ } }
  }

  webSocketMessage(ws, raw) {
    const me = ws.deserializeAttachment();
    if (!me || typeof raw !== 'string' || raw.length > 16000) return ws.close(4002, 'bad');
    // No player needs more than about 20 messages a second, even without a direct link.
    const sec = Math.floor(Date.now() / 1000), l = this.load.get(me.id);
    if (l && l.sec === sec) { if (++l.n > 60) return ws.close(4003, 'too many'); } else this.load.set(me.id, { sec, n: 1 });
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || !Array.isArray(m.to) || (m.k !== 'sig' && m.k !== 'via')) return;
    this.say(this.members(ws).filter((p) => m.to.includes(p.a.id)), { k: m.k, id: me.id, d: m.d });
  }

  gone(ws) {
    const me = ws.deserializeAttachment();
    if (!me) return;
    ws.serializeAttachment(null);
    this.load.delete(me.id);
    this.say(this.members(ws), { k: 'left', id: me.id });
  }

  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
}
