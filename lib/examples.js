// Three made-up reports, so the pharmacist page has something to open. No real patient is behind them.
import { randomBytes } from 'node:crypto';
import { ruleExtract } from './rules.js';
import { verify } from './extract.js';
import { urgentSigns } from './flags.js';

const SAID = [
  { lang: 'kn', text: 'ನಿನ್ನೆ ಡೋಲೋ ತೆಗೆದುಕೊಂಡೆ, ಈಗ ತುರಿಕೆ ಮತ್ತು ದದ್ದು ಇದೆ.', more: { outcome: 'not_recovered', serious: 'not_serious', initials: 'SK', age: '41', gender: 'female' } },
  { lang: 'hi', text: 'ऑगमेंटिन लेने के बाद साँस लेने में तकलीफ़ हो रही है।', more: { outcome: 'recovering', initials: 'AM', age: '29', gender: 'male' } },
  { lang: 'en', text: 'Enalapril started last month and I have a dry cough all day, I have not stopped it.', more: { outcome: 'not_recovered', serious: 'not_serious', initials: 'JP', age: '58', gender: 'male' } },
];

export function EXAMPLES(at = Date.now()) {
  const today = new Date(at + 5.5 * 3600e3).toISOString().slice(0, 10);
  return SAID.map(({ lang, text, more }, i) => {
    const { fields } = verify(ruleExtract(text, today), text, today), when = new Date(at - (i + 1) * 3600e3).toISOString();
    for (const [k, value] of Object.entries(more)) fields[k] ??= { value, quote: value, by: 'patient' };
    return {
      id: randomBytes(9).toString('base64url'), token: randomBytes(18).toString('base64url'), ref: `H-DEMO${i + 1}`, lang, created: when, sent: when,
      status: 'waiting', said: [{ text }], fields, unknown: [], rejected: [], urgent: urgentSigns(text), log: [], review: null, mode: 'basic',
    };
  });
}
