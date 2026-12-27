// Basic mode: used when there is no model key, or when the model call fails.
// It only knows common words, so it fills less and leaves more to the questions. That is the safe way to be wrong.

const day = (today, back) => {
  const d = new Date(today + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
};

// Common medicines, with the spellings people use in each script.
const MEDICINES = [
  ['Paracetamol', /paracetamol|\bdolo\b|crocin|calpol|पैरासिटामोल|पेरासिटामोल|डोलो|क्रोसिन|ಪ್ಯಾರಸಿಟಮಾಲ್|ಪ್ಯಾರಾಸಿಟಮಾಲ್|ಡೋಲೋ|ಕ್ರೋಸಿನ್/i],
  ['Amoxicillin + clavulanic acid', /augmentin|clavam|ऑगमेंटिन|ಆಗ್ಮೆಂಟಿನ್/i],
  ['Amoxicillin', /amoxicillin|amoxycillin|mox\b|एमोक्सिसिलिन|अमोक्सिसिलिन|ಅಮಾಕ್ಸಿಸಿಲಿನ್|ಅಮೋಕ್ಸಿಸಿಲಿನ್/i],
  ['Azithromycin', /azithromycin|azithral|एज़िथ्रोमाइसिन|एजिथ्रोमाइसिन|ಅಜಿಥ್ರೋಮೈಸಿನ್/i],
  ['Ibuprofen', /ibuprofen|brufen|combiflam|आइबुप्रोफेन|इबुप्रोफेन|ब्रूफेन|कॉम्बिफ्लेम|ಐಬುಪ್ರೊಫೆನ್|ಬ್ರೂಫೆನ್|ಕಾಂಬಿಫ್ಲಾಮ್/i],
  ['Diclofenac', /diclofenac|voveran|डाइक्लोफेनाक|डिक्लोफेनाक|ಡೈಕ್ಲೋಫೆನಾಕ್/i],
  ['Metformin', /metformin|glycomet|मेटफॉर्मिन|मेटफोर्मिन|ಮೆಟ್‌ಫಾರ್ಮಿನ್|ಮೆಟ್ಫಾರ್ಮಿನ್/i],
  ['Amlodipine', /amlodipine|amlong|एम्लोडिपिन|एमलोडिपिन|ಆಮ್ಲೋಡಿಪಿನ್|ಅಮ್ಲೋಡಿಪಿನ್/i],
  ['Atorvastatin', /atorvastatin|atorva|एटोरवास्टेटिन|ಅಟೋರ್ವಾಸ್ಟಾಟಿನ್/i],
  ['Ciprofloxacin', /ciprofloxacin|ciplox|सिप्रोफ्लोक्सासिन|ಸಿಪ್ರೊಫ್ಲೋಕ್ಸಾಸಿನ್/i],
  ['Cotrimoxazole', /cotrimoxazole|co-trimoxazole|septran|bactrim|सेप्ट्रान|ಸೆಪ್ಟ್ರಾನ್/i],
  ['Phenytoin', /phenytoin|eptoin|फेनिटोइन|एप्टोइन|ಫೆನಿಟೋಯಿನ್|ಎಪ್ಟೋಯಿನ್/i],
  ['Carbamazepine', /carbamazepine|tegret[oa]l|कार्बामाज़ेपिन|कार्बामाजेपिन|ಕಾರ್ಬಮಜೆಪಿನ್/i],
  ['Enalapril', /enalapril|एनालाप्रिल|ಎನಾಲಾಪ್ರಿಲ್/i],
  ['Aspirin', /aspirin|ecosprin|एस्पिरिन|इकोस्प्रिन|ಆಸ್ಪಿರಿನ್|ಇಕೋಸ್ಪ್ರಿನ್/i],
];

const REACTIONS = [
  ['rash', /rash(es)?|red (spots|patches)|दाने|चकत्ते|ರ‍್ಯಾಶ್|ದದ್ದು|ಗಂಧೆ/i],
  ['itching', /itch(ing|y)?|खुजली|ತುರಿಕೆ/i],
  ['swelling', /swell(ing|ed)?|swollen|सूजन|सूज ग|ಊತ|ಊದಿ/i],
  ['vomiting', /vomit(ing|ed|s)?|उल्टी|उलटी|ವಾಂತಿ/i],
  ['nausea', /nausea|मतली|जी मिचला|ವಾಕರಿಕೆ/i],
  ['loose motions', /diarrh?o?ea|loose motions?|दस्त|ಭೇದಿ/i],
  ['stomach pain', /(stomach|tummy|abdominal) (pain|ache)|पेट (में )?दर्द|ಹೊಟ್ಟೆ ?ನೋವು/i],
  ['dizziness', /dizz(y|iness)|giddiness|giddy|चक्कर|ತಲೆ ?ಸುತ್ತು|ತಲೆ ?ತಿರುಗು/i],
  ['headache', /headache|सिर ?दर्द|सर ?दर्द|ತಲೆ ?ನೋವು/i],
  ['cough', /cough(ing)?|खाँसी|खांसी|ಕೆಮ್ಮು/i],
  ['drowsiness', /drows(y|iness)|sleepy|नींद आ|ನಿದ್ದೆ ಬರು|ತೂಕಡಿಕೆ/i],
  ['difficulty breathing', /breathless|(trouble|difficulty) (in )?breathing|साँस|सांस|ಉಸಿರ/i],
];

const DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9, '೦': 0, '೧': 1, '೨': 2, '೩': 3, '೪': 4, '೫': 5, '೬': 6, '೭': 7, '೮': 8, '೯': 9 };
const latin = s => s.replace(/[०-९೦-೯]/g, d => DIGITS[d]);
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5 };
const NUM = `(\\d{1,2}|${Object.keys(WORDS).join('|')})`;
const num = s => WORDS[s.toLowerCase()] ?? Number(s);

const TAKEN = /\b(took|taken|take|ate|had it)\b|खाई|खाया|ली(?=\s|$)|ತೆಗೆದು/i;

/** The part of the sentence around a phrase, up to the nearest stop, "and" or "now". */
function partOf(text, at, len) {
  let from = 0, to = text.length;
  for (const c of text.matchAll(/[,.;।\n]|\band\b|\bnow\b|\bbut\b|और|अब|ಮತ್ತು|ಈಗ/gi)) {
    if (c.index < at) from = c.index + c[0].length;
    else if (c.index >= at + len) { to = c.index; break; }
  }
  return text.slice(from, to);
}

/**
 * Does the date the model quoted belong to this field? In "I took Dolo yesterday, now I itch", yesterday dates the
 * medicine and says nothing about when the itching began. `medicine` is the name in the patient's own words.
 */
export function dateFits(key, raw, quote, medicine = '') {
  const text = latin(raw).toLowerCase(), q = latin(quote).toLowerCase(), med = latin(medicine).toLowerCase();
  for (let at = text.indexOf(q); q && at >= 0; at = text.indexOf(q, at + 1)) {
    const part = partOf(text, at, q.length);
    const taking = TAKEN.test(part) || (med && part.includes(med)) || MEDICINES.some(([, re]) => re.test(part));
    const reaction = REACTIONS.some(([, re]) => re.test(part));
    if (key === 'reaction_start' ? reaction || !taking : taking || !reaction) return true;
  }
  return false;
}

export function ruleExtract(raw, today) {
  const text = latin(raw); // same length as raw, so positions match
  const out = [];
  const add = (key, value, m) => { if (m) out.push({ key, value, quote: raw.slice(m.index, m.index + m[0].length) }); };

  // A medicine counts as suspected only when exactly one is named. With two or more, the patient is asked.
  const meds = MEDICINES.map(([name, re]) => [name, re.exec(text)]).filter(([, m]) => m);
  if (meds.length === 1) add('medicine', meds[0][0], meds[0][1]);

  const found = REACTIONS.map(([name, re]) => [name, re.exec(text)]).filter(([, m]) => m);
  if (found.length) {
    out.push({ key: 'reaction', value: found.map(([n]) => n).join(', '), quote: raw.slice(found[0][1].index, found[0][1].index + found[0][1][0].length) });
  }

  const age = /(\d{1,3})\s*[- ]?\s*(years?|yrs?|saal|साल|वर्ष|ವರ್ಷ)\s*[- ]?(old|की|का|के|ದ|उम्र)?/i.exec(text)
    || /(?:age(?:d)?|उम्र|ವಯಸ್ಸು)\D{0,8}(\d{1,3})/i.exec(text);
  if (age && !/ago|पहले|ಹಿಂದೆ|\bfor\b/i.test(text.slice(age.index, age.index + age[0].length + 8))) add('age', age[1], age);

  const kg = /(\d{2,3})\s*(kgs?|kilo\w*|किलो|ಕೆಜಿ|ಕಿಲೋ)/i.exec(text);
  if (kg) add('weight', kg[1], kg);

  const rel = [
    [new RegExp(`${NUM}\\s*(days?|दिन|ದಿನ(?:ಗಳ)?)\\s*(ago|back|पहले|से|ಹಿಂದೆ|ದಿಂದ)`, 'i'), m => num(m[1])],
    [/yesterday|(?<!\p{Script=Devanagari})कल(?!\p{Script=Devanagari})|ನಿನ್ನೆ/iu, () => 1],
    [/today|this morning|(?<!\p{Script=Devanagari})आज(?!\p{Script=Devanagari})|ಇಂದು|ಇವತ್ತು/iu, () => 0],
  ];
  // A date belongs to the reaction only when its own part of the sentence names no medicine and nothing is "taken".
  // "Started amlodipine 10 days ago" dates the medicine. "Took Dolo yesterday" dates neither, so the patient is asked.
  const hits = rel.map(([re, back]) => [re.exec(text), back]).filter(([m]) => m);
  if (hits.length === 1) {
    const [m, back] = hits[0];
    const part = partOf(text, m.index, m[0].length), named = MEDICINES.some(([, re]) => re.test(part));
    if (named && /start|शुरू|ಶುರು/i.test(part)) add('medicine_start', day(today, back(m)), m);
    else if (!named && !TAKEN.test(part)) add('reaction_start', day(today, back(m)), m);
  }

  const admitted = /admitted|hospitali[sz]ed|भर्ती (किया|कराया|हुए|हुआ|हुई|होना)|ದಾಖಲ(ಿಸಿದ|ಾದ|ಾಗಿ)/i.exec(text);
  if (admitted && !/\b(not|never|wasn'?t|no)\b[^.]{0,12}$/i.test(text.slice(0, admitted.index))) add('serious', 'hospitalisation', admitted);
  return out;
}
