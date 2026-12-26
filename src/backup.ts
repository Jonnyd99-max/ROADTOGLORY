import { migrateCareer, type Career } from './engine';

/**
 * Parse and validate an exported career backup.
 * Accepts the raw career JSON produced by "Export backup"
 * (and tolerates a wrapper object with a `career` property).
 * Throws a human-readable Error for corrupt/wrong files; never
 * returns a partially-valid career.
 */
export function parseCareerBackup(text: string): Career {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw Error('That file is not valid JSON. Choose a Road to Glory backup file (.json).');
  }
  if (data && typeof data === 'object' && 'career' in (data as Record<string, unknown>)) {
    data = (data as Record<string, unknown>).career;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Error('That file does not contain a career. Choose a Road to Glory backup file.');
  }
  const c = data as Record<string, unknown>;
  if (c.version !== 1) {
    throw Error('Unsupported save version. This backup was not made by a compatible version of Road to Glory.');
  }
  const num = (key: string) => typeof c[key] === 'number' && Number.isFinite(c[key] as number);
  const arr = (key: string) => Array.isArray(c[key]);
  const str = (key: string) => typeof c[key] === 'string';
  const missing: string[] = [];
  for (const k of ['seed', 'season', 'round', 'cash']) if (!num(k)) missing.push(k);
  for (const k of ['squad', 'market', 'clubs', 'fixtures', 'selection', 'ledger', 'inbox']) if (!arr(k)) missing.push(k);
  for (const k of ['formation', 'tactic', 'training']) if (!str(k)) missing.push(k);
  if (missing.length) {
    throw Error(`That file is missing career data (${missing.join(', ')}). It may be corrupt or not a Road to Glory backup.`);
  }
  const squad = c.squad as unknown[];
  const clubs = c.clubs as unknown[];
  if (!squad.length || !clubs.length) throw Error('That backup has an empty squad or club list, so it cannot be restored.');
  const playerOk = (p: unknown) => {
    if (!p || typeof p !== 'object') return false;
    const pl = p as Record<string, unknown>;
    return typeof pl.id === 'string' && typeof pl.name === 'string' &&
      ['GK', 'DEF', 'MID', 'FWD'].includes(pl.position as string) &&
      typeof pl.ability === 'number' && typeof pl.age === 'number';
  };
  if (!squad.every(playerOk)) throw Error('That backup contains damaged player records and cannot be restored safely.');
  const clubOk = (p: unknown) => {
    if (!p || typeof p !== 'object') return false;
    const cl = p as Record<string, unknown>;
    return typeof cl.id === 'number' && typeof cl.name === 'string';
  };
  if (!clubs.every(clubOk)) throw Error('That backup contains damaged club records and cannot be restored safely.');
  if (!(c.clubs as { id: number }[]).some(cl => cl.id === 0)) {
    throw Error('That backup does not contain your club and cannot be restored.');
  }
  try {
    return migrateCareer(structuredClone(data) as Career);
  } catch {
    throw Error('That backup could not be migrated to the current version and was not imported.');
  }
}

export function careerBackupSummary(g: Career): string {
  const club = g.clubs.find(c => c.id === 0)?.name ?? 'Your club';
  return `${club} · ${g.season}/${String(g.season + 1).slice(-2)} season · Matchweek ${Math.min(42, g.round + 1)} of 42 · ${g.squad.length} players`;
}
