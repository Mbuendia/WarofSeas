import * as THREE from 'three';
import { clamp } from '../render/shared';
import { waterH } from '../render/water';
import type { V3 } from '../ships/pieces';
import { P } from './fx';
import type { Game } from './game';
import type { Vessel } from './vessel';

const R = Math.random, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), m = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), FWD = new THREE.Vector3(0, 0, 1);
const CAP = 40, LINKS = 30;
/** Parte del daño que hace al clavarse; el resto lo arranca la cadena mientras tira. */
const STAB = 0.4, HOOK = 3;
interface Arpon { from: Vessel; mouth: V3; p: THREE.Vector3; v: THREE.Vector3; t: number; wait: number; life: number; to: Vessel | null; aim: THREE.Vector3 | null; dmg: number; mine: boolean; speed: number; hook: Vessel | null; l: THREE.Vector3; acc: number; tick: number; back: number }
export interface Volley { from: Vessel; to: Vessel[]; dmg: number; mine: boolean; n: number; speed: number; range: number; /** Error de puntería en metros. Sin él, buscan solos el casco. */ miss?: number }

/** Arpones de ánimas: se clavan, tiran de la presa con una cadena de otro mundo y le arrancan el resto de la vida. Los lanza la Esmeralda Negra, sea de quien sea. */
export class Arpones {
  root = new THREE.Group(); private L: Arpon[] = []; private head: THREE.InstancedMesh; private link: THREE.InstancedMesh;
  constructor(private g: Game) {
    const tip = new THREE.LatheGeometry([[0, -1.7], [0.05, -1.7], [0.07, 0.7], [0.2, 0.75], [0.12, 1.1], [0, 1.9]].map(p => new THREE.Vector2(p[0], p[1])), 7).toNonIndexed(), parts: THREE.BufferGeometry[] = [tip]; for (let i = 0; i < 3; i++) { const f = new THREE.ConeGeometry(0.09, 0.95, 4).toNonIndexed(); f.rotateZ(2.55); f.translate(0.3, 0.62, 0); f.rotateY((i * Math.PI * 2) / 3); parts.push(f); }
    const n = parts.reduce((s, x) => s + x.getAttribute('position').count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; for (const x of parts) { pos.set(x.getAttribute('position').array, o); nor.set(x.getAttribute('normal').array, o); o += x.getAttribute('position').array.length; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.rotateX(Math.PI / 2); G.scale(1.5, 1.5, 1.5);
    const mk = (geo: THREE.BufferGeometry, color: string, k: number, cap: number) => { const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.5, emissive: '#36f59a', emissiveIntensity: k }), cap); im.count = 0; im.frustumCulled = false; this.root.add(im); return im; };
    this.head = mk(G, '#56665c', 0.9, CAP); this.link = mk(new THREE.TorusGeometry(0.26, 0.075, 5, 8).scale(0.72, 1, 1).rotateX(Math.PI / 2), '#2e3a36', 0.55, CAP * LINKS);
  }
  clear() { this.L.length = 0; }
  /** Enganchado por algún arpón. */
  holds(v: Vessel) { return this.L.some(s => s.hook === v); }
  throw(o: Volley) {
    if (!o.to.length) return; const M = o.from.d.own ?? [[0, 2, 0]];
    for (let i = 0; i < o.n; i++) {
      const e = o.to[i % o.to.length], s = o.from.local(e.pos, a).x >= 0 ? 1 : -1, side = M.filter(p => p[0] * s > 0), K = side.length ? side : M; let aim: THREE.Vector3 | null = null;
      if (o.miss !== undefined) { const D = e.pos.distanceTo(o.from.pos), T = D / o.speed + i * 0.16, k = 0.2 + R() * 0.9, z = (R() - 0.5) * e.L * 0.7, y = e.body.yaw; aim = new THREE.Vector3(e.pos.x + e.body.vel.x * T * k + Math.sin(y) * z + (R() - 0.5) * o.miss, e.pos.y + e.d.F * 0.3 * e.scale, e.pos.z + e.body.vel.z * T * k + Math.cos(y) * z + (R() - 0.5) * o.miss); }
      this.L.push({ from: o.from, mouth: K[Math.floor(i / o.to.length) % K.length], p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, wait: i * 0.16, life: (o.range * 1.25) / o.speed + 0.4, to: e, aim, dmg: o.dmg, mine: o.mine, speed: o.speed, hook: null, l: new THREE.Vector3(), acc: 0, tick: 0, back: 0 });
    }
  }
  private muzzle(s: Arpon, o: THREE.Vector3) { s.from.world(o.set(s.mouth[0], s.mouth[1], s.mouth[2]), o); if (s.from.deep > 0) { o.y -= s.from.deep; const w = waterH(o.x, o.z, 0) - 1; if (o.y < w && s.from.deep > 4) o.y = w; } return o; }
  private hurt(s: Arpon, e: Vessel, n: number) { const g = this.g; if (e === g.player) g.hurtPlayer(n, s.from); else if (s.mine) g.hurtEnemy(e, n, s.p.clone(), false, 'canon'); }
  private fly(s: Arpon, dt: number): boolean {
    const g = this.g; if (s.wait > 0) { s.wait -= dt; if (s.wait > 0) return true; if (!s.from.alive || !s.to?.alive) return false; this.muzzle(s, s.p); const T = s.aim ?? b.set(s.to.pos.x, s.to.pos.y + s.to.d.F * 0.35 * s.to.scale, s.to.pos.z); s.v.copy(T).sub(s.p); const D = s.v.length(); s.v.setLength(s.speed); if (!s.mine) s.v.y += (1.5 * D) / s.speed; /* lo que caerá por el camino */ g.audio.play('arpon', s.p, s.mine ? 0.8 : 1, 0.9 + R() * 0.25); if (s.from.deep > 4) g.fx.splash(g.water, s.p.x, s.p.z, 1.6); for (let i = 0; i < 8; i++) g.fx.add(P.bruma, s.p, s.v.x * 0.08 + (R() - 0.5) * 4, R() * 2, s.v.z * 0.08 + (R() - 0.5) * 4, 0.9, 0.5, 2.6, 0.45, 1, 0.75, 0.4); if (s.mine) g.shake(0.03); return true; }
    s.t += dt;
    if (s.back > 0) { s.back -= dt; this.muzzle(s, a); s.p.lerp(a, 1 - Math.exp(-9 * dt)); return s.back > 0; }
    if (s.hook) { const e = s.hook; if (!e.alive || !s.from.alive || s.t > HOOK || e.hidden) { s.hook = null; s.back = 0.5; return true; } s.p.copy(e.world(s.l, a)); s.v.copy(s.p).sub(this.muzzle(s, b)); const D = s.v.length() || 1, pull = clamp((D - 30) / 40) * 2.4 * clamp(30 / e.L, 0.3, 1.2); e.body.vel.x -= (s.v.x / D) * pull * dt + e.body.vel.x * 0.12 * dt; e.body.vel.z -= (s.v.z / D) * pull * dt + e.body.vel.z * 0.12 * dt; s.acc += ((s.dmg * (1 - STAB)) / HOOK) * dt; if ((s.tick -= dt) <= 0) { s.tick = 0.5; this.hurt(s, e, s.acc); s.acc = 0; g.debris.planks(s.p, a.copy(s.v).multiplyScalar(-1 / D).setY(0.4), 2, 0.5, 3, e.d.k >= 9); g.audio.play('cadena', s.p, 0.35, 0.8 + R() * 0.4); } return true; }
    if (s.mine && s.to?.alive && !s.to.hidden) { const e = s.to, T = s.p.distanceTo(e.pos) / s.speed; b.set(e.pos.x + e.body.vel.x * T, e.pos.y + e.d.F * 0.35 * e.scale, e.pos.z + e.body.vel.z * T).sub(s.p).setLength(s.speed); s.v.lerp(b, 1 - Math.exp(-7 * dt)).setLength(s.speed); } else s.v.y -= 3 * dt;
    s.p.addScaledVector(s.v, dt); if (R() < 0.6) g.fx.add(P.chispa, s.p, (R() - 0.5) * 2, (R() - 0.5) * 2, (R() - 0.5) * 2, 0.5, 0.2, 0.04, 0.25, 1, 0.6, 0.9);
    const T = s.mine ? g.enemies : g.esp.under ? [] : [g.player]; for (const e of T) { if (!e.alive || e.hidden) continue; const h = e.probe(s.p, 0.7); if (!h || h.at === 'vela') continue; const l = h.at === 'casco' ? h.l : e.local(s.p, a); s.l.copy(l); s.hook = e; s.t = 0; s.tick = 0.5; e.wound(s.l, clamp(s.dmg / e.hpMax, 0.02, 0.3), 'lanza', g.env); g.audio.play('cadena', s.p, 0.9, 1); for (let i = 0; i < 14; i++) g.fx.add(P.chispa, s.p, (R() - 0.5) * 12, R() * 8, (R() - 0.5) * 12, 0.6, 0.18, 0.04, 0.25, 1, 0.6, 1); this.hurt(s, e, s.dmg * STAB); return true; }
    if (s.t > 0.25 && s.p.y < waterH(s.p.x, s.p.z, 0)) { g.fx.splash(g.water, s.p.x, s.p.z, 1.1); g.audio.play('chapuzon', s.p, 0.4, 1.5); s.back = 0.5; return true; } if (s.t > s.life) s.back = 0.5; return true;
  }
  step(dt: number) {
    for (let i = this.L.length - 1; i >= 0; i--) if (!this.fly(this.L[i], dt)) this.L.splice(i, 1);
    let n = 0, k = 0; for (const s of this.L) { if (s.wait > 0 || n >= CAP) continue; this.muzzle(s, a); b.copy(s.p).sub(a); const D = b.length(); if (D < 0.5) continue; q.setFromUnitVectors(FWD, s.back > 0 ? b.divideScalar(D) : c.copy(s.v).normalize()); this.head.setMatrixAt(n++, m.compose(s.p, q, ONE)); c.copy(s.p).addScaledVector(c.set(0, 0, 1).applyQuaternion(q), -2.4); b.copy(c).sub(a);
      // la cadena cuelga un poco y sus eslabones van girados uno sí y otro no
      const N = Math.max(4, Math.min(LINKS, Math.round(D / 0.9))), sag = (s.hook ? 0.02 : 0.06) * D, sz = clamp(D / N / 0.62, 0.8, 5); q.setFromUnitVectors(FWD, b.normalize()); const len = c.distanceTo(a); for (let i = 0; i < N; i++) { const f = (i + 0.5) / N; c.copy(a).addScaledVector(b, len * f); c.y -= Math.sin(f * Math.PI) * sag + Math.sin(f * 24 - s.t * 22) * (s.hook ? 0.08 : 0.25); spin.setFromAxisAngle(FWD, i % 2 ? Math.PI / 2 : 0).premultiply(q); this.link.setMatrixAt(k++, m.compose(c, spin, v1.set(1.1, 1.1, sz))); } }
    this.head.count = n; this.link.count = k; this.head.instanceMatrix.needsUpdate = this.link.instanceMatrix.needsUpdate = true;
  }
}
const v1 = new THREE.Vector3();
