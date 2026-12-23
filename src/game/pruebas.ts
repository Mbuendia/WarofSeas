import { LORDS, MARKETS, MASTERS_ISLAND, PIRATE_ISLAND, PLAYABLE, PORTS, TORTUGA, ZONES } from '../core/config';
import { ORO, completa, mejora, mejoras, ponTrato, trato, type Mejoras, type Trato } from '../core/pruebas';
import { stored, type PortSave } from '../core/state';
import { findSite } from '../world/outpost';
import type { Cell } from '../world/terrain';
import type { Game } from './game';

/** Punto de la mar y rumbo con el que apareces. */
export interface Sitio { x: number; z: number; a: number }
const NIVEL: Mejoras[] = ['maximo', 'mitad', 'cero'], TRATO: Trato[] = ['tuya', 'lista', 'restos', 'nada'], HORA: [string, number][] = [['Mediodía', 0.5], ['Atardecer', 0.79], ['Noche', 0]];
const next = <T>(L: readonly T[], x: T) => L[(L.indexOf(x) + 1) % L.length];
/** Mandos del modo de pruebas: ir a cualquier sitio, llamar a los jefes y cambiar la partida sin jugarla. */
export class Pruebas {
  /** Nada te quita vida. */ invencible = false; /** Hora elegida, o -1 si corre sola. */ hora = -1;
  /** Se ha cambiado algo que obliga a volver a montar el barco. */ private sucio = false; private cola: (() => void)[] = []; private llama = false;
  constructor(private g: Game) {}
  /** ¿Se puede abrir la hoja ahora? */
  get can() { const g = this.g; return !g.busy && !g.cine && !this.cola.length && ['titulo', 'puerto', 'mar', 'villa', 'tortuga', 'victoria'].includes(g.mode); }
  get filas(): [string, string, string][] {
    const s = this.g.save; return [['inv', 'Invencible', this.invencible ? 'Sí' : 'No'], ['niv', 'Mejoras', { maximo: 'Al máximo', mitad: 'A la mitad', cero: 'Ninguna' }[mejoras(s)]], ['ban', 'Bandera', s.faction ?? ''], ['esm', 'Esmeralda Negra', { tuya: 'Ya es tuya', lista: 'Lista para la entrega', restos: 'Buscando sus restos', nada: 'Sin descubrir' }[trato(s)]], ['hor', 'Hora', this.hora < 0 ? 'La que toque' : HORA[this.hora][0]]];
  }
  /** Partida de pruebas recién hecha: le faltan los puertos. */ private nueva = !stored();
  /** Antes de levantar los puertos de una partida nueva, funda los cuatro oficios en las islas libres más cercanas a casa, uno por isla. */
  funda() {
    if (!this.nueva) return; this.nueva = false; const g = this.g, L: Cell[] = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const c = g.arch.cell(i, j); if (c && Math.hypot(c.x, c.z) > 800 && !MARKETS.some(m => Math.hypot(m.x - c.x, m.z - c.z) < 5)) L.push(c); }
    L.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); const P: PortSave[] = []; for (const c of L) { if (P.length >= PORTS.length) break; if (P.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 700)) continue; P.push({ k: PORTS[P.length].id, ...findSite(g.arch, c, 0, 0) }); } g.save.ports = P; g.save.port = -1;
  }
  /** Cambia un ajuste. */
  ajusta(k: string) {
    const s = this.g.save; if (k === 'inv') this.invencible = !this.invencible; else if (k === 'hor') { this.hora = this.hora >= HORA.length - 1 ? -1 : this.hora + 1; if (this.hora >= 0) this.g.sky.day = HORA[this.hora][1]; }
    else { this.sucio = true; if (k === 'niv') mejora(s, next(NIVEL, mejoras(s))); if (k === 'ban') s.faction = next(PLAYABLE, s.faction ?? PLAYABLE[0]); if (k === 'esm') ponTrato(s, next(TRATO, trato(s))); }
  }
  oro() { this.g.save.gold = Math.max(this.g.save.gold, ORO); this.g.ui.gold(); }
  /** Al cerrar la hoja: si hace falta, vuelve a montar el barco y te deja en puerto. */
  cierra() { if (!this.sucio) return; this.sucio = false; this.cola.push(() => this.g.fade(() => { this.g.persist(); this.g.adopt(this.g.save); this.g.enterPort(); })); }
  /** Todo desbloqueado otra vez, como el primer día de pruebas. */
  todo() { const g = this.g; this.sucio = false; this.invencible = false; this.cola.push(() => g.fade(() => { this.nueva = true; g.adopt(completa(g.save)); g.enterPort(); })); }
  /** Definitivas cargadas ya; en puerto se quedan listas para cuando zarpes. */
  carga() { this.g.ult.charge = 1; this.g.mal.charge = [1, 1]; }

  // ---------- viajes ----------
  /** Delante de un muelle, mirando hacia él. */
  private frente(c: { x: number; z: number }, d: { x: number; z: number }, far: number): Sitio { const a = Math.atan2(d.x - c.x, d.z - c.z), r = Math.hypot(d.x - c.x, d.z - c.z) + far; return { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r, a: a + Math.PI }; }
  private mar(z: number): Sitio { const a = Math.atan2(PIRATE_ISLAND.x, PIRATE_ISLAND.z), d = z ? ZONES[z].from + 70 : 280; return { x: Math.sin(a) * d, z: Math.cos(a) * d, a }; }
  get sitios(): [string, string][] { return [['casa', 'Tu puerto más cercano'], ['maestros', 'Isla de los Maestros'], ['tortuga', 'Isla de la Tortuga'], ['calavera', 'Isla de la calavera'], ...MARKETS.map((m, i): [string, string] => [`m${i}`, m.name])]; }
  private sitio(id: string): Sitio {
    const g = this.g, far = 120 + g.player.L * 0.5; if (id === 'maestros') return this.frente(MASTERS_ISLAND, g.villa.isle.dock, far); if (id === 'tortuga') return this.frente(TORTUGA, g.tor.isle.dock, far); if (id === 'calavera') return this.frente(PIRATE_ISLAND, g.pirate.dock, far);
    if (id[0] === 'm') { const o = g.mercado.posts[+id.slice(1)].o, q = g.ports.berth(o, { x: 0, z: 0 }), a = o.p.yaw; return { x: q.x + Math.sin(a) * far, z: q.z + Math.cos(a) * far, a: a + Math.PI }; } return this.mar(+id);
  }
  private zarpa(at: () => Sitio, then?: () => void) { this.cola.push(() => { const s = at(); this.g.villa.spot = null; this.g.depart(0, s); then?.(); }); }
  ir(id: string) { this.cierra(); if (id === 'casa') this.cola.push(() => { if (this.g.mode !== 'puerto') this.g.fade(() => this.g.arrive('remolque')); }); else this.zarpa(() => this.sitio(id)); }
  /** Trae a un jefe: la Esmeralda, la Reina Negra o un señor del mar, cada uno a su mar. */
  provoca(id: string) {
    const g = this.g, L = LORDS.find(l => l.id === id); this.cierra(); if (L) { this.zarpa(() => this.mar(L.sea), () => g.call(L)); return; }
    if (id === 'reina') { this.zarpa(() => { g.save.queen = g.save.won = false; return this.frente(PIRATE_ISLAND, g.pirate.dock, 640); }); return; }
    // se mira al llegarle el turno: cerrar la hoja puede haberte devuelto a puerto
    const sale = () => { g.save.omen.seen = []; this.llama = true; }; this.cola.push(() => { if (g.mode === 'mar' && !g.boss) sale(); else { g.villa.spot = null; g.depart(0, this.mar(3)); this.cola.push(sale); } });
  }
  step() {
    const g = this.g; if (this.hora >= 0) g.sky.day = HORA[this.hora][1]; if (this.cola.length && !g.busy && !g.cine) this.cola.shift()!();
    if (this.llama && !g.busy) { if (g.mode !== 'mar') this.llama = false; else if (g.trip.t > 1.5 && g.esme.begin()) this.llama = false; }
  }
}
