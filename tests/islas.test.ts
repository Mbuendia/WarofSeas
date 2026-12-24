import { describe, expect, it } from 'vitest';
import { MARKETS, MASTERS_ISLAND, PIRATE_ISLAND, TORTUGA } from '../src/core/config';
import { Mundo, anchors, coastOf, oldCell, planH, sitesOf, type Cell } from '../src/core/islas';
import { newSave, parseSave, prestige } from '../src/core/state';
import { isleOf, findSite } from '../src/world/outpost';
import type { Archipelago } from '../src/world/islas';

const N = 22, all = (m: Mundo) => { const L: Cell[] = []; for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) { const c = m.cell(a, b); if (c) L.push(c); } return L; };
const as = (m: Mundo) => ({ cell: (a: number, b: number) => m.cell(a, b), height: (c: Cell, x: number, z: number) => planH(c.plan!, x - c.x, z - c.z) }) as unknown as Archipelago;
const SEEDS = [1, 77, 123456, 2147483646];

describe('islas generadas', () => {
  it('la misma semilla da siempre las mismas islas y otra semilla da otras', () => { const a = all(new Mundo(5)), b = all(new Mundo(5)).reverse().reverse(), c = all(new Mundo(6)); expect(a).toEqual(b); const at = new Set(a.map(q => `${q.x},${q.z}`)); expect(c.filter(q => q.plan && at.has(`${q.x},${q.z}`)).length).toBe(0); });
  it('las islas de comercio son las mismas en todas las partidas', () => { for (const s of SEEDS) for (const m of MARKETS) { const c = new Mundo(s).cell(...m.cell)!; expect(c).toEqual(oldCell(...m.cell)); expect(Math.hypot(c.x - m.x, c.z - m.z)).toBeLessThan(1); } });
  it('hay islas de sobra, de todas las formas y climas, y dejan paso entre ellas y sitio a las fijas', () => {
    for (const s of SEEDS) {
      const L = all(new Mundo(s)), F = new Set(L.map(c => c.plan?.forma)), K = new Set(L.map(c => c.plan?.clima)); expect(L.length).toBeGreaterThan(700); expect(F.size).toBe(9); expect(K.size).toBe(6);
      expect(L.filter(c => Math.hypot(c.x, c.z) > 800 && Math.hypot(c.x, c.z) < 2600).length).toBeGreaterThan(5);
      for (const c of L) if (c.plan) { for (const o of L) if (o !== c && Math.abs(o.a - c.a) < 3 && Math.abs(o.b - c.b) < 3) expect(Math.hypot(o.x - c.x, o.z - c.z) - o.r - c.r).toBeGreaterThan(20); for (const q of [{ x: 0, z: -60, r: 330 }, PIRATE_ISLAND, MASTERS_ISLAND, TORTUGA]) expect(Math.hypot(q.x - c.x, q.z - c.z)).toBeGreaterThan(q.r + c.r); }
    }
  });
  it('la tierra no se sale de su radio, asoma del agua y sus casas pisan suelo seco', () => {
    for (const c of all(new Mundo(9)).filter((_, i) => i % 6 === 0)) { const p = c.plan; if (!p) continue; for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283; expect(planH(p, Math.sin(a) * c.r, Math.cos(a) * c.r), p.forma).toBeLessThan(-4.5); }
      const T = sitesOf(p); expect(T.cimas.length, p.forma + p.R).toBeGreaterThan(0); for (const o of T.casas) expect(planH(p, o.x, o.z)).toBeGreaterThan(3); const K = coastOf(p); expect(K.length).toBeGreaterThan(0); for (const P of K) for (const [x, z] of P) expect(Math.hypot(x, z)).toBeLessThan(c.r); }
  });
  it('en casi cualquier costa cabe un puerto con agua para el barco, y se reconoce su isla', () => {
    const m = new Mundo(31), A = as(m); let ok = 0, n = 0; for (const c of all(m)) { if (!c.plan || (c.a + c.b * 3) % 7) continue; const a = c.a * 1.7 + c.b, s = findSite(A, c, c.x + Math.sin(a) * c.r, c.z + Math.cos(a) * c.r), S = Math.sin(s.yaw), K = Math.cos(s.yaw), at = (x: number, z: number) => A.height(c, s.x + K * x + S * z, s.z - S * x + K * z); const i = isleOf(A, s)!; expect([i.a, i.b]).toEqual([c.a, c.b]); n++; if ([0, 10].every(x => [20, 40, 60].every(z => at(x, z) < -6))) ok++; }
    expect(n).toBeGreaterThan(40); expect(ok / n).toBeGreaterThan(0.95);
  });
});
describe('islas y partidas guardadas', () => {
  it('cada partida nueva estrena islas y las conserva al guardarla y en la leyenda siguiente', () => { const s = newSave(); expect(s.world).toBeGreaterThan(0); expect(newSave().world).not.toBe(s.world); expect(parseSave(JSON.stringify(s))).toEqual(s); expect(prestige(s).world).toBe(s.world); });
  it('una partida antigua estrena islas y conserva las de sus puertos', () => {
    const o = oldCell(3, -1) ?? oldCell(2, -2) ?? oldCell(-2, -2)!, { world, kept, ...old } = newSave(); void [world, kept]; old.ports = [{ k: 'dique', x: o.x + o.r, z: o.z, yaw: 1.57 }]; old.omen.spots = [[5, 5]]; const t = JSON.stringify(old), s = parseSave(t)!;
    expect(s.ports).toEqual(old.ports); expect(s.kept).toEqual([`${o.a},${o.b}`]); expect(s.kept).toEqual(anchors(old.ports)); expect(parseSave(t)!.world).toBe(s.world); expect(s.omen.spots).toEqual([]); const m = new Mundo(s.world, s.kept); expect(m.cell(o.a, o.b)).toEqual(o); expect(isleOf(as(m), s.ports[0])).toEqual(o); expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
  it('una semilla o unas celdas sin sentido no rompen la partida', () => { for (const world of [0, -3, 1.5, 'x', 1e12]) expect(parseSave(JSON.stringify({ ...newSave(), world }))!.world).toBeGreaterThan(0); expect(parseSave(JSON.stringify({ ...newSave(), kept: ['1,2', 'a', 7, '1,2'] }))!.kept).toEqual(['1,2']); });
});
