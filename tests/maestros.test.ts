import { describe, expect, it } from 'vitest';
import { MASTERS_ISLAND, SHIPS } from '../src/core/config';
import { RESIDENTS, answered, isOpen, knock, learn, lesson, shipIndex, waiting, type SpotId } from '../src/core/maestros';
import { newSave } from '../src/core/state';
import { mastersH } from '../src/world/maestros';

const run = (L: SpotId[]) => L.reduce((n, id) => (answered(n) ? n : knock(n, id)), 0);
const who = (id: SpotId) => RESIDENTS.find(r => r.id === id)!;

describe('isla de los maestros', () => {
  it('cada barco de receta tiene un maestro, y solo uno', () => {
    const special = SHIPS.map((x, i) => (x.special && !x.special.gift ? i : -1)).filter(i => i >= 0);
    expect(RESIDENTS.map(r => shipIndex(r.ship)).sort((a, b) => a - b)).toEqual(special);
  });
  it('la llamada del Buzo solo vale entera y en orden', () => {
    expect(answered(run(['faro', 'campana', 'campana', 'campana', 'pozo']))).toBe(true);
    expect(answered(run(['faro', 'campana', 'campana', 'pozo']))).toBe(false);
    expect(answered(run(['faro', 'campana', 'campana', 'campana', 'campana', 'pozo']))).toBe(false);
    // equivocarse no estropea nada: volver al faro empieza otra vez
    expect(answered(run(['pozo', 'faro', 'faro', 'campana', 'campana', 'campana', 'pozo']))).toBe(true);
  });
  it('la casa del Buzo no enseña nada mientras está cerrada', () => {
    const s = newSave(), r = who('buzo'); expect(lesson(s, r)).toBe('cerrada'); expect(learn(s, r)).toBe(false);
    s.notes.push('buzo'); expect(isOpen(s)).toBe(true); expect(learn(s, r)).toBe(true); expect(s.recipes).toContain(shipIndex('submarino')); expect(lesson(s, r)).toBe('sabida'); expect(learn(s, r)).toBe(false);
  });
  it('los maestros piden lo suyo antes de enseñar', () => {
    const s = newSave(), r = who('escalda'); s.lords.ambar = 1; expect(lesson(s, r)).toBe('falta'); s.lords.ambar = 2; expect(waiting(s)).toBe(true); expect(learn(s, r)).toBe(true);
  });
  it('la deuda de la taberna se paga una sola vez', () => {
    const s = newSave(), r = who('tabernera'); s.gold = 1.9e6; expect(learn(s, r)).toBe(false); expect(s.gold).toBe(1.9e6);
    s.gold = 2.5e6; expect(learn(s, r)).toBe(true); expect(s.gold).toBe(5e5); learn(s, r); expect(s.gold).toBe(5e5);
  });
  it('la isla asoma en el centro y no sale de su radio', () => {
    const { r } = MASTERS_ISLAND; expect(mastersH(0, 0)).toBeGreaterThan(2);
    for (let a = 0; a < 6.28; a += 0.2) expect(mastersH(Math.sin(a) * r * 1.1, Math.cos(a) * r * 1.1)).toBeLessThan(0);
  });
});
