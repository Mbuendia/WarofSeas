import { describe, expect, it } from 'vitest';
import { capitan } from '../src/ships/capitan';
import { Barro, Figura, HUESOS, S } from '../src/ships/escultura';
import { vencejo } from '../src/ships/vencejo';

describe('Barro', () => {
  it('una bola sale cerrada, redonda y mirando hacia fuera', () => {
    const F = new Figura(), b = new Barro(); b.bola([1, 2, 3], 0.1); F.barro(b, 0.012); const aristas = new Map<string, number>();
    for (let i = 0; i < F.n; i++) { const d = [0, 1, 2].map(k => F.pos[i * 3 + k] - [1, 2, 3][k]), r = Math.hypot(...d); expect(r).toBeCloseTo(0.1, 2); expect((d[0] * F.nor[i * 3] + d[1] * F.nor[i * 3 + 1] + d[2] * F.nor[i * 3 + 2]) / r).toBeGreaterThan(0.97); }
    for (let i = 0; i < F.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = F.idx[i + k], c = F.idx[i + ((k + 1) % 3)], q = a < c ? `${a} ${c}` : `${c} ${a}`; aristas.set(q, (aristas.get(q) ?? 0) + 1); } expect([...aristas.values()].every(n => n === 2)).toBe(true);
  });
  it('quitar barro deja hueco', () => { const b = new Barro(); b.s = 0.005; b.bola([0, 0, 0], 0.1).bola([0, 0, 0.1], 0.05, { cut: true }); expect(b.d(0, 0, 0.08)).toBeGreaterThan(0); expect(b.d(0, 0, -0.08)).toBeLessThan(0); });
});

describe.each([['Davy Jonás', capitan, 2.05, 2.5], ['Jack Vencejo', vencejo, 1.85, 2.2]] as const)('%s', (_n, crea, bajo, alto) => {
  const cerca = crea(1), lejos = crea(2.6), tri = (F: Figura) => F.idx.length / 3;
  it('sale entero: ni un número roto ni un triángulo suelto', () => {
    for (const F of [cerca, lejos]) { for (const L of [F.pos, F.nor, F.tin, F.sup, F.mov]) expect(L.every(Number.isFinite)).toBe(true); expect(F.idx.every(i => i >= 0 && i < F.n)).toBe(true); expect(F.ao!.every(a => a >= 0 && a <= 1)).toBe(true); }
  });
  it('pisa el suelo y mide lo que debe', () => { for (const F of [cerca, lejos]) { let a = 1e9, b = -1e9; for (let i = 1; i < F.pos.length; i += 3) { a = Math.min(a, F.pos[i]); b = Math.max(b, F.pos[i]); } expect(a).toBeGreaterThan(-0.05); expect(a).toBeLessThan(0.03); expect(b).toBeGreaterThan(bajo); expect(b).toBeLessThan(alto); } });
  it('usa huesos y superficies que existen', () => { const n = Object.keys(S).length; for (let i = 0; i < cerca.n; i++) { expect(cerca.mov[i * 4]).toBeLessThan(HUESOS); expect(cerca.sup[i * 4]).toBeLessThan(n); } });
  it('cabe en un móvil, y de lejos pesa mucho menos', () => { expect(tri(cerca)).toBeLessThan(230000); expect(tri(lejos)).toBeLessThan(tri(cerca) * 0.3); });
});
