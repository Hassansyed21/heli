const $ = id => document.getElementById(id);
const SECTION = { A: 'A. Patient', B: 'B. Suspected reaction', C: 'C. Medicines' };
const LANG = { en: 'English', hi: 'Hindi', kn: 'Kannada' };
const WARN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.8 20h18.4zM12 10v4.5M12 17.4v.1"/></svg>';
let pin = '', meta = null, current = null;

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
  return n;
}
const tag = (text, kind = '') => el('span', { className: `tag ${kind}`, textContent: text });
async function call(path = '', data) {
  const res = await fetch('/api/desk' + path, { method: data ? 'POST' : 'GET', headers: { 'x-pin': pin, 'content-type': 'application/json' }, body: data && JSON.stringify(data) });
  const out = await res.json();
  if (!res.ok) throw new Error(out.error);
  return out;
}

async function list() {
  meta = await call();
  const left = meta.reports.filter(r => r.status !== 'checked').length;
  $('todo').textContent = left ? `${left} to check` : 'All checked';
  $('list').replaceChildren(...(meta.reports.length ? meta.reports.map(r => {
    const b = el('button', { type: 'button', onclick: () => open(r.id) },
      el('strong', { textContent: r.medicine ?? 'Medicine not known' }), el('span', { textContent: r.reaction ?? 'Reaction not known' }),
      el('small', { textContent: `${LANG[r.lang]}, ${new Date(r.sent).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` }),
      r.status === 'checked' ? tag('Checked', 'good') : r.urgent.length ? tag('Danger signs', 'bad') : r.missing ? tag(`${r.missing} still missing`) : tag('Ready to check', 'good'));
    b.setAttribute('aria-current', r.id === current?.id);
    return b;
  }) : [el('p', { className: 'hint', textContent: 'No reports yet. They appear here when a patient sends one.' })]));
}

/** The patient's first words, with every phrase that filled a field highlighted and tied to that field. */
function marked(text, fields) {
  const spans = Object.entries(fields).map(([k, f]) => [text.indexOf(f.quote), f.quote.length, k]).filter(([i, n]) => i >= 0 && n).sort((a, b) => a[0] - b[0]);
  const out = []; let at = 0, last = null;
  for (const [i, n, k] of spans) {
    if (i < at) { last?.keys.push(k); continue; }
    const m = last = el('mark', { textContent: text.slice(i, i + n), keys: [k], onclick: () => document.querySelector(`#sheet [name=${k}]`).focus() });
    out.push(text.slice(at, i), m); at = i + n;
  }
  return [...out, text.slice(at)];
}
/** Pointing at a line lights up the words it came from. */
const light = key => document.querySelectorAll('.words mark').forEach(m => m.classList.toggle('hit', m.keys.includes(key)));

function control(f, value) {
  if (f.type !== 'choice') return el('input', { name: f.key, value, type: f.type === 'date' ? 'date' : 'text', inputMode: f.type === 'number' ? 'decimal' : 'text' });
  const s = el('select', { name: f.key }, el('option', { value: '', textContent: '' }), ...f.options.map(o => el('option', { value: o.value, textContent: o.label })));
  s.value = value; return s;
}

async function open(id) {
  current = await call('/' + id); draw(); await list();
  if (innerWidth <= 860) $('sheet').scrollIntoView(); // on a phone the report opens under the list
}


function draw(message = '') {
  const r = current, closed = r.status === 'checked';
  const rows = sec => meta.fields.filter(f => f.section === sec).map(f => {
    const v = r.fields[f.key], input = control(f, v?.value ?? '');
    input.disabled = closed; input.setAttribute('aria-label', f.label);
    const from = v?.by === 'pharmacist' ? 'Entered by pharmacist' : v?.quote && (v.by === 'draft' || v.quote !== v.value) ? `“${v.quote}”` : v ? 'Patient’s own answer' : r.unknown.includes(f.key) ? 'Patient didn’t know' : '';
    const tr = el('tr', { className: f.required && !v ? 'need' : '', onmouseenter: () => light(f.key), onmouseleave: () => light() }, el('th', { scope: 'row', textContent: f.label + (f.required ? ' *' : '') }), el('td', {}, input, el('p', { className: 'quote', textContent: from })));
    tr.addEventListener('focusin', () => light(f.key)); tr.addEventListener('focusout', () => light());
    return tr;
  });
  const nar = meta.naranjo.map((n, i) => el('fieldset', {}, el('legend', { textContent: `${i + 1}. ${n.q}` }),
    el('div', { className: 'ans' }, ...['yes', 'no', 'unknown'].map(a => el('label', {}, el('input', { type: 'radio', name: 'n' + i, value: a, disabled: closed, checked: (r.review?.naranjo?.[i] ?? 'unknown') === a, onchange: score }), a === 'unknown' ? ' Not known' : a === 'yes' ? ' Yes' : ' No')))));
  const who = el('select', { id: 'who', disabled: closed }, el('option', { value: '', textContent: '' }), ...meta.who.map(w => el('option', { value: w, textContent: w })));
  who.value = r.review?.causality ?? '';
  const err = el('p', { className: 'err', id: 'saveerr', textContent: message }); err.setAttribute('role', 'alert');
  const act = (text, done, main) => el('button', { type: 'button', textContent: text, className: main ? 'main' : '', onclick: () => save(done) });
  const got = meta.fields.filter(f => r.fields[f.key]).length;
  $('sheet').replaceChildren(...[
    el('p', { className: 'only-print', textContent: 'Working draft made with Heli. This is not the official form. Copy it into the PvPI suspected ADR reporting form and add the reporter’s details and signature there.' }),
    el('header', { className: 'top' },
      el('div', {}, el('h2', {}, r.fields.medicine?.value ?? 'Medicine not known', el('span', { textContent: r.fields.reaction?.value ?? 'Reaction not known' })),
        el('p', { className: 'meta', textContent: `${r.ref}, told to Heli in ${LANG[r.lang]}. ${closed ? `Checked by ${r.review.name}.` : ''}` })),
      el('div', { className: 'progress no-print' }, el('div', { className: 'strip', ariaHidden: 'true' }, ...meta.fields.map(f => el('i', { className: r.fields[f.key] ? 'filled' : '' }))), el('p', { textContent: `${got} of ${meta.fields.length} lines filled` }))),
    el('div', { className: 'split' },
      el('div', { className: 'source' },
        r.urgent.length ? el('div', { className: 'urgent' }, el('i', { innerHTML: WARN }), el('div', {}, el('strong', { textContent: 'Danger signs' }), el('p', { textContent: r.urgent.join(', ') + '. The patient was told to call 108 or go to a hospital.' }))) : null,
        r.mode === 'fallback' ? el('p', { className: 'aside', textContent: 'The AI model was not available for this report, so only simple word rules were used.' }) : null,
        el('h3', { textContent: 'What the patient said' }), el('div', { className: 'words', lang: r.lang }, ...marked(r.said[0].text, r.fields)),
        closed ? null : el('p', { className: 'hint no-print', textContent: 'Point at a line to see the words it came from.' }),
        r.rejected.length ? el('div', { className: 'aside no-print' }, el('strong', { textContent: 'Left out of the draft' }), el('ul', {}, ...r.rejected.map(x => el('li', { textContent: `${meta.fields.find(f => f.key === x.key).label}: ${x.value} (${x.why})` })))) : null),
      el('div', {}, ...Object.entries(SECTION).flatMap(([k, name]) => [el('h3', { textContent: name }), el('table', {}, el('tbody', {}, ...rows(k)))]))),
    el('h3', { textContent: 'Naranjo score' }), el('p', { id: 'score', className: 'score' }), el('div', { className: 'no-print' }, ...nar),
    el('h3', { textContent: 'Your check' }),
    el('div', { className: 'row' }, el('label', {}, 'Causality (WHO-UMC), your judgement', who), el('label', {}, 'Your name', el('input', { id: 'name', value: r.review?.name ?? sessionName, disabled: closed }))),
    el('label', { className: 'notes' }, 'Notes', el('textarea', { id: 'notes', value: r.review?.notes ?? '', disabled: closed })), err,
    el('div', { className: 'acts' }, closed ? null : act('Save', false), closed ? null : act('Mark as checked', true, true),
      el('button', { type: 'button', textContent: 'Print draft', onclick: () => print() })),
    el('p', { className: 'hint no-print', textContent: 'Heli never files a report. To file it, use the PvPI form or call the PvPI helpline on 1800-180-3024.' })].filter(Boolean));
  score();
}

const answers = () => meta.naranjo.map((_, i) => document.querySelector(`input[name=n${i}]:checked`)?.value ?? 'unknown');
function score() {
  const a = answers(), n = meta.naranjo.reduce((s, x, i) => s + x.p[a[i] === 'yes' ? 0 : a[i] === 'no' ? 1 : 2], 0);
  $('score').textContent = a.every(x => x === 'unknown') ? 'Answer the questions to get a score.' : `${n}: ${n >= 9 ? 'definite' : n >= 5 ? 'probable' : n >= 1 ? 'possible' : 'doubtful'}`;
}

let sessionName = '';
async function save(done) {
  sessionName = $('name').value;
  const fields = Object.fromEntries(meta.fields.map(f => [f.key, document.querySelector(`#sheet [name=${f.key}]`).value]));
  try {
    current = await call('/' + current.id, { name: sessionName, fields, notes: $('notes').value, causality: $('who').value, naranjo: answers(), done });
    draw(done ? '' : 'Saved.'); $('saveerr').classList.toggle('ok', !done); await list();
    if (done) scrollTo(0, 0);
  } catch (e) { $('saveerr').classList.remove('ok'); $('saveerr').textContent = e.message; }
}

$('pin').onsubmit = async e => {
  e.preventDefault(); pin = $('code').value;
  try { await list(); $('pin').hidden = true; $('desk').hidden = false; $('refresh').hidden = false; if (meta.reports[0] && innerWidth > 1000) await open(meta.reports[0].id); } catch (x) { $('pinerr').textContent = x.message; }
};
$('refresh').onclick = () => list();

fetch('/api/info').then(r => r.json()).then(info => {
  if (!info.demo) return;
  $('code').value = info.pin;
  $('demo').textContent = `Demo with made-up patients. The PIN is ${info.pin}. You see three examples and the reports sent from this browser, and nobody else sees yours. All of it is deleted after a day.`;
  $('demo').hidden = false;
}).catch(() => {});
