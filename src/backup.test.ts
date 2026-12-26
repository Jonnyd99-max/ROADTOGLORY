import { describe, expect, it } from 'vitest';
import { newCareer } from './engine';
import { careerBackupSummary, parseCareerBackup } from './backup';

describe('career backup import', () => {
  it('round-trips an exported career', () => {
    const g = newCareer(4242);
    g.cash = 123456;
    const restored = parseCareerBackup(JSON.stringify(g));
    expect(restored.seed).toBe(4242);
    expect(restored.cash).toBe(123456);
    expect(restored.squad).toHaveLength(g.squad.length);
    expect(restored.clubs.find(c => c.id === 0)?.name).toBe(g.clubs.find(c => c.id === 0)?.name);
    expect(careerBackupSummary(restored)).toContain('2026/27');
  });

  it('accepts a wrapper object', () => {
    const g = newCareer(7);
    expect(parseCareerBackup(JSON.stringify({ career: g })).seed).toBe(7);
  });

  it('rejects corrupt and wrong files with readable errors', () => {
    expect(() => parseCareerBackup('not json {')).toThrow(/not valid JSON/);
    expect(() => parseCareerBackup('[]')).toThrow(/does not contain a career/);
    expect(() => parseCareerBackup('{"version":2}')).toThrow(/Unsupported save version/);
    expect(() => parseCareerBackup('{"version":1}')).toThrow(/missing career data/);
    const g = newCareer(9) as unknown as Record<string, unknown>;
    g.squad = [{ id: 'x' }];
    expect(() => parseCareerBackup(JSON.stringify(g))).toThrow(/damaged player records/);
  });
});
