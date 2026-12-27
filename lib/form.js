// The draft follows sections A to C of the PvPI suspected ADR reporting form (version 1.4).
// Section D, the reporter's details and signature, is left for the person who files the report.

export const LANGS = ['en', 'hi', 'kn'];

export const FIELDS = [
  { key: 'medicine', section: 'C', label: 'Suspected medicine', type: 'text', required: true,
    ask: { en: 'Which medicine was it? Read the name on the strip.', hi: 'कौन सी दवा थी? पत्ते पर लिखा नाम पढ़ें।', kn: 'ಯಾವ ಔಷಧಿ? ಸ್ಟ್ರಿಪ್ ಮೇಲಿನ ಹೆಸರು ಓದಿ ಹೇಳಿ.' } },
  { key: 'reaction', section: 'B', label: 'What happened', type: 'text', required: true,
    ask: { en: 'What happened after taking the medicine?', hi: 'दवा लेने के बाद क्या हुआ?', kn: 'ಔಷಧಿ ತೆಗೆದುಕೊಂಡ ನಂತರ ಏನಾಯಿತು?' } },
  { key: 'reaction_start', section: 'B', label: 'Reaction started on', type: 'date', required: true,
    ask: { en: 'When did the problem start?', hi: 'यह तकलीफ़ कब शुरू हुई?', kn: 'ಈ ತೊಂದರೆ ಯಾವಾಗ ಶುರುವಾಯಿತು?' } },
  { key: 'outcome', section: 'B', label: 'Outcome', type: 'choice', required: true,
    ask: { en: 'How is it now?', hi: 'अब कैसा है?', kn: 'ಈಗ ಹೇಗಿದೆ?' },
    options: [
      { value: 'recovered', label: 'Recovered', say: { en: 'Fully gone', hi: 'पूरी तरह ठीक', kn: 'ಪೂರ್ತಿ ವಾಸಿಯಾಗಿದೆ' } },
      { value: 'recovering', label: 'Recovering', say: { en: 'Getting better', hi: 'पहले से बेहतर', kn: 'ಕಡಿಮೆಯಾಗುತ್ತಿದೆ' } },
      { value: 'not_recovered', label: 'Not recovered', say: { en: 'Same or worse', hi: 'वैसा ही या ज़्यादा', kn: 'ಹಾಗೇ ಇದೆ ಅಥವಾ ಜಾಸ್ತಿಯಾಗಿದೆ' } },
      { value: 'recovered_sequelae', label: 'Recovered with sequelae' },
      { value: 'fatal', label: 'Fatal' },
      { value: 'unknown', label: 'Unknown' },
    ] },
  { key: 'serious', section: 'B', label: 'Seriousness', type: 'choice', required: true,
    ask: { en: 'Did it need a hospital stay?', hi: 'क्या इसकी वजह से अस्पताल में भर्ती होना पड़ा?', kn: 'ಇದರಿಂದ ಆಸ್ಪತ್ರೆಗೆ ದಾಖಲಾಗಬೇಕಾಯಿತೇ?' },
    options: [
      { value: 'not_serious', label: 'Not serious', say: { en: 'No', hi: 'नहीं', kn: 'ಇಲ್ಲ' } },
      { value: 'hospitalisation', label: 'Hospitalisation', say: { en: 'Yes', hi: 'हाँ', kn: 'ಹೌದು' } },
      { value: 'life_threatening', label: 'Life threatening' },
      { value: 'disability', label: 'Disability' },
      { value: 'congenital', label: 'Congenital anomaly' },
      { value: 'death', label: 'Death' },
      { value: 'other_important', label: 'Other medically important' },
    ] },
  { key: 'initials', section: 'A', label: 'Patient initials', type: 'text', required: true,
    ask: { en: 'What are the first letters of the patient’s name?', hi: 'मरीज़ के नाम के पहले अक्षर क्या हैं?', kn: 'ರೋಗಿಯ ಹೆಸರಿನ ಮೊದಲ ಅಕ್ಷರಗಳು ಯಾವುವು?' } },
  { key: 'age', section: 'A', label: 'Age in years', type: 'number', min: 0, max: 120, required: true,
    ask: { en: 'How old is the person who took it?', hi: 'दवा लेने वाले की उम्र कितनी है?', kn: 'ಔಷಧಿ ತೆಗೆದುಕೊಂಡವರ ವಯಸ್ಸು ಎಷ್ಟು?' } },
  { key: 'gender', section: 'A', label: 'Gender', type: 'choice', required: true,
    ask: { en: 'Man or woman?', hi: 'पुरुष या महिला?', kn: 'ಪುರುಷರೋ ಮಹಿಳೆಯೋ?' },
    options: [
      { value: 'male', label: 'Male', say: { en: 'Man', hi: 'पुरुष', kn: 'ಪುರುಷ' } },
      { value: 'female', label: 'Female', say: { en: 'Woman', hi: 'महिला', kn: 'ಮಹಿಳೆ' } },
      { value: 'other', label: 'Other', say: { en: 'Other', hi: 'अन्य', kn: 'ಇತರೆ' } },
    ] },
  { key: 'dose', section: 'C', label: 'Dose and how often', type: 'text',
    ask: { en: 'How much was taken, and how many times a day?', hi: 'कितनी दवा ली, और दिन में कितनी बार?', kn: 'ಎಷ್ಟು ತೆಗೆದುಕೊಂಡಿರಿ, ದಿನಕ್ಕೆ ಎಷ್ಟು ಬಾರಿ?' } },
  { key: 'reason', section: 'C', label: 'Taken for', type: 'text',
    ask: { en: 'What was the medicine for?', hi: 'दवा किस तकलीफ़ के लिए थी?', kn: 'ಔಷಧಿ ಯಾವ ತೊಂದರೆಗೆ?' } },
  { key: 'medicine_start', section: 'C', label: 'Medicine started on', type: 'date',
    ask: { en: 'When was the medicine started?', hi: 'दवा कब शुरू की थी?', kn: 'ಔಷಧಿ ಯಾವಾಗ ಶುರು ಮಾಡಿದಿರಿ?' } },
  { key: 'medicine_stopped', section: 'C', label: 'Action taken', type: 'choice',
    ask: { en: 'Is the medicine still being taken?', hi: 'क्या दवा अभी भी चल रही है?', kn: 'ಔಷಧಿ ಇನ್ನೂ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೀರಾ?' },
    options: [
      { value: 'continued', label: 'Dose not changed', say: { en: 'Yes', hi: 'हाँ', kn: 'ಹೌದು' } },
      { value: 'withdrawn', label: 'Drug withdrawn', say: { en: 'No, stopped', hi: 'नहीं, बंद कर दी', kn: 'ಇಲ್ಲ, ನಿಲ್ಲಿಸಿದ್ದೇವೆ' } },
      { value: 'dose_reduced', label: 'Dose reduced', say: { en: 'Taking less', hi: 'कम कर दी', kn: 'ಕಡಿಮೆ ಮಾಡಿದ್ದೇವೆ' } },
      { value: 'unknown', label: 'Unknown' },
    ] },
  { key: 'other_medicines', section: 'C', label: 'Other medicines at the same time', type: 'text',
    ask: { en: 'Were any other medicines taken in the same days?', hi: 'उन्हीं दिनों कोई और दवा भी ली थी?', kn: 'ಅದೇ ದಿನಗಳಲ್ಲಿ ಬೇರೆ ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಾ?' } },
  { key: 'weight', section: 'A', label: 'Weight in kg', type: 'number', min: 1, max: 300,
    ask: { en: 'What is the weight in kg, if you know it?', hi: 'वज़न कितने किलो है, अगर पता हो?', kn: 'ತೂಕ ಎಷ್ಟು ಕೆಜಿ, ಗೊತ್ತಿದ್ದರೆ?' } },
];

export const FIELD = Object.fromEntries(FIELDS.map(f => [f.key, f]));

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Returns a clean value for a field, or null when the value can't be right. */
export function clean(key, value, today = new Date().toISOString().slice(0, 10)) {
  const f = FIELD[key];
  if (!f || value === null || value === undefined) return null;
  const v = String(value).trim();
  if (!v) return null;
  if (f.type === 'choice') return f.options.some(o => o.value === v) ? v : null;
  if (f.type === 'number') {
    if (!/^\d{1,3}(\.\d+)?$/.test(v)) return null;
    const n = Number(v);
    return n >= f.min && n <= f.max ? String(n) : null;
  }
  if (f.type === 'date') {
    if (!ISO.test(v)) return null;
    const d = new Date(v + 'T00:00:00Z');
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return null;
    return v <= today ? v : null; // a side effect can't start in the future
  }
  return v.slice(0, 500);
}

/** The next question to put to the patient: required fields first, in the order above. */
export function nextQuestion(report) {
  const open = FIELDS.filter(f => !report.fields[f.key] && !report.unknown.includes(f.key));
  return (open.find(f => f.required) || open[0] || null)?.key ?? null;
}

export const missingRequired = report => FIELDS.filter(f => f.required && !report.fields[f.key]).map(f => f.key);

/** What the patient page needs to draw a question. */
export function publicQuestion(key, lang) {
  if (!key) return null;
  const f = FIELD[key];
  return {
    key, type: f.type, text: f.ask[lang], required: !!f.required,
    options: f.options?.filter(o => o.say).map(o => ({ value: o.value, text: o.say[lang] })),
  };
}
