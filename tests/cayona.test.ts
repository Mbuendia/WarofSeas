import { describe, expect, it } from 'vitest';
import { PB } from '../src/ships/pieces';
import { casona } from '../src/world/casona';
import { bicho, gente, type Bicho, type Gesto } from '../src/world/gente';
import { ALTO, CAMINO, FUERTE, MOLINO, PLAZA, TERRAZA, aguaY, cauceX, tortugaH } from '../src/world/tortuga';

const finito = (b: PB) => { for (let i = 0; i < b.pos.n; i++) if (!Number.isFinite(b.pos.a[i]) || !Number.isFinite(b.nor.a[i])) return false; return b.verts > 0; };
describe('Pueblo de la Tortuga', () => {
  it('plaza, terrazas, molino y fuerte están llanos a su altura', () => {
    for (const x of [-45, -28, 28, 45]) { expect(tortugaH(x, 74)).toBeCloseTo(PLAZA, 0); expect(tortugaH(x, 51)).toBeCloseTo(TERRAZA, 1); expect(tortugaH(x, 33)).toBeCloseTo(ALTO, 1); }
    for (let a = 0; a < 6.28; a += 0.5) { expect(tortugaH(FUERTE.x + Math.sin(a) * 18, FUERTE.z + Math.cos(a) * 18)).toBeCloseTo(FUERTE.y, 1); expect(tortugaH(MOLINO.x + Math.sin(a) * 6, MOLINO.z + Math.cos(a) * 6)).toBeCloseTo(MOLINO.y, 1); }
  });
  it('el camino del fuerte no se entierra ni vuela', () => { for (const [x, y, z] of CAMINO.slice(0, -1)) expect(Math.abs(tortugaH(x, z) - y)).toBeLessThan(0.6); });
  it('el arroyo baja siempre, corre por encima de su cauce y llega al mar', () => {
    for (let z = 13; z < 84; z++) { expect(aguaY(z + 1)).toBeLessThanOrEqual(aguaY(z) + 1e-6); expect(tortugaH(cauceX(z), z)).toBeLessThan(aguaY(z) + 0.05); } expect(aguaY(92)).toBeLessThan(0.2);
  });
  it('vecinos, animales y casas salen enteros, con gestos o sin ellos', () => {
    for (const k of ['charla', 'bebe', 'sentado', 'baila', 'violin', 'tambor', 'pega', 'anima', 'duerme', 'anda', 'saluda', 'carga', 'pesca', 'guardia', 'faena', 'asomada'] as Gesto[]) for (const mujer of [false, true]) for (let seed = 0; seed < 6; seed++) { const b = new PB(); gente(b, [0, 0, 0], 1, k, { mujer, seed }); expect(finito(b), k).toBe(true); }
    for (const k of ['cerdo', 'gallina', 'burro', 'cabra', 'perro', 'tortuga'] as Bicho[]) for (const anda of [false, true]) { const b = new PB(); bicho(b, [0, 0, 0], 2, k, anda); expect(finito(b), k).toBe(true); }
    for (let t = 0; t < 5; t++) { const b = new PB(), s = casona(b, [], 3, 5, 7, 0.4, { w: 6, d: 6, pisos: 3, tono: t, balcon: 1, yeso: t % 2 > 0, rotulo: 'pez', toldo: '#a5372c' }); expect(finito(b)).toBe(true); expect(s.balcon![1]).toBeGreaterThan(7); expect(b.warp).toBeNull(); }
  });
});
