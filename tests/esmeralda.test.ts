import { describe, expect, it } from 'vitest';
import { LAST, MARKETS, MASTERS_ISLAND, OWN, PIRATE_ISLAND, SHIPS, TORTUGA } from '../src/core/config';
import { APART, EMERALD, appeared, canHaunt, claim, crowned, endured, hunting, isNew, redeemable, tickOmen } from '../src/core/esmeralda';
import { matSpots, missing, quest } from '../src/core/guia';
import { hullOf, newSave, parseSave, powerOf, prestige, recipeBlock, stats, buyRecipe, type Save } from '../src/core/state';
import { Archipelago } from '../src/world/terrain';

const seasoned = (): Save => { const s = newSave(); s.faction = 'noruega'; s.ship = 6; s.weapon = 6; s.stats.sunk = 40; s.stats.time = 4000; return s; };
describe('Esmeralda Negra', () => {
  it('nunca sale al principio y cada partida la espera un tiempo distinto', () => {
    const n = newSave(); for (let i = 0; i < 2000; i++) expect(tickOmen(n, 10, () => 0)).toBe(false); expect(n.omen.wait).toBe(-1);
    const go = (r: number) => { const s = seasoned(); let t = 0; while (!tickOmen(s, 1, () => r)) t++; return t; }; expect(go(0)).toBeGreaterThan(200); expect(go(1)).toBeGreaterThan(go(0) + 600);
  });
  it('no repite sitio', () => { const s = seasoned(); appeared(s, 1000, 2000); expect(isNew(s, 1000, 2000)).toBe(false); expect(isNew(s, 1000 + APART - 5, 2000)).toBe(false); expect(isNew(s, 1000 + APART + 5, 2000)).toBe(true); expect(s.omen.wait).toBe(-1); });
  it('al sobrevivirla da la receta, y no vuelve hasta que tienes el barco', () => {
    const s = seasoned(); expect(endured(s, [[100, 200], [900, -300]])).toBe(true); expect(hunting(s)).toBe(true); expect(canHaunt(s)).toBe(false); expect(quest(s)).toBe(EMERALD); expect(missing(s).map(w => w.id)).toEqual(['jiron', 'doblon', 'astilla']);
    expect(matSpots(s, 'astilla').map(p => [p.x, p.z])).toEqual([[100, 200], [900, -300]]); expect(matSpots(s, 'jiron')[0].x).toBeUndefined(); expect(parseSave(JSON.stringify(s))).toEqual(s);
    expect(claim(s)).toBe(false); s.mats.jiron = 5; s.mats.doblon = 3; expect(redeemable(s)).toBe(false); s.mats.astilla = 2; expect(redeemable(s)).toBe(true); expect(recipeBlock(s, EMERALD)).toBe('regalo'); expect(buyRecipe(s, EMERALD)).toBe(false);
    expect(claim(s)).toBe(true); expect(s.mats).toMatchObject({ jiron: 1, doblon: 0, astilla: 0 }); expect(hullOf(s)).toBe(EMERALD); expect(crowned(s)).toBe(true); expect(s.goal).toBe(-1); expect(canHaunt(s)).toBe(true); expect(endured(s, [])).toBe(false); expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
  it('es de rango único, la más rápida con cualquier barco de línea y se conserva al empezar otra leyenda', () => {
    expect(SHIPS[EMERALD].rank).toBe('unico'); expect(SHIPS.filter(x => x.rank === 'unico').length).toBe(1);
    for (let ship = 0; ship <= LAST; ship++) { const s = seasoned(); s.ship = ship; s.weapon = 1; s.recipes = SHIPS.map((_, i) => i).filter(i => i > LAST); s.fleet = [...s.recipes]; s.up.velas = 10; const v = (h: number) => stats({ ...s, hull: h }).speed; for (const i of s.fleet) if (i !== EMERALD) expect(v(EMERALD)).toBeGreaterThan(v(i)); expect(v(EMERALD)).toBeGreaterThan(v(-1)); }
    const s = seasoned(); endured(s, []); s.fleet.push(15, EMERALD); s.recipes.push(15); expect(prestige(s).fleet).toEqual([EMERALD]);
  });
  it('sus arpones pegan más que los lanzadores de los demás', () => { const s = seasoned(), p = (id: string) => { const i = SHIPS.findIndex(x => x.id === id); s.recipes = [i]; s.fleet = [i]; s.hull = i; return powerOf(s, stats(s)); }; expect(p('esmeralda')).toBeGreaterThan(p('submarino')); expect(p('esmeralda')).toBeGreaterThan(p('lanzamisiles')); expect(OWN.arpon.n).toBe(6); });
  it('la Isla de la Tortuga está en mar abierto', () => {
    for (let a = -26; a <= 26; a++) for (let b = -26; b <= 26; b++) { const c = Archipelago.prototype.cell.call({ memo: new Map(), tpl: Array(8).fill({ r: 165 }), avoid: [] }, a, b); if (c) expect(Math.hypot(c.x - TORTUGA.x, c.z - TORTUGA.z)).toBeGreaterThan(TORTUGA.r + 260); }
    for (const o of [PIRATE_ISLAND, MASTERS_ISLAND, ...MARKETS]) expect(Math.hypot(o.x - TORTUGA.x, o.z - TORTUGA.z)).toBeGreaterThan(900);
  });
  it('una partida de antes entra limpia', () => { const { omen, ...old } = newSave(); void omen; expect(parseSave(JSON.stringify(old))!.omen).toEqual({ wait: -1, seen: [], spots: [] }); expect(parseSave(JSON.stringify({ ...old, omen: { wait: 'x', seen: [[1], 'a', [1, 2]], spots: 3 } }))!.omen).toEqual({ wait: -1, seen: [[1, 2]], spots: [] }); });
});
