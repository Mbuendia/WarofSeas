import { MATS, RANKS, SHIPS, type FactionId, type MatId } from '../core/config';
import { CORNERS, RESIDENTS, isOpen, lesson, shipIndex, type SpotId } from '../core/maestros';
import type { Save } from '../core/state';
import { shipSvg } from './icons';

/** Etiqueta con el rango de un barco. */
export const rango = (cls: number) => { const r = SHIPS[cls].rank; return `<em class="rango ${r}" style="--c:${RANKS[r].color}">${RANKS[r].name}</em>`; };
export const gema = (id: MatId) => `<i class="gema" style="--c:${MATS.find(m => m.id === id)!.color}"></i>`;
/** Materiales que pide un barco, con los que llevas. */
const pide = (s: Save, i: number) => MATS.filter(m => SHIPS[i].special!.mats[m.id]).map(m => { const n = SHIPS[i].special!.mats[m.id]!; return `<span class="${s.mats[m.id] >= n ? 'si' : ''}" title="${m.from}">${gema(m.id)}${m.name} <b class="num">${Math.min(s.mats[m.id], 99)}/${n}</b></span>`; }).join('');
const maestro = (i: number) => RESIDENTS.find(r => r.ship === SHIPS[i].id);
/** Dónde está la receta, para la ficha y el astillero. */
export const pista = (s: Save, i: number) => { const r = maestro(i); if (!r) return 'Nadie sabe dónde está'; return s.recipes.includes(i) ? `Te la enseñó ${r.name}` : r.id === 'buzo' && !isOpen(s) ? 'Nadie quiere hablar de ella' : `La guarda ${r.name}, en la Isla de los Maestros`; };
/** Botones flotantes sobre las casas de la isla. */
export function casas(s: Save): string {
  const b = (id: SpotId, name: string, sub: string, k: string) => `<button class="casa ${k}" data-do="casa" data-v="${id}" data-nav><b>${name}</b><span>${sub}</span></button>`;
  return RESIDENTS.map(r => { const l = lesson(s, r); return l === 'cerrada' ? b(r.id, 'Casa cerrada', 'Tapiada por dentro', 'rara') : b(r.id, r.name, r.trade, l); }).join('') + (['faro', 'campana', 'pozo'] as const).map(id => b(id, CORNERS[id].name, '', 'rara')).join('');
}
/** Lo que dice el vecino y la receta que guarda. */
export function vecino(s: Save, id: SpotId, f: FactionId): string {
  const r = RESIDENTS.find(q => q.id === id)!, i = shipIndex(r.ship), c = SHIPS[i], l = lesson(s, r), n = r.need(s), got = l === 'sabida', say = got ? r.after : r.before;
  return `<header><div><h2>${r.name}</h2><small>${r.trade}</small></div></header><div class="hojas"><p class="dice">${say}</p><div class="nuevo">${shipSvg(i, f)}<h3>${c.name}</h3>${rango(i)}<p>${c.blurb} ${c.special!.trait}.</p><div class="pide">${pide(s, i)}</div>${got ? `<p class="nota">Ya sabes la receta: se arma en el astillero con un ${SHIPS[c.special!.need].name.toLowerCase()} o mayor.</p>` : `<p class="cond ${l === 'lista' ? 'si' : ''}">${n.text}${n.goal > 1 && !n.pay ? ` <b class="num">${n.now}/${n.goal}</b>` : ''}</p>${l === 'lista' ? `<button class="precio" data-do="aprender" data-nav>${n.pay ? 'Pagar y aprenderla' : 'Aprender la receta'}</button>` : `<span class="precio tope">${n.pay ? 'No te llega el oro' : 'Todavía no'}</span>`}`}</div></div><footer><button class="sello" data-do="vecino" data-nav>Volver a la plaza</button></footer>`;
}
