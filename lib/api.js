// All the rules of the app. server.js (Node) and worker.js (Cloudflare) only pass requests in and answers out.
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { FIELDS, FIELD, LANGS, clean, nextQuestion, missingRequired, publicQuestion } from './form.js';
import { extract } from './extract.js';
import { urgentSigns } from './flags.js';
import { NARANJO, scoreNaranjo } from './naranjo.js';

const WHO = ['Certain', 'Probable', 'Possible', 'Unlikely', 'Unclassified', 'Unclassifiable'];
export const MAX_BODY = 20000;

export class Bad extends Error { constructor(status, message) { super(message); this.status = status; } }
const hash = s => createHash('sha256').update(String(s)).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const now = () => new Date().toISOString();
// Dates are the patient's own, so "today" is India's today.
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

function limiter(max, ms) {
  const seen = new Map();
  return (key, count = true) => {
    const t = Date.now(), hits = (seen.get(key) || []).filter(x => t - x < ms);
    if (hits.length >= max) throw new Bad(429, 'Too many tries. Please wait a minute.');
    if (!count) return;
    hits.push(t); seen.set(key, hits);
    if (seen.size > 5000) for (const [k, v] of seen) if (t - v.at(-1) >= ms) seen.delete(k);
  };
}

/** store needs get, put and list. info is shown to every visitor, so it must hold nothing secret. */
export function createApi({ store, pin, extractor = extract, info = {} }) {
  const starts = limiter(20, 60e3), answers = limiter(200, 60e3), pinTries = limiter(10, 60e3);

  const said = (f, v, lang) => !v ? null : f.type === 'choice' ? f.options.find(o => o.value === v.value).say?.[lang] ?? f.options.find(o => o.value === v.value).label : f.type === 'text' ? v.quote || v.value : v.value;

  // What the patient sees. Never the draft of anyone else, and never the pharmacist's notes.
  const forPatient = r => {
    const key = r.status === 'open' ? nextQuestion(r) : null;
    return {
      id: r.id, ref: r.ref, status: r.status, urgent: r.urgent, mode: r.mode, question: publicQuestion(key, r.lang),
      steps: FIELDS.map(f => ({ key: f.key, state: r.fields[f.key] ? 'filled' : r.unknown.includes(f.key) ? 'skipped' : 'open' })),
      missing: missingRequired(r).filter(k => !r.unknown.includes(k)),
      // Read back in the patient's own words, so they can put a mistake right before it goes anywhere.
      heard: { text: r.said[0].text, quotes: Object.values(r.fields).filter(f => f.by === 'draft').map(f => f.quote) },
      answers: FIELDS.filter(f => r.fields[f.key] || r.unknown.includes(f.key)).map(f => ({ question: publicQuestion(f.key, r.lang), answer: said(f, r.fields[f.key], r.lang) })),
    };
  };

  const merge = (r, found) => {
    for (const [k, v] of Object.entries(found.fields)) if (!r.fields[k]) r.fields[k] = v;
    r.rejected.push(...found.rejected);
    r.mode = found.mode;
  };

  const own = (id, token) => {
    const r = store.get(id);
    if (!r || typeof token !== 'string' || !same(token, r.token)) throw new Bad(404, 'Report not found.');
    if (r.status !== 'open') throw new Bad(409, 'This report has already gone to the pharmacist.');
    return r;
  };

  const text = v => {
    const s = typeof v === 'string' ? v.trim() : '';
    if (!s) throw new Bad(400, 'Please say or type something first.');
    if (s.length > 3000) throw new Bad(413, 'That is too long. Please keep it under 3000 letters.');
    return s;
  };

  const patient = {
    async start(b) {
      const lang = LANGS.includes(b.lang) ? b.lang : 'en', said = text(b.text);
      if (b.consent !== true) throw new Bad(400, 'Please agree to share this with the pharmacist first.');
      const r = {
        id: randomBytes(9).toString('base64url'), token: randomBytes(18).toString('base64url'),
        ref: 'H-' + randomBytes(3).toString('hex').toUpperCase(), lang, created: now(), status: 'open',
        said: [{ text: said }], fields: {}, unknown: [], rejected: [], urgent: urgentSigns(said), log: [], review: null, mode: 'basic',
      };
      merge(r, await extractor(said, { today: todayIST() }));
      store.put(r);
      return { ...forPatient(r), token: r.token };
    },
    async answer(id, b) {
      const r = own(id, b.token), f = FIELD[b.key];
      if (!f) throw new Bad(400, 'Unknown question.');
      if (b.skip === true) { if (!r.unknown.includes(b.key) && !r.fields[b.key]) r.unknown.push(b.key); }
      else {
        const said = text(b.value);
        r.said.push({ key: b.key, text: said });
        r.urgent = [...new Set([...r.urgent, ...urgentSigns(said)])];
        let v = clean(b.key, said, todayIST()), quote = said;
        if (f.type === 'text' && f.key !== 'initials') {
          // "It was Dolo, my fever tablet" should become the medicine's name, with the words kept beside it.
          const found = await extractor(said, { today: todayIST(), asked: b.key });
          own(id, b.token); // the report may have been sent while the model was working
          if (found.fields[b.key]) ({ value: v, quote } = found.fields[b.key]);
          else delete found.fields[b.key];
          merge(r, { ...found, fields: Object.fromEntries(Object.entries(found.fields).filter(([k]) => k !== b.key)) });
        }
        if (v === null) throw new Bad(422, 'That answer does not fit this question.');
        r.fields[b.key] = { value: v, quote, by: 'patient' };
        r.unknown = r.unknown.filter(k => k !== b.key);
      }
      store.put(r);
      return forPatient(r);
    },
    async send(id, b) {
      const r = own(id, b.token);
      const left = missingRequired(r).filter(k => !r.unknown.includes(k));
      if (left.length) throw new Bad(409, 'A few questions are still open.');
      r.status = 'waiting'; r.sent = now();
      store.put(r);
      return forPatient(r);
    },
  };

  const forPharmacist = ({ token, ...r }) => ({ ...r, missing: missingRequired(r), naranjo: scoreNaranjo(r.review?.naranjo) });

  const pharmacist = {
    list: () => store.list().filter(r => r.status !== 'open').map(r => ({
      id: r.id, ref: r.ref, sent: r.sent, status: r.status, urgent: r.urgent, lang: r.lang,
      medicine: r.fields.medicine?.value ?? null, reaction: r.fields.reaction?.value ?? null, missing: missingRequired(r).length,
    })),
    get: id => {
      const r = store.get(id);
      if (!r || r.status === 'open') throw new Bad(404, 'Report not found.');
      return r;
    },
    save(id, b) {
      // Work on a copy, so a refused save leaves the report as it was.
      const r = structuredClone(pharmacist.get(id)), name = typeof b.name === 'string' ? b.name.trim().slice(0, 80) : '';
      if (!name) throw new Bad(400, 'Enter your name, so the report shows who checked it.');
      if (r.status === 'checked') throw new Bad(409, 'This report is already checked and closed.');
      const changes = [];
      for (const [k, raw] of Object.entries(b.fields ?? {})) {
        if (!FIELD[k]) continue;
        const old = r.fields[k]?.value ?? '';
        if (String(raw ?? '').trim() === old) continue;
        if (!String(raw ?? '').trim()) { changes.push([k, null, old]); continue; }
        const v = clean(k, raw, todayIST());
        if (v === null) throw new Bad(422, `${FIELD[k].label}: that value can't be right.`);
        changes.push([k, v, old]);
      }
      for (const [k, v, old] of changes) {
        r.log.push({ at: now(), name, key: k, from: old, to: v ?? '' });
        if (v === null) delete r.fields[k]; else r.fields[k] = { value: v, quote: r.fields[k]?.quote ?? '', by: 'pharmacist' };
      }
      r.review = {
        name, notes: String(b.notes ?? '').slice(0, 2000), causality: WHO.includes(b.causality) ? b.causality : '',
        naranjo: Array.isArray(b.naranjo) ? b.naranjo.slice(0, 10).map(a => (a === 'yes' || a === 'no' ? a : 'unknown')) : [],
      };
      if (b.done === true) {
        if (missingRequired(r).length) throw new Bad(409, 'Fill the required fields before you close this report.');
        if (!r.review.causality) throw new Bad(409, 'Choose a causality category before you close this report.');
        r.status = 'checked'; r.checked = now();
      }
      store.put(r);
      return forPharmacist(r);
    },
  };

  /** Takes a plain request and returns the answer, or throws Bad. readBody is called only when a body is needed. */
  return async function handle({ method, path, ip, pin: given = '', readBody }) {
    const seg = path.split('/').slice(2);
    if (seg[0] === 'info' && method === 'GET') return info;
    if (seg[0] === 'desk') {
      pinTries(ip, false); // a locked address can't get in even with the right PIN, or guessing would still pay off
      if (!same(given, pin)) { pinTries(ip); throw new Bad(401, 'Wrong PIN.'); }
      if (method === 'GET' && seg.length === 1) return { reports: pharmacist.list(), fields: FIELDS.map(({ ask, ...f }) => f), naranjo: NARANJO, who: WHO };
      if (method === 'GET' && seg.length === 2) return forPharmacist(pharmacist.get(seg[1]));
      if (method === 'POST' && seg.length === 2) return pharmacist.save(seg[1], await readBody());
    }
    if (seg[0] === 'reports' && method === 'POST') {
      (seg.length === 1 ? starts : answers)(ip);
      const b = await readBody();
      if (seg.length === 1) return patient.start(b);
      if (seg.length === 3 && (seg[2] === 'answer' || seg[2] === 'send')) return patient[seg[2]](seg[1], b);
    }
    throw new Bad(404, 'Not found.');
  };
}
