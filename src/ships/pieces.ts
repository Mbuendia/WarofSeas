import * as THREE from 'three';
import { M } from '../render/mats';
import { rng } from '../render/shared';

export type V3 = [number, number, number];
export interface Mat { c: string; l?: number; r?: number; m?: number; e?: number }
export const C = {
  roble: { c: '#9a6d42' }, robleOsc: { c: '#5f4128' }, brea: { c: '#33261c' }, pino: { c: '#b98c58' }, cubierta: { c: '#b39468' },
  hierro: { c: '#5d5f63', l: M.hierro, r: 0.62, m: 0.85 }, bronce: { c: '#b07a35', l: M.hierro, r: 0.42, m: 0.95 }, oro: { c: '#e0a83c', l: M.hierro, r: 0.34, m: 1 },
  cuerda: { c: '#a58a5c', l: M.cuerda }, lona: { c: '#cbbd9c', l: M.lona }, piel: { c: '#c08a66', l: M.piel, r: 0.75 }, cuero: { c: '#4a2f1d', l: M.piel, r: 0.7 },
  hueso: { c: '#d9cfb4', l: M.yeso, r: 0.7 }, luz: { c: '#ffb458', l: M.piel, e: 1 }, piedra: { c: '#8f8a80', l: M.piedra }, roca: { c: '#7d776c', l: M.yeso }, yeso: { c: '#d8cdb6', l: M.yeso }, teja: { c: '#a8512f', l: M.teja }, paja: { c: '#b29a5e', l: M.paja },
} satisfies Record<string, Mat>;
const colCache = new Map<string, THREE.Color>();
const col = (h: string) => { let c = colCache.get(h); if (!c) colCache.set(h, (c = new THREE.Color(h))); return c; };

class Buf { a: Float32Array; n = 0; constructor(public size: number, cap = 4096) { this.a = new Float32Array(cap * size); }
  push(...v: number[]) { if (this.n + v.length > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } for (let i = 0; i < v.length; i++) this.a[this.n++] = v[i]; }
  done() { return this.a.slice(0, this.n); } }

/** La tripulación no vuela a su sitio como una tabla: aparece de pie. */
const CREW = new Set(['marinero', 'remero', 'timonel', 'ballestero', 'artillero', 'pirata', 'carpintero']);
/** Constructor de piezas. Cada pieza lleva orden de montaje, semilla y etiqueta, así puede volar a su sitio o saltar en pedazos. */
export class PB {
  pos = new Buf(3); nor = new Buf(3); uv = new Buf(2); col = new Buf(3); mat = new Buf(4); piv = new Buf(3); inf = new Buf(4); rig = new Buf(4); idx: number[] = [];
  tags: { tag: string; from: number; to: number; order: number }[] = [];
  armT: number[] = []; mast = 0; rigv: [number, number, number, number, number] = [0, 0, 0, 0, 0]; pivot: V3 | null = null; r = rng(11);
  mx: THREE.Matrix4 | null = null; /** Tuerce lo que se dibuja, ya en su sitio: para casas inclinadas. */ warp: ((p: V3) => V3) | null = null; private nm = new THREE.Matrix3(); private start = 0; private cur = { tag: '', order: 0, mat: C.roble as Mat, seed: 0 };
  get verts() { return this.pos.n / 3; }
  at(m: THREE.Matrix4 | null, f: () => void) { const o = this.mx; this.mx = o && m ? o.clone().multiply(m) : (m ?? o); if (this.mx) this.nm.getNormalMatrix(this.mx); f(); this.mx = o; if (o) this.nm.getNormalMatrix(o); }
  /** Abre una pieza nueva: todo lo que se dibuje dentro de f se mueve junto. */
  piece(tag: string, order: number, mat: Mat, f: () => void) {
    this.start = this.verts; this.cur = { tag, order: Math.min(0.999, Math.max(0, order)), mat, seed: this.r() + (CREW.has(tag) ? 10 : 0) }; f();
    const a = this.start, b = this.verts; if (a === b) return; let c: V3 = [0, 0, 0];
    if (this.pivot) c = this.pivot; else { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const v = this.pos.a[i * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; }
    for (let i = a; i < b; i++) { this.piv.push(c[0], c[1], c[2]); this.inf.push(this.cur.order, this.cur.seed, this.rigv[0], this.mast); this.rig.push(this.rigv[1], this.rigv[2], this.rigv[3], this.rigv[4]); }
    this.tags.push({ tag, from: a, to: b, order: this.cur.order });
  }
  use(m: Mat) { this.cur.mat = m; }
  v(p: V3, n: V3, u: number, w: number) {
    const q = this.cur.mat, c = col(q.c); let [x, y, z] = p, [a, b, d] = n;
    if (this.mx) { const e = this.mx.elements, k = this.nm.elements; [x, y, z] = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; [a, b, d] = [k[0] * a + k[3] * b + k[6] * d, k[1] * a + k[4] * b + k[7] * d, k[2] * a + k[5] * b + k[8] * d]; const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l; }
    if (this.warp) [x, y, z] = this.warp([x, y, z]);
    this.pos.push(x, y, z); this.nor.push(a, b, d); this.uv.push(u, w); this.col.push(c.r, c.g, c.b); this.mat.push((q.l ?? 0) / 255, q.r ?? 0.8, q.m ?? 0, q.e ?? 0); return this.verts - 1;
  }
  tri(a: number, b: number, c: number) {
    const P = this.pos.a, N = this.nor.a, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < 1e-14) return;
    if (nx * (N[a * 3] + N[b * 3] + N[c * 3]) + ny * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + nz * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]) < 0) this.idx.push(a, c, b); else this.idx.push(a, b, c);
  }
  /** Rejilla paramétrica con normales suaves. */
  grid(nu: number, nv: number, f: (u: number, v: number) => V3, uvf: (u: number, v: number) => [number, number], out?: (p: V3) => V3) {
    const P: V3[][] = []; for (let i = 0; i <= nu; i++) { P.push([]); for (let j = 0; j <= nv; j++) P[i].push(f(i / nu, j / nv)); }
    const s = this.verts; let flip = 1;
    const nrm = (i: number, j: number): V3 => { const a = P[Math.min(nu, i + 1)][j], b = P[Math.max(0, i - 1)][j], c = P[i][Math.min(nv, j + 1)], d = P[i][Math.max(0, j - 1)]; const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]; const n: V3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
    if (out) { const i = nu >> 1, j = nv >> 1, n = nrm(i, j), o = out(P[i][j]); if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) flip = -1; }
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { let n = nrm(i, j); if (out && !(n[0] || n[1] || n[2])) { const o = nz(out(P[i][j])); n = [o[0] * flip, o[1] * flip, o[2] * flip]; /* en los polos no hay tangente */ } const [a, b] = uvf(i / nu, j / nv); this.v(P[i][j], [n[0] * flip, n[1] * flip, n[2] * flip], a, b); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = s + i * (nv + 1) + j, b = a + nv + 1; this.tri(a, b, a + 1); this.tri(a + 1, b, b + 1); }
  }
  quad(a: V3, b: V3, c: V3, d: V3, us = 0.5) {
    const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: V3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; const n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l;
    const lu = Math.hypot(...u) * us, lw = Math.hypot(...w) * us, o = this.cur.seed * 5, s = this.v(a, n, o, o); this.v(b, n, o + lu, o); this.v(c, n, o + lu, o + lw); this.v(d, n, o, o + lw); this.tri(s, s + 1, s + 2); this.tri(s, s + 2, s + 3);
  }
  /** Viga entre dos puntos, con cantos matados. up orienta el alto. */
  beam(a: V3, b: V3, w: number, h: number, up: V3 = [0, 1, 0], taper = 1) {
    const d = nz(sub(b, a)); let x = nz(cr(up, d)); if (!isFinite(x[0])) x = [1, 0, 0]; const y = cr(d, x), k = Math.min(w, h) * 0.14, L = Math.hypot(...sub(b, a)), o = this.cur.seed * 7;
    const ring = (p: V3, s: number): V3[] => ([[w / 2 - k, h / 2], [w / 2, h / 2 - k], [w / 2, -h / 2 + k], [w / 2 - k, -h / 2], [-w / 2 + k, -h / 2], [-w / 2, -h / 2 + k], [-w / 2, h / 2 - k], [-w / 2 + k, h / 2]] as const).map(([i, j]) => [p[0] + (x[0] * i + y[0] * j) * s, p[1] + (x[1] * i + y[1] * j) * s, p[2] + (x[2] * i + y[2] * j) * s] as V3);
    const A = ring(a, 1), B = ring(b, taper); let per = 0;
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, n = nz(cr(sub(B[i], A[i]), sub(A[j], A[i]))), c = sub(A[i], a), f = n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0 ? -1 : 1, m: V3 = [n[0] * f, n[1] * f, n[2] * f], e = Math.hypot(...sub(A[j], A[i])); const s = this.v(A[i], m, o, per / 2 + o); this.v(B[i], m, o + L / 2, per / 2 + o); this.v(B[j], m, o + L / 2, (per + e) / 2 + o); this.v(A[j], m, o, (per + e) / 2 + o); this.tri(s, s + 1, s + 2); this.tri(s, s + 2, s + 3); per += e; }
    for (const [R, n] of [[A, [-d[0], -d[1], -d[2]]], [B, d]] as [V3[], V3][]) { const s = this.verts; R.forEach((p, i) => this.v(p, n, i * 0.02, i * 0.013)); for (let i = 1; i < 7; i++) this.tri(s, s + i, s + i + 1); }
  }
  box(c: V3, s: V3) { this.beam([c[0], c[1], c[2] - s[2] / 2], [c[0], c[1], c[2] + s[2] / 2], s[0], s[1]); }
  /** Tubo por una lista de puntos. */
  tube(p: V3[], r: number | ((t: number) => number), seg = 6, caps = true) {
    const n = p.length - 1, R = typeof r === 'number' ? () => r : r; let L = 0; const len = p.map((q, i) => (i ? (L += Math.hypot(...sub(q, p[i - 1]))) : 0)); const s = this.verts, us = Math.max(1, Math.round(R(0.5) * 6.283 * 1.5)); let x: V3 = [1, 0, 0];
    for (let i = 0; i <= n; i++) { const d = nz(sub(p[Math.min(n, i + 1)], p[Math.max(0, i - 1)])); if (!i) x = nz(cr(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)); const y = nz(cr(d, x)); x = nz(cr(y, d)); const rr = R(n ? i / n : 0);
      for (let j = 0; j <= seg; j++) { const a = (j / seg) * 6.28318, c = Math.cos(a), q = Math.sin(a), m: V3 = [x[0] * c + y[0] * q, x[1] * c + y[1] * q, x[2] * c + y[2] * q]; this.v([p[i][0] + m[0] * rr, p[i][1] + m[1] * rr, p[i][2] + m[2] * rr], m, len[i] / 2 + this.cur.seed * 3, (j / seg) * us * 0.5); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = s + i * (seg + 1) + j, b = a + seg + 1; this.tri(a, b, a + 1); this.tri(a + 1, b, b + 1); }
    if (caps) for (const i of [0, n]) { const d = nz(sub(p[Math.min(n, i + 1)], p[Math.max(0, i - 1)])), k = i ? 1 : -1, m: V3 = [d[0] * k, d[1] * k, d[2] * k], c = this.v(p[i], m, 0, 0), o = s + i * (seg + 1); const e = this.verts; for (let j = 0; j <= seg; j++) { const q = (o + j) * 3, P = this.pos.a; this.rawCopy(P[q], P[q + 1], P[q + 2], m); } for (let j = 0; j < seg; j++) this.tri(c, e + j, e + j + 1); }
  }
  private rawCopy(x: number, y: number, z: number, n: V3) { const o = this.mx; if (o) { const k = this.nm.elements, a = k[0] * n[0] + k[3] * n[1] + k[6] * n[2], b = k[1] * n[0] + k[4] * n[1] + k[7] * n[2], c = k[2] * n[0] + k[5] * n[1] + k[8] * n[2], l = Math.hypot(a, b, c) || 1; n = [a / l, b / l, c / l]; } const w = this.warp; this.mx = this.warp = null; this.v([x, y, z], n, x * 0.4, z * 0.4 + y * 0.4); this.mx = o; this.warp = w; }
  /** Perfil de revolución en torno a Y: [radio, y]. */
  lathe(c: V3, prof: [number, number][], seg = 12, sx = 1, sz = 1, uv = 0.5) {
    this.grid(seg, prof.length - 1, (u, v) => { const [r, y] = prof[Math.round(v * (prof.length - 1))], a = u * 6.28318; return [c[0] + Math.sin(a) * r * sx, c[1] + y, c[2] + Math.cos(a) * r * sz]; }, (u, v) => { const q = prof[Math.round(v * (prof.length - 1))]; return [u * Math.max(0.25, Math.round(Math.max(...prof.map(z => z[0])) * 6.28 * uv * 2) / 2), q[1] * uv]; }, p => [p[0] - c[0], 0.001, p[2] - c[2]]);
  }
  ball(c: V3, r: V3, seg = 10, uv = 1) { this.grid(seg, seg >> 1, (u, v) => { const a = u * 6.28318, b = v * 3.14159; return [c[0] + Math.sin(a) * Math.sin(b) * r[0], c[1] + Math.cos(b) * r[1], c[2] + Math.cos(a) * Math.sin(b) * r[2]]; }, (u, v) => [u * uv, v * uv * 0.5], p => sub(p, c)); }
  /** Barra de sección rectangular siguiendo una curva. */
  sweep(p: V3[], side: (i: number) => V3, w: number | ((t: number) => number), h: number | ((t: number) => number)) {
    const n = p.length - 1, W = typeof w === 'number' ? () => w : w, H = typeof h === 'number' ? () => h : h, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(...sub(p[i], p[i - 1])));
    const fr = p.map((q, i) => { const d = nz(sub(p[Math.min(n, i + 1)], p[Math.max(0, i - 1)])), x = nz(side(i)), y = nz(cr(d, x)); return { q, x, y, d }; }), pt = (i: number, a: number, b: number): V3 => { const f = fr[i], t = i / n, ww = W(t) / 2, hh = H(t) / 2; return [f.q[0] + f.x[0] * a * ww + f.y[0] * b * hh, f.q[1] + f.x[1] * a * ww + f.y[1] * b * hh, f.q[2] + f.x[2] * a * ww + f.y[2] * b * hh]; };
    const o = this.cur.seed * 5; for (const [a, b, c, d] of [[1, 1, 1, -1], [-1, -1, -1, 1], [1, -1, -1, -1], [-1, 1, 1, 1]]) { const wd = a === c ? H(0.5) : W(0.5); this.grid(n, 1, (u, v) => { const i = Math.round(u * n); return v < 0.5 ? pt(i, a, b) : pt(i, c, d); }, (u, v) => [L[Math.round(u * n)] / 2 + o, v * wd * 0.5 + a * 0.3 + o], q => { const f = fr[n >> 1]; return sub(q, f.q); }); }
    for (const i of [0, n]) this.quad(pt(i, 1, 1), pt(i, 1, -1), pt(i, -1, -1), pt(i, -1, 1));
  }
  /** El brazo guarda t (hombro→mano) por vértice en vez de una posición. */
  rawArm(x: number, y: number, z: number, nx: number, ny: number, t: number) { const o = this.mx; this.mx = null; this.v([x, y, z], [nx, ny, 0], t, nx * 0.1); this.mx = o; this.armT.push(this.verts - 1, t); }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), f = (n: string, b: Buf) => g.setAttribute(n, new THREE.BufferAttribute(b.done(), b.size));
    f('position', this.pos); f('normal', this.nor); f('uv', this.uv); f('aCol', this.col); f('aMat', this.mat); f('aPiv', this.piv); f('aInf', this.inf); for (let i = 0; i < this.armT.length; i += 2) this.rig.a[this.armT[i] * 4 + 3] = this.armT[i + 1]; f('aRig', this.rig);
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.idx), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
  }
}
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cr = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const nz = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const TR = (x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));

// ---------- gente ----------
const TUNICS = ['#7a5a3a', '#6b3a2a', '#4a5a4a', '#8a7a55', '#3e4a63', '#93683a', '#5a4058'], HAIR = ['#2a1a10', '#4a2c16', '#7a4a20', '#8f7a50', '#1a1512'], SKIN = ['#c89070', '#b07850', '#8a5a3a', '#d0a080', '#6e4630'];
export type Pose = 'pie' | 'rema' | 'martillo' | 'ballesta' | 'timonel' | 'sentado' | 'brazos';
/** Un marinero de cuerpo entero. En 'rema' el torso y los brazos los mueve la GPU siguiendo el remo. */
export function sailor(b: PB, tag: string, order: number, at: V3, yaw: number, pose: Pose, o: { lock?: V3[]; grip?: number[]; helmet?: boolean; tunic?: string; seed?: number; /** Color de la piel, si no es de los vivos. */ skin?: string } = {}) {
  const k = o.seed ?? Math.floor(b.r() * 1000), pick = <T,>(a: T[], n: number) => a[(k * 7 + n * 13) % a.length], skin: Mat = { c: o.skin ?? pick(SKIN, 1), l: M.piel, r: 0.68 }, tun: Mat = { c: o.tunic ?? pick(TUNICS, 2), l: M.lona }, hair: Mat = { c: pick(HAIR, 3), l: M.paja }, pant: Mat = { c: pick(['#3a2f26', '#4a4236', '#2e3236'], 4), l: M.lona }, base = b.mx, seated = pose === 'rema' || pose === 'sentado';
  const m = TR(at[0], at[1], at[2], yaw), w = (p: V3): V3 => { const v = new THREE.Vector3(...p).applyMatrix4(base ? base.clone().multiply(m) : m); return [v.x, v.y, v.z]; };
  const hip = seated ? 0.42 : 0.9, keepRig = b.rigv, keepPiv = b.pivot;
  b.at(m, () => {
    b.rigv = [0, 0, 0, 0, 0]; b.pivot = null;
    b.piece(tag, order, pant, () => {
      for (const s of [-1, 1]) { const f = s > 0 ? 0.03 : -0.05;
        if (seated) { b.use(pant); b.tube([[0.1 * s, 0.42, 0], [0.13 * s, 0.46, 0.26], [0.13 * s, 0.44, 0.45], [0.12 * s, 0.24, 0.55], [0.11 * s, 0.05, 0.62]], t => 0.085 - t * 0.03, 8); b.use(C.cuero); b.ball([0.11 * s, 0.05, 0.68], [0.05, 0.05, 0.12], 8); }
        else { b.use(pant); b.tube([[0.09 * s, 0.92, 0], [0.11 * s, 0.5, 0.03 + f], [0.115 * s, 0.1, f]], t => 0.09 - t * 0.035, 8); b.use(C.cuero); b.tube([[0.115 * s, 0.3, f], [0.115 * s, 0.06, f]], 0.062, 8); b.ball([0.12 * s, 0.045, f + 0.06], [0.052, 0.05, 0.13], 8); } }
    });
    const H = hip; b.rigv = pose === 'rema' ? [2, ...w([0, H, 0]), 0] : [7, ...w([0, H * 0.4, 0]), b.r()];
    b.piece(tag, order + 0.002, tun, () => {
      b.lathe([0, H, 0], [[0.205, seated ? -0.03 : -0.26], [0.18, -0.08], [0.158, 0.06], [0.175, 0.2], [0.2, 0.36], [0.185, 0.45], [0.1, 0.52], [0.055, 0.55]], 12, 1, 0.72, 1);
      b.use(C.cuero); b.lathe([0, H, 0], [[0.166, 0.03], [0.17, 0.05], [0.167, 0.085]], 12, 1.02, 0.76); b.use(C.bronce); b.box([0, H + 0.057, 0.13], [0.05, 0.05, 0.015]);
      b.use(skin); b.tube([[0, H + 0.5, 0], [0, H + 0.62, 0.012]], 0.052, 8); b.ball([0, H + 0.7, 0.015], [0.083, 0.115, 0.1], 14); b.ball([0, H + 0.69, 0.115], [0.016, 0.026, 0.022], 6); for (const s of [-1, 1]) { b.ball([s * 0.083, H + 0.695, 0.01], [0.012, 0.028, 0.02], 6); }
      b.use({ c: '#17110d', l: M.piel, r: 0.3 }); for (const s of [-1, 1]) b.ball([s * 0.032, H + 0.715, 0.104], [0.011, 0.009, 0.01], 6);
      b.use(hair); if (k % 3) b.ball([0, H + 0.635, 0.05], [0.066, 0.072 + (k % 5) * 0.008, 0.068], 10);
      if (o.helmet) { b.use(C.hierro); b.lathe([0, H + 0.72, 0.01], [[0.112, 0], [0.108, 0.05], [0.07, 0.13], [0.0, 0.17]], 12); b.box([0, H + 0.7, 0.115], [0.016, 0.075, 0.012]); }
      else if (k % 4 === 0) { b.use({ c: pick(TUNICS, 5), l: M.lona }); b.lathe([0, H + 0.735, 0.0], [[0.1, 0], [0.105, 0.03], [0.085, 0.085], [0, 0.12]], 10); }
      else { b.ball([0, H + 0.735, -0.018], [0.094, 0.1, 0.1], 10); }
      if (pose !== 'rema') {
        const arm = (s: number, e: V3, h: V3) => { b.use(tun); b.tube([[s * 0.18, H + 0.45, 0], [s * 0.2 + (e[0] - s * 0.2) * 0.5, (H + 0.45 + e[1]) / 2, e[2] * 0.5], e], t => 0.06 - t * 0.012, 7); b.use(skin); b.tube([e, mix3(e, h, 0.9)], t => 0.043 - t * 0.012, 7); b.ball(h, [0.036, 0.045, 0.045], 8); };
        if (pose === 'ballesta') { arm(1, [0.25, H + 0.2, 0.16], [0.06, H + 0.33, 0.42]); arm(-1, [-0.27, H + 0.18, 0.08], [-0.06, H + 0.33, 0.2]); b.use(C.robleOsc); b.beam([0, H + 0.38, 0.02], [0, H + 0.38, 0.78], 0.05, 0.06); b.use(C.hierro); b.tube([[-0.36, H + 0.4, 0.6], [-0.2, H + 0.4, 0.71], [0, H + 0.4, 0.75], [0.2, H + 0.4, 0.71], [0.36, H + 0.4, 0.6]], t => 0.018 - Math.abs(t - 0.5) * 0.016, 6); b.use(C.cuerda); b.tube([[-0.36, H + 0.4, 0.6], [0, H + 0.41, 0.3], [0.36, H + 0.4, 0.6]], 0.004, 4); }
        else if (pose === 'timonel') { arm(1, [0.3, H + 0.18, 0.12], [0.2, H + 0.16, 0.38]); arm(-1, [-0.3, H + 0.18, 0.12], [-0.12, H + 0.16, 0.38]); }
        else if (pose === 'brazos') { arm(1, [0.32, H + 0.55, 0.05], [0.28, H + 0.85, 0.08]); arm(-1, [-0.32, H + 0.55, 0.05], [-0.28, H + 0.85, 0.08]); }
        else if (pose === 'martillo') arm(-1, [-0.28, H + 0.2, 0.1], [-0.12, H + 0.12, 0.34]);
        else { arm(1, [0.27, H + 0.17, 0.02 + (k % 3) * 0.05], [0.22, H - 0.05, 0.1 + (k % 3) * 0.08]); arm(-1, [-0.27, H + 0.17, 0.02], [-0.23, H - 0.06, 0.08]); }
      }
    });
    if (pose === 'martillo') { b.rigv = [6, ...w([0.18, H + 0.45, 0]), b.r()]; b.piece(tag, order + 0.003, tun, () => { b.tube([[0.18, H + 0.45, 0], [0.24, H + 0.22, 0.1], [0.18, H + 0.1, 0.36]], t => 0.058 - t * 0.02, 7); b.use(skin); b.ball([0.18, H + 0.1, 0.38], [0.04, 0.045, 0.045], 8); b.use(C.roble); b.beam([0.18, H + 0.0, 0.4], [0.18, H + 0.42, 0.44], 0.03, 0.03); b.use(C.hierro); b.beam([0.18, H + 0.42, 0.34], [0.18, H + 0.4, 0.56], 0.07, 0.07); }); }
  });
  if (pose === 'rema' && o.lock) o.lock.forEach((L, i) => {
    const sgn = Math.sign(L[0]) || 1, g = o.grip![i], h = w([0, hip, 0]), sx = o.lock!.length > 1 ? sgn : i ? 1 : -1; const arms = o.lock!.length > 1 ? [sgn] : [-1, 1];
    for (const s of arms) { b.rigv = [3, h[0] + s * 0.18, h[1] + 0.45, h[2], 0]; b.pivot = L;
      b.piece(tag, order + 0.003, tun, () => { const N = 10, seg = 7, st = b.verts, gg = g + (o.lock!.length > 1 ? 0 : s * sgn * -0.13); for (let j = 0; j <= N; j++) { const t = j / N; b.use(t < 0.52 ? tun : skin); const r = t < 0.52 ? 0.062 - t * 0.02 : t > 0.93 ? 0.042 : 0.046 - t * 0.016; for (let q = 0; q <= seg; q++) { const a = (q / seg) * 6.28318; b.rigv[4] = t; const c = Math.cos(a), n = Math.sin(a); b.rawArm(c * r, n * r, gg, c, n, t); } } for (let j = 0; j < N; j++) for (let q = 0; q < seg; q++) { const a = st + j * (seg + 1) + q; b.idx.push(a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1); } });
    } void sx;
  });
  b.rigv = keepRig; b.pivot = keepPiv;
}
