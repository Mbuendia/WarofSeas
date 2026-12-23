import * as THREE from 'three';
import { clamp, lerp, smooth } from '../render/shared';
import { add, cr, nz, sub, type V3 } from './pieces';

/** Superficies que sabe pintar el material de las figuras (src/render/figura.ts). */
export const S = { piel: 0, costra: 1, quitina: 2, metal: 3, cuero: 4, lino: 5, coral: 6, ojo: 7, pelo: 8, madera: 9, tez: 10 } as const;
/** Partes que se mueven enteras. */
export const H = { cuerpo: 0, cabeza: 1, brazo: 2, pinza: 3, mano: 4 } as const;
export const HUESOS = 5;

const col = new Map<string, V3>();
/** Color en sRGB de 0 a 1: la figura se pinta así y el material lo pasa a lineal. */
export const tono = (h: string): V3 => { let c = col.get(h); if (!c) { const n = parseInt(h.slice(1), 16); col.set(h, (c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255])); } return c; };
export const mezcla = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const hash = (x: number, y: number, z: number) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Ruido suave de 0 a 1 en el espacio. */
export function ruido(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  return lerp(lerp(lerp(hash(i, j, k), hash(i + 1, j, k), u), lerp(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), lerp(lerp(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), lerp(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}

/** Un pegote de barro: elipsoide, palo de dos radios, caja redondeada o aro. */
class Pegote {
  /** Giro inverso, para pasar del mundo al pegote. */ m: number[] | null = null; /** Esfera que lo contiene. */ R = 0; x = 0; y = 0; z = 0;
  constructor(public k: 0 | 1 | 2 | 3, public a: V3, public b: V3, public r1: number, public r2: number, public s: number, public c: V3, public cut: boolean, rot?: V3) {
    if (rot) { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ')).elements; this.m = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]]; }
    if (k === 1) { this.x = (a[0] + b[0]) / 2; this.y = (a[1] + b[1]) / 2; this.z = (a[2] + b[2]) / 2; this.R = Math.hypot(...sub(b, a)) / 2 + Math.max(r1, r2); } else { [this.x, this.y, this.z] = a; this.R = k === 0 ? Math.max(...b) : k === 2 ? Math.hypot(...b) : r1 + r2; }
  }
  d(x: number, y: number, z: number): number {
    const a = this.a, b = this.b; x -= a[0]; y -= a[1]; z -= a[2];
    if (this.k === 1) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = clamp((x * ux + y * uy + z * uz) / (ux * ux + uy * uy + uz * uz || 1)); x -= ux * t; y -= uy * t; z -= uz * t; return Math.sqrt(x * x + y * y + z * z) - this.r1 - (this.r2 - this.r1) * t; }
    const m = this.m; if (m) { const X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z; z = m[6] * x + m[7] * y + m[8] * z; x = X; y = Y; }
    if (this.k === 0) { const p = x / b[0], q = y / b[1], r = z / b[2], k0 = Math.sqrt(p * p + q * q + r * r); if (k0 < 1e-5) return -Math.min(b[0], b[1], b[2]); const u = p / b[0], v = q / b[1], w = r / b[2]; return (k0 * (k0 - 1)) / Math.sqrt(u * u + v * v + w * w); }
    if (this.k === 2) { const o = this.r1, p = Math.abs(x) - b[0] + o, q = Math.abs(y) - b[1] + o, r = Math.abs(z) - b[2] + o, X = Math.max(p, 0), Y = Math.max(q, 0), Z = Math.max(r, 0); return Math.sqrt(X * X + Y * Y + Z * Z) + Math.min(Math.max(p, q, r), 0) - o; }
    const q = Math.sqrt(x * x + z * z) - this.r1; return Math.sqrt(q * q + y * y) - this.r2;
  }
}
interface Op { /** Color. */ c?: string; /** Cuánto se funde con lo que ya hay, en metros. */ s?: number; /** Quita barro en vez de ponerlo. */ cut?: boolean; rot?: V3 }
/** Modelado por fusión: se suman y se quitan pegotes, y al final sale una sola piel sin costuras. */
export class Barro {
  L: Pegote[] = []; s = 0.02; c = '#808080'; /** Relieve añadido, en metros, y su máximo. */ rug: ((x: number, y: number, z: number) => number) | null = null; alto = 0; private o: V3 = [0, 0, 0]; rgb: V3 = [0, 0, 0];
  private add(k: 0 | 1 | 2 | 3, a: V3, b: V3, r1: number, r2: number, o: Op) { this.L.push(new Pegote(k, a, b, r1, r2, Math.max(1e-4, o.s ?? this.s), tono(o.c ?? this.c), !!o.cut, o.rot)); return this; }
  bola(c: V3, r: V3 | number, o: Op = {}) { return this.add(0, c, typeof r === 'number' ? [r, r, r] : r, 0, 0, o); }
  palo(a: V3, b: V3, r1: number, r2 = r1, o: Op = {}) { return this.add(1, a, b, r1, r2, o); }
  caja(c: V3, r: V3, canto: number, o: Op = {}) { return this.add(2, c, r, canto, 0, o); }
  aro(c: V3, R: number, r: number, o: Op = {}) { return this.add(3, c, [0, 0, 0], R, r, o); }
  /** Cadena de palos por una curva. */
  hilo(p: V3[], r: number | ((t: number) => number), o: Op = {}) { const f = typeof r === 'number' ? () => r : r, n = p.length - 1; for (let i = 0; i < n; i++) this.palo(p[i], p[i + 1], f(i / n), f((i + 1) / n), o); return this; }
  /** Distancia a la piel. Con `tinta` deja además el color en `rgb`. */
  d(x: number, y: number, z: number, L = this.L, tinta = false): number {
    let d = 1e3, r = 0, g = 0, b = 0;
    for (let i = 0; i < L.length; i++) { const p = L[i], e = p.d(x, y, z), s = p.s; if (p.cut) { const n = -e, h = Math.max(s - Math.abs(d - n), 0) / s; if (tinta && n > d - s) { const k = clamp(0.5 + (n - d) / (2 * s)); r += (p.c[0] - r) * k; g += (p.c[1] - g) * k; b += (p.c[2] - b) * k; } d = Math.max(d, n) + h * h * s * 0.25; } else { const h = Math.max(s - Math.abs(d - e), 0) / s; if (tinta) { const k = clamp(0.5 + (d - e) / (2 * s)); r += (p.c[0] - r) * k; g += (p.c[1] - g) * k; b += (p.c[2] - b) * k; } d = Math.min(d, e) - h * h * s * 0.25; } }
    if (this.rug && Math.abs(d) < 0.12) d -= this.rug(x, y, z); if (tinta) { this.rgb[0] = r; this.rgb[1] = g; this.rgb[2] = b; } return d;
  }
  /** Hacia fuera, por diferencias. */
  grad(x: number, y: number, z: number, e = 0.003, L = this.L): V3 { const a = this.d(x + e, y - e, z - e, L), b = this.d(x - e, y - e, z + e, L), c = this.d(x - e, y + e, z - e, L), f = this.d(x + e, y + e, z + e, L), o = this.o; o[0] = a - b - c + f; o[1] = -a - b + c + f; o[2] = -a + b - c + f; const l = Math.hypot(o[0], o[1], o[2]) || 1; return [o[0] / l, o[1] / l, o[2] / l]; }
  /** Saca el punto fuera de la pieza, dejando `r` de holgura. */
  fuera(p: V3, r: number): V3 { for (let i = 0; i < 2; i++) { const e = r - this.d(p[0], p[1], p[2]); if (e <= 0) break; p = add(p, this.grad(p[0], p[1], p[2], 0.01), e); } return p; }
}
export interface Lamina { /** Color por cara. */ c: string | ((u: number, v: number) => V3); /** Forro; sin él se ve la misma tela por detrás. */ rev?: string; rs?: number; /** Cuánto falta para el borde roto: 0 entero, 1 en el filo. */ roto?: (u: number, v: number) => number; /** Vaivén: cuánto y con qué fase. */ mece?: (u: number, v: number) => [number, number, number]; grueso?: number }

/** Figura en construcción: une barro, tubos y telas en una sola malla con su sombra propia ya cocida. */
export class Figura {
  pos: number[] = []; nor: number[] = []; tin: number[] = []; sup: number[] = []; mov: number[] = []; idx: number[] = []; ao: Float32Array | null = null;
  /** Superficie, brillo propio, hueso y cuánta costra (0 a 1) lleva lo que se pinta a continuación. */ m = 0; luz = 0; h = 0; mar = 0.7; roto = 0; mece: V3 = [0, 0, 0];
  /** q: 1 de cerca; más alto, malla más basta para verla de lejos. */
  constructor(public q = 1) {}
  private mx: THREE.Matrix4 | null = null; private nm = new THREE.Matrix3();
  get n() { return this.pos.length / 3; }
  /** Todo lo que se modele dentro de f queda girado y puesto en su sitio. */
  en(m: THREE.Matrix4, f: () => void) { const o = this.mx; this.mx = o ? o.clone().multiply(m) : m; this.nm.getNormalMatrix(this.mx); f(); this.mx = o; if (o) this.nm.getNormalMatrix(o); }
  pon(p: V3, n: V3, c: V3) { if (this.mx) { const e = this.mx.elements, k = this.nm.elements; p = [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; n = nz([k[0] * n[0] + k[3] * n[1] + k[6] * n[2], k[1] * n[0] + k[4] * n[1] + k[7] * n[2], k[2] * n[0] + k[5] * n[1] + k[8] * n[2]]); }
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.tin.push(c[0], c[1], c[2]); this.sup.push(this.m, this.luz, this.roto, this.mar); this.mov.push(this.h, this.mece[0], this.mece[1], this.mece[2]); return this.n - 1; }
  con(m: number, h: number, f: () => void, luz = 0) { const a = this.m, b = this.h, c = this.luz; this.m = m; this.h = h; this.luz = luz; f(); this.m = a; this.h = b; this.luz = c; }
  /** Convierte el barro en malla (redes de superficie) con celdas de `h` metros. `tinte` retoca el color ya mezclado. */
  barro(b: Barro, h: number, tinte?: (p: V3, n: V3, c: V3) => V3) {
    h *= this.q; const L = b.L, B = 6, lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (const p of L) if (!p.cut) [p.x, p.y, p.z].forEach((c, i) => { lo[i] = Math.min(lo[i], c - p.R); hi[i] = Math.max(hi[i], c + p.R); }); const mg = 2.5 * h + b.alto + 0.01; for (let i = 0; i < 3; i++) lo[i] -= mg;
    const nb = [0, 1, 2].map(i => Math.ceil((hi[i] + mg - lo[i]) / (h * B))), nx = nb[0] * B + 1, ny = nb[1] * B + 1, nz_ = nb[2] * B + 1, nxy = nx * ny, sg = new Uint8Array(nxy * nz_), id = new Int32Array(nxy * nz_).fill(-1), R = h * B * 0.866, cell: number[] = [], vp: number[] = [], vl: Pegote[][] = [], F = new Float32Array((B + 1) ** 3), D = new Float64Array(L.length), Q = B + 1; let sm = 0; for (const p of L) sm = Math.max(sm, p.s);
    for (let bz = 0; bz < nb[2]; bz++) for (let by = 0; by < nb[1]; by++) for (let bx = 0; bx < nb[0]; bx++) {
      const X = lo[0] + bx * B * h, Y = lo[1] + by * B * h, Z = lo[2] + bz * B * h, cx = X + (B * h) / 2, cy = Y + (B * h) / 2, cz = Z + (B * h) / 2; let mn = 1e9; for (let i = 0; i < L.length; i++) { const p = L[i], far = Math.hypot(cx - p.x, cy - p.y, cz - p.z) - p.R; D[i] = far > 0.25 ? far : p.d(cx, cy, cz); if (!p.cut && D[i] < mn) mn = D[i]; }
      if (mn > R + sm * 0.5 + b.alto) continue; const V: Pegote[] = []; let cut = false; for (let i = 0; i < L.length; i++) { const p = L[i]; if (p.cut ? D[i] < 2 * R + p.s - mn + b.alto : D[i] < mn + 2 * R + p.s + b.alto) { V.push(p); if (p.cut) cut = true; } } if (!cut && mn < -(R + b.alto + 0.01)) continue;
      let w = 0, any = 0; for (let k = 0; k < Q; k++) for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const d = b.d(X + i * h, Y + j * h, Z + k * h, V); F[w++] = d; if (d < 0) { any |= 1; sg[bx * B + i + (by * B + j) * nx + (bz * B + k) * nxy] = 1; } else any |= 2; } if (any !== 3) continue;
      for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
        const o = i + j * Q + k * Q * Q; let c = 0, px = 0, py = 0, pz = 0; for (let e = 0; e < 12; e++) { const [a0, a1, a2, ax] = ARISTA[e], q0 = o + a0 + a1 * Q + a2 * Q * Q, q1 = q0 + (ax === 0 ? 1 : ax === 1 ? Q : Q * Q), f0 = F[q0], f1 = F[q1]; if (f0 < 0 === f1 < 0) continue; const t = f0 / (f0 - f1); c++; px += a0 + (ax === 0 ? t : 0); py += a1 + (ax === 1 ? t : 0); pz += a2 + (ax === 2 ? t : 0); }
        if (!c) continue; const g = bx * B + i + (by * B + j) * nx + (bz * B + k) * nxy; id[g] = vl.length; cell.push(g); vl.push(V); vp.push(X + (i + px / c) * h, Y + (j + py / c) * h, Z + (k + pz / c) * h);
      }
    }
    const base = this.n; for (let i = 0; i < vl.length; i++) { let x = vp[i * 3], y = vp[i * 3 + 1], z = vp[i * 3 + 2]; const V = vl[i]; for (let k = 0; k < 2; k++) { const e = clamp(b.d(x, y, z, V), -h, h) * 0.9, n = b.grad(x, y, z, h * 0.3, V); x -= n[0] * e; y -= n[1] * e; z -= n[2] * e; } const n = b.grad(x, y, z, h * 0.45, V); b.d(x, y, z, V, true); const p: V3 = [x, y, z], c: V3 = [b.rgb[0], b.rgb[1], b.rgb[2]]; this.pon(p, n, tinte ? tinte(p, n, c) : c); }
    const st = [1, nx, nxy]; for (const g of cell) for (let a = 0; a < 3; a++) { const s0 = sg[g], s1 = sg[g + st[a]]; if (s0 === s1) continue; const u = st[(a + 1) % 3], v = st[(a + 2) % 3], c0 = id[g], c1 = id[g - u], c2 = id[g - u - v], c3 = id[g - v]; if (c1 < 0 || c2 < 0 || c3 < 0) continue; if (s0) this.cara(base + c0, base + c1, base + c2, base + c3); else this.cara(base + c0, base + c3, base + c2, base + c1); }
  }
  /** Cuatro vértices, partidos por la diagonal corta. */
  cara(a: number, b: number, c: number, d: number) { const P = this.pos, l = (i: number, j: number) => (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2; if (l(a, c) <= l(b, d)) this.idx.push(a, b, c, a, c, d); else this.idx.push(a, b, d, b, c, d); }
  /** Tubo por una curva. `c` da el color por avance (0 a 1), vuelta (0 a 1) y sitio; `mece`, el vaivén por avance. Devuelve los ejes de cada anillo. */
  tubo(p: V3[], r: (t: number) => number, seg: number, c: string | ((t: number, a: number, p: V3) => V3), o: { mece?: (t: number) => V3; plano?: number; up?: V3 } = {}) {
    seg = Math.max(4, Math.round(seg / this.q)); const n = p.length - 1, f = typeof c === 'string' ? () => tono(c) : c, base = this.n, ej: { p: V3; t: V3; x: V3; y: V3; r: number }[] = []; let x: V3 = o.up ?? [1, 0, 0]; const keep = this.mece;
    for (let i = 0; i <= n; i++) { const t = nz(sub(p[Math.min(n, i + 1)], p[Math.max(0, i - 1)])); if (!i && !o.up) x = Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]; const y = nz(cr(t, x)); x = nz(cr(y, t)); ej.push({ p: p[i], t, x, y, r: r(i / n) }); }
    ej.forEach((e, i) => { const q = i / n, a0 = ej[Math.max(0, i - 1)], a1 = ej[Math.min(n, i + 1)], sl = (a1.r - a0.r) / (Math.hypot(...sub(a1.p, a0.p)) || 1); if (o.mece) this.mece = o.mece(q); for (let j = 0; j <= seg; j++) { const a = (j / seg) * 6.283185, cs = Math.cos(a), sn = Math.sin(a) * (o.plano ?? 1), v: V3 = [e.x[0] * cs + e.y[0] * sn, e.x[1] * cs + e.y[1] * sn, e.x[2] * cs + e.y[2] * sn]; const m = nz(sub(v, [e.t[0] * sl, e.t[1] * sl, e.t[2] * sl])); const w = add(e.p, v, e.r); this.pon(w, m, f(q, j / seg, w)); } });
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + seg + 1; this.idx.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const i of [0, n]) { const e = ej[i], k = i ? 1 : -1; if (o.mece) this.mece = o.mece(i / n); const q = this.pon(add(e.p, e.t, e.r * 0.35 * k), [e.t[0] * k, e.t[1] * k, e.t[2] * k], f(i / n, 0, e.p)), s = base + i * (seg + 1); for (let j = 0; j < seg; j++) if (i) this.idx.push(q, s + j, s + j + 1); else this.idx.push(q, s + j + 1, s + j); } this.mece = keep; return ej;
  }
  /** Tela por una función de (u, v), con derecho y revés. */
  tela(nu: number, nv: number, f: (u: number, v: number) => V3, o: Lamina) {
    nu = Math.max(3, Math.round(nu / this.q)); nv = Math.max(2, Math.round(nv / this.q)); const P: V3[][] = [], N: V3[][] = [], g = (o.grueso ?? 0.006) / 2, c = typeof o.c === 'string' ? () => tono(o.c as string) : o.c, keep = this.mece, kr = this.roto, km = this.m; for (let i = 0; i <= nu; i++) { P.push([]); for (let j = 0; j <= nv; j++) P[i].push(f(i / nu, j / nv)); }
    for (let i = 0; i <= nu; i++) { N.push([]); for (let j = 0; j <= nv; j++) N[i].push(nz(cr(sub(P[Math.min(nu, i + 1)][j], P[Math.max(0, i - 1)][j]), sub(P[i][Math.min(nv, j + 1)], P[i][Math.max(0, j - 1)])))); }
    for (const s of [1, -1]) { const base = this.n; if (s < 0 && o.rs !== undefined) this.m = o.rs; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, n = N[i][j]; if (o.roto) this.roto = o.roto(u, v); if (o.mece) this.mece = o.mece(u, v); this.pon(add(P[i][j], n, g * s), [n[0] * s, n[1] * s, n[2] * s], s < 0 && o.rev ? tono(o.rev) : c(u, v)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; if (s > 0) this.idx.push(a, b, b + 1, a, b + 1, a + 1); else this.idx.push(a, b + 1, b, a, a + 1, b + 1); } }
    this.mece = keep; this.roto = kr; this.m = km;
  }
  /** Bola suelta, barata, para cuentas, ojos y percebes. */
  bola(c: V3, r: V3 | number, seg: number, cl: string | V3, ax?: [V3, V3, V3]) {
    seg = Math.max(5, Math.round(seg / this.q)); const R: V3 = typeof r === 'number' ? [r, r, r] : r, k = typeof cl === 'string' ? tono(cl) : cl, base = this.n, nv = Math.max(3, seg >> 1), A = ax ?? ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as [V3, V3, V3]);
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= nv; j++) { const a = (i / seg) * 6.283185, b = (j / nv) * 3.141593, x = Math.sin(a) * Math.sin(b), y = Math.cos(b), z = Math.cos(a) * Math.sin(b), w = (X: number, Y: number, Z: number): V3 => [A[0][0] * X + A[1][0] * Y + A[2][0] * Z, A[0][1] * X + A[1][1] * Y + A[2][1] * Z, A[0][2] * X + A[1][2] * Y + A[2][2] * Z]; this.pon(add(c, w(x * R[0], y * R[1], z * R[2])), nz(w(x / R[0], y / R[1], z / R[2])), k); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; this.idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  /** Cuece la sombra propia: cuánto cielo ve cada punto entre todo lo demás. */
  cocer(alcance = 0.3) {
    const c = 0.024, P = this.pos, N = this.nor, n = this.n, lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k]); hi[k] = Math.max(hi[k], P[i * 3 + k]); }
    const nx = Math.ceil((hi[0] - lo[0]) / c) + 2, ny = Math.ceil((hi[1] - lo[1]) / c) + 2, nz_ = Math.ceil((hi[2] - lo[2]) / c) + 2, G = new Uint8Array(nx * ny * nz_), at = (x: number, y: number, z: number) => { const i = ((x - lo[0]) / c + 0.5) | 0, j = ((y - lo[1]) / c + 0.5) | 0, k = ((z - lo[2]) / c + 0.5) | 0; return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz_ ? -1 : i + (j + k * ny) * nx; };
    const I = this.idx; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3; for (const [u, v] of BARI) { const w = 1 - u - v, g = at(P[a] * u + P[b] * v + P[d] * w, P[a + 1] * u + P[b + 1] * v + P[d + 1] * w, P[a + 2] * u + P[b + 2] * v + P[d + 2] * w); if (g >= 0) G[g] = 1; } }
    const pasos = Math.round(alcance / c), ao = new Float32Array(n), dirs = RAYOS; for (let i = 0; i < n; i++) { const x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2]; let sum = 0, tot = 0; for (const d of dirs) { const q = d[0] * x + d[1] * y + d[2] * z; if (q < 0.12) continue; tot += q; let px = P[i * 3] + x * c * 1.25, py = P[i * 3 + 1] + y * c * 1.25, pz = P[i * 3 + 2] + z * c * 1.25; for (let s = 1; s <= pasos; s++) { px += d[0] * c; py += d[1] * c; pz += d[2] * c; const g = at(px, py, pz); if (g < 0) break; if (G[g]) { sum += q * (1 - (s - 1) / pasos); break; } } } ao[i] = clamp(1 - (sum / (tot || 1)) * 1.12, 0.16); } this.ao = ao;
  }
  geometria(): THREE.BufferGeometry {
    const n = this.n, g = new THREE.BufferGeometry(), N = new Int8Array(n * 4), T = new Uint8Array(n * 4), Z = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(clamp(this.nor[i * 3 + k], -1, 1) * 127); T[i * 4 + k] = Math.round(clamp(this.tin[i * 3 + k]) * 255); } T[i * 4 + 3] = Math.round((this.ao ? this.ao[i] : 1) * 255); Z[i * 4] = this.sup[i * 4]; for (let k = 1; k < 4; k++) Z[i * 4 + k] = Math.round(clamp(this.sup[i * 4 + k]) * 255); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aTin', new THREE.BufferAttribute(T, 4, true)); g.setAttribute('aSup', new THREE.BufferAttribute(Z, 4)); g.setAttribute('aMov', new THREE.BufferAttribute(new Float32Array(this.mov), 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.idx), 1)); return g;
  }
}
/** Aristas de una celda: esquina de partida y eje. */
const ARISTA: [number, number, number, number][] = []; for (let a = 0; a < 3; a++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const o = [0, 0, 0]; o[(a + 1) % 3] = i; o[(a + 2) % 3] = j; ARISTA.push([o[0], o[1], o[2], a]); }
const BARI: [number, number][] = [[1, 0], [0, 1], [0, 0], [1 / 3, 1 / 3], [0.5, 0.5], [0.5, 0], [0, 0.5]];
/** Direcciones repartidas por la esfera. */
const RAYOS: V3[] = Array.from({ length: 46 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 46, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; });

/** Curva suave por unos puntos, muestreada en n tramos. */
export function curva(p: V3[], n: number): V3[] {
  const m = p.length - 1, P = (i: number) => p[clamp(i, 0, m)]; return Array.from({ length: n + 1 }, (_, k) => { const s = (k / n) * m, i = Math.min(m - 1, Math.floor(s)), t = s - i, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); return [0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as V3; });
}
/** Gira v alrededor de un eje. */
export function gira(v: V3, e: V3, a: number): V3 { const c = Math.cos(a), s = Math.sin(a), k = cr(e, v), d = (e[0] * v[0] + e[1] * v[1] + e[2] * v[2]) * (1 - c); return [v[0] * c + k[0] * s + e[0] * d, v[1] * c + k[1] * s + e[1] * d, v[2] * c + k[2] * s + e[2] * d]; }
/** Los puntos se aprietan hacia la punta, que es donde más se curva. */
export const avance = (s: number) => 1 - (1 - s) ** 1.45;
/** Curva de un tentáculo o de un mechón: cae, ondea, se aparta del cuerpo (`tope`) y la punta se enrosca. */
export function crece(p: V3, d: V3, L: number, n: number, o: { peso: number; onda: number; f: number; riza: number; desde: number; eje: V3; r: (t: number) => number; tope: Barro; otros?: [V3, number][] }): V3[] {
  const P: V3[] = [p]; let t0 = 0; d = nz(d); for (let i = 1; i <= n; i++) {
    const t = avance(i / n), ds = (t - t0) * L; t0 = t; d = nz(add(d, [0, -1, 0], o.peso * ds * 7 * (1 - smooth(o.desde, 1, t)))); d = gira(d, o.eje, o.onda * Math.cos(t * 7.5 + o.f) * ds * 11); if (t > o.desde) d = gira(d, o.eje, ((o.riza * (0.35 + 1.3 * ((t - o.desde) / (1 - o.desde)))) * ds) / (L * (1 - o.desde)));
    let q = add(p, d, ds); const r = o.r(t); q = o.tope.fuera(q, r + 0.004); if (o.otros) for (const [c, rc] of o.otros) { const e = sub(q, c), l = Math.hypot(...e), m = (r + rc) * 0.92; if (l < m) { const k = nz(add(nz(e), [0, 0, 0.9])); q = add(q, k, (m - l) * 0.8); } } d = nz(add(nz(sub(q, p)), d, 1.5)); p = q; P.push(p);
  } return P;
}
