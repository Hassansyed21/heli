// Heli on Cloudflare, for the public demo. Two differences from server.js:
// every visitor gets a desk of their own, and everything in it is deleted a day later.
import { DurableObject } from 'cloudflare:workers';
import { Bad, MAX_BODY, createApi } from './lib/api.js';
import { extract } from './lib/extract.js';
import { EXAMPLES } from './lib/examples.js';

const DAY = 24 * 3600e3;
const DEMO_PIN = '2468'; // shown on the page. It opens only the visitor's own desk, so it protects nothing.
const HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (status, data, extra) => Response.json(data, { status, headers: { ...HEADERS, ...extra } });

async function body(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Bad(413, 'That is too long.');
  try {
    const b = JSON.parse(text || '{}');
    if (b && typeof b === 'object' && !Array.isArray(b)) return b;
  } catch { /* falls through */ }
  throw new Bad(400, 'The request could not be read.');
}

/** One visitor's reports. */
export class Desk extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const kv = ctx.storage.kv, read = () => [...kv.list({ prefix: 'r:' })].map(([, r]) => r);
    this.store = {
      get: id => kv.get('r:' + id) ?? null,
      put: r => { if (!kv.get('r:' + r.id) && read().length >= 40) throw new Bad(429, 'This demo desk is full. Please come back tomorrow.'); kv.put('r:' + r.id, r); },
      list: () => read().sort((a, b) => b.created.localeCompare(a.created)),
    };
    this.api = createApi({
      store: this.store, pin: DEMO_PIN,
      extractor: (text, { today }) => extract(text, { today, cfg: { ask: messages => this.ask(messages) } }),
    });
  }

  async ask(messages) {
    if (!this.env.AI) throw new Error('no model here');
    if (!await this.env.BUDGET.get(this.env.BUDGET.idFromName('all')).take(this.ip, Number(this.env.AI_CALLS_PER_DAY) || 0)) throw new Error('daily limit reached');
    const out = await this.env.AI.run(this.env.AI_MODEL, { messages, temperature: 0, max_completion_tokens: 1500, chat_template_kwargs: { enable_thinking: false } });
    return out.choices?.[0]?.message?.content ?? out.response ?? '';
  }

  async fetch(request) {
    try {
      this.ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
      if (!this.ctx.storage.kv.get('seeded')) {
        this.ctx.storage.kv.put('seeded', true);
        await this.ctx.storage.setAlarm(Date.now() + DAY);
        for (const r of EXAMPLES()) this.store.put(r);
      }
      return json(200, await this.api({
        method: request.method, path: new URL(request.url).pathname, ip: this.ip,
        pin: request.headers.get('x-pin') ?? '', readBody: () => body(request),
      }));
    } catch (e) {
      if (!(e instanceof Bad)) console.error(e.message);
      return json(e instanceof Bad ? e.status : 500, { error: e instanceof Bad ? e.message : 'Something went wrong on our side. Please try again.' });
    }
  }

  async alarm() { await this.ctx.storage.deleteAll(); }
}

/** Counts AI calls for the whole demo, so it can't use up the account's free allowance. */
export class Budget extends DurableObject {
  take(ip, max) {
    const kv = this.ctx.storage.kv, day = new Date().toISOString().slice(0, 10);
    let c = kv.get('count');
    if (c?.day !== day) c = { day, all: 0, by: {} };
    if (c.all >= max || (c.by[ip] ?? 0) >= Math.ceil(max / 4)) return false;
    c.all++; c.by[ip] = (c.by[ip] ?? 0) + 1;
    kv.put('count', c);
    return true;
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (pathname === '/api/info') return json(200, { demo: true, pin: DEMO_PIN });
    const known = /(?:^|;\s*)desk=([0-9a-f]{32})(?:;|$)/.exec(request.headers.get('cookie') ?? '')?.[1];
    const id = known ?? crypto.randomUUID().replaceAll('-', '');
    const res = await env.DESK.get(env.DESK.idFromName(id)).fetch(request);
    if (known) return res;
    const first = new Response(res.body, res);
    first.headers.set('set-cookie', `desk=${id}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`);
    return first;
  },
};
