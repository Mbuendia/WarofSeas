import * as THREE from 'three';
import { OWN, SHIPS } from '../core/config';
import { ownDmg } from '../core/state';
import { clamp, damp, wrapPi } from '../render/shared';
import { waterH } from '../render/water';
import { P } from './fx';
import type { Game } from './game';
import { Arpones } from './arpones';
import type { Vessel } from './vessel';

const R = Math.random, a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), FWD = new THREE.Vector3(0, 0, 1), CAP = 48;
/** Metros que baja el submarino, segundos de aire y lo que tarda en renovarlo. */
const HONDO = 5.4, AIRE = 14, RENUEVA = 9;
type Own = NonNullable<NonNullable<(typeof SHIPS)[number]['special']>['own']>;
interface Shell { k: 'misil' | 'torpedo'; p: THREE.Vector3; v: THREE.Vector3; t: number; wait: number; to: Vessel | null; dmg: number; yaw: number }
/** Lo que solo hacen los barcos de receta: misiles, torpedos e inmersión. */
export class Especial {
  root = new THREE.Group(); private im: Record<Shell['k'], THREE.InstancedMesh>; private L: Shell[] = [];
  /** Segundos que faltan para la próxima salva. */ reload = 0; /** Aire que queda, de 0 a 1. */ air = 1; /** Hundimiento a propósito, de 0 a 1. */ deep = 0; down = false; private told = -9;
  /** Los arpones de la Esmeralda Negra, tuyos y suyos. */ arpones: Arpones;
  constructor(private g: Game) {
    this.arpones = new Arpones(g); this.root.add(this.arpones.root);
    const mk = (pts: [number, number][], fins: number, r: number, c: string, e: string) => { const g0 = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 12); const parts = [g0.toNonIndexed()]; for (let i = 0; i < 4; i++) { const f = new THREE.BoxGeometry(0.03, 0.42, fins).toNonIndexed(); f.translate(0, pts[1][1] + 0.26, r + fins * 0.3); f.rotateY((i * Math.PI) / 2 + Math.PI / 4); parts.push(f); } const n = parts.reduce((s, x) => s + x.getAttribute('position').count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; for (const x of parts) { pos.set(x.getAttribute('position').array, o); nor.set(x.getAttribute('normal').array, o); o += x.getAttribute('position').array.length; } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.rotateX(Math.PI / 2); const im = new THREE.InstancedMesh(out, new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.4, emissive: e, emissiveIntensity: 0.25 }), CAP); im.count = 0; im.frustumCulled = false; im.castShadow = true; this.root.add(im); return im; };
    this.im = { misil: mk([[0, -1.3], [0.16, -1.3], [0.2, -1.1], [0.2, 0.8], [0.13, 1.25], [0, 1.6]], 0.36, 0.2, '#d9dcd8', '#401404'), torpedo: mk([[0, -2.1], [0.1, -2.1], [0.26, -1.4], [0.27, 1.5], [0.18, 1.85], [0, 1.95]], 0.3, 0.2, '#4b565c', '#000') };
  }
  private get sp() { return SHIPS[this.g.player.spec.cls].special; }
  /** Lanzadores del barco que llevas, si los tiene y hay artilleros. */
  get own() { const k = this.sp?.own; return k && this.g.save.weapon > 0 ? OWN[k] : null; }
  get dives() { return !!this.sp?.dive; }
  /** Bajo el agua: nadie te ve ni te da. */
  get under() { return this.deep > 0.55; }
  get ready() { const o = this.own; return o ? clamp(1 - this.reload / (o.reload * this.g.ult.reload)) : 0; }
  reset() { this.L.length = 0; this.arpones.clear(); this.reload = 0; this.air = 1; this.deep = 0; this.down = false; this.g.player.deep = 0; }
  /** Sube o baja. */
  dive() {
    const g = this.g, p = g.player; if (!this.dives || !p.alive) return; if (!this.down && this.air < 0.25) { g.ui.toast('Aún no hay aire para bajar', 'aviso'); g.audio.play('no'); return; }
    this.down = !this.down; g.audio.play('chapuzon', p.pos, 1, 0.7); if (this.down) g.audio.play('campana', p.pos, 0.5, 0.6);
  }
  /** Blancos al alcance, el fijado primero y luego los más cercanos a la mira. */
  private targets(k: Own): Vessel[] {
    const g = this.g, p = g.player, r = g.st.range * OWN[k].range, bear = k === 'torpedo' ? p.body.yaw : g.yaw, L: [number, Vessel][] = [];
    for (const e of g.enemies) { if (!e.alive || e.hidden) continue; const D = e.pos.distanceTo(p.pos) - e.L * 0.4, off = Math.abs(wrapPi(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - bear)); if (D > r || (k === 'torpedo' && off > 0.75)) continue; L.push([off * 60 + D * 0.35 - (e === g.aim.lock ? 1e4 : 0) - (e.ai.mode === 'combate' ? 25 : 0), e]); }
    return L.sort((x, y) => x[0] - y[0]).map(x => x[1]);
  }
  /** Lanza la salva si está cargada y hay a quién. */
  fire(rate = 1): boolean {
    const g = this.g, p = g.player, k = this.sp?.own, o = this.own; if (!k || !o || this.reload > 0 || !p.alive) return false; const T = this.targets(k); if (!T.length) { if (this.under && g.input.hit.has('fire') && g.t - this.told > 3) { this.told = g.t; g.ui.toast('Pon la proa hacia el blanco', 'aviso'); } return false; }
    const dmg = ownDmg(g.save, g.st); if (k === 'arpon') { this.arpones.throw({ from: p, to: T[0] === g.aim.lock ? T.slice(0, 1) : T.slice(0, 3), dmg, mine: true, n: o.n, speed: o.speed, range: g.st.range * o.range }); g.input.rumble(0.5, 0.4, 120); this.reload = (o.reload * g.ult.reload) / rate; return true; }
    const mouths = p.d.own ?? [[0, 1, p.d.L * 0.4]], one = T[0] === g.aim.lock || k === 'torpedo'; for (let i = 0; i < o.n; i++) this.L.push({ k, p: new THREE.Vector3(), v: new THREE.Vector3(...mouths[i % mouths.length]), t: 0, wait: i * (k === 'misil' ? 0.13 : 0.28), to: one ? T[0] : T[i % Math.min(3, T.length)], dmg, yaw: k === 'torpedo' ? (i - (o.n - 1) / 2) * 0.05 : R() * 6.283 });
    this.reload = (o.reload * g.ult.reload) / rate; return true;
  }
  step(dt: number) {
    const g = this.g, p = g.player; if (g.mode === 'mar') this.reload = Math.max(0, this.reload - dt); if (!this.dives || !p.alive || g.mode !== 'mar') this.down = false;
    if (this.dives && this.sp?.curse) this.air = 1; /* los ahogados no respiran */ else if (this.dives) { this.air = clamp(this.air + (this.down ? -dt / AIRE : dt / RENUEVA)); if (this.down && this.air <= 0) { this.down = false; g.ui.toast('Sin aire: a flote', 'aviso'); g.audio.play('chapuzon', p.pos, 1, 0.8); } }
    const was = this.under; this.deep = damp(this.deep, this.down ? 1 : 0, this.down ? 1.5 : 2, dt); if (this.deep < 0.004) this.deep = 0; if (p.alive) p.deep = this.deep * (this.sp?.curse ? p.view.b.topY - 8 : HONDO); /* de la Esmeralda solo asoman las puntas de los palos */
    if (was && !this.under) { const n = 7; for (let i = 0; i < n; i++) { p.world(a.set((R() - 0.5) * p.d.B, 0, (i / (n - 1) - 0.5) * p.d.L * 0.9), a); g.fx.splash(g.water, a.x, a.z, 1.5); } g.shake(0.12); }
    if (this.deep > 0.05 && this.deep < 0.95 && R() < 0.8) { p.world(a.set((R() - 0.5) * p.d.B * 1.2, 0, (R() - 0.5) * p.d.L * 0.95), a); a.y = waterH(a.x, a.z, 0) + 0.2; g.fx.add(P.bruma, a, (R() - 0.5) * 2, 1 + R() * 2, (R() - 0.5) * 2, 0.8, 0.5, 2.4, 0.9, 0.96, 1, 0.5); g.water.stamp(a.x, a.z, 1.3, (R() - 0.5) * 0.02, 0.2); }
    for (let i = this.L.length - 1; i >= 0; i--) if (!this.fly(this.L[i], dt)) this.L.splice(i, 1);
    this.arpones.step(dt);
    const n = { misil: 0, torpedo: 0 }; for (const s of this.L) if (s.wait <= 0 && n[s.k] < CAP) this.im[s.k].setMatrixAt(n[s.k]++, m.compose(s.p, q.setFromUnitVectors(FWD, a.copy(s.v).normalize()), ONE)); for (const k of ['misil', 'torpedo'] as const) { this.im[k].count = n[k]; this.im[k].instanceMatrix.needsUpdate = true; }
  }
  private launch(s: Shell) {
    const g = this.g, p = g.player; p.world(a.copy(s.v), s.p); s.p.y -= p.deep; const y = p.body.yaw + s.yaw; if (s.k === 'misil') { s.v.set(Math.sin(s.yaw) * 2.4 + p.body.vel.x, 19, Math.cos(s.yaw) * 2.4 + p.body.vel.z); g.fx.muzzle(s.p, a.set(0, 1, 0), 1.1); for (let i = 0; i < 9; i++) g.fx.add(P.humo, s.p, (R() - 0.5) * 7, 0.5 + R() * 2, (R() - 0.5) * 7, 1.6 + R(), 0.8, 3.6, 0.86, 0.86, 0.86, 0.5); g.audio.play('misil', s.p, 1, 0.9 + R() * 0.2); g.shake(0.05); }
    else { s.yaw = y; s.v.set(Math.sin(y) * 12, 0, Math.cos(y) * 12); s.p.y = waterH(s.p.x, s.p.z, 0) - 0.7; if (!this.under) g.fx.splash(g.water, s.p.x, s.p.z, 1.1); g.audio.play('chapuzon', s.p, 0.8, 1.3); } g.input.rumble(0.4, 0.3, 90);
  }
  /** Avanza un proyectil. Devuelve si sigue vivo. */
  private fly(s: Shell, dt: number): boolean {
    const g = this.g; if (s.wait > 0) { s.wait -= dt; if (s.wait > 0) return true; if (!g.player.alive) return false; this.launch(s); return true; } s.t += dt; const o = OWN[s.k];
    if (!s.to?.alive) { let best = 90; s.to = null; for (const e of g.enemies) if (e.alive) { const d = e.pos.distanceTo(s.p); if (d < best) { best = d; s.to = e; } } } const e = s.to;
    if (s.k === 'misil') {
      const sp = clamp(s.v.length() + 48 * dt, 12, o.speed); if (e) b.set(e.pos.x + e.body.vel.x * 0.3, e.pos.y + e.d.F * 0.45 * e.scale, e.pos.z + e.body.vel.z * 0.3).sub(s.p); else b.set(s.v.x, -20, s.v.z); const D = b.length(); if (D > 45) b.y += Math.min(26, D * 0.28); b.normalize(); const k = 1 - Math.exp(-(s.t < 0.4 ? 0.5 : 2.2 + s.t * 3.2) * dt); s.v.normalize().lerp(b, k).normalize().multiplyScalar(sp); s.p.addScaledVector(s.v, dt);
      a.copy(s.p).addScaledVector(s.v, -1.6 / sp); g.fx.add(P.fuego, a, -s.v.x * 0.1, -s.v.y * 0.1, -s.v.z * 0.1, 0.14, 0.75, 0.2, 1.4, 1.2, 1, 1); g.fx.add(P.humo, a, (R() - 0.5) * 0.8, 0.3, (R() - 0.5) * 0.8, 1.5 + R() * 0.8, 0.35, 1.9, 0.82, 0.83, 0.85, 0.42);
      if (this.hits(s, 1.1)) return false; if (s.p.y < waterH(s.p.x, s.p.z, 0)) { g.fx.splash(g.water, s.p.x, s.p.z, 2); g.audio.play('chapuzon', s.p, 0.7); return false; } return s.t < 9;
    }
    const sp = Math.min(o.speed, Math.hypot(s.v.x, s.v.z) + 14 * dt); if (e) { const D = Math.hypot(e.pos.x - s.p.x, e.pos.z - s.p.z), T = D / sp; s.yaw += clamp(wrapPi(Math.atan2(e.pos.x + e.body.vel.x * T - s.p.x, e.pos.z + e.body.vel.z * T - s.p.z) - s.yaw), -1.1 * dt, 1.1 * dt); } s.v.set(Math.sin(s.yaw) * sp, 0, Math.cos(s.yaw) * sp); s.p.addScaledVector(s.v, dt); const wy = waterH(s.p.x, s.p.z, 0); s.p.y = wy - 0.55; g.water.stamp(s.p.x, s.p.z, 0.7, 0.015 * (R() - 0.3), 0.3); if (R() < 0.6) g.fx.add(P.bruma, a.set(s.p.x - s.v.x * 0.06, wy + 0.1, s.p.z - s.v.z * 0.06), (R() - 0.5), 0.5, (R() - 0.5), 0.9, 0.3, 1.2, 0.92, 0.97, 1, 0.45);
    return !this.hits(s, 0.6) && s.t < 12;
  }
  private hits(s: Shell, r: number): boolean {
    const g = this.g; for (const e of g.enemies) { if (!e.alive) continue; b.copy(s.p); if (s.k === 'torpedo') b.y = Math.max(b.y, e.pos.y - e.d.D * 0.35 * e.scale); let h = e.probe(b, r); if (h?.at === 'vela') h = null; if (!h && s.k === 'misil' && Math.hypot(e.pos.x - s.p.x, e.pos.z - s.p.z) < e.B * 0.5 + 0.8 && Math.abs(s.p.y - e.pos.y) < e.d.F * e.scale + 2) h = { at: 'casco', l: e.local(b).clone(), i: 0 }; if (!h) continue;
      e.wound(h.l, s.dmg / e.hpMax, 'granada', g.env); const n = a.set(e.pos.x - s.p.x, 0, e.pos.z - s.p.z).normalize().negate().clone(); g.fx.blast(s.p.clone(), n, s.k === 'misil' ? 1.5 : 1.8); g.audio.play('explosion', s.p, 0.9, 1.1); if (s.k === 'torpedo') { g.fx.splash(g.water, s.p.x, s.p.z, 4.5); for (let i = 0; i < 16; i++) g.fx.add(P.bruma, s.p, (R() - 0.5) * 7, 9 + R() * 13, (R() - 0.5) * 7, 1 + R() * 0.9, 1.4, 5, 0.92, 0.97, 1, 0.55); e.body.vel.y += 1.6; e.ai.stun = Math.max(e.ai.stun, 0.8); } if (g.st.burn > 0) { e.burn = 4; e.burnDps = Math.min(e.burnDps + (s.dmg * g.st.burn) / 4, (s.dmg * 8 * g.st.burn) / 4); }
      g.shake(0.1); g.hurtEnemy(e, s.dmg, s.p.clone(), false, 'canon'); return true; }
    return false;
  }
}
