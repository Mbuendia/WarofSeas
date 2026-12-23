import { describe, expect, it } from 'vitest';
import { LAST, MARKETS, SHIPS, WEAPONS, ZONES, knots, zoneAt } from '../src/core/config';
import { matSpots, missing, quest } from '../src/core/guia';
import { buyMat, buyRecipe, buyShip, hullOf, matCost, newSave, notice, owns, parseSave, pickHull, prestige, recipeBlock, revealed, shipCost, stats, weaponOf } from '../src/core/state';
import { cellSpot } from '../src/world/terrain';

describe('astillero libre', () => {
  it('se puede saltar barcos con oro ahorrado y comprar después los saltados', () => {
    const s = newSave(); s.gold = shipCost(s, 6) + shipCost(s, 4); expect(buyShip(s, 7)).toBe(false);
    expect(buyShip(s, 6)).toBe(true); expect(s.ship).toBe(6); expect(hullOf(s)).toBe(6); expect(owns(s, 0)).toBe(true); expect(owns(s, 4)).toBe(false); expect(pickHull(s, 4)).toBe(false);
    expect(buyShip(s, 4)).toBe(true); expect(s.gold).toBe(0); expect(s.ship).toBe(6); expect(hullOf(s)).toBe(4); expect(buyShip(s, 4)).toBe(false);
  });
  it('volver a un barco anterior no pierde el mayor, y cada uno lleva sus números y un arma que aguante', () => {
    const s = newSave(); s.gold = 1e15; while (s.ship < 9) buyShip(s); s.weapon = 10; const big = stats(s);
    expect(pickHull(s, 2)).toBe(true); expect(hullOf(s)).toBe(2); expect(s.ship).toBe(9); expect(stats(s).hp).toBeLessThan(big.hp); expect(WEAPONS[weaponOf(s)].minShip).toBeLessThanOrEqual(2); expect(weaponOf(s)).toBeGreaterThan(0);
    expect(parseSave(JSON.stringify(s))).toEqual(s); expect(pickHull(s, 9)).toBe(true); expect(s.hull).toBe(-1); expect(weaponOf(s)).toBe(10);
  });
  it('los barcos sin descubrir se tapan, se ven al reunir su precio y no se vuelven a tapar', () => {
    const s = newSave(); expect(revealed(s, 1)).toBe(true); expect(revealed(s, 2)).toBe(false); s.gold = shipCost(s, 3); expect(revealed(s, 3)).toBe(true); expect(revealed(s, 4)).toBe(false);
    notice(s); s.gold = 0; expect(revealed(s, 3)).toBe(true); expect(revealed(s, 2)).toBe(true); expect(revealed(prestige(s), 3)).toBe(true); expect(revealed(s, LAST + 1)).toBe(false); s.recipes.push(LAST + 1); expect(revealed(s, LAST + 1)).toBe(true);
  });
  it('una partida de cuando se compraban en orden tiene todos los anteriores', () => {
    const { line, known, goal, ...old } = newSave(); void [line, known, goal]; const s = parseSave(JSON.stringify({ ...old, ship: 5 }))!; for (let i = 0; i <= 5; i++) expect(owns(s, i)).toBe(true); expect(owns(s, 6)).toBe(false); expect(s.goal).toBe(-1); expect(revealed(s, 6)).toBe(true); expect(revealed(s, 7)).toBe(false);
  });
  it('la guía dice lo que falta y dónde, y se apaga al tener el barco', () => {
    const s = newSave(), i = SHIPS.findIndex(x => x.id === 'jabeque'); s.ship = 4; s.goal = i; expect(quest(s)).toBe(-1); s.recipes.push(i); expect(missing(s).map(w => w.id)).toEqual(['ambar', 'cedro']);
    s.mats.ambar = 1; expect(missing(s).map(w => w.id)).toEqual(['cedro']); s.gold = 1e6; buyMat(s, 'cedro'); expect(s.mats.cedro).toBe(1); buyMat(s, 'cedro'); expect(missing(s)).toEqual([]); expect(recipeBlock(s, i)).toBe(null); expect(buyRecipe(s, i)).toBe(true); expect(quest(s)).toBe(-1); expect(s.goal).toBe(-1);
  });
  it('todo material tiene un sitio señalado en la carta', () => { const s = newSave(); for (const x of SHIPS) if (x.special && !x.special.gift) for (const id of Object.keys(x.special.mats)) for (const p of matSpots(s, id as 'ambar')) expect(p.zone !== undefined || p.x !== undefined).toBe(true); });
  it('comprar materiales cuesta oro y sin él no se puede', () => { const s = newSave(); expect(buyMat(s, 'seda')).toBe(false); expect(buyMat(s, 'ambar')).toBe(false); s.gold = matCost(s, MARKETS[2]); expect(buyMat(s, 'seda')).toBe(true); expect(s.gold).toBe(0); });
  it('las islas de comercio están en su isla y en el mar que dice su texto', () => { for (const m of MARKETS) { const c = cellSpot(...m.cell); expect(Math.hypot(c.x - m.x, c.z - m.z)).toBeLessThan(1); expect(matSpots(newSave(), m.id)[0].text).toContain(ZONES[zoneAt(m.x, m.z)].name); } });
  it('nudos', () => expect(knots(10)).toBeCloseTo(19.44, 1));
});
