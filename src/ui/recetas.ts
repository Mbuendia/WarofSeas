import { LAST, MATS, RANKS, SHIPS, type FactionId, type MatId } from '../core/config';
import { CORNERS, RESIDENTS, isOpen, lesson, shipIndex, waiting, type SpotId } from '../core/maestros';
import { fmt, hullOf, recipeBlock, shipCost, type Save } from '../core/state';
import { ICON, shipSvg } from './icons';

/** Etiqueta con el rango de un barco. */
export const rango = (cls: number) => { const r = SHIPS[cls].rank; return `<em class="rango ${r}" style="--c:${RANKS[r].color}">${RANKS[r].name}</em>`; };
const gema = (id: MatId) => `<i class="gema" style="--c:${MATS.find(m => m.id === id)!.color}"></i>`;
/** Materiales que pide un barco, con los que llevas. */
const pide = (s: Save, i: number) => MATS.filter(m => SHIPS[i].special!.mats[m.id]).map(m => { const n = SHIPS[i].special!.mats[m.id]!; return `<span class="${s.mats[m.id] >= n ? 'si' : ''}" title="${m.from}">${gema(m.id)}${m.name} <b class="num">${Math.min(s.mats[m.id], 99)}/${n}</b></span>`; }).join('');
const maestro = (i: number) => RESIDENTS.find(r => r.ship === SHIPS[i].id)!;
/** Dónde está la receta, para la ficha y el astillero. */
export const pista = (s: Save, i: number) => { const r = maestro(i); return s.recipes.includes(i) ? `Te la enseñó ${r.name}` : r.id === 'buzo' && !isOpen(s) ? 'Nadie quiere hablar de ella' : `La guarda ${r.name}, en la Isla de los Maestros`; };
/** Barcos de receta en el astillero: flota, materiales y lo que queda por descubrir. */
export function recetas(s: Save, f: FactionId): string {
  const all = SHIPS.map((_, i) => i).filter(i => i > LAST), known = all.filter(i => s.recipes.includes(i)), rest = all.filter(i => !s.recipes.includes(i)), worn = hullOf(s); let h = `<h4 class="sep">Barcos de receta</h4>`;
  if (waiting(s)) h += '<p class="nota viva">En la Isla de los Maestros te espera una receta.</p>';
  const M = MATS.filter(m => s.mats[m.id] > 0); if (M.length) h += `<div class="arcon">${M.map(m => `<span title="${m.from}">${gema(m.id)}${m.name} <b class="num">${s.mats[m.id]}</b></span>`).join('')}</div>`;
  if (s.fleet.length) h += `<div class="receta"><div class="cab"><b>${SHIPS[s.ship].name}</b>${rango(s.ship)}</div>${shipSvg(s.ship, f)}<p>Tu barco de línea.</p>${worn === s.ship ? '<span class="precio tope">En el muelle</span>' : '<button class="precio" data-do="casco" data-v="-1" data-nav>Usarlo</button>'}</div>`;
  for (const i of known) { const c = SHIPS[i], b = recipeBlock(s, i); h += `<div class="receta"><div class="cab"><b>${c.name}</b>${rango(i)}</div>${shipSvg(i, f)}<p>${c.special!.trait}.</p>${b === 'tengo' ? '' : `<div class="pide">${pide(s, i)}</div>`}${b === 'tengo' ? (worn === i ? '<span class="precio tope">En el muelle</span>' : `<button class="precio" data-do="casco" data-v="${i}" data-nav>Usarlo</button>`) : b === 'barco' ? `<span class="precio tope">Necesitas: ${SHIPS[c.special!.need].name.toLowerCase()}</span>` : b === 'material' ? '<span class="precio tope">Faltan materiales</span>' : `<button class="precio num ${b === 'oro' ? 'no' : ''}" data-do="receta" data-v="${i}" data-nav>${ICON.oro}${fmt(shipCost(s, i))}</button>`}</div>`; }
  if (rest.length) h += `<ul class="falta">${rest.map(i => { const secret = maestro(i).id === 'buzo' && !isOpen(s); return `<li>${rango(i)}<b>${secret ? '¿?' : SHIPS[i].name}</b><span>${pista(s, i)}</span></li>`; }).join('')}</ul>`;
  return h + '<p class="nota">Un barco de receta usa la fuerza de tu mejor barco de línea: comprar otro mayor también lo mejora.</p>';
}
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
