import { describe, expect, it } from 'vitest';
import { BOSS, LAST, LORDS, MARKETS, MATS, PLAYABLE, PORTS, QUEEN_SEA, SHIPS, UPGRADES, WEAPONS, ZONES, isBoss } from '../src/core/config';
import { buyExtra, buyPort, buyRecipe, buyShip, buyUpgrade, buyWeapon, extraBlock, extraCost, farthest, dpsOf, fmt, hullOf, levelCap, migrate, newSave, parseSave, pickHull, portCost, prestige, recipeBlock, shipBlock, shipCost, stats, upgradeBlock, upgradeCost, weaponBlock, weaponCost, type Save } from '../src/core/state';

/** Jugador simulado: gana oro según su daño real y compra lo más barato que le ayuda. */
export function simulate(faction: Save['faction'], ports = true, fin = false, extra = false) {
  const s = newSave(); s.faction = faction;
  let t = 0; const log: { ship: number; t: number; dps: number; hp: number; z: number }[] = [{ ship: 0, t: 0, dps: 0, hp: 40, z: 0 }];
  let longest = 0, last = 0; const seas: number[] = [];
  while (t < 8 * 3600) {
    const st = stats(s);
    const dps = st.guns * st.dmg * (1 + (st.critX - 1) * st.crit) * (1 + st.burn) / st.reload * 0.62 + st.ram / 7;
    // Elige el mar más duro donde aguanta y mata en un tiempo razonable.
    let z = 0;
    ZONES.forEach((zo, i) => { if (i > farthest(s)) return; const k = zo.kinds[0][0]; if (k.hp / dps < 26 && st.hp / Math.max(0.01, k.dmg * Math.max(1, k.guns) / 3) > 16) z = i; });
    s.bestZone = Math.max(s.bestZone, z); seas[z] ??= t;
    const kind = ZONES[z].kinds[0][0];
    const uptime = 0.15 * // medido con el piloto automático en partidas completas
       Math.min(1, (kind.hp / dps + 4) / 12 + 0.35);
    const rate = dps * st.gold * kind.gold * (1 + st.bounty + 0.4 * st.loot) * uptime * (1 + (st.bonus - 0.15) * 0.7);
    s.rate = Math.max(s.rate, rate); s.gold += rate + st.passive; t += 1;
    if (t % 45 === 0) {
      for (let g = 0; g < 60; g++) {
        const opts: [number, () => boolean][] = [];
        if (!weaponBlock(s) || weaponBlock(s) === 'oro') opts.push([weaponCost(s, s.weapon + 1) * 0.5, () => buyWeapon(s)]);
        if (s.ship < LAST) opts.push([shipCost(s, s.ship + 1) * 0.35, () => buyShip(s)]);
        if (ports && s.ports.length < PORTS.length) { const k = PORTS.find(p => !s.ports.some(q => q.k === p.id))!.id; opts.push([portCost(s) * 0.5, () => buyPort(s, { k, x: 0, z: 0, yaw: 0 })]); }
        if (extra && (!extraBlock(s) || extraBlock(s) === 'oro')) opts.push([extraCost(s), () => buyExtra(s)]);
        for (const u of UPGRADES) { const b = upgradeBlock(s, u); if (!b || b === 'oro') opts.push([upgradeCost(s, u), () => buyUpgrade(s, u.id)]); }
        opts.sort((a, b) => a[0] - b[0]);
        const before = s.ship;
        if (!opts.some(o => o[0] <= opts[0][0] * 1.6 && o[1]())) break;
        longest = Math.max(longest, t - last); last = t;
        if (s.ship !== before) log.push({ ship: s.ship, t, dps, hp: st.hp, z });
      }
    }
    if (s.ship === LAST && s.weapon === WEAPONS.length - 1 && BOSS.hp / dps < 110) { if (!fin) return { t, log, longest, s, seas }; s.queen = true; if (seas.length === ZONES.length) return { t, log, longest, s, seas }; }
  }
  return { t, log, longest, s, seas };
}

describe('economía', () => {
  it('la primera compra llega en el primer minuto', () => {
    const s = newSave(); s.faction = 'aragon';
    const cheapest = Math.min(...UPGRADES.filter(u => !upgradeBlock({ ...s, gold: 1e9 }, u)).map(u => upgradeCost(s, u)));
    expect(cheapest).toBeLessThanOrEqual(14); // una barca vieja hundida la paga
  });
  it('cada barco abre más niveles y se compra en orden', () => {
    const s = newSave(); s.gold = 1e15;
    const casco = UPGRADES[0]; const cap0 = levelCap(s, casco);
    expect(weaponBlock(s)).toBe(null); buyWeapon(s);
    expect(weaponBlock(s)).toBe('barco');
    buyShip(s); expect(levelCap(s, casco)).toBeGreaterThan(cap0);
    while (!shipBlock(s)) buyShip(s);
    expect(s.ship).toBe(LAST); expect(shipBlock(s)).toBe('max');
    while (!weaponBlock(s)) buyWeapon(s);
    expect(s.weapon).toBe(WEAPONS.length - 1);
  });
  it('no deja comprar sin oro ni por encima del tope', () => {
    const s = newSave(); expect(buyUpgrade(s, 'casco')).toBe(false);
    s.gold = 1e9; let n = 0; while (buyUpgrade(s, 'casco')) n++;
    expect(n).toBe(4); expect(s.gold).toBeGreaterThan(0);
  });
  it('la leyenda conserva el multiplicador y reinicia el barco', () => {
    const s = newSave(); s.ship = LAST; s.gold = 5; s.settings.volume = 0.1;
    const p = prestige(s); expect(p.ship).toBe(0); expect(p.legend).toBe(1); expect(p.settings.volume).toBe(0.1);
    expect(stats(p).gold).toBeCloseTo(2);
  });
  it('el ritmo: los pasos entre barcos crecen poco a poco, sin saltos ni parones', () => {
    for (const f of PLAYABLE) {
      const r = simulate(f);
      console.log(f, (r.t / 60).toFixed(0) + ' min', r.log.map(l => `${SHIPS[l.ship].name}@${(l.t / 60).toFixed(0)}`).join(' '), 'parón', (r.longest / 60).toFixed(1));
      const T = r.log.map(l => l.t / 60), g = T.slice(1).map((t, i) => t - T[i]); expect(g.length).toBe(LAST); expect(g[0]).toBeLessThan(5);
      g.forEach((x, i) => { if (i) { expect(x, `${f}: ${SHIPS[i + 1].name}`).toBeLessThan(g[i - 1] * 1.45 + 1); expect(x, `${f}: ${SHIPS[i + 1].name}`).toBeGreaterThan(g[i - 1] * 0.75 - 0.5); } });
      expect(r.t / 60).toBeGreaterThan(80); expect(r.t / 60).toBeLessThan(130); expect(r.longest / 60).toBeLessThan(9);
    }
  });
  it('el refuerzo de cubierta es un capricho, no un atajo: quien lo compra no llega mucho antes', () => {
    for (const f of PLAYABLE) { const a = simulate(f).t, b = simulate(f, true, false, true).t; expect(b / a, f).toBeGreaterThan(0.9); expect(b / a, f).toBeLessThan(1.3); }
  });
  it('más allá de la calavera: cada mar nuevo pide un rato de mejoras, sin parones', () => {
    for (const f of PLAYABLE) {
      const r = simulate(f, true, true), T = r.seas.slice(QUEEN_SEA + 1), g = T.slice(1).map((t, i) => (t - T[i]) / 60);
      console.log(f, 'mares nuevos', g.map(x => x.toFixed(0)).join(' '), 'min, total', (r.t / 60).toFixed(0));
      expect(T.length, f).toBe(ZONES.length - QUEEN_SEA - 1); g.forEach((x, i) => { expect(x, `${f}: ${ZONES[QUEEN_SEA + 2 + i].name}`).toBeGreaterThan(3); expect(x, `${f}: ${ZONES[QUEEN_SEA + 2 + i].name}`).toBeLessThan(30); });
    }
  });
  it('los mares de más allá se abren al hundir a la Reina Negra y dan más niveles', () => {
    const s = newSave(); s.gold = 1e30; s.ship = LAST; s.weapon = WEAPONS.length - 1; s.bestZone = QUEEN_SEA; while (buyUpgrade(s, 'cartas')); while (buyUpgrade(s, 'casco'));
    const casco = UPGRADES[0], cartas = UPGRADES.find(u => u.id === 'cartas')!; expect(s.up.cartas).toBe(QUEEN_SEA); expect(s.up.casco).toBe(52); expect(upgradeBlock(s, cartas)).toBe('reina'); expect(upgradeBlock(s, casco)).toBe('reina');
    s.queen = true; expect(buyUpgrade(s, 'cartas')).toBe(true); expect(upgradeBlock(s, casco)).toBe('zona'); s.bestZone++; expect(levelCap(s, casco)).toBe(58);
    s.bestZone = ZONES.length - 1; while (buyUpgrade(s, 'cartas')); while (buyUpgrade(s, 'casco')); expect(s.up.casco).toBe(88); expect(upgradeBlock(s, casco)).toBe('max'); expect(upgradeBlock(s, cartas)).toBe('max'); expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
  it('una partida de la primera versión conserva su barco y su arma', () => {
    const m = migrate({ v: 1, ship: 4, weapon: 5, gold: 10 }) as { v: number; ship: number; weapon: number }; expect(m.v).toBe(2); expect(SHIPS[m.ship].name).toBe('Galera'); expect(WEAPONS[m.weapon].name).toBe('Bombardas');
  });
  it('los puertos abren mejoras y repetir oficio lo traslada', () => {
    const s = newSave(); s.gold = 1e9; const u = UPGRADES.find(x => x.id === 'polvora')!; expect(upgradeBlock(s, u)).toBe('puerto');
    expect(buyPort(s, { k: 'polvorin', x: 1, z: 1, yaw: 0 })).toBe(true); expect(upgradeBlock(s, u)).toBe(null); const c = portCost(s); expect(c).toBeGreaterThan(3000);
    buyPort(s, { k: 'polvorin', x: 9, z: 9, yaw: 0 }); expect(s.ports.length).toBe(1); expect(s.ports[0].x).toBe(9);
  });
  it('formatea cantidades en español', () => {
    expect(fmt(950)).toBe('950'); expect(fmt(12500)).toBe('12,5 mil'); expect(fmt(3.2e6)).toBe('3,2 M');
    expect(fmt(999960)).toBe('1,0 M'); expect(fmt(99960)).toBe('100 mil'); expect(fmt(9.9996e11)).toBe('1,0 B');
  });
  it('una copia de la partida se recupera igual', () => {
    const s = newSave(); s.faction = 'genova'; s.gold = 1234.5; s.ship = 6; s.weapon = 7; s.up.casco = 9; s.bestZone = 5; s.queen = true; s.settings.music = 0.3; s.settings.dps = false; s.ports = [{ k: 'lonja', x: 900, z: 40, yaw: 1 }]; s.port = 0;
    expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
  it('una copia rota o manipulada no estropea la partida', () => {
    for (const x of ['', 'hola', '{}', '[]', '{"v":9}', null]) expect(parseSave(x)).toBe(null);
    const s = parseSave('{"v":2,"faction":"marcianos","ship":99,"weapon":-4,"gold":"mucho","up":{"casco":1e9},"ports":[{"k":"casino"}],"port":3,"settings":{"quality":7}}')!;
    expect(s.faction).toBe(null); expect(s.ship).toBe(LAST); expect(s.weapon).toBe(0); expect(s.gold).toBe(0); expect(s.up.casco).toBe(88); expect(s.ports).toEqual([]); expect(s.port).toBe(-1); expect(s.settings.quality).toBe(2);
  });
  it('un barco de receta pide receta, casco, materiales y oro, y crece con el de línea', () => {
    const s = newSave(), i = SHIPS.findIndex(x => x.id === 'galeaza'), x = SHIPS[i].special!; s.gold = 1e9; s.weapon = 4;
    expect(recipeBlock(s, i)).toBe('receta'); s.recipes.push(i); expect(recipeBlock(s, i)).toBe('barco'); s.ship = x.need; expect(recipeBlock(s, i)).toBe('material');
    for (const m of MATS) s.mats[m.id] = 5; expect(buyRecipe(s, i)).toBe(true); expect(s.mats.fuego).toBe(3); expect(s.mats.azufre).toBe(3); expect(hullOf(s)).toBe(i); expect(recipeBlock(s, i)).toBe('tengo');
    const a = stats(s), l = stats({ ...s, hull: -1 }); expect(dpsOf(a) / dpsOf(l)).toBeCloseTo(x.dmg); expect(a.hp / l.hp).toBeCloseTo(x.hp);
    s.ship = LAST; const b = stats(s); expect(b.hp).toBeGreaterThan(a.hp * 10); expect(pickHull(s, LAST)).toBe(true); expect(hullOf(s)).toBe(LAST); expect(pickHull(s, LAST + 1)).toBe(false);
    s.hull = i; expect(parseSave(JSON.stringify(s))).toEqual(s); const n = prestige(s); expect(n.recipes).toEqual([i]); expect(n.fleet).toEqual([]); expect(hullOf(n)).toBe(0);
  });
  it('una partida anterior a las recetas entra limpia, con las esquirlas de la Reina si ya estaba hundida', () => {
    const { hull, fleet, recipes, mats, lords, notes, ...old } = newSave(); void [hull, fleet, recipes, mats, lords, notes]; const s = parseSave(JSON.stringify({ ...old, queen: true }))!;
    expect(s.mats.corona).toBe(2); expect(s.hull).toBe(-1); expect(s.fleet).toEqual([]); expect(parseSave(JSON.stringify({ ...s, fleet: [15, 99, 3], hull: 15 }))!.hull).toBe(-1);
  });
  it('cada material sale de un señor del mar, de la Reina o de una isla de comercio', () => {
    for (const x of SHIPS.slice(LAST + 1)) if (!x.special!.gift) for (const id of Object.keys(x.special!.mats)) expect(id === 'corona' || LORDS.some(l => l.id === id) || MARKETS.some(m => m.id === id)).toBe(true);
    expect(new Set(SHIPS.map(x => x.id)).size).toBe(SHIPS.length); for (const l of LORDS) expect(isBoss(l.kind)).toBe(true);
  });
});
