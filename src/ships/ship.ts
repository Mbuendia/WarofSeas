import * as THREE from 'three';
import { MAXH, pieceDepth, pieceMaterial, sailMaterial, shipUniforms, type ShipUniforms } from '../render/mats';
import { clamp, damp, lerp, smooth, wrapPi } from '../render/shared';
import { waterH, type Water } from '../render/water';
import { Body } from './body';
import { bridge, build, dims, type Built, type Slot, type Spec } from './build';
import { Personaje } from './personaje';

const cache = new Map<string, Built>();
export const specKey = (s: Spec) => JSON.stringify({ cls: s.cls, faction: s.faction, weapon: s.weapon, guns: s.guns, age: s.age, armor: s.armor, ram: s.ram, sails: s.sails, crewless: !!s.crewless, rig: s.rig });
export const hasBuilt = (k: string) => cache.has(k);
export function putBuilt(k: string, b: Built) { cache.set(k, b); if (cache.size > 36) { const f = cache.keys().next().value!; const o = cache.get(f)!; cache.delete(f); if (!o.uses) { o.geo.dispose(); o.sails.dispose(); o.lid.dispose(); } } }
export function getBuilt(s: Spec): Built { const k = specKey(s); let b = cache.get(k); if (b) { cache.delete(k); cache.set(k, b); } else { b = build(s); putBuilt(k, b); } return b; }
const lidMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
const v = new THREE.Vector3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), ax = new THREE.Vector3();

interface MastState { hp: number; broken: boolean; ang: number; vel: number; ax: number; az: number; gone: boolean; t: number }
/** Barco visible: malla de piezas, velas, tapa contra el agua y estado de los daños. */
export class ShipView {
  root = new THREE.Group(); u: ShipUniforms; b: Built; hull: THREE.Mesh; sails: THREE.Mesh; lid: THREE.Mesh; masts: MastState[] = []; lights: THREE.PointLight[] = []; furl = 0; rowPhase = Math.random() * 6; own: THREE.BufferGeometry | null = null; scale = 1; /** Rumbo al que apuntan las torres, relativo a la proa; null = en reposo. */ aimYaw: number | null = null; /** Cuánto debe girar cada pieza sobre su sitio para apuntar. */ swing: number[] = []; drive = 0; /** Davy Jonás, si manda él. */ capitan: Personaje | null = null;
  constructor(public spec: Spec, share?: ShipView) {
    const haunt = !!dims(spec.cls).haunt; this.u = shipUniforms(haunt ? 0.94 : spec.age); this.b = share?.b ?? getBuilt(spec); const sm = sailMaterial(this.u, spec.faction, haunt);
    this.hull = new THREE.Mesh(this.b.geo, pieceMaterial(this.u)); this.hull.customDepthMaterial = pieceDepth(this.u); this.sails = new THREE.Mesh(this.b.sails, sm.mat); this.sails.customDepthMaterial = sm.depth;
    for (const m of [this.hull, this.sails]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } this.lid = new THREE.Mesh(this.b.lid, lidMat); this.lid.renderOrder = 3; this.lid.frustumCulled = false; this.root.add(this.hull, this.sails, this.lid); if (haunt && spec.faction === 'pirata') this.root.add((this.capitan = new Personaje('capitan', bridge(spec.cls), 1.55, this.u.uSplit)).root); this.initMasts();
  }
  private initMasts() { this.masts = this.b.masts.map(() => ({ hp: 1, broken: false, ang: 0, vel: 0, ax: 1, az: 0, gone: false, t: 0 })); this.u.uMast.value.forEach(m => m.identity()); this.b.turrets.forEach((t, i) => (this.u.uTur.value[i] = t.rest)); this.u.uWet.value = 0.12 + this.b.hull.d.D * 0.1; }
  /** Cambia el barco y deja solo las piezas nuevas pendientes de montar. Con full se monta entero. */
  morph(spec: Spec, full: boolean) {
    const old = new Set(this.b.tags.map(t => t.tag)); const same = this.spec.cls === spec.cls && this.spec.faction === spec.faction; this.spec = spec; this.b = getBuilt(spec); const g = this.b.geo.clone(); const at = g.getAttribute('aInf') as THREE.BufferAttribute, a = at.array as Float32Array; let n = 0;
    if (!full) { const fresh = this.b.tags.filter(t => !same || !old.has(t.tag)); fresh.sort((x, y) => x.order - y.order); const lo = fresh[0]?.order ?? 0, hi = fresh[fresh.length - 1]?.order ?? 1; const set = new Set(fresh); n = fresh.length; for (const t of this.b.tags) { const o = set.has(t) ? ((t.order - lo) / Math.max(hi - lo, 1e-3)) * 0.98 : -1; for (let i = t.from; i < t.to; i++) a[i * 4] = o; } } else n = this.b.tags.length;
    at.needsUpdate = true; this.own?.dispose(); this.own = g; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.hull.geometry = g; this.ownS?.dispose(); this.ownS = null; let sg = this.b.sails; if (!full) { sg = this.ownS = sg.clone(); const s = sg.getAttribute('aI') as THREE.BufferAttribute; for (let i = 0; i < s.count; i++) s.setX(i, -1); s.needsUpdate = true; } this.sails.geometry = sg; this.lid.geometry = this.b.lid; this.initMasts(); this.repair(); return n;
  }
  /** Rehace unas cuantas piezas ya existentes: cada mejora se ve trabajar en el casco. */
  refit(re: RegExp, max: number, sails: boolean) {
    const L = this.b.tags.filter(t => re.test(t.tag)); if (L.length > max) { L.sort(() => Math.random() - 0.5); L.length = max; } L.sort((x, y) => x.order - y.order); const g = this.b.geo.clone(), a = (g.getAttribute('aInf') as THREE.BufferAttribute).array as Float32Array; for (let i = 0; i < a.length; i += 4) a[i] = -1; L.forEach((t, i) => { const o = (i / Math.max(1, L.length)) * 0.97; for (let k = t.from; k < t.to; k++) a[k * 4] = o; });
    this.own?.dispose(); this.own = g; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.hull.geometry = g; this.ownS?.dispose(); const sg = (this.ownS = this.b.sails.clone()), s = sg.getAttribute('aI') as THREE.BufferAttribute; for (let i = 0; i < s.count; i++) s.setX(i, sails ? 0.25 + 0.6 * (i / s.count) : -1); s.needsUpdate = true; this.sails.geometry = sg; return L.length + (sails && s.count ? 6 : 0);
  }
  repair() { this.u.uHoleN.value = 0; this.u.uSHN.value = 0; this.u.uDmg.value = 0; this.initMasts(); }
  hole(p: THREE.Vector3, rad: number) { const n = this.u.uHoleN.value, H = this.u.uHoles.value; if (n < MAXH) { H[n].set(p.x, p.y, p.z, rad); this.u.uHoleN.value = n + 1; } else { const i = Math.floor(Math.random() * MAXH); if (H[i].w < rad * 1.6) H[i].set(p.x, p.y, p.z, rad); } }
  /** Cierra boquetes al reparar. */
  heal() { if (this.u.uHoleN.value > 0) this.u.uHoleN.value--; if (this.u.uSHN.value > 0 && Math.random() < 0.5) this.u.uSHN.value--; }
  sailHole(p: THREE.Vector3, rad: number) { const n = this.u.uSHN.value, i = n < 16 ? n : Math.floor(Math.random() * 16); this.u.uSH.value[i].set(p.x, p.y, p.z, rad); if (n < 16) this.u.uSHN.value = n + 1; }
  breakMast(i: number, dirX: number) { const m = this.masts[i]; if (!m || m.broken) return false; m.broken = true; m.ax = (Math.random() - 0.5) * 0.7; m.az = dirX > 0 ? -1 : 1; m.vel = 0.12; return true; }
  get sailPower() { if (!this.masts.length) return 1; const ok = this.masts.filter(m => !m.broken).length / this.masts.length; return 0.35 + 0.65 * ok; }
  update(dt: number, o: { row: number; turn: number; furl: number; steer: number; gust: number; /** Dónde está la cámara. */ eye?: THREE.Vector3; onMast?: (i: number, tip: THREE.Vector3) => void }) {
    if (o.eye) this.capitan?.update(dt, o.eye); const u = this.u; this.furl = damp(this.furl, o.furl, 1.4, dt); u.uFurl.value = 0.06 + 0.94 * this.furl; u.uFill.value = damp(u.uFill.value, 0.35 + 0.65 * o.furl, 1.2, dt); u.uGust.value = o.gust; u.uSteer.value = damp(u.uSteer.value, -o.steer, 5, dt);
    const am = clamp(Math.abs(o.row)); this.rowPhase += dt * (2.2 + am * 2.3) * (o.row < 0 ? -1 : 1) * (am > 0.02 || Math.abs(o.turn) > 0.05 ? 1 : 0); u.uRowT.value = this.rowPhase; const L = clamp(am - o.turn * 0.55 + (am < 0.05 ? 0 : 0), 0, 1), R = clamp(am + o.turn * 0.55, 0, 1); u.uRowA.value.set(damp(u.uRowA.value.x, L, 4, dt), damp(u.uRowA.value.y, R, 4, dt));
    u.uRot.value += this.drive * dt; this.b.turrets.forEach((t, i) => { const rel = this.aimYaw === null ? 0 : clamp(wrapPi(this.aimYaw - t.rest), -2.45, 2.45), a = wrapPi(u.uTur.value[i] - t.rest); u.uTur.value[i] = t.rest + a + clamp(rel - a, -1.5 * dt, 1.5 * dt); });
    const g = u.uGun.value; for (let i = 0; i < g.length; i += 2) { g[i + 1] = damp(g[i + 1], this.swing[i / 2] ?? 0, 7, dt); if (g[i] > 0) g[i] = Math.max(0, g[i] - dt * (g[i] > 0.8 ? 1.1 : 0.55)); }
    this.masts.forEach((m, i) => { if (!m.broken || m.gone) return; m.t += dt; const B = this.b.masts[i]; m.vel += Math.sin(m.ang + 0.06) * 1.5 * dt; m.ang += m.vel * dt; if (m.ang > 1.75) { m.vel *= 0.86; } const sink = Math.max(0, m.t - 5) * 1.3; ax.set(m.ax, 0, m.az).normalize(); q1.setFromAxisAngle(ax, m.ang); m1.makeTranslation(-ax.z * 0 + (m.az < 0 ? 1 : -1) * sink * 0.25, B.y + 1.1 - sink, B.z).multiply(m2.makeRotationFromQuaternion(q1)).multiply(new THREE.Matrix4().makeTranslation(0, -B.y - 1.1, -B.z)); u.uMast.value[i].copy(m1); if (o.onMast && m.ang > 1.4 && m.ang - m.vel * dt <= 1.4) o.onMast(i, v.set(0, B.h * 0.8, B.z).applyMatrix4(m1)); if (m.t > 11) { m.gone = true; u.uMast.value[i].makeScale(0, 0, 0).setPosition(0, -500, 0); } });
  }
  /** Ajusta la palada a la altura del agua de cada banda, para que la pala entre hasta el cuello y vuelva limpia. */
  fitOars(b: Body, sc: number, dt: number) {
    const B = this.b, D = this.u.uDip.value, out = B.oarLen - B.oarIn, bl = B.oarLen * 0.24, mid = B.locks[Math.floor(B.locks.length / 2)] ?? B.locks[0]; [1, -1].forEach((sd, i) => { b.toWorld(v.set(sd * (Math.abs(mid[0]) + out * 0.75), 0, mid[2]).multiplyScalar(sc)); const wy = (waterH(v.x, v.z, 0) - v.y) / sc, h = mid[1] - wy, d = Math.asin(clamp(h / (out - bl * 0.85), 0.06, 0.8)), r = Math.asin(clamp((h - 0.1 - out * 0.05) / out, -0.12, 0.7)); if (i === 0) { D.x = damp(D.x, d, 9, dt); D.y = damp(D.y, r, 9, dt); } else { D.z = damp(D.z, d, 9, dt); D.w = damp(D.w, r, 9, dt); } });
  }
  /** Punto de un remo a `x` metros del escálamo, en coordenadas del barco. Misma cuenta que oarM en la GPU. */
  oarPoint(i: number, x: number, o: THREE.Vector3) {
    const u = this.u, l = this.b.locks[i], sd = Math.sign(l[0]), am = sd > 0 ? u.uRowA.value.x : u.uRowA.value.y, D = u.uDip.value, dn = sd > 0 ? D.x : D.z, up = sd > 0 ? D.y : D.w, w = u.uRowT.value - 0.32 * Math.sin(u.uRowT.value), sw = Math.cos(w) * 0.62 * am, dp = lerp(lerp(up, dn, 0.35), lerp(up, dn, smooth(-0.4, 0.35, Math.sin(w))), am); return o.set(l[0] + sd * Math.cos(dp) * Math.cos(sw) * x, l[1] - Math.sin(dp) * x, l[2] + Math.cos(dp) * Math.sin(sw) * x);
  }
  sync(b: Body) { this.root.quaternion.copy(b.q); this.root.position.copy(v.copy(b.com).multiplyScalar(-1).applyQuaternion(b.q).add(b.pos)); this.root.scale.setScalar(this.scale); this.root.updateMatrixWorld(); }
  private ownS: THREE.BufferGeometry | null = null;
  /** Boca de la pieza en coordenadas del barco, con la torre donde esté. */
  muzzle(s: Slot): [number, number, number] { if (!s.o) return s.p; if (s.t === undefined) { const a = this.u.uGun.value[s.i * 2 + 1], c = Math.cos(a) - 1, n = Math.sin(a); return [s.p[0] + c * s.o[0] + n * s.o[2], s.p[1], s.p[2] - n * s.o[0] + c * s.o[2]]; } const t = this.b.turrets[s.t], a = this.u.uTur.value[s.t], c = Math.cos(a), n = Math.sin(a); return [t.x + c * s.o[0] + n * s.o[2], t.y + s.o[1], t.z - n * s.o[0] + c * s.o[2]]; }
  dispose() { this.root.removeFromParent(); this.capitan?.dispose(); this.own?.dispose(); this.ownS?.dispose(); (this.hull.material as THREE.Material).dispose(); (this.sails.material as THREE.Material).dispose(); this.hull.customDepthMaterial?.dispose(); this.sails.customDepthMaterial?.dispose(); }
}

/** Estela: ondas de proa, espuma en las bandas y remolino en popa. */
export function wake(w: Water, b: Body, view: ShipView, dt: number) {
  const d = view.b.hull.d, sp = b.speed, k = clamp(Math.abs(sp) / 9), B = d.B * view.scale, L = d.L * view.scale; if (b.dead) return; const fo = clamp(0.1 + B * 0.045, 0.16, 0.8), y = b.yaw, s = Math.sin(y), c = Math.cos(y), at = (lx: number, lz: number): [number, number] => [b.pos.x + s * lz + c * lx, b.pos.z + c * lz - s * lx];
  if (k > 0.05) { const f = Math.sign(sp), n = Math.min(6, 2 + Math.round(L / 14)); const [bx, bz] = at(0, f * L * 0.43); w.stamp(bx, bz, B * 0.3, 0.026 * k / (1 + B * 0.32), 0.02 * k * fo, y, B * 0.5);
    for (const q of [-1, 1]) { for (let i = 0; i < n; i++) { const z = L * (0.4 - (i / n) * 0.8), hb = view.b.hull.half(view.b.hull.tz(z)) * view.scale; const [x, zz] = at(q * (hb + 0.12 * B * 0.3), z); w.stamp(x, zz, 0.3 + B * 0.07, 0, (0.05 + 0.05 * (i === 0 ? 1.6 : 0.6)) * k * fo, y, L / n * 0.55); } }
    const [sx, sz] = at(0, -f * L * 0.47); w.stamp(sx, sz, B * 0.34, -0.02 * k / (1 + B * 0.32), 0.06 * k * fo, y, B * 0.45); }
  if (b.slam > 0.25) { const [x, z] = at(0, L * 0.42); w.stamp(x, z, B * 0.7, 0.05 * b.slam, 0.25 * Math.min(1, b.slam)); b.slam = 0; } void dt;
}
