import { FACTIONS, LORDS, ZONES } from '../core/config';
import type { Pruebas } from '../game/pruebas';
import type { Save } from '../core/state';

const chip = (d: string, v: string, t: string) => `<button data-do="${d}" data-v="${v}" data-nav>${t}</button>`;
/** Hoja del modo de pruebas. Sin partida empezada solo ofrece desbloquear o salir. */
export function hojaPruebas(p: Pruebas, s: Save): string {
  const fila = ([k, a, b]: [string, string, string]) => `<button class="aj" data-do="prajuste" data-v="${k}" data-nav><span>${a}</span><b>${k === 'ban' ? FACTIONS[s.faction!].name : b}</b></button>`;
  return `<div class="ensayo"><header><h2>Pruebas</h2><button class="sello" data-do="cerrar" data-nav>Cerrar</button></header><p class="nota">Esta partida va aparte. La tuya de verdad sigue como la dejaste.</p>${s.faction ? `<div class="dos"><div><h3>Ir a</h3><div class="chips">${p.sitios.map(([v, t]) => chip('prir', v, t)).join('')}</div><h3>Zarpar en un mar</h3><div class="chips">${ZONES.map((z, i) => chip('prir', String(i), z.name)).join('')}</div></div><div><h3>Que aparezca</h3><div class="chips">${chip('prjefe', 'esmeralda', 'Esmeralda Negra')}${chip('prjefe', 'reina', 'La Reina Negra')}${LORDS.map(l => chip('prjefe', l.id, l.kind.name)).join('')}</div><h3>Ajustes</h3><div>${p.filas.map(fila).join('')}</div><p class="nota">Al cambiar las mejoras, la bandera o la Esmeralda vuelves a puerto cuando cierras.</p></div></div>` : ''}<div class="chips fin">${s.faction ? chip('prcarga', '', 'Cargar las definitivas') + chip('proro', '', 'Llenar la bolsa de oro') : ''}${chip('prtodo', '', 'Desbloquear todo otra vez')}${chip('prsalir', '', 'Salir a mi partida')}</div></div>`;
}
