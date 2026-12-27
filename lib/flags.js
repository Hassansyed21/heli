// Danger signs are matched with fixed words, never by the model, so the warning can't be talked away or missed
// because an API is down. It leans towards warning: "no breathing trouble" also triggers it.

const SIGNS = [
  { sign: 'trouble breathing', re: /breathless|short(ness)? of breath|(trouble|difficult\w*|problem|hard|can'?t|cannot|not able to|unable to)\s*(in |with |to )?breath|breathing (trouble|problem|difficult)|wheez|s[aā]+ns|साँस|सांस|दम घुट|ಉಸಿರ/i },
  { sign: 'swelling of the face, lips, tongue or throat', re: /(face|lips?|tongue|throat|eyes?)[^.]{0,25}(swell|swoll|puff)|(swell|swoll)[^.]{0,25}(face|lips?|tongue|throat|eyes?)|(चेहर|मुँह|मुंह|होंठ|होठ|जीभ|गल|आँख|आंख)[^।.]{0,20}(सूज|सूजन)|(ಮುಖ|ತುಟಿ|ನಾಲಿಗೆ|ಗಂಟಲ|ಕಣ್ಣ)[^.]{0,25}(ಊದ|ಊತ|ಬಾವು)/i },
  { sign: 'fainting or a fit', re: /faint(ed|ing)?|unconscious|pass(ed)? out|seizure|convuls|\bfits\b|बेहोश|दौरा|दौरे|झटके|ಪ್ರಜ್ಞೆ|ಮೂರ್ಛೆ|ಫಿಟ್ಸ್/i },
  { sign: 'bleeding', re: /(vomit|cough)\w*[^.]{0,12}blood|blood[^.]{0,15}(vomit|stool|urine|motion)|black (stool|motion)|खून|ख़ून|ರಕ್ತ/i },
  { sign: 'peeling or blistering skin', re: /(skin|mouth)[^.]{0,20}(peel|blister)|(peel|blister)\w*[^.]{0,20}(skin|mouth)|फफोले|छाले|ಗುಳ್ಳೆ|ಬೊಬ್ಬೆ|ಚರ್ಮ[^.]{0,15}ಸುಲಿ/i },
  { sign: 'chest pain', re: /chest pain|pain in (my |the )?chest|(सीने|छाती)[^।.]{0,10}दर्द|ಎದೆ\s?ನೋವು/i },
  { sign: 'taking too much', re: /overdos|too many (tablets|pills)|(whole|full|entire) strip|पूरा पत्ता|ಪೂರ್ತಿ ಸ್ಟ್ರಿಪ್/i },
];

export const urgentSigns = text => SIGNS.filter(s => s.re.test(text.replace(/[‘’]/g, "'"))).map(s => s.sign);
