import { LORDS, MARKETS, MATS, PIRATE_ISLAND, SHIPS, type MatId } from './config';
import { emeraldSpots } from './esmeralda';
import type { Save } from './state';

/** Sitio donde se consigue un material: con x y z, un círculo de radio r en la carta y una marca en la brújula; solo con `zone`, ese mar entero; sin nada, una pista escrita. */
export interface Spot { text: string; x?: number; z?: number; r?: number; zone?: number }
/** Dónde se consigue un material. */
export function matSpots(s: Save, id: MatId): Spot[] {
  const E = emeraldSpots(s, id); if (E) return E;
  const text = MATS.find(m => m.id === id)!.from, M = MARKETS.find(m => m.id === id), L = LORDS.find(l => l.id === id);
  if (M) return [{ text, x: M.x, z: M.z, r: 330 }];
  if (L) return [{ text, zone: L.sea }];
  return id === 'corona' ? [{ text, x: PIRATE_ISLAND.x, z: PIRATE_ISLAND.z, r: 620 }] : [{ text }];
}
export interface Want { id: MatId; have: number; need: number }
/** Materiales que pide un barco de receta, con los que llevas. */
export const wants = (s: Save, i: number): Want[] => { const L = SHIPS[i]?.special?.mats ?? {}; return MATS.filter(m => L[m.id]).map(m => ({ id: m.id, have: s.mats[m.id], need: L[m.id]! })); };
/** Barco de receta que buscas, si aún no lo tienes. */
export const quest = (s: Save) => (SHIPS[s.goal]?.special && s.recipes.includes(s.goal) && !s.fleet.includes(s.goal) ? s.goal : -1);
/** Lo que falta por conseguir del barco que buscas. */
export const missing = (s: Save): Want[] => wants(s, quest(s)).filter(w => w.have < w.need);
/** Recetas aprendidas que quedan por armar. */
export const pending = (s: Save) => s.recipes.filter(i => !s.fleet.includes(i));
