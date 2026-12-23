import * as THREE from 'three';
import { DOCK, MARKETS, PORTS, UPGRADES, zoneAt, type PortKind } from '../core/config';
import { hullOf } from '../core/state';
import { clamp } from '../render/shared';
import { dims } from '../ships/build';
import { P } from './fx';
import type { Game } from './game';
import type { Vessel } from './vessel';
import { Outpost, findSite, isleOf } from '../world/outpost';
import type { Cell } from '../world/terrain';

const R = Math.random, q = { x: 0, z: 0 }, v = new THREE.Vector3();
/** Casas que se han ganado con las mejoras de ese oficio. */
export const tierOf = (n: number) => (n >= 24 ? 3 : n >= 12 ? 2 : n >= 4 ? 1 : 0);
/** Puertos del jugador: el de casa (-1) y los que ha fundado. */
export class Ports {
  list: Outpost[] = []; /** Isla en la que se puede fundar ahora mismo. */ site: Cell | null = null; private smokeT = 0;
  constructor(private g: Game) {}
  get i() { return this.g.save.port; } get at(): Outpost | null { return this.list[this.i] ?? null; } get yaw() { return this.at?.p.yaw ?? 0; }
  get zone() { const a = this.at; return a ? zoneAt(a.p.x, a.p.z) : 0; }
  name(i: number) { const a = this.g.save.ports[i]; return a ? PORTS.find(p => p.id === a.k)!.name : 'Casa'; }
  private levels(k: PortKind) { return UPGRADES.reduce((n, u) => n + (u.station === k ? this.g.save.up[u.id] : 0), 0); }
  private len(cls: number) { return clamp(dims(cls).L + 18, 42, 128); }
  /** Levanta en la escena los puertos de la partida guardada. */
  load() { const g = this.g, s = g.save; g.pruebas?.funda(); this.list.forEach(o => o.dispose()); this.list = []; s.ports = s.ports.filter(p => { const c = isleOf(g.arch, p); if (!c) return false; const o = new Outpost(p, c, g.arch, s.faction ?? 'noruega', this.len(hullOf(s)), tierOf(this.levels(p.k))); this.list.push(o); g.scene.add(o.root); o.root.updateMatrixWorld(true); return true; }); if (s.port >= s.ports.length) s.port = -1; }
  /** De coordenadas del muelle a coordenadas del mundo. */
  out(p: THREE.Vector3) { const a = this.at; if (a) { a.world(p.x, p.z, q); p.x = q.x; p.z = q.z; } return p; }
  stack(p: THREE.Vector3) { const a = this.at; return a ? this.out(p.set(...a.stack)) : p.set(...this.g.harbor.stack); }
  /** Los tuyos y los de las islas de comercio. */
  private get all() { return [...this.list, ...this.g.mercado.outs]; }
  /** Punto del agua donde se atraca en un muelle. */
  berth(a: Outpost, o: { x: number; z: number }) { return a.world(DOCK.x, 14 + (a.len - 18) * 0.35, o); }
  dock(i: number, o: { x: number; z: number } = { x: 0, z: 0 }) { const a = this.list[i]; if (a) return this.berth(a, o); o.x = DOCK.x; o.z = DOCK.z; return o; }
  nearest(x: number, z: number) { let b = -1, d = 1e12; for (let i = -1; i < this.list.length; i++) { this.dock(i, q); const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; b = i; } } return b; }
  safe(x: number, z: number, r: number) { for (let i = -1; i < this.list.length; i++) { this.dock(i, q); if (Math.hypot(q.x - x, q.z - z) < r) return true; } return this.g.mercado.outs.some(o => { this.berth(o, q); return Math.hypot(q.x - x, q.z - z) < r; }); }
  /** Muelle nuevo al alcance del punto: de ahí se apartan los demás barcos. */
  hit(x: number, z: number, r: number) { for (const o of this.all) { this.berth(o, q); if (Math.hypot(q.x - x, q.z - z) < r) return q; } return null; }
  dockable(p: Vessel): number | null { const i = this.nearest(p.pos.x, p.pos.z); this.dock(i, q); return Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < DOCK.r + p.L * 0.55 ? i : null; }
  /** ¿Hay una isla libre a mano para fundar? */
  look(p: Vessel) { const g = this.g; this.site = null; if (g.save.ship < 1 || g.esme.on) return; for (const c of g.arch.near(p.pos.x, p.pos.z, [])) { if (Math.hypot(c.x - p.pos.x, c.z - p.pos.z) > c.r + 34 + p.L * 0.5) continue; if (Math.hypot(c.x, c.z) < 800 || MARKETS.some(m => Math.hypot(m.x - c.x, m.z - c.z) < 5) || this.list.some(o => Math.hypot(o.p.x - c.x, o.p.z - c.z) < 420)) continue; this.site = c; return; } }
  spot() { const p = this.g.player.pos; return this.site ? findSite(this.g.arch, this.site, p.x, p.z) : null; }
  /** El muelle se alarga si el barco nuevo no cabe. */
  enter() { const a = this.at; if (a) a.fit(this.len(hullOf(this.g.save))); }
  bought(k: PortKind) { const o = this.list.find(p => p.p.k === k); if (o?.setTier(Math.min(o.tier + 1, tierOf(this.levels(k))))) this.g.ui.toast('Llegan vecinos nuevos al puerto'); }
  walls(w: Vessel, push: (nx: number, nz: number, d: number) => void) { for (const o of this.all) { if (Math.hypot(o.p.x - w.pos.x, o.p.z - w.pos.z) > o.len + 60 + w.L) continue; const y = w.body.yaw, r = w.B / 2; for (const k of [-0.44, 0, 0.44]) { const l = o.local(w.pos.x + Math.sin(y) * w.L * k, w.pos.z + Math.cos(y) * w.L * k, { x: 0, z: 0 }); for (const [x0, x1, z0, z1] of o.boxes) { const a = l.x - (x0 - r), b = x1 + r - l.x, c = z1 + 0.5 - l.z; if (a <= 0 || b <= 0 || c <= 0 || l.z < z0) continue; const m = Math.min(a, b, c), nx = m === a ? -1 : m === b ? 1 : 0, nz = m === c ? 1 : 0; o.world(nx, nz, q); push(q.x - o.p.x, q.z - o.p.z, m); } } } }
  step(dt: number) { for (const o of this.list) if (o.step(dt) && R() < dt * 5) { v.set(...o.stack); o.world(v.x + (R() - 0.5) * 30, v.z - R() * 20, q); this.knock(q.x, q.z); } }
  knock(x: number, z: number, y = 3 + R() * 6) { const g = this.g; v.set(x, y, z); g.audio.play(R() < 0.7 ? 'martillo' : R() < 0.5 ? 'madera' : 'hierro', v, 0.9, 0.7 + R() * 0.5); for (let i = 0; i < 2; i++) g.fx.add(P.polvo, v, (R() - 0.5) * 2, 0.7, (R() - 0.5) * 2, 1.8, 0.7, 3.2, 0.66, 0.6, 0.5, 0.35); }
  /** Faroles y chimeneas del puerto que tengas delante. Devuelve si hay alguno cerca. */
  ambience(dt: number, c: THREE.Vector3, lights: THREE.PointLight[], lum: number) { let near: Outpost | null = null; for (const o of this.all) { const d = Math.hypot(o.p.x - c.x, o.p.z - c.z); o.root.visible = d < 1700; if (d < 330) near = o; } if (!near) return false; this.smokeT -= dt; if (this.smokeT <= 0) { this.smokeT = 0.42; near.smokes.forEach(s => R() < 0.7 && this.g.fx.chimney(s)); } const F = [...near.fires].sort((a, b) => (a[0] - c.x) ** 2 + (a[2] - c.z) ** 2 - (b[0] - c.x) ** 2 - (b[2] - c.z) ** 2); lights.forEach((l, i) => { const f = F[i]; if (f) { l.position.set(...f); l.intensity = lum; } else l.intensity = 0; }); return true; }
}
