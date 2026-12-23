import { describe, expect, it } from 'vitest';
import { TORTUGA } from '../src/core/config';
import { JACK, tortugaH } from '../src/world/tortuga';

describe('Isla de la Tortuga', () => {
  it('asoma en el centro y no sale de su radio', () => {
    const { r } = TORTUGA; expect(tortugaH(0, 0)).toBeGreaterThan(10);
    for (let a = 0; a < 6.28; a += 0.1) expect(tortugaH(Math.sin(a) * r * 1.1, Math.cos(a) * r * 1.1)).toBeLessThan(0);
  });
  it('se puede llegar al muelle: hay agua desde mar abierto hasta donde espera Jack', () => {
    for (let z = JACK[2] + 6; z < TORTUGA.r * 1.3; z += 4) for (const x of [-12, 0, 12]) expect(tortugaH(x, z)).toBeLessThan(0);
  });
});
