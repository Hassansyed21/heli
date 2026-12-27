import http from 'node:http';
import { randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Bad, MAX_BODY, createApi } from './lib/api.js';
import { openStore } from './lib/store.js';

const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const PAGES = { '/': 'index.html', '/pharmacist': 'pharmacist.html' };
const TYPES = { svg: 'image/svg+xml', woff2: 'font/woff2', html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' };
const HEADERS = {
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'camera=(), geolocation=(), microphone=(self)',
};

async function body(req) {
  let size = 0; const parts = [];
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw new Bad(413, 'That is too long.'); parts.push(c); }
  try {
    const b = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}');
    if (b && typeof b === 'object' && !Array.isArray(b)) return b;
  } catch { /* falls through */ }
  throw new Bad(400, 'The request could not be read.');
}

export function createApp({ dataDir, pin, extractor, trustProxy = false }) {
  const handle = createApi({ store: openStore(dataDir), pin, extractor });
  return http.createServer(async (req, res) => {
    const send = (status, type, data) => { res.writeHead(status, { ...HEADERS, 'content-type': type, 'cache-control': 'no-store' }); res.end(data); };
    const json = (status, data) => send(status, 'application/json; charset=utf-8', JSON.stringify(data));
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path.startsWith('/api/')) {
        // Behind a host's proxy, the last forwarded address is the one the proxy itself saw.
        const ip = (trustProxy && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
        return json(200, await handle({ method: req.method, path, ip, pin: req.headers['x-pin'], readBody: () => body(req) }));
      }
      const file = PAGES[path] ?? (/^\/(fonts\/)?[a-z-]+\.(js|css|svg|woff2)$/.test(path) ? path.slice(1) : null);
      if (!file || req.method !== 'GET') throw new Bad(404, 'Not found.');
      const data = await readFile(PUBLIC + file).catch(() => { throw new Bad(404, 'Not found.'); });
      send(200, TYPES[file.split('.').pop()], data);
    } catch (e) {
      if (!(e instanceof Bad)) console.error(e);
      json(e.status ?? 500, { error: e instanceof Bad ? e.message : 'Something went wrong on our side. Please try again.' });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pin = process.env.PHARMACIST_PIN || String(randomInt(100000, 1000000));
  const port = Number(process.env.PORT) || 3000;
  createApp({ dataDir: process.env.DATA_DIR || './data', pin, trustProxy: process.env.TRUST_PROXY === '1' }).listen(port, () => {
    console.log(`Heli is on http://localhost:${port}  (pharmacist page: /pharmacist)`);
    if (!process.env.PHARMACIST_PIN) console.log(`Pharmacist PIN for this run: ${pin}`);
    console.log(process.env.LLM_API_KEY ? `Model: ${process.env.LLM_MODEL || 'sarvam-105b'}` : 'No LLM_API_KEY, so this is basic mode with word rules.');
  });
}
