import { describe, expect, it } from 'vitest';
import { LAST, LORDS, MATS, SHIPS, UPGRADES, ZONES } from '../src/core/config';
import { EMERALD, canHaunt, crowned, hunting, redeemable } from '../src/core/esmeralda';
import { completa, mejora, mejoras, ponTrato, trato } from '../src/core/pruebas';
import { PRUEBAS, farthest, newSave, owns, parseSave, topLevel, upgradeBlock } from '../src/core/state';

describe('modo de pruebas', () => {
  it('solo se enciende desde la dirección', () => expect(PRUEBAS).toBe(false));
  it('la partida completa lo tiene todo, conserva bandera y ajustes, y se guarda y se lee igual', () => {
    const mine = newSave(); mine.faction = 'aragon'; mine.settings.quality = 0; mine.gold = 7; const copy = JSON.stringify(mine), s = completa(mine);
    expect(JSON.stringify(mine)).toBe(copy); expect(s.faction).toBe('aragon'); expect(s.settings.quality).toBe(0); SHIPS.forEach((_, i) => expect(owns(s, i)).toBe(true)); expect(s.recipes.length).toBe(SHIPS.length - LAST - 1);
    for (const m of MATS) expect(s.mats[m.id]).toBeGreaterThan(0); for (const l of LORDS) expect(s.lords[l.id]).toBeGreaterThan(1); expect(farthest(s)).toBe(ZONES.length - 1); expect(s.up.cartas).toBe(ZONES.length - 1); for (const u of UPGRADES) expect(s.up[u.id]).toBe(topLevel(u)); expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
  it('sin mejoras se pueden volver a comprar todas menos las que piden puerto', () => {
    const s = completa(); for (const m of ['maximo', 'mitad', 'cero'] as const) { mejora(s, m); expect(mejoras(s)).toBe(m); expect(parseSave(JSON.stringify(s))).toEqual(s); }
    for (const u of UPGRADES) expect(['puerto', 'max', null]).toContain(upgradeBlock(s, u)); expect(s.up.cartas).toBe(ZONES.length - 1);
  });
  it('se salta a cualquier momento de la Esmeralda Negra', () => {
    const s = completa(); expect(trato(s)).toBe('tuya'); s.hull = EMERALD;
    ponTrato(s, 'lista'); expect(redeemable(s)).toBe(true); expect(s.hull).toBe(-1); expect(trato(s)).toBe('lista');
    ponTrato(s, 'restos'); expect(hunting(s)).toBe(true); expect(redeemable(s)).toBe(false); expect(trato(s)).toBe('restos');
    ponTrato(s, 'nada'); expect(canHaunt(s)).toBe(true); expect(trato(s)).toBe('nada'); ponTrato(s, 'tuya'); expect(crowned(s)).toBe(true); expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
});
