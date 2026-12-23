import * as THREE from 'three';
import { MASTERS_ISLAND, SHIPS } from '../core/config';
import { CORNERS, RESIDENTS, answered, isOpen, knock, learn, lesson, shipIndex, type SpotId } from '../core/maestros';
import { clamp, wrapPi } from '../render/shared';
import { buildMasters, mastersH, type MastersIsle } from '../world/maestros';
import { P } from './fx';
import type { Game } from './game';
import type { Vessel } from './vessel';

const R = Math.random, v = new THREE.Vector3();
/** La isla de los maestros: desembarcar, llamar a las casas y lo que esconden. */
export class Villa {
  isle!: MastersIsle; /** Casa que miras de cerca. */ spot: SpotId | null = null; private step0 = 0; private beamT = 0; private smokeT = 0; private told = false;
  constructor(private g: Game) {}
  build() { this.isle = buildMasters(); this.g.scene.add(this.isle.root); this.isle.open(isOpen(this.g.save)); }
  /** Distancia de un punto a la isla. */
  dist(x: number, z: number) { return Math.hypot(x - MASTERS_ISLAND.x, z - MASTERS_ISLAND.z); }
  height(x: number, z: number) { const l = this.isle.toLocal(v.set(x, 0, z)); return mastersH(l.x, l.z); }
  /** ¿Puedes desembarcar? */
  near(p: Vessel) { return this.g.lastCombat > 3 && Math.hypot(p.pos.x - this.isle.dock.x, p.pos.z - this.isle.dock.z) < 52 + p.L * 0.5; }
  private berth(p: Vessel) { return this.isle.toWorld([3.2 + p.B / 2, 0, 92 + p.L * 0.42]); }
  land() { const g = this.g; if (g.busy) return; g.audio.play('campana'); g.fade(() => { const p = g.player, c = this.berth(p), y = this.isle.yaw; p.body.place(c.x, c.z, y); p.body.vel.set(0, 0, 0); g.ult.clear(); g.mal.clear(); g.esp.reset(); this.spot = null; this.step0 = 0; this.isle.open(isOpen(g.save)); g.persist(); g.setMode('villa'); g.jump(); }); }
  leave() { const g = this.g; if (g.busy) return; g.audio.play('campana'); g.fade(() => { this.spot = null; const p = g.player; p.body.vel.set(Math.sin(p.body.yaw) * 3, 0, Math.cos(p.body.yaw) * 3); g.yaw = p.body.yaw; g.pitch = 0.15; g.setMode('mar'); g.jump(); }); }
  /** Toca una casa o un rincón. */
  touch(id: SpotId) {
    const g = this.g; if (id === 'faro' || id === 'campana' || id === 'pozo') {
      const c = CORNERS[id], at = this.isle.spots[id]; g.audio.play(c.sound, null, 0.9); if (id === 'faro') this.beamT = 7; if (id === 'campana') for (let i = 0; i < 10; i++) g.fx.add(P.chispa, v.copy(at).setY(at.y - 7), (R() - 0.5) * 6, R() * 3, (R() - 0.5) * 6, 0.8, 0.16, 0.04, 1, 0.8, 0.4, 0.9); if (id === 'pozo') for (let i = 0; i < 14; i++) g.fx.add(P.bruma, v.copy(at).setY(at.y - 4), (R() - 0.5) * 2, 2 + R() * 3, (R() - 0.5) * 2, 1, 0.3, 1.4, 0.85, 0.95, 1, 0.5);
      this.step0 = knock(this.step0, id); if (answered(this.step0) && !isOpen(g.save)) { this.step0 = 0; g.save.notes.push('buzo'); g.persist(); this.isle.open(true); g.audio.play('listo'); g.ui.zone('Alguien descorre un cerrojo', 'Hay luz en la casa del Buzo'); const b = this.isle.spots.buzo; for (let i = 0; i < 60; i++) g.fx.add(P.chispa, v.copy(b).setY(3 + R() * 5), (R() - 0.5) * 9, 2 + R() * 6, (R() - 0.5) * 9, 1.4, 0.22, 0.04, 0.4, 0.9, 1, 1); } else g.ui.toast(c.line); return;
    }
    if (id === 'buzo' && !isOpen(g.save)) { g.audio.play('madera', null, 0.8); g.ui.toast('Nadie contesta. Dentro se oye gotear'); return; }
    this.spot = id; g.audio.play('mover'); g.startCam();
  }
  close() { if (!this.spot) return; this.spot = null; this.g.startCam(); }
  /** El vecino te enseña su receta. */
  learn(): boolean { const g = this.g, r = RESIDENTS.find(q => q.id === this.spot); if (!r || !learn(g.save, r)) { g.audio.play('no'); return false; } g.persist(); g.ui.gold(); g.audio.play('listo'); g.ui.zone(`Receta: ${SHIPS[shipIndex(r.ship)].name}`, 'Se arma en cualquier astillero tuyo'); return true; }
  /** El barco se queda en su sitio, al costado del muelle. */
  moor(p: Vessel, dt: number) { const c = this.berth(p), b = p.body, dx = c.x + Math.sin(this.isle.yaw) * b.com.z - b.pos.x, dz = c.z + Math.cos(this.isle.yaw) * b.com.z - b.pos.z, m = Math.min(1, 9 / (Math.hypot(dx, dz) + 0.01)); b.vel.x += (dx * m * 0.55 - b.vel.x * 1.15) * dt; b.vel.z += (dz * m * 0.55 - b.vel.z * 1.15) * dt; b.w.y += (-wrapPi(b.yaw - this.isle.yaw) * 0.6 - b.w.y * 1.4) * dt; b.thrust = 0; p.steer = p.row = 0; p.furl = 0.12; }
  cam(P0: THREE.Vector3, T0: THREE.Vector3) {
    const t = this.g.t, I = this.isle; if (!this.spot) { P0.set(-4 + Math.sin(t * 0.07) * 10, 58, 214); T0.set(-4, 13, 6); }
    else { const s = I.toLocal(v.copy(I.spots[this.spot])), k = this.spot === 'cohetera' || this.spot === 'alquimista' || this.spot === 'enterrador' ? 36 : 28; T0.set(s.x, s.y - 6, s.z); P0.set(s.x + k * (0.32 + Math.sin(t * 0.11) * 0.06), s.y + 4 + k * 0.12, s.z + k); P0.y = Math.max(P0.y, mastersH(P0.x, P0.z) + 4); }
    P0.applyMatrix4(I.root.matrixWorld); T0.applyMatrix4(I.root.matrixWorld);
  }
  /** Empuja al barco fuera del muelle y de la casa del Buzo. */
  walls(w: Vessel, push: (nx: number, nz: number, d: number) => void) { const I = this.isle, y = w.body.yaw, r = w.B / 2, o = v.clone(); for (const k of [-0.44, 0, 0.44]) { const l = I.toLocal(o.set(w.pos.x + Math.sin(y) * w.L * k, 0, w.pos.z + Math.cos(y) * w.L * k)); for (const [x0, x1, z1] of [[-3.6, 1.6, 133], [-20, 1.6, 99]]) { const a = l.x - (x0 - r), b = x1 + r - l.x, c = z1 + 0.5 - l.z; if (a <= 0 || b <= 0 || c <= 0 || l.z < 40) continue; const m = Math.min(a, b, c), n = o.set(m === a ? -1 : m === b ? 1 : 0, 0, m === c ? 1 : 0).transformDirection(I.root.matrixWorld); push(n.x, n.z, m); break; } } }
  ambience(dt: number, c: THREE.Vector3, lights: THREE.PointLight[], lum: number): boolean {
    const I = this.isle, D = this.dist(c.x, c.z), g = this.g; I.root.visible = D < 2300; if (D > 460) return false; this.beamT = Math.max(0, this.beamT - dt); I.beam.visible = this.beamT > 0; I.beam.rotation.y += dt * 1.1; const m = (I.beam.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial; m.opacity = 0.16 * clamp(this.beamT / 1.5);
    if ((this.smokeT -= dt) <= 0) { this.smokeT = 0.4; for (const s of I.smokes) if (R() < 0.6) { const q = I.toWorld(s); g.fx.chimney([q.x, q.y, q.z]); } } const F = I.fires.map(f => I.toWorld(f)).sort((a, b) => a.distanceToSquared(c) - b.distanceToSquared(c)); lights.forEach((l, i) => { if (F[i]) { l.position.copy(F[i]); l.intensity = lum * 1.6; } }); return true;
  }
  /** Aviso la primera vez que la ves de cerca. */
  hail(p: Vessel) { if (this.told || this.dist(p.pos.x, p.pos.z) > 620) return; this.told = true; const n = RESIDENTS.filter(r => lesson(this.g.save, r) === 'lista').length; this.g.ui.toast(n ? 'La Isla de los Maestros: alguien te espera' : 'La Isla de los Maestros, a la vista'); }
}
