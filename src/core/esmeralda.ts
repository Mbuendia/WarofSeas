import { MATS, SHIPS, type MatId } from './config';
import type { Spot } from './guia';
import type { Save } from './state';

// La Esmeralda Negra: cuándo sale, qué deja al sobrevivirla y cómo se gana. Sin dibujado.
export type Pt = [number, number];
export interface Omen {
  /** Segundos de mar que faltan para que salga (-1 = aún sin echar a suertes). */ wait: number;
  /** Sitios en los que ya ha salido: nunca repite. */ seen: Pt[];
  /** Sitios donde queda una astilla de su quilla. */ spots: Pt[];
}
export const EMERALD = SHIPS.findIndex(x => x.id === 'esmeralda');
/** Segundos que hay que aguantarla. */
export const SURVIVE = 105;
/** Metros entre una aparición y cualquiera de las anteriores. */
export const APART = 900;
/** Radio del círculo de cada astilla y segundos que tarda en subir. */
export const RING = 55, HAUL = 12;
const KEEP = 60;

export const freshOmen = (): Omen => ({ wait: -1, seen: [], spots: [] });
export function parseOmen(x: unknown): Omen {
  const o = (x ?? {}) as Partial<Omen>, pts = (l: unknown, n: number) => (Array.isArray(l) ? l.filter((p): p is Pt => Array.isArray(p) && p.length === 2 && p.every(q => Number.isFinite(q))).slice(-n) : []);
  return { wait: typeof o.wait === 'number' && Number.isFinite(o.wait) ? Math.max(-1, Math.min(7200, o.wait)) : -1, seen: pts(o.seen, KEEP), spots: pts(o.spots, 2) };
}
/** ¿Es tuya? */
export const crowned = (s: Save) => s.fleet.includes(EMERALD);
/** Sabes la receta y aún no tienes el barco: se buscan sus materiales y ella no vuelve a salir. */
export const hunting = (s: Save) => s.recipes.includes(EMERALD) && !crowned(s);
/** ¿Puede salir en esta partida? Nunca al principio, ni mientras reúnes los materiales. */
export const canHaunt = (s: Save) => !hunting(s) && s.ship >= 3 && s.stats.sunk >= 15 && s.stats.time >= 600;
/** Echa a suertes los segundos de mar que faltan. `r` va de 0 a 1. */
export const drawWait = (s: Save, r: number) => (crowned(s) ? 1500 + 1800 * r : s.omen.seen.length ? 420 + 540 * r : 240 + 900 * r);
/** Cuenta el tiempo de mar. Devuelve si ya le toca salir. */
export function tickOmen(s: Save, dt: number, rnd: () => number): boolean {
  if (!canHaunt(s)) return false; const o = s.omen; if (o.wait < 0) o.wait = drawWait(s, rnd());
  o.wait = Math.max(0, o.wait - dt); return o.wait === 0;
}
/** ¿Queda lejos de todos los sitios en los que ya ha salido? */
export const isNew = (s: Save, x: number, z: number) => s.omen.seen.every(p => Math.hypot(p[0] - x, p[1] - z) >= APART);
/** Apunta que ha salido ahí y deja la siguiente sin fecha. */
export function appeared(s: Save, x: number, z: number) { s.omen.seen = [...s.omen.seen, [Math.round(x), Math.round(z)] as Pt].slice(-KEEP); s.omen.wait = -1; }
/** Has aguantado o la has hundido. La primera vez suelta la receta; devuelve si era nueva. */
export function endured(s: Save, spots: Pt[]): boolean {
  if (s.recipes.includes(EMERALD)) return false;
  s.recipes.push(EMERALD); s.goal = EMERALD; s.omen.spots = spots.slice(0, 2).map(p => [Math.round(p[0]), Math.round(p[1])]); return true;
}
const NEED = SHIPS[EMERALD].special!.mats;
export const lacks = (s: Save, id: MatId) => Math.max(0, (NEED[id] ?? 0) - s.mats[id]);
/** ¿Lo tienes todo para que te la entreguen? */
export const redeemable = (s: Save) => hunting(s) && MATS.every(m => !lacks(s, m.id));
/** Te la entregan: gasta los materiales y te la pone. */
export function claim(s: Save): boolean {
  if (!redeemable(s)) return false; for (const m of MATS) s.mats[m.id] -= NEED[m.id] ?? 0;
  s.fleet.push(EMERALD); s.hull = EMERALD; if (s.goal === EMERALD) s.goal = -1; s.omen = { ...s.omen, wait: -1, spots: [] }; return true;
}
/** Dónde se busca cada material de la Esmeralda, o null si no es de los suyos. */
export function emeraldSpots(s: Save, id: MatId): Spot[] | null {
  if (id !== 'jiron' && id !== 'doblon' && id !== 'astilla') return null; const text = MATS.find(m => m.id === id)!.from;
  return id === 'astilla' && s.omen.spots.length ? s.omen.spots.map(([x, z]) => ({ text, x, z, r: RING })) : [{ text }];
}
