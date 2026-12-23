import { describe, expect, it } from 'vitest';
import { BOSS, CLASH, WEAPONS, ZONES, preys } from '../src/core/config';

describe('batallas entre barcos de la IA', () => {
  it('en todos los mares hay quien pelee contra otro', () => {
    for (const z of ZONES) { const K = z.kinds.map(k => k[0]); expect(K.some(a => K.some(b => preys(a, b))), z.name).toBe(true); }
  });
  it('nadie ataca a los suyos, el que huye no ataca y a la Reina Negra se la respeta', () => {
    for (const z of ZONES) for (const [a] of z.kinds) { expect(preys(a, a)).toBe(false); expect(preys(a, BOSS)).toBe(false); expect(preys(BOSS, a)).toBe(false); if (a.behave === 'huye') for (const [b] of z.kinds) expect(preys(a, b)).toBe(false); }
  });
  it('las batallas duran parecido en todos los mares', () => {
    for (const z of ZONES) for (const [a] of z.kinds) for (const [b] of z.kinds) if (preys(a, b)) { const s = b.hp / ((a.dmg * a.clash! * a.guns) / (WEAPONS[a.weapon].reload * 1.7)); expect(s, `${a.name} contra ${b.name}`).toBeGreaterThan(CLASH * 0.2); expect(s, `${a.name} contra ${b.name}`).toBeLessThan(CLASH * 4); }
  });
});
