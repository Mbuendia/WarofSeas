import { describe, expect, it } from 'vitest';
import { FIN, GIGA, MAR, midi } from '../src/game/music';

describe('música', () => {
  it('lee las notas', () => { expect(midi('A4')).toBe(69); expect(midi('C#5')).toBe(73); expect(midi('Bb4')).toBe(70); expect(midi('-')).toBe(0); });
  it.each([['giga', GIGA], ['alta mar', MAR], ['final', FIN]])('%s: la melodía dura lo mismo que sus acordes y no se sale de tono', (_, s) => {
    expect(s.tune.reduce((a, n) => a + n[1], 0)).toBe(s.chords.length * 6);
    for (const [m, d] of s.tune) { expect(d).toBeGreaterThan(0); if (m) { expect(m).toBeGreaterThanOrEqual(57); expect(m).toBeLessThanOrEqual(79); } }
  });
});
