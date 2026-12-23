import * as THREE from 'three';
import { SHIPS, WEAPONS, caste, type FactionId } from '../core/config';
import { clamp, damp, smooth, wrapPi } from '../render/shared';
import { waterH } from '../render/water';
import { dims, type Slot, type Spec } from '../ships/build';
import { warm } from '../ships/forge';
import type { Game, Mode } from './game';
import { Vessel } from './vessel';

const AT = { x: 215, z: 330, yaw: 1.1 }, v = new THREE.Vector3();
/** Mejor arma que admite un casco. */
export const bestWeapon = (cls: number) => WEAPONS.reduce((a, w, i) => (w.minShip <= caste(cls) ? i : a), 0);
/** Dársena de exposición: cualquier barco del juego, flotando en agua abierta y listo para navegar, disparar o hundirse. */
export class Gallery {
  on = false; v: Vessel | null = null; spec: Spec = { cls: 0, faction: 'noruega', weapon: 1, guns: 1, age: 0.12, armor: 1, ram: 1, sails: 2 }; yaw = 2.3; pitch = 0.13; zoom = 1; sail = false; building = -1; dur = 1; loading = false; private from: Mode = 'titulo'; private gone = 0; private want = '';
  constructor(private g: Game) {}
  open(cls: number, faction: FactionId) { const g = this.g; if (g.busy || this.on) return; this.from = g.mode; g.fade(() => { this.on = true; g.clearSea(); g.setMode('galeria'); this.yaw = 2.3; this.zoom = 1; this.show(cls, faction); }, 0.35); }
  close() { const g = this.g; if (!this.on) return; g.fade(() => { this.on = false; this.v?.dispose(); this.v = null; g.shots.list.length = 0; g.debris.clear(); if (this.from === 'puerto') g.enterPort(); else g.setMode('titulo'); }, 0.35); }
  /** Cambia de barco, de bandera o de arma. Un casco nuevo se monta a la vista. */
  show(cls: number, faction = this.spec.faction, weapon = bestWeapon(cls), build = true) {
    const c = SHIPS[cls], spec: Spec = { cls, faction, weapon, guns: weapon ? c.gunsMax : 0, age: cls ? 0.12 : 0.4, armor: cls ? 1 : 0, ram: cls ? 1 : 0, sails: 2 }, key = JSON.stringify(spec); this.want = key; this.loading = true;
    const go = () => { if (this.want !== key || !this.on) return; this.loading = false; const o = this.v, at = o && o.alive ? { x: o.pos.x, z: o.pos.z, yaw: o.body.yaw, sp: o.body.speed } : { ...AT, sp: 0 }; this.spec = spec; o?.dispose(); if (o && !o.alive) this.g.debris.clear(); const n = (this.v = new Vessel(spec, this.g.scene, 1e6, null)); n.body.vmax = c.speed; n.body.accel = c.accel; n.body.turn = c.turn; n.body.place(at.x, at.z, at.yaw); n.body.vel.set(Math.sin(at.yaw) * at.sp, 0, Math.cos(at.yaw) * at.sp); n.furl = n.view.furl = this.sail ? 1 : 0.75; this.gone = 0; if (build) this.rebuild(); }; void warm(spec).then(go, go);
  }
  rebuild() { const n = this.v; if (!n || !n.alive) { this.show(this.spec.cls, this.spec.faction, this.spec.weapon); return; } n.view.morph(n.spec, true); n.view.u.uBuild.value = 0; n.view.u.uFrom.value.set(n.d.B * 0.5 + 9, 1, -n.d.L * 0.2); this.building = 0; this.dur = clamp(2.6 + n.d.L * 0.045, 2.8, 7.5); }
  fire() { const n = this.v; if (!n?.alive || this.building >= 0) return; const side = Math.sin(wrapPi(this.yaw + Math.PI - n.body.yaw)) > 0 ? -1 : 1, w = WEAPONS[n.spec.weapon], a = n.body.yaw + (side * Math.PI) / 2, D = Math.max(30, w.range * 0.8); n.view.aimYaw = (side * Math.PI) / 2; n.fireSide(side, (s: Slot) => v.set(n.pos.x + Math.sin(a) * D + Math.sin(n.body.yaw) * s.p[2] * 0.9, 0, n.pos.z + Math.cos(a) * D + Math.cos(n.body.yaw) * s.p[2] * 0.9).clone(), n.view.b.turrets.length ? 2.2 : 1.2); if (n.view.b.turrets.length) n.queue.forEach(q => (q.t += 1.1)); }
  sink() { const n = this.v; if (!n?.alive) return; n.view.u.uBuild.value = 1; this.building = -1; n.sink(this.g.env); this.gone = 0; }
  step(dt: number) {
    const n = this.v; if (!n) return; if (!n.alive) { this.gone += dt; if (!n.dead) n.update(dt, this.g.env, () => {}); if (this.gone > 13 && !this.loading) this.show(this.spec.cls, this.spec.faction, this.spec.weapon); return; }
    if (this.building >= 0) { this.building += dt; const k = clamp(this.building / this.dur); n.view.u.uBuild.value = k; n.view.lid.visible = k > 0.62; /* la máscara que quita el agua del casco, solo con las tablas puestas */ this.g.knock(this, dt * 0.8, n); if (this.building > this.dur) this.building = -1; }
    const go = this.sail && this.building < 0; n.body.thrust = go ? 0.85 : 0; n.steer = damp(n.steer, go ? 0.22 : 0, 2, dt); n.row = damp(n.row, go ? 1 : 0, 2, dt); n.furl = go ? 1 : 0.75; if (!go) { n.body.vel.x *= 1 - 0.4 * dt; n.body.vel.z *= 1 - 0.4 * dt; } if (n.reloadT[0] <= 0 && n.reloadT[1] <= 0) n.view.aimYaw = null;
    n.update(dt, this.g.env, (s, a) => this.g.shoot(n, s, a, false));
  }
  hammer = 0;
  cam(P0: THREE.Vector3, T0: THREE.Vector3) { const d = dims(this.spec.cls), n = this.v, c = n ? (n.halves[0]?.body.pos ?? n.pos) : v.set(AT.x, 0, AT.z), H = Math.max(d.F + 1.6, ...d.masts.map(m => m.h)), a = this.g.cam.aspect, k = (Math.max(d.L * 1.14 * Math.max(1, (1.7 / a) * (a < 1 ? 0.62 : 1)), H * (this.spec.cls === 1 ? 2.4 : 1.95)) + 3.5) * this.zoom, s = Math.cos(this.pitch), ty = lerpY(d.F * 0.4, H * 0.34, smooth(3, 12, H)); T0.set(c.x, ty, c.z); P0.set(c.x + Math.sin(this.yaw) * s * k, ty + Math.sin(this.pitch) * k + 0.6, c.z + Math.cos(this.yaw) * s * k); P0.y = Math.max(P0.y, waterH(P0.x, P0.z, 0) + 0.8); }
}
const lerpY = (a: number, b: number, t: number) => a + (b - a) * t;
