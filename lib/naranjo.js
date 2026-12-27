// Naranjo adverse drug reaction probability scale. Points are [yes, no, don't know].
export const NARANJO = [
  { q: 'Are there earlier conclusive reports of this reaction?', p: [1, 0, 0] },
  { q: 'Did the reaction appear after the suspected medicine was given?', p: [2, -1, 0] },
  { q: 'Did it improve when the medicine was stopped or an antidote was given?', p: [1, 0, 0] },
  { q: 'Did it come back when the medicine was given again?', p: [2, -1, 0] },
  { q: 'Are there other causes that could explain it on their own?', p: [-1, 2, 0] },
  { q: 'Did it come back when a placebo was given?', p: [-1, 1, 0] },
  { q: 'Was the medicine found in blood or other fluids at a toxic level?', p: [1, 0, 0] },
  { q: 'Was it worse at a higher dose, or milder at a lower dose?', p: [1, 0, 0] },
  { q: 'Has the patient reacted like this to the same or a similar medicine before?', p: [1, 0, 0] },
  { q: 'Was the reaction confirmed by objective evidence?', p: [1, 0, 0] },
];

/** answers: ten entries of 'yes', 'no' or 'unknown'. Anything else counts as unknown. */
export function scoreNaranjo(answers = []) {
  const i = { yes: 0, no: 1 };
  const score = NARANJO.reduce((n, item, k) => n + item.p[i[answers[k]] ?? 2], 0);
  const band = score >= 9 ? 'Definite' : score >= 5 ? 'Probable' : score >= 1 ? 'Possible' : 'Doubtful';
  return { score, band, answered: answers.filter(a => a in i).length };
}
