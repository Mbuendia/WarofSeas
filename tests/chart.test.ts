import { expect, it } from 'vitest';
import { ZONES } from '../src/core/config';
import { CH, Chart } from '../src/core/chart';

it('la carta llega hasta el último mar', () => { expect(CH).toBeGreaterThan(ZONES[ZONES.length - 1].from + 1900); const c = new Chart(); c.reveal(0, 21500, 300); expect(new Chart(c.save()).has(0, 21500)).toBe(true); });
it('una carta guardada con el tamaño antiguo conserva cada sitio descubierto', () => {
  const N = 216, S = 120, H = (N * S) / 2, b = new Uint8Array((N * N) / 8), at = [[0, 0], [4860, 9990], [-12900, 12900], [777, -5000]]; for (const [x, z] of at) { const k = Math.floor((z + H) / S) * N + Math.floor((x + H) / S); b[k >> 3] |= 1 << (k & 7); }
  const c = new Chart(btoa(String.fromCharCode(...b))); expect(c.n).toBe(at.length); for (const [x, z] of at) { expect(c.has(x, z)).toBe(true); expect(c.has(x + 240, z - 240)).toBe(false); }
  const d = new Chart(c.save()); expect(d.n).toBe(at.length); expect(d.has(4860, 9990)).toBe(true);
});
