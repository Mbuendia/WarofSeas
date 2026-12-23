import { describe, expect, it } from 'vitest';
import { SHIPS, ZONES } from '../src/core/config';
import { Body } from '../src/ships/body';
import { Hull, dims } from '../src/ships/build';
import { swell } from '../src/render/water';

const top = Math.max(...ZONES.map(z => z.sea));
/** Navega dos minutos dando bandazos y devuelve la peor inclinación (1 = derecho, 0 = tumbado). */
function trial(cls: number, sea: number) {
  swell.sea = sea; const b = new Body(new Hull(dims(cls))); b.vmax = SHIPS[cls].speed; b.accel = b.vmax * 0.3; b.turn = SHIPS[cls].turn; b.place(4000 + cls * 90, 4000, 0.3); let low = 1, sum = 0; const n = 120 * 60;
  for (let i = 0; i < n; i++) { const t = i / 60; swell.tick(t); b.thrust = 1; b.steer = Math.sign(Math.sin(t * 0.35)); b.step(1 / 60); const u = b.up(); if (i > 240) { low = Math.min(low, u); sum += u; } }
  return { low, mean: sum / (n - 240), y: b.pos.y };
}
describe('flotación', () => {
  SHIPS.forEach((s, i) => it(`${s.name} no vuelca con mala mar`, () => { const r = trial(i, top); console.log(s.name, 'peor', (Math.acos(r.low) * 57.3).toFixed(0) + '°', 'medio', (Math.acos(r.mean) * 57.3).toFixed(1) + '°'); expect(r.low).toBeGreaterThan(Math.cos(0.7)); expect(Math.abs(r.y)).toBeLessThan(8); }));
  it('se adriza si una ola lo tumba', () => { for (let i = 0; i < SHIPS.length; i++) { swell.sea = 0.4; const b = new Body(new Hull(dims(i))); b.place(4000, 4000, 0); b.w.set(0, 0, 0); b.q.set(0, 0, Math.sin(0.6), Math.cos(0.6)); for (let k = 0; k < 1200; k++) { swell.tick(k / 60); b.step(1 / 60); } expect(b.up(), SHIPS[i].name).toBeGreaterThan(0.9); } });
});
