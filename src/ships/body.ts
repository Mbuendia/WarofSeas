import * as THREE from 'three';
import { clamp } from '../render/shared';
import { swell } from '../render/water';
import type { Hull } from './build';

const S = { h: 0, nx: 0, nz: 0 }, r = new THREE.Vector3(), F = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), tl = new THREE.Vector3(), iq = new THREE.Quaternion(), dq = new THREE.Quaternion();
interface Pt { x: number; y: number; z: number; w: number; flood: number; prev: number; wet: number }
const G = 9.81;
/** Cuerpo rígido que flota: muestrea el oleaje real bajo el casco y suma empuje, rozamiento y agua embarcada. */
export class Body {
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); q = new THREE.Quaternion(); w = new THREE.Vector3(); com = new THREE.Vector3(); pts: Pt[] = [];
  thrust = 0; steer = 0; vmax = 6; accel = 1.5; turn = 0.9; heel = 0; held = false; private ix: number; private iy: number; private iz: number; D: number; H: number; dead = false; slam = 0; private gm = 0; private B = 1; private De = 1;
  constructor(hull: Hull, z0 = -1e9, z1 = 1e9) {
    const d = hull.d, nz = Math.max(3, Math.min(9, Math.round(d.L / 6) + 2)); let sw = 0, zc = 0;
    for (let i = 0; i < nz; i++) { const z = (((i + 0.5) / nz) * 2 - 1) * d.L * 0.46; if (z < z0 || z > z1) continue; const t = hull.tz(z, 0.6), hb = Math.max(hull.half(t), d.B * 0.12); for (const s of [-1, 1]) { this.pts.push({ x: s * hb * 0.66, y: -d.D, z, w: hb, flood: 0, prev: 0, wet: 0 }); sw += hb; zc += z * hb; } }
    zc /= sw; this.pts.forEach(p => (p.w /= sw)); this.B = d.B; this.gm = Math.max(0, d.B * 0.17 - (this.pts.reduce((a, p) => a + p.w * p.x * p.x, 0) / Math.max(d.D, d.B * 0.36) - d.D)); this.De = Math.max(d.D, d.B * 0.36); /* lastre: la altura metacéntrica que falta para adrizarse */ this.com.set(0, 0, zc); const L = Math.min(d.L, z1 - z0); this.D = d.D; this.H = d.D + d.F;
    this.ix = 12 / (L * L * 0.9); this.iy = 12 / (L * L + d.B * d.B); this.iz = 9 / (d.B * d.B);
  }
  place(x: number, z: number, yaw: number) { this.pos.set(x, swell.sample(x, z, S).h, z); this.q.setFromAxisAngle(Y.set(0, 1, 0), yaw); this.vel.set(0, 0, 0); this.w.set(0, 0, 0); for (const p of this.pts) { p.prev = NaN; p.flood = 0; } }
  get yaw() { Z.set(0, 0, 1).applyQuaternion(this.q); return Math.atan2(Z.x, Z.z); }
  get speed() { return this.vel.x * Math.sin(this.yaw) + this.vel.z * Math.cos(this.yaw); }
  up() { return Y.set(0, 1, 0).applyQuaternion(this.q).y; }
  toWorld(p: THREE.Vector3) { return p.sub(this.com).applyQuaternion(this.q).add(this.pos); }
  toLocal(p: THREE.Vector3) { return p.sub(this.pos).applyQuaternion(iq.copy(this.q).invert()).add(this.com); }
  impulse(at: THREE.Vector3, j: THREE.Vector3) { this.vel.add(j); r.copy(at).sub(this.pos); this.torque(T.copy(r).cross(j)); }
  private torque(t: THREE.Vector3) { tl.copy(t).applyQuaternion(iq.copy(this.q).invert()); tl.x *= this.ix; tl.y *= this.iy; tl.z *= this.iz; this.w.add(tl.applyQuaternion(this.q)); }
  step(dt: number) {
    if (this.held) return; F.set(0, -G, 0); T.set(0, 0, 0); const c = 2 * 0.34 * Math.sqrt(G / this.De); let wet = 0; this.slam *= 0.9;
    for (const p of this.pts) {
      r.set(p.x, p.y, p.z).sub(this.com).applyQuaternion(this.q); const wx = this.pos.x + r.x, wy = this.pos.y + r.y, wz = this.pos.z + r.z, h = swell.sample(wx, wz, S, 1).h, sub = h - wy, hv = Number.isNaN(p.prev) ? 0 : clamp((h - p.prev) / dt, -8, 8); p.prev = h;
      const inn = clamp(sub / this.H, 0, 1); p.wet = inn; if (sub <= 0) continue; wet += p.w;
      const vy = this.vel.y + this.w.z * r.x - this.w.x * r.z - hv; const f = p.w * (G * Math.max(0, 1 + (Math.min(sub, this.H) - this.D) / this.De) * Math.min(1, (sub * 4) / this.D) * (1 - p.flood * 0.97) - c * vy * Math.min(1, sub / this.D)); if (vy < -2.2) this.slam = Math.max(this.slam, -vy * p.w * 3);
      F.y += f; T.x += -r.z * f; T.z += r.x * f;
      if (this.dead) { const k = p.w * 0.7 * inn; F.x -= this.vel.x * k; F.y -= this.vel.y * k * 1.6; F.z -= this.vel.z * k; }
    }
    X.set(1, 0, 0).applyQuaternion(this.q); Z.set(0, 0, 1).applyQuaternion(this.q); const l = Math.hypot(Z.x, Z.z) || 1, fx = Z.x / l, fz = Z.z / l, vf = this.vel.x * fx + this.vel.z * fz, vs = this.vel.x * fz - this.vel.z * fx, wk = Math.min(1, wet * 1.5);
    const v0 = Math.max(this.vmax, 0.1), a = this.accel * this.thrust * wk - (vf * Math.abs(vf) * 0.75 * this.accel) / (v0 * v0) - (vf * 0.25 * this.accel) / v0; F.x += fx * a; F.z += fz * a; F.x -= fz * vs * 1.3 * wk; F.z += fx * vs * 1.3 * wk;
    if (!this.dead) {
      const tw = this.turn * this.steer * (0.3 + 0.7 * clamp(Math.abs(vf) / (v0 * 0.55), 0, 1)) * (vf < -0.4 ? -0.6 : 1); this.w.y += (tw - this.w.y) * Math.min(1, 1.9 * dt);
      const roll = this.w.y * vf * 0.16 * (this.H / 3) + this.heel; T.x += Z.x * roll; T.z += Z.z * roll; T.x -= X.x * a * this.D * 0.35; T.z -= X.z * a * this.D * 0.35;
      const up = Z.z * X.x - Z.x * X.z, sn = up < -0.05 ? Math.sign(X.y || 1) : X.y, rt = -(G * (this.gm + this.B * 0.55 * clamp((0.93 - up) / 0.6, 0, 1)) * sn + (this.w.x * Z.x + this.w.y * Z.y + this.w.z * Z.z) * 0.72 / this.iz); T.x += Z.x * rt; T.y += Z.y * rt; T.z += Z.z * rt;
    } else { this.w.multiplyScalar(1 - 0.35 * dt); }
    this.vel.addScaledVector(F, dt); this.torque(T.multiplyScalar(dt)); if (this.w.lengthSq() > 9) this.w.setLength(3);
    this.pos.addScaledVector(this.vel, dt); const an = this.w.length(); if (an > 1e-6) { dq.setFromAxisAngle(tl.copy(this.w).divideScalar(an), an * dt); this.q.premultiply(dq).normalize(); }
  }
}
