import { Chart } from './chart';
import { LAST, LORDS, MATS, SHIPS, UPGRADES, WEAPONS, ZONES } from './config';
import { EMERALD, crowned, freshOmen, hunting } from './esmeralda';
import { load, loadReal, newSave, stored, topLevel, type Save } from './state';

// Modo de pruebas (?pruebas): una partida aparte con todo desbloqueado. La de verdad no se toca.
/** Oro de sobra para comprarlo todo desde cero. */
export const ORO = 1e21;
export type Mejoras = 'maximo' | 'mitad' | 'cero';
/** Pone todas las mejoras y refuerzos a la vez. */
export function mejora(s: Save, m: Mejoras) {
  const k = { maximo: 1, mitad: 0.5, cero: 0 }[m]; for (const u of UPGRADES) s.up[u.id] = Math.floor(topLevel(u) * (u.id === 'cartas' ? 1 : k)); // las cartas se quedan: sin ellas no se zarpa lejos
  s.extra = Object.fromEntries(SHIPS.map((c, i) => [i, Math.floor(c.extra * k)]).filter(([, n]) => n)); s.rig = {};
}
/** Nivel en el que están las mejoras, a ojo de lo que marca el casco. */
export const mejoras = (s: Save): Mejoras => { const n = s.up.casco / topLevel(UPGRADES.find(u => u.id === 'casco')!); return n > 0.9 ? 'maximo' : n > 0.2 ? 'mitad' : 'cero'; };
/** Una partida con todos los barcos, recetas, materiales, mares y mejoras. */
export function completa(base: Save = newSave()): Save {
  const s = newSave(), c = new Chart(); c.reveal(0, 0, ZONES[ZONES.length - 1].from + 2500);
  s.faction = base.faction ?? 'noruega'; s.settings = { ...base.settings }; s.gold = ORO; s.seenIntro = true; s.queen = s.won = true; s.bestZone = ZONES.length - 1; s.seen = c.save();
  s.ship = s.known = LAST; s.line = Array.from({ length: LAST + 1 }, (_, i) => i); s.weapon = WEAPONS.length - 1; s.recipes = SHIPS.map((_, i) => i).filter(i => i > LAST); s.fleet = [...s.recipes]; s.notes = ['buzo'];
  for (const m of MATS) s.mats[m.id] = 999; for (const l of LORDS) s.lords[l.id] = 2; s.stats = { earned: 0, sunk: 100, trips: 10, deaths: 0, time: 3600 }; mejora(s, 'maximo'); return s;
}
/** Partida con la que arranca el modo de pruebas: la de la última vez o una completa, con la bandera y los ajustes de la tuya, menos el fuego a discreción. */
export function ensayo(): Save { if (stored()) return load(); const s = completa(loadReal()); s.settings.auto = false; /* con todas las piezas disparando solas no hay quien atraque */ return s; }

/** Momentos de la historia de la Esmeralda Negra a los que se puede saltar. */
export type Trato = 'tuya' | 'lista' | 'restos' | 'nada';
export const trato = (s: Save): Trato => (crowned(s) ? 'tuya' : !hunting(s) ? 'nada' : s.mats.jiron && s.mats.doblon && s.mats.astilla ? 'lista' : 'restos');
export function ponTrato(s: Save, t: Trato) {
  s.recipes = s.recipes.filter(i => i !== EMERALD); s.fleet = s.fleet.filter(i => i !== EMERALD); if (t !== 'nada') s.recipes.push(EMERALD); if (t === 'tuya') s.fleet.push(EMERALD); else if (s.hull === EMERALD) s.hull = -1;
  s.goal = t === 'restos' || t === 'lista' ? EMERALD : -1; s.omen = freshOmen(); for (const id of ['jiron', 'doblon', 'astilla'] as const) s.mats[id] = t === 'tuya' || t === 'lista' ? 999 : 0;
}
