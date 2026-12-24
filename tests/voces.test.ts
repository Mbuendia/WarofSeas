import { describe, expect, it } from 'vitest';
import { DURA, TOPE, TOPE_CLASE, Voces } from '../src/game/voces';

/** Una batalla: cada `paso` segundos se pide un sonido de cada clase. Devuelve cuántos sonaron y lo máximo a la vez. */
function batalla(clases: string[], seg: number, paso = 1 / 60, vol = () => 1) {
  const v = new Voces(); let max = 0, maxK = 0, n = 0, sueltas = 0, cortes = 0;
  for (let t = 1; t < 1 + seg; t += paso) for (const k of clases) {
    const g = vol(); if (!v.cabe(k, g, t)) continue; n++; v.entra({ k, g, t0: t, fin: t + (DURA[k] ?? 1), corta: () => { cortes++; }, suelta: () => { sueltas++; } });
    const vivos = v.L.filter(q => q.k); max = Math.max(max, vivos.length); maxK = Math.max(maxK, vivos.filter(q => q.k === k).length);
  }
  return { v, n, max, maxK, cortes, get sueltas() { return sueltas; } };
}
const TODO = ['canon', 'explosion', 'crujido', 'chapuzon', 'madera', 'hierro'];

describe('reparto de sonidos', () => {
  it('por muchos disparos que haya, nunca pasa del tope', () => { const b = batalla(TODO, 20); expect(b.max).toBeLessThanOrEqual(TOPE); expect(b.maxK).toBeLessThanOrEqual(TOPE_CLASE); expect(b.cortes).toBeGreaterThan(0); });
  it('la batalla no deja de sonar: siguen entrando disparos hasta el final', () => { const v = new Voces(); let tarde = 0; for (let t = 1; t < 31; t += 1 / 60) if (v.cabe('canon', 1, t)) { v.entra({ k: 'canon', g: 1, t0: t, fin: t + 1.2, corta: () => {}, suelta: () => {} }); if (t > 30) tarde++; } expect(tarde).toBeGreaterThan(5); });
  it('al acabar se sueltan todos', () => { const b = batalla(TODO, 5); b.v.limpia(1e9); expect(b.v.L.length).toBe(0); expect(b.sueltas).toBe(b.n); });
  it('lleno, un cañonazo lejano no corta a los cercanos, pero uno cercano sí entra', () => {
    const v = new Voces(); for (let i = 0; i < TOPE_CLASE; i++) { const t = 1 + i * 0.1; expect(v.cabe('canon', 1, t)).toBe(true); v.entra({ k: 'canon', g: 1, t0: t, fin: t + 5, corta: () => {}, suelta: () => {} }); }
    expect(v.cabe('canon', 0.05, 2)).toBe(false); expect(v.cabe('canon', 1, 2)).toBe(true);
  });
  it('lo que no se puede cortar no se corta', () => { const v = new Voces(); for (let i = 0; i < TOPE_CLASE; i++) { const t = 1 + i * 0.2; v.cabe('grito', 1, t); v.entra({ k: 'grito', g: 1, t0: t, fin: t + 9, corta: null, suelta: () => {} }); } expect(v.cabe('grito', 1, 4)).toBe(false); });
});
