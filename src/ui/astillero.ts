import { LAST, MARKETS, MATS, SHIPS, WEAPONS, knots, type FactionId, type MatId } from '../core/config';
import { matSpots, wants } from '../core/guia';
import { waiting } from '../core/maestros';
import { fmt, gunsOf, hullOf, matCost, owns, recipeBlock, revealed, shipBlock, shipCost, stats, weaponOf, type Save } from '../core/state';
import { ICON, shipSvg } from './icons';
import { gema, pista, rango } from './recetas';

export const nudos = (v: number) => `${Math.round(knots(v))} nudos`;
/** Todos los barcos que se enseñan, por tamaño: cada receta va detrás del barco de línea que pide. Los que se regalan no asoman hasta saber su receta. */
export function flota(s: Save): number[] { const at = (i: number) => (SHIPS[i].special ? SHIPS[i].special!.need + 0.5 : i); return SHIPS.map((_, i) => i).filter(i => i <= LAST || (s.ship >= 2 && !SHIPS[i].special!.gift) || s.recipes.includes(i)).sort((a, b) => at(a) - at(b) || a - b); }
/** Barco que se enseña al entrar: el que buscas, el siguiente que puedes comprar o el tuyo. */
export const suggested = (s: Save) => (s.goal >= 0 && !owns(s, s.goal) && flota(s).includes(s.goal) ? s.goal : s.ship < LAST ? s.ship + 1 : hullOf(s));
/** Nombre de un barco, o lo justo para no descubrirlo. */
export const shipName = (s: Save, i: number) => (revealed(s, i) ? SHIPS[i].name : 'Barco por descubrir');

/** Materiales de una receta, cada uno con su sitio. En la carta, cada fila lleva a él. */
export function materiales(s: Save, i: number, link = false): string {
  return `<ul class="mats">${wants(s, i).map(w => { const m = MATS.find(q => q.id === w.id)!, ok = w.have >= w.need, spots = matSpots(s, w.id), go = link && !ok && spots.some(p => p.x !== undefined || p.zone !== undefined), k = MARKETS.find(q => q.id === w.id), t = `${gema(w.id)}<b>${m.name}</b><em class="num">${Math.min(w.have, 99)}/${w.need}</em><span>${ok ? 'Ya lo tienes' : [...new Set(spots.map(p => p.text))].join('. ') + (k ? `. ${fmt(matCost(s, k))} de oro cada uno` : '')}</span>`; return `<li class="${ok ? 'si' : ''}">${go ? `<button data-do="sitio" data-v="${w.id}" data-nav>${t}</button>` : `<div>${t}</div>`}</li>`; }).join('')}</ul>`;
}
/** Ficha del barco elegido. `far` = estás en un puerto tuyo y no en casa. */
function ficha(s: Save, f: FactionId, i: number, far: boolean): string {
  const c = SHIPS[i], x = c.special, mine = owns(s, i), worn = hullOf(s);
  if (!revealed(s, i)) {
    if (x) return `<div class="nuevo tapado">${ICON.bandera}<h3>Receta por descubrir</h3>${rango(i)}<p>${pista(s, i)}.</p></div>`;
    const n = shipCost(s, i); return `<div class="nuevo tapado">${ICON.bandera}<h3>Barco por descubrir</h3><p>La bandera cae cuando reúnes su precio o tienes el barco anterior.</p><div class="junta"><i><b style="transform:scaleX(${Math.min(1, s.gold / n)})"></b></i><span class="num">${fmt(s.gold)} de ${fmt(n)}</span></div></div>`;
  }
  const as: Save = i > LAST ? { ...s, ship: Math.max(s.ship, x!.need), hull: i } : i >= s.ship ? { ...s, ship: i, hull: -1 } : { ...s, hull: i }, o = stats(s), n = stats(as), b = x ? recipeBlock(s, i) : shipBlock(s, i), cm = (t: string, a: string, z: string) => `<dt>${t}</dt><dd>${i === worn ? '' : `<s>${a} › </s>`}${z}</dd>`, buy = (act: string) => `<button class="precio num ${b === 'oro' ? 'no' : ''}" data-do="${act}" data-v="${i}" data-nav>${ICON.oro}${fmt(shipCost(s, i))}</button>`;
  let h = `<div class="nuevo">${shipSvg(i, f)}<h3>${c.name}</h3><span class="era">${rango(i)}${c.era}</span>${x ? `<p><span class="lema">${c.blurb} </span>${x.trait}.</p>` : `<p class="lema">${c.blurb}</p>`}<dl class="cmp num">${cm('Vida', fmt(o.hp), fmt(n.hp))}${cm('Nudos', String(Math.round(knots(o.speed))), String(Math.round(knots(n.speed))))}${cm('Embestida', fmt(o.ram), fmt(n.ram))}${cm('Por banda', String(gunsOf(s)), mine || x ? String(gunsOf(as)) : `${c.guns0}–${c.gunsMax}`)}</dl>`;
  if (mine && i < s.ship && weaponOf(as) < s.weapon) h += `<p class="nota">Su casco no aguanta más que ${WEAPONS[weaponOf(as)].name.toLowerCase()}. Tus mejoras sí le sirven.</p>`;
  if (!mine && far && (b === null || b === 'oro')) h += '<p class="nota">Se arma en la grada de casa: allí te lleva al comprarlo.</p>';
  h += mine ? (i === worn ? '<span class="precio tope">En el muelle</span>' : `<button class="precio" data-do="casco" data-v="${i}" data-nav>Usar este barco</button>`)
    : !x ? buy('barco')
    : b === 'material' ? `<button class="precio" data-do="guia" data-v="${i}" data-nav>${ICON.mapa}Ver en la carta dónde están</button>`
    : b === 'barco' ? `<span class="precio tope">Necesitas ${revealed(s, x.need) ? `un barco como este o mayor: ${SHIPS[x.need].name.toLowerCase()}` : 'un barco de línea mayor'}</span>${wants(s, i).some(w => w.have < w.need) ? `<button class="precio no" data-do="guia" data-v="${i}" data-nav>${ICON.mapa}Ver los materiales en la carta</button>` : ''}`
    : b === 'regalo' ? `<span class="precio tope">${x.gift}</span>` : buy('receta');
  if (x && !mine) h += materiales(s, i);
  return h + '</div>';
}
/** El astillero: la fila con todos los barcos para escoger y, debajo, el elegido. */
export function astillero(s: Save, f: FactionId, sel: number, far: boolean): string {
  const worn = hullOf(s), L = flota(s), M = MATS.filter(m => s.mats[m.id as MatId] > 0), at = L.indexOf(sel), paso = (d: number) => `<button class="paso" data-do="elegir" data-v="${L[at + d] ?? sel}" ${L[at + d] === undefined ? 'disabled' : ''} aria-label="${d < 0 ? 'Barco anterior' : 'Barco siguiente'}">${d < 0 ? ICON.izq : ICON.der}</button>`;
  let h = `<div class="elige">${paso(-1)}<div class="muelle">${L.map(i => { const x = SHIPS[i].special, open = revealed(s, i), mine = owns(s, i), can = open && !mine && (x ? recipeBlock(s, i) : shipBlock(s, i)) === null, st = i === worn ? 'En el muelle' : mine ? 'Tuyo' : can ? 'Listo' : !open ? (x ? 'Receta' : fmt(shipCost(s, i))) : x ? 'Receta' : fmt(shipCost(s, i)), n = open ? SHIPS[i].name : x ? 'Receta por descubrir' : 'Barco por descubrir'; return `<button class="${i === sel ? 'sel' : ''} ${mine ? 'mio' : ''} ${i === worn ? 'puesto' : ''} ${can ? 'ya' : ''} ${open ? '' : 'tapado'}" data-do="elegir" data-v="${i}" data-nav title="${n}" aria-label="${n}. ${st}" aria-pressed="${i === sel}">${open ? shipSvg(i, f) : ICON.bandera}<b>${open ? SHIPS[i].name : '¿?'}</b><span class="num">${st}</span></button>`; }).join('')}</div>${paso(1)}</div>${ficha(s, f, sel, far)}`;
  if (s.ship >= 2 && waiting(s)) h += '<p class="nota viva">En la Isla de los Maestros te espera una receta.</p>';
  if (M.length) h += `<h4 class="sep">Materiales en la bodega</h4><div class="arcon">${M.map(m => `<span>${gema(m.id)}${m.name} <b class="num">${s.mats[m.id]}</b></span>`).join('')}</div>`;
  if (s.fleet.length) h += '<p class="nota">Un barco de receta usa la fuerza de tu mejor barco de línea: comprar otro mayor también lo mejora.</p>';
  return h;
}
/** Lo que buscas, en la hoja lateral de la carta. */
export function busca(s: Save, i: number, others: number[]): string {
  if (i < 0 && !others.length) return ''; const chips = others.filter(q => q !== i); let h = `<h3>${i < 0 ? 'Materiales' : `Para armar: ${SHIPS[i].name}`}</h3>`; h += i < 0 ? '<p class="nota">Elige una receta y verás dónde está cada material.</p>' : materiales(s, i, true);
  if (i >= 0 && recipeBlock(s, i) === 'regalo') h += `<p class="nota viva">${SHIPS[i].special!.gift}</p>`;
  if (chips.length) h += `<div class="chips">${chips.map(q => `<button data-do="buscar" data-v="${q}" data-nav>${SHIPS[q].name}</button>`).join('')}</div>`; return h;
}
/** Hoja de una isla de comercio. */
export function mercado(s: Save, id: MatId): string {
  const m = MARKETS.find(q => q.id === id)!, M = MATS.find(q => q.id === id)!, c = matCost(s, m), L = s.recipes.filter(i => !s.fleet.includes(i)).map(i => ({ i, w: wants(s, i).find(w => w.id === id) })).filter(q => q.w), falta = Math.max(0, ...L.map(q => q.w!.need - q.w!.have)), b = (n: number) => `<button class="precio num ${s.gold < c * n ? 'no' : ''}" data-do="tratar" data-v="${n}" data-nav>${n > 1 ? `Comprar ${n}` : 'Comprar uno'} ${ICON.oro}${fmt(c * n)}</button>`;
  return `<div class="trato"><h2>${m.name}</h2><p>${m.line}.</p><div class="genero">${gema(id)}<b>${M.name}</b><span class="num">Llevas ${s.mats[id]}</span></div><p class="nota">${L.length ? L.map(({ i, w }) => `${SHIPS[i].name}: ${w!.have >= w!.need ? 'ya tienes bastante' : `te ${w!.need - w!.have > 1 ? 'faltan' : 'falta'} ${w!.need - w!.have}`}`).join('. ') + '.' : 'Ninguna de las recetas que sabes lo pide todavía.'}</p><div class="tratos">${b(1)}${falta > 1 ? b(falta) : ''}</div><p class="bolsa num">${ICON.oro}${fmt(s.gold)}</p><button class="sec" data-do="cerrar" data-nav>Seguir navegando</button></div>`;
}
