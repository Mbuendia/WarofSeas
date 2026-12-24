import { lerp } from '../render/shared';
import { C, PB, TR, cr, nz, sub, type Mat, type V3 } from '../ships/pieces';

/** Listón de cantos vivos: cuesta la mitad que una viga y de lejos no se distingue. */
export function liston(b: PB, a: V3, c: V3, w: number, h: number, up: V3 = [0, 1, 0]) {
  const d = nz(sub(c, a)), x = nz(cr(up, d)), y = cr(d, x), k = (p: V3, i: number, j: number): V3 => [p[0] + (x[0] * i * w + y[0] * j * h) / 2, p[1] + (x[1] * i * w + y[1] * j * h) / 2, p[2] + (x[2] * i * w + y[2] * j * h) / 2];
  for (const [i, j, p, q] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) b.quad(k(a, i, j), k(c, i, j), k(c, p, q), k(a, p, q));
  for (const e of [a, c]) b.quad(k(e, 1, 1), k(e, 1, -1), k(e, -1, -1), k(e, -1, 1));
}
export const caja = (b: PB, c: V3, s: V3) => liston(b, [c[0], c[1], c[2] - s[2] / 2], [c[0], c[1], c[2] + s[2] / 2], s[0], s[1]);
/** Tablas solapadas de abajo arriba, cada una de su color, entre dos esquinas. `ancho` estrecha las de arriba: 1 es un rectángulo y 0 un pico. */
export function tablazon(b: PB, a: V3, c: V3, h: number, tonos: Mat[], n = Math.max(3, Math.round(h / 0.42)), pico = 1) {
  const o = nz(cr(sub(c, a), [0, 1, 0])), m: V3 = [(a[0] + c[0]) / 2, 0, (a[2] + c[2]) / 2];
  for (let i = 0; i < n; i++) {
    const y0 = (i / n) * h, y1 = ((i + 1) / n) * h + 0.04, k0 = lerp(1, pico, i / n), k1 = lerp(1, pico, (i + 1) / n), j = (b.r() - 0.5) * 0.05, p = (q: V3, k: number, y: number, f: number): V3 => [lerp(m[0], q[0], k) + o[0] * f, a[1] + y, lerp(m[2], q[2], k) + o[2] * f];
    b.piece('tabla', 0, tonos[Math.floor(b.r() * b.r() * tonos.length)], () => { b.quad(p(a, k0, y0 + j, 0.09), p(c, k0, y0 - j, 0.09), p(c, k1, y1, 0.01), p(a, k1, y1, 0.01), 0.45); b.quad(p(a, k0, y0 + j, 0), p(c, k0, y0 - j, 0), p(c, k0, y0 - j, 0.09), p(a, k0, y0 + j, 0.09)); });
  }
}
const VIDRIO: Mat = { c: '#ffb052', l: C.luz.l, e: 0.5 }, NEGRO: Mat = { c: '#1d1a17', l: C.luz.l };
/** Ventana de cuarterones con sus postigos, alguno descolgado. */
export function ventana(b: PB, x: number, y: number, z: number, ry: number, o: { s?: number; luz?: boolean; postigo?: Mat; arco?: boolean } = {}) {
  const s = o.s ?? 1, w = 0.42 * s, h = 0.55 * s;
  b.at(TR(x, y, z, ry), () => { b.piece('ventana', 0, o.luz === false ? NEGRO : VIDRIO, () => {
    b.quad([-w, -h, 0.07], [w, -h, 0.07], [w, h, 0.07], [-w, h, 0.07]); if (o.arco) b.quad([-w, h, 0.07], [w, h, 0.07], [w * 0.5, h * 1.45, 0.07], [-w * 0.5, h * 1.45, 0.07]);
    b.use(C.robleOsc); for (const k of [-0.33, 0.33]) b.quad([k * w - 0.025, -h, 0.1], [k * w + 0.025, -h, 0.1], [k * w + 0.025, h, 0.1], [k * w - 0.025, h, 0.1]); for (const k of [-0.33, 0.33]) b.quad([-w, k * h - 0.025, 0.1], [w, k * h - 0.025, 0.1], [w, k * h + 0.025, 0.1], [-w, k * h + 0.025, 0.1]);
    for (const k of [-1, 1]) { liston(b, [k * w, -h - 0.05, 0.1], [k * w, h + 0.05, 0.1], 0.1, 0.12, [0, 0, 1]); liston(b, [-w - 0.14, k * h, 0.11], [w + 0.14, k * h, 0.11], 0.16, 0.1); }
    if (o.postigo) { b.use(o.postigo); for (const k of [-1, 1]) { const t = b.r() < 0.18 ? (b.r() - 0.5) * 0.7 : 0; b.at(TR(k * (w + 0.26 * s), 0, 0.14, k * -0.35 * b.r(), 1, 0, t), () => caja(b, [0, 0, 0], [0.42 * s, h * 2, 0.05])); } }
  }); });
}
/** Farol colgado de una palomilla. */
export function farolillo(b: PB, fuegos: V3[], p: V3, color = '#ffb458') { b.piece('farol', 0, C.hierro, () => { b.lathe([p[0], p[1] - 0.34, p[2]], [[0.12, 0], [0.14, 0.05], [0.15, 0.34], [0.05, 0.46], [0, 0.52]], 6); b.use({ c: color, l: C.luz.l, e: 1 }); b.ball([p[0], p[1] - 0.16, p[2]], [0.125, 0.15, 0.125], 6); }); fuegos.push([p[0], p[1] - 0.16, p[2]]); }
/** Cuerda floja con farolillos de colores entre dos puntos. */
export function guirnalda(b: PB, a: V3, c: V3, n: number, cae = 1.2) {
  const P = (t: number): V3 => [lerp(a[0], c[0], t), lerp(a[1], c[1], t) - Math.sin(t * Math.PI) * cae, lerp(a[2], c[2], t)];
  b.piece('cuerda', 0, C.cuerda, () => b.tube(Array.from({ length: 11 }, (_, i) => P(i / 10)), 0.025, 3, false));
  for (let i = 1; i <= n; i++) { const p = P(i / (n + 1)), q = ['#ffb04a', '#ff7a3a', '#ffd27a', '#ff5a3c', '#9fd86a'][Math.floor(b.r() * b.r() * 5)]; b.piece('farolillo', 0, { c: q, l: C.luz.l, e: 0.85 }, () => { b.ball([p[0], p[1] - 0.24, p[2]], [0.17, 0.2, 0.17], 6); b.use(C.robleOsc); b.quad([p[0] - 0.02, p[1] - 0.08, p[2]], [p[0] + 0.02, p[1] - 0.08, p[2]], [p[0] + 0.02, p[1], p[2]], [p[0] - 0.02, p[1], p[2]]); }); }
}
/** Tenderete de ropa entre dos puntos: camisas, calzones y alguna bandera. */
export function colada(b: PB, a: V3, c: V3, n: number) {
  const P = (t: number): V3 => [lerp(a[0], c[0], t), lerp(a[1], c[1], t) - Math.sin(t * Math.PI) * 0.45, lerp(a[2], c[2], t)], d = nz(sub([c[0], 0, c[2]], [a[0], 0, a[2]])), T = ['#d8cba8', '#b7473a', '#8fa3a0', '#cfc3a2', '#4a5d74', '#c79a4b'];
  b.piece('cuerda', 0, C.cuerda, () => b.tube(Array.from({ length: 9 }, (_, i) => P(i / 8)), 0.02, 3, false));
  for (let i = 0; i < n; i++) { const p = P((i + 0.7) / (n + 0.4)), w = 0.35 + b.r() * 0.4, h = 0.7 + b.r() * 0.6, f = b.r() * 9; b.piece('ropa', 0, { c: T[Math.floor(b.r() * T.length)], l: C.lona.l }, () => b.grid(3, 4, (u, v) => { const q = (u - 0.5) * 2 * w, e = Math.sin(u * 5 + v * 4 + f) * 0.09 * v; return [p[0] + d[0] * q - d[2] * e, p[1] - v * h, p[2] + d[2] * q + d[0] * e]; }, (u, v) => [u, v])); }
}
const MUROS: Mat[][] = [['#6d5843', '#7a644a', '#5a4836', '#87705a'], ['#5f6b62', '#6e7a6d', '#525c55', '#7a644a'], ['#8a5640', '#7a4c3a', '#955f45', '#6d5843'], ['#8f7a52', '#9c875c', '#7d6a48', '#6d5843'], ['#4d5a61', '#5b6a70', '#434e54', '#7a644a']].map(L => L.map(c => ({ c })));
const TEJADOS: Mat[] = [{ c: '#5a4636', l: C.teja.l }, { c: '#6b4433', l: C.teja.l }, { c: '#4a4a45', l: C.teja.l }, { c: '#8f7c4c', l: C.paja.l }], POSTIGOS = ['#3f6660', '#7b3a2c', '#4a5a3a', '#59472f', '#2f4d63'].map(c => ({ c }));
export interface Casona { w: number; d: number; pisos: number; alto?: number; /** Cuánto se inclina. */ torcida?: number; tono?: number; /** Plantas con yeso y entramado. */ yeso?: boolean; balcon?: number; chimenea?: boolean; toldo?: string; rotulo?: 'jarra' | 'calavera' | 'pez' | 'corazon' | 'ancla'; oscura?: boolean; /** Sin zócalo de piedra: va sobre tablas. */ pilotes?: boolean }
/** Casa de puerto pirata: pisos que vuelan unos sobre otros, tablas de barco, balcones y un tejado que se hunde. Mira hacia +z. */
export function casona(b: PB, fuegos: V3[], x: number, y: number, z: number, yaw: number, o: Casona): { humo: V3 | null; balcon: V3 | null } {
  const r = b.r, H = o.alto ?? 2.9, M = MUROS[(o.tono ?? Math.floor(r() * 5)) % 5], T = TEJADOS[Math.floor(r() * 4)], pos = POSTIGOS[Math.floor(r() * 5)], tor = (o.torcida ?? 1) * (r() < 0.5 ? -1 : 1), ang = r() * 6.28, giro = (r() - 0.5) * 0.02 * Math.abs(tor), alto = H * o.pisos;
  const m = TR(x, y, z, yaw); let humo: V3 | null = null, balcon: V3 | null = null; const luz = () => !o.oscura && r() < 0.72;
  const curva = (p: V3): V3 => { const t = Math.max(0, p[1] - y - 0.6), k = (t * t) / (alto * alto + 1) * 0.55 * tor, g = giro * t, c = Math.cos(g), s = Math.sin(g), dx = p[0] - x, dz = p[2] - z; return [x + dx * c + dz * s + Math.sin(ang) * k, p[1] + dx * 0.012 * tor * Math.min(1, t), z - dx * s + dz * c + Math.cos(ang) * k * 0.5]; };
  const mundo = (p: V3): V3 => { const e = m.elements; return curva([e[0] * p[0] + e[8] * p[2] + e[12], p[1] + y, e[2] * p[0] + e[10] * p[2] + e[14]]); };
  b.warp = curva; b.at(m, () => {
    b.piece('zocalo', 0, o.pilotes ? C.robleOsc : C.piedra, () => { const y0 = o.pilotes ? -0.1 : -5, w = o.w / 2 + 0.12, d = o.d / 2 + 0.12; for (const [p, q] of [[[-w, d], [w, d]], [[w, d], [w, -d]], [[w, -d], [-w, -d]], [[-w, -d], [-w, d]]]) b.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], 0.55, q[1]], [p[0], 0.55, p[1]], 0.28); b.quad([-w, 0.55, d], [w, 0.55, d], [w, 0.55, -d], [-w, 0.55, -d], 0.28); });
    for (let i = 0; i < o.pisos; i++) {
      const v = i * 0.32, w = o.w / 2 + v * 0.6, d0 = -o.d / 2 - v * 0.2, d1 = o.d / 2 + v, y0 = i ? i * H : 0.5, h = (i + 1) * H - y0, yeso = o.yeso && i > 0, E: [V3, V3][] = [[[-w, y0, d1], [w, y0, d1]], [[w, y0, d1], [w, y0, d0]], [[w, y0, d0], [-w, y0, d0]], [[-w, y0, d0], [-w, y0, d1]]];
      if (yeso) { b.piece('muro', 0, { c: ['#cdb88f', '#c09a72', '#b3ad92', '#c7a98a'][Math.floor(r() * 4)], l: C.yeso.l }, () => { for (const [p, q] of E) b.quad(p, q, [q[0], y0 + h, q[2]], [p[0], y0 + h, p[2]], 0.4); }); b.piece('entramado', 0, C.robleOsc, () => { for (const s of [-1, 1]) { liston(b, [s * w * 0.95, y0, d1 + 0.04], [s * w * 0.32, y0 + h, d1 + 0.04], 0.16, 0.1, [0, 0, 1]); liston(b, [s * (w + 0.04), y0, d1 * 0.9], [s * (w + 0.04), y0 + h, 0], 0.16, 0.1, [1, 0, 0]); liston(b, [s * (w + 0.04), y0, d0 * 0.9], [s * (w + 0.04), y0 + h, 0], 0.16, 0.1, [1, 0, 0]); } }); } else for (const [k, [p, q]] of E.entries()) tablazon(b, p, q, h, M, k === 2 ? 4 : undefined);
      b.piece('poste', 0, C.robleOsc, () => { for (const [p] of E) liston(b, [p[0], y0 - 0.1, p[2]], [p[0], y0 + h, p[2]], 0.26, 0.26, [0, 0, 1]); if (i) { for (const [p, q] of E) liston(b, [p[0], y0, p[2]], [q[0], y0, q[2]], 0.24, 0.28); for (let k = 0; k < 5; k++) { const q = lerp(-w + 0.4, w - 0.4, k / 4); liston(b, [q, y0 - 0.18, d1 - 1.2], [q, y0 - 0.18, d1 + 0.22], 0.17, 0.2); } } });
      // puerta abajo, ventanas en lo demás
      const px = (o.w * 0.2) * (tor > 0 ? 1 : -1); if (!i) { b.piece('puerta', 0, pos, () => { caja(b, [px, 1.55, d1 + 0.1], [1.15, 2.1, 0.12]); b.use(C.robleOsc); for (const s of [-1, 1]) liston(b, [px + s * 0.66, 0.4, d1 + 0.13], [px + s * 0.66, 2.7, d1 + 0.13], 0.18, 0.2, [0, 0, 1]); liston(b, [px - 0.95, 2.72, d1 + 0.14], [px + 0.95, 2.72, d1 + 0.14], 0.24, 0.24); b.use(C.hierro); for (const q of [1, 2.1]) caja(b, [px, q, d1 + 0.18], [1, 0.08, 0.03]); b.use(C.piedra); for (let k = 0; k < 2; k++) caja(b, [px, 0.36 - k * 0.24, d1 + 0.45 + k * 0.36], [1.7 + k * 0.4, 0.26, 0.8]); }); ventana(b, -px * 1.1, 1.75, d1, 0, { s: 1.05, luz: !o.oscura, postigo: pos }); }
      else { const n = o.w > 6.4 ? 3 : 2; for (let k = 0; k < n; k++) ventana(b, lerp(-w * 0.58, w * 0.58, k / (n - 1)), y0 + h * 0.54, d1, 0, { luz: luz(), postigo: pos, arco: i === o.pisos - 1 && tor > 0 }); }
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) if (r() < 0.75) ventana(b, s * w, y0 + h * 0.55, lerp(d0 * 0.55, d1 * 0.55, k), s * 1.571, { luz: luz(), postigo: r() < 0.6 ? pos : undefined });
      if (o.balcon === i && i) { const bz = d1 + 1.45, bw = w * 0.92; b.piece('balcon', 0, C.roble, () => { for (let k = 0; k < 5; k++) liston(b, [-bw, y0 + 0.12, d1 + 0.2 + k * 0.28], [bw, y0 + 0.12, d1 + 0.2 + k * 0.28], 0.25, 0.07); b.use(C.robleOsc); for (const s of [-0.9, 0, 0.9]) liston(b, [s * bw, y0 - 1, d1], [s * bw, y0 + 0.05, bz - 0.1], 0.14, 0.16); for (let k = 0; k <= 10; k++) liston(b, [lerp(-bw, bw, k / 10), y0 + 0.1, bz], [lerp(-bw, bw, k / 10), y0 + 1.05, bz], k % 5 ? 0.07 : 0.14, k % 5 ? 0.07 : 0.14, [0, 0, 1]); liston(b, [-bw - 0.1, y0 + 1.08, bz], [bw + 0.1, y0 + 1.08, bz], 0.16, 0.1); for (const s of [-1, 1]) liston(b, [s * bw, y0 + 1.08, d1], [s * bw, y0 + 1.08, bz], 0.12, 0.1); b.use({ c: ['#a5372c', '#c79a4b', '#3f6660', '#7a4a6a'][Math.floor(r() * 4)], l: C.lona.l }); const q = (r() - 0.5) * bw; b.grid(4, 4, (u, t) => [q + (u - 0.5) * 1.5, y0 + 1.16 - t * 1.05, bz + 0.1 + Math.sin(u * 7 + t * 2) * 0.05], (u, t) => [u, t]); }); balcon = mundo([(r() - 0.5) * bw, y0 + 0.16, d1 + 0.95]); }
    }
    // tejado: dos aguas con vuelo, hundido por el medio y remendado
    { const v = (o.pisos - 1) * 0.32, w = o.w / 2 + v * 0.6, d0 = -o.d / 2 - v * 0.2, d1 = o.d / 2 + v, rh = w * (1.05 + r() * 0.35), ov = 0.6; tablazon(b, [-w, alto, d1], [w, alto, d1], rh, M, undefined, 0); tablazon(b, [w, alto, d0], [-w, alto, d0], rh, M, 4, 0); ventana(b, 0, alto + rh * 0.36, d1, 0, { s: 0.75, luz: luz() });
      b.piece('tejado', 0, T, () => { for (const s of [-1, 1]) { const P = (u: number, t: number, f: number): V3 => { const e = 1 + ov / w; return [s * lerp(w * e, 0, t), lerp(alto - (rh * ov) / w, alto + rh + 0.1, t) - Math.sin(u * 3.14) * Math.sin(Math.min(1, t * 1.3) * 3.14 * 0.7) * 0.3 + Math.sin(u * 23 + t * 9) * 0.03 + f, lerp(d0 - 0.4, d1 + 0.9, u)]; }; b.grid(9, 5, (u, t) => P(u, t, 0.08), (u, t) => [u * o.d * 0.42, t * Math.hypot(w, rh) * 0.42], () => [s * 0.6, 0.8, 0]); b.use(C.robleOsc); b.grid(4, 1, (u, t) => P(u, t, -0.1), (u, t) => [u * 4, t * 2], () => [-s * 0.6, -0.8, 0]); b.use(T); for (let k = 0; k < 2; k++) { const u = 0.15 + r() * 0.6, t = 0.2 + r() * 0.45; b.use(C.pino); for (let q = 0; q < 3; q++) b.quad(P(u, t + q * 0.07, 0.14), P(u + 0.16, t + q * 0.07, 0.14), P(u + 0.16, t + q * 0.07 + 0.06, 0.16), P(u, t + q * 0.07 + 0.06, 0.16)); b.use(T); } } });
      b.piece('hastial', 0, C.robleOsc, () => { for (const zz of [d1 + 0.9, d0 - 0.4]) for (const s of [-1, 1]) liston(b, [s * (w + ov), alto - (rh * ov) / w, zz], [-s * 0.45, alto + rh * (1 + 0.45 / w) + 0.05, zz], 0.1, 0.26); liston(b, [0, alto + rh + 0.12, d0 - 0.4], [0, alto + rh + 0.12, d1 + 1.25], 0.22, 0.22); });
      if (o.chimenea !== false) { const cx = w * 0.52, cz = d0 * 0.4, top = alto + rh * 1.15; b.piece('chimenea', 0, C.piedra, () => { b.at(TR(cx, alto, cz, 0.1, 1, 0.03, -0.05 * tor), () => { caja(b, [0, rh * 0.55, 0], [0.85, rh * 1.25, 0.8]); caja(b, [0, rh * 1.2, 0], [1.1, 0.25, 1.05]); }); b.use(C.brea); b.lathe([cx, top, cz], [[0.22, 0], [0.18, 0.7], [0, 0.7]], 7); }); humo = mundo([cx, top + 1, cz]); }
      { const l = mundo([o.w * 0.42, 2.9, o.d / 2 + 0.55]); b.piece('palomilla', 0, C.robleOsc, () => liston(b, [o.w * 0.42, 2.95, o.d / 2 - 0.1], [o.w * 0.42, 2.95, o.d / 2 + 0.7], 0.09, 0.09)); const k = b.mx, q = b.warp; b.mx = b.warp = null; farolillo(b, fuegos, l); b.mx = k; b.warp = q; } }
    if (o.toldo) toldo(b, -o.w * 0.5, o.w * 0.5, 2.75, o.d / 2 + 0.1, 2.3, o.toldo);
    if (o.rotulo) rotulo(b, [-o.w * 0.34, 3.5, o.d / 2], o.rotulo);
  }); b.warp = null; return { humo, balcon };
}
/** Toldo de vela vieja a rayas, sobre dos palos. */
export function toldo(b: PB, x0: number, x1: number, y: number, z: number, f: number, color: string) {
  const n = Math.max(4, Math.round((x1 - x0) / 0.7)); for (let i = 0; i < n; i++) b.piece('toldo', 0, { c: i % 2 ? '#d3c6a4' : color, l: C.lona.l }, () => b.grid(1, 6, (u, t) => { const q = (i + u) / n; return [lerp(x0, x1, q), y + 0.2 - t * 0.75 - Math.sin(t * 3.14) * 0.16 - Math.sin(q * 3.14) * 0.1 * t, z + t * f]; }, (u, t) => [u * 0.5, t * 1.4], () => [0, 1, 0]));
  for (let i = 0; i < n; i++) b.piece('fleco', 0, { c: i % 2 ? '#d3c6a4' : color, l: C.lona.l }, () => { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), yy = y - 0.55 - Math.sin(((i + 0.5) / n) * 3.14) * 0.1; b.quad([a, yy, z + f], [c, yy, z + f], [(a + c) / 2 + 0.1, yy - 0.34, z + f], [(a + c) / 2 - 0.1, yy - 0.34, z + f]); });
  b.piece('palo', 0, C.robleOsc, () => { for (const x of [x0 + 0.1, x1 - 0.1]) liston(b, [x, y - 4.5, z + f], [x, y - 0.45, z + f], 0.12, 0.12, [0, 0, 1]); });
}
/** Letrero colgante, tallado y dorado. */
export function rotulo(b: PB, p: V3, que: NonNullable<Casona['rotulo']>, s = 1) {
  b.at(TR(p[0], p[1], p[2], 0, s), () => { b.piece('rotulo', 0, C.hierro, () => { liston(b, [0, 0.62, 0], [0, 0.62, 1.7], 0.07, 0.07); b.tube([[0, 0.1, 0.05], [0, 0.35, 0.5], [0, 0.6, 0.6]], 0.03, 4); for (const q of [0.5, 1.4]) liston(b, [0, 0.35, q], [0, 0.62, q], 0.04, 0.04, [0, 0, 1]); b.use(C.robleOsc); caja(b, [0, -0.12, 0.95], [0.1, 0.95, 1.3]); b.use(C.oro);
    for (const k of [-1, 1]) { const X = k * 0.07, e = (y: number, z: number, h: number, w: number) => b.ball([X, y - 0.12, z + 0.95], [0.035, h, w], 8); if (que === 'jarra') { e(-0.05, -0.05, 0.27, 0.2); e(0.2, -0.05, 0.1, 0.26); e(-0.02, 0.24, 0.14, 0.08); } else if (que === 'calavera') { e(0.08, 0, 0.24, 0.23); e(-0.2, 0, 0.1, 0.13); b.use(C.brea); for (const q of [-0.09, 0.09]) b.ball([X * 1.3, -0.06, 0.95 + q], [0.03, 0.06, 0.055], 6); b.use(C.oro); } else if (que === 'pez') { e(0, -0.05, 0.16, 0.36); e(0.02, 0.38, 0.2, 0.09); } else if (que === 'corazon') { e(0.08, -0.12, 0.17, 0.16); e(0.08, 0.12, 0.17, 0.16); e(-0.12, 0, 0.22, 0.15); } else { e(0.02, 0, 0.34, 0.05); e(0.32, 0, 0.09, 0.09); e(-0.27, -0.14, 0.07, 0.17); e(-0.27, 0.14, 0.07, 0.17); e(0.17, 0, 0.04, 0.2); } } }); });
}
