import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

/** Reports in one JSON file. Enough for one pharmacy and a demo; swap for a database beyond that. */
export function openStore(dir) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'reports.json');
  let all = {};
  try { all = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const save = () => { writeFileSync(file + '.tmp', JSON.stringify(all), { mode: 0o600 }); renameSync(file + '.tmp', file); };
  return {
    get: id => Object.hasOwn(all, id) ? all[id] : null,
    put: r => { all[r.id] = r; save(); return r; },
    list: () => Object.values(all).sort((a, b) => b.created.localeCompare(a.created)),
  };
}
