import { describe, expect, it } from 'vitest';
import { SHIPS, STEP, UPGRADES, type Piece } from '../src/core/config';
import { buyExtra, buyUpgrade, dpsOf, extraBlock, extraCost, gunsOf, newSave, ownDmg, parseSave, stats } from '../src/core/state';
import { broadside, capacity, chase, check, fill, mirror, peak, power, rigOf } from '../src/ships/rig';
import { build } from '../src/ships/build';
import { MAXG } from '../src/render/mats';

/** Los que admiten piezas a mano: todos menos la barca y el submarino. */
const all = SHIPS.map((c, i) => [i, c] as const).filter(([i, c]) => capacity(i, c.gunsMax + c.extra) > 0), top = (c: (typeof SHIPS)[number]) => c.gunsMax + c.extra;
const valid = (cls: number, L: Piece[]) => L.forEach((p, i) => expect(check(cls, p, L.filter((_, j) => j !== i)), `${SHIPS[cls].name} ${JSON.stringify(p)}`).toBe(''));

describe('armamento', () => {
  it('la colocación de siempre cabe entera en todos los barcos, mitad a cada banda', () => {
    for (const [i, c] of all) for (let g = c.guns0; g <= top(c); g++) {
      const L = broadside(i, g); expect(L.length, `${c.name} con ${g}`).toBe(capacity(i, g)); valid(i, L);
      expect(power(i, g, L, Math.PI / 2), c.name).toBeCloseTo(g); expect(power(i, g, L, -Math.PI / 2), c.name).toBeCloseTo(g);
    }
  });
  it('mirando a proa caben unas cuantas, pero no todas', () => {
    for (const [i, c] of all) { const L = chase(i, top(c)); valid(i, L); const n = L.filter(p => p.a === 0).length; expect(n, c.name).toBeGreaterThan(0); expect(L.length, c.name).toBe(capacity(i, top(c))); expect(peak(i, top(c), L), c.name).toBeLessThanOrEqual(top(c) * 1.65); }
  });
  it('una pieza no se pone encima de otra, ni fuera, ni con algo delante', () => {
    const L: Piece[] = [{ k: 'serie', x: 1.5, z: 4, a: 0, d: 0 }]; expect(check(4, { k: 'serie', x: 1.6, z: 4.5, a: 6, d: 0 }, L)).toBe('junta'); expect(check(4, { k: 'serie', x: 9, z: 0, a: 6, d: 0 }, L)).toBe('fuera');
    expect(check(4, { k: 'serie', x: 1.5, z: 1.5, a: 0, d: 0 }, L)).toBe('tapada'); expect(check(4, { k: 'catapulta', x: 1.5, z: 1.5, a: 0, d: 0 }, L)).toBe(''); expect(check(7, { k: 'catapulta', x: 1, z: 0, a: 6, d: 1 }, [])).toBe('bajo');
  });
  it('lo guardado se respeta y al ampliar solo se añade lo nuevo', () => {
    const L = chase(7, 10), M = rigOf(7, 10, 8, L); expect(M).toEqual(L); const N = fill(7, 11, L); expect(N.length).toBe(L.length + 2); expect(N.slice(0, L.length)).toEqual(L);
    expect(rigOf(7, 8, 8, L).length).toBe(16); expect(rigOf(7, 10, 2, [{ k: 'falconete', x: 1.5, z: 9, a: 0, d: 0 }])).toEqual([]);
  });
  it('el espejo de una pieza válida también vale', () => { for (const [i, c] of all) for (const p of chase(i, top(c))) expect(check(i, mirror(p), [])).toBe(''); });
  it('cada pieza tiene su boca, sin números repetidos', () => {
    for (const [i, c] of all) { const rig = chase(i, top(c)), b = build({ cls: i, faction: 'aragon', weapon: Math.min(12, i + 1), guns: top(c), age: 0.1, armor: 0, ram: 0, sails: 0, rig }), n = b.slots.map(s => s.i); expect(new Set(n).size, c.name).toBe(n.length); expect(Math.max(...n)).toBeLessThan(MAXG - 1); expect(b.slots.every(s => s.yaw !== undefined && s.arc! > 0)).toBe(true); expect(b.slots.filter(s => s.kind).length).toBe(rig.length); rig.forEach((p, j) => p.d || expect(b.slots.filter(s => s.kind)[j].yaw).toBeCloseTo(p.a * STEP)); }
  }, 60000);
  it('una partida guarda el armamento y descarta piezas inventadas', () => {
    const s = newSave(); s.ship = 7; s.weapon = 8; s.rig = { 7: chase(7, 10) }; expect(parseSave(JSON.stringify(s))).toEqual(s);
    const r = parseSave(JSON.stringify({ ...s, rig: { 7: [{ k: 'laser', x: 0, z: 0, a: 0, d: 0 }, { k: 'serie', x: 1, z: 2, a: -1, d: 9 }, null, { k: 'serie' }], x: 3 } }))!; expect(r.rig).toEqual({ 7: [{ k: 'serie', x: 1, z: 2, a: 23, d: 2 }] });
  });
  it('el fuego a discreción sube hasta la cadencia completa', () => {
    const s = newSave(); s.weapon = 1; s.gold = 1e12; expect(stats(s).auto).toBe(0); expect(buyUpgrade(s, 'artilleros')).toBe(true); expect(stats(s).auto).toBeCloseTo(0.4); while (buyUpgrade(s, 'artilleros')); expect(s.up.artilleros).toBe(UPGRADES.find(u => u.id === 'artilleros')!.max); expect(stats(s).auto).toBeCloseTo(1); expect(dpsOf(stats(s))).toBeGreaterThan(0);
  });
  it('el refuerzo de cubierta suma piezas solo al casco puesto, hasta su tope, y se guarda', () => {
    for (const [i, c] of SHIPS.entries()) {
      const s = newSave(); s.weapon = 1; if (c.special) { s.ship = c.special.need; s.recipes = s.fleet = [i]; s.hull = i; } else s.ship = i; s.up.piezas = 16;
      if (!c.extra) { expect(extraBlock(s), c.name).toBe('max'); continue; } expect(extraBlock(s)).toBe('oro'); expect(buyExtra(s)).toBe(false); s.gold = 1e30; const a = stats(s), own = ownDmg(s, a); let n = 0, last = 0; while (!extraBlock(s)) { const p = extraCost(s); expect(p).toBeGreaterThan(last); last = p; buyExtra(s); n++; }
      expect(n, c.name).toBe(c.extra); expect(gunsOf(s), c.name).toBe(top(c)); expect(dpsOf(stats(s)) / dpsOf(a), c.name).toBeCloseTo(top(c) / c.gunsMax); expect(ownDmg(s, stats(s))).toBeCloseTo(own); expect(parseSave(JSON.stringify(s))).toEqual(s);
      s.hull = -1; s.ship = i === 5 ? 6 : 5; expect(gunsOf(s)).toBe(SHIPS[s.ship].gunsMax);
    }
    expect(parseSave(JSON.stringify({ ...newSave(), extra: { 1: 99, 0: 5, 7: 'x', 40: 3 } }))!.extra).toEqual({ 1: SHIPS[1].extra }); const { extra, ...old } = newSave(); void extra; expect(parseSave(JSON.stringify(old))!.extra).toEqual({});
  });
});
