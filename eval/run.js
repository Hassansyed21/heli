// Measures the reader on 24 made-up statements, 8 in each language. These are not real patients.
// "Wrong" matters most: a gap is asked for, but a wrong value has to be caught by the pharmacist.
import { readFileSync } from 'node:fs';
import { config, extract } from '../lib/extract.js';
import { FIELD } from '../lib/form.js';

const TODAY = '2026-12-28';
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const shift = n => new Date(Date.parse(TODAY) + n * 864e5).toISOString().slice(0, 10);
const total = {};
let extra = 0;

for (const c of cases) {
  const got = await extract(c.text, { today: TODAY, cfg: config() });
  const t = (total[c.lang] ??= { right: 0, gap: 0, wrong: 0, modes: new Set() });
  t.modes.add(got.mode);
  for (const [k, want] of Object.entries(c.want)) {
    const v = got.fields[k]?.value;
    const ok = v && (FIELD[k].type === 'date' ? v === shift(want) : FIELD[k].type === 'text' ? new RegExp(want, 'i').test(v) : v === want);
    t[ok ? 'right' : v ? 'wrong' : 'gap']++;
    if (!ok) console.log(`${v ? 'WRONG' : 'gap  '} ${c.lang} ${k}: wanted ${FIELD[k].type === 'date' ? shift(want) : want}, got ${v ?? 'nothing'}`);
  }
  for (const k of Object.keys(got.fields)) if (!(k in c.want)) { extra++; console.log(`extra ${c.lang} ${k}: ${got.fields[k].value}  <- "${got.fields[k].quote}"`); }
}
console.table(Object.fromEntries(Object.entries(total).map(([l, t]) => [l, { ...t, modes: [...t.modes].join('+') }])));
console.log(`Fields filled that the case did not list (read these by eye): ${extra}`);
