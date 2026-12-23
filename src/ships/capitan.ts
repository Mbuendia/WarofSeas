import * as THREE from 'three';
import { clamp, lerp, rng, smooth } from '../render/shared';
import { add, cr, nz, sub, type V3 } from './pieces';
import { Barro, Figura, H, S, avance, crece, curva, mezcla, ruido, tono } from './escultura';

const PAR = [-1, 1], CARNE = '#cba37a', PANO = '#26434c', ORO = '#b48a3a', ROJO = '#7f2812', PUNTA = '#1a0f0c';
/** Interpola una tabla de [x, valor...]. */
const tabla = (L: number[][], x: number): number[] => { let i = 0; while (i < L.length - 2 && x > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], t = clamp((x - a[0]) / (b[0] - a[0])), s = t * t * (3 - 2 * t); return a.slice(1).map((v, k) => v + (b[k + 1] - v) * s); };
/** Marco con el eje y hacia `d` y el eje z lo más cerca posible de `f`. */
const marco = (o: V3, d: V3, f: V3) => { const y = nz(d), x = nz(cr(y, f)), z = cr(x, y); return new THREE.Matrix4().set(x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], 0, 0, 0, 1); };
/** Muñeca de la pinza: el eje y va hacia las puntas y el z, por donde gira el dedo que se abre. */
const GARRA = marco([0.462, 1.04, 0.09], [0.17, -0.86, 0.4], [-0.35, 0.25, 1]);
/** Dónde gira cada hueso, en metros de la figura. */
export const GOZNE = { cabeza: [0, 1.56, 0] as V3, brazo: [0.28, 1.44, 0] as V3, pinza: new THREE.Vector3(0.05, 0.205, 0).applyMatrix4(GARRA).toArray() as V3 }, EJE_PINZA = new THREE.Vector3().setFromMatrixColumn(GARRA, 2).toArray() as V3;

/** Alto, medio ancho, medio fondo y apertura por delante del abrigo, de abajo arriba. */
const CORTE = [[0.24, 0.45, 0.37, 1.02], [0.6, 0.35, 0.28, 0.86], [0.88, 0.25, 0.2, 0.62], [1.02, 0.218, 0.17, 0.5], [1.14, 0.226, 0.172, 0.56], [1.32, 0.262, 0.178, 0.5], [1.44, 0.262, 0.155, 0.4], [1.5, 0.19, 0.12, 0.42], [1.545, 0.105, 0.095, 0.5]];
/** Superficie del abrigo: u da la vuelta desde el canto derecho hasta el izquierdo por la espalda; v baja del cuello al ruedo. */
function abrigo(u: number, v: number, o = 0): V3 {
  const y = lerp(1.545, 0.24, v), [rx, rz, ab] = tabla(CORTE, y), f = ab + u * (6.283185 - 2 * ab), k = smooth(1.02, 0.3, y), lat = Math.sin(u * 3.14159), pl = (Math.sin(f * 8 + ruido(f * 1.3, 2, y * 1.5) * 5) * 0.034 + Math.sin(f * 17 + 1.7) * 0.008) * k + (ruido(f * 3, y * 7, 4) - 0.5) * 0.022 * (0.4 + k), r = 1 + pl / rx;
  const x = -Math.sin(f) * (rx * r + o), z = Math.cos(f) * (rz * r + o); return [x + 0.03 * k * lat, y + k * 0.05 * (ruido(f * 2, 7, 1) - 0.5), z - 0.012 - 0.1 * k * k * lat];
}
/** Cuerpo sencillo contra el que chocan los tentáculos. */
const TOPE = new Barro(); TOPE.s = 0.08; TOPE.bola([0, 1.3, -0.005], [0.262, 0.26, 0.2]).bola([0, 1.03, 0], [0.225, 0.24, 0.185]).palo([-0.27, 1.45, -0.01], [0.27, 1.45, -0.01], 0.1).palo([0, 1.5, 0], [0, 1.6, 0.01], 0.09);

const CLARA = tono('#e2c094'), HONDA = tono('#6d3f2e');
/** Ventosas en dos filas por la cara de dentro. */
function ventosas(F: Figura, ej: { p: V3; t: V3; r: number }[], dentro: (i: number) => V3, desde = 0.12, mov = (t: number) => t) {
  if (F.q > 1.6) return; const n = ej.length - 1, keep = F.mece; let s = 0; const L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(...sub(ej[i].p, ej[i - 1].p))); let q = desde * L[n], fila = 0;
  while (q < L[n] * 0.965) { while (s < n - 1 && L[s + 1] < q) s++; const k = (q - L[s]) / (L[s + 1] - L[s] || 1), a = ej[s], b = ej[s + 1], p: V3 = [0, 1, 2].map(i => lerp(a.p[i], b.p[i], k)) as V3, r = lerp(a.r, b.r, k), t = nz([0, 1, 2].map(i => lerp(a.t[i], b.t[i], k)) as V3), w0 = dentro(s), lado = nz(cr(t, w0)), w = nz(add(w0, lado, (fila ? 1 : -1) * 0.52)), x = nz(cr(w, t)), rv = r * 0.42; fila ^= 1;
    F.mece = [mov((s + k) / n), keep[1], keep[2]]; const base = F.n, seg = 6, bajo = add(p, w, r * 0.96); for (const [rr, hh, nn] of [[1, -0.25, 0.2], [0.72, 0.42, 0.8]]) for (let j = 0; j < seg; j++) { const g = (j / seg) * 6.2832, v: V3 = [x[0] * Math.cos(g) + t[0] * Math.sin(g), x[1] * Math.cos(g) + t[1] * Math.sin(g), x[2] * Math.cos(g) + t[2] * Math.sin(g)]; F.pon(add(add(bajo, w, rv * hh), v, rv * rr), nz(add([v[0] * (1 - nn), v[1] * (1 - nn), v[2] * (1 - nn)], w, nn)), CLARA); } F.pon(add(bajo, w, rv * 0.05), w, HONDA);
    for (let j = 0; j < seg; j++) { const k2 = (j + 1) % seg; F.idx.push(base + j, base + k2, base + seg + j, base + k2, base + seg + k2, base + seg + j, base + seg + j, base + seg + k2, base + 2 * seg); } q += Math.max(0.011, r * 0.9); } F.mece = keep;
}
/** Percebe: conito con boca, pegado a `p` y mirando a `n`. */
export function percebe(F: Figura, p: V3, n: V3, r: number, c: string) {
  const x = nz(cr(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cr(n, x), base = F.n, seg = 8, k = tono(c), os = tono('#1d1a16'), tw = p[0] * 90 + p[1] * 70; for (const [rr, h, nn, cc] of [[1.1, -0.15, 0.25, 0], [0.86, 0.45, 0.45, 0.3], [0.56, 0.8, 0.9, 0.8], [0.3, 0.4, 0.4, -1]] as const) for (let j = 0; j < seg; j++) { const a = (j / seg) * 6.2832, w = rr * (1 + 0.13 * Math.sin(a * 3 + tw) + 0.05 * Math.sin(a * 4 + tw * 2)), v: V3 = [x[0] * Math.cos(a) + y[0] * Math.sin(a), x[1] * Math.cos(a) + y[1] * Math.sin(a), x[2] * Math.cos(a) + y[2] * Math.sin(a)]; F.pon(add(add(p, n, r * h), v, r * w), nz(add([v[0] * (cc < 0 ? -1 : 1), v[1] * (cc < 0 ? -1 : 1), v[2] * (cc < 0 ? -1 : 1)], n, nn * 2)), cc < 0 ? os : mezcla(k, [1, 0.97, 0.88], cc * 0.35)); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < seg; j++) { const a = base + i * seg + j, b = base + i * seg + ((j + 1) % seg); F.idx.push(a, b, a + seg, b, b + seg, a + seg); } for (let j = 1; j < seg - 1; j++) F.idx.push(base + 3 * seg, base + 3 * seg + j, base + 3 * seg + j + 1);
}
/** Cinta plana por una curva: correas, algas y galones. */
const cinta = (F: Figura, p: V3[], ancho: (t: number) => number, up: V3, c: string | ((t: number, a: number) => V3), fino = 0.2, mece?: (t: number) => V3) => F.tubo(p, t => ancho(t) / 2, 8, c, { plano: fino, up, mece });

/** Davy Jonás, capitán de la Esmeralda Negra: barba de tentáculos, tricornio de dos picos, pinza de cangrejo por mano izquierda, pata de crustáceo y un abrigo que ya es más arrecife que paño. Mira a +z y mide poco más de dos metros con sombrero. */
export function capitan(q = 1): Figura {
  const F = new Figura(q), r = rng(77), R = (a: number, b: number) => lerp(a, b, r());
  // ---------- chaleco, calzón y botas ----------
  F.con(S.costra, H.cuerpo, () => {
    F.mar = 0.42; const b = new Barro(); b.s = 0.05; b.alto = 0.02; b.rug = (x, y, z) => (ruido(x * 26, y * 9, z * 26) - 0.5) * 0.016 + Math.sin(x * 70 + ruido(x * 8, y * 6, z * 8) * 6) * 0.004 * smooth(0.95, 1.1, y);
    b.c = '#4a4534'; b.bola([0, 1.3, -0.01], [0.212, 0.23, 0.15]).palo([-0.2, 1.455, -0.02], [0.2, 1.455, -0.02], 0.08).bola([0, 1.08, 0.01], [0.182, 0.17, 0.148]); b.c = '#51552f'; b.bola([0, 0.93, 0], [0.2, 0.12, 0.158]);
    b.palo([0.1, 0.9, 0], [0.155, 0.6, 0.045], 0.118, 0.1).palo([-0.1, 0.9, 0], [-0.17, 0.66, 0.07], 0.118, 0.104); b.c = '#3b3a2b'; b.bola([0.158, 0.545, 0.045], [0.112, 0.045, 0.112], { s: 0.02 }); F.barro(b, 0.0175, (p, n, c) => mezcla(c, tono('#232a22'), 0.55 * ruido(p[0] * 9, p[1] * 7, p[2] * 9)));
    F.mar = 0.85; const t = new Barro(); t.s = 0.018; t.alto = 0.01; t.rug = (x, y, z) => (ruido(x * 40, y * 40, z * 40) - 0.5) * 0.012; t.c = '#38352c'; t.palo([0.158, 0.52, 0.045], [0.17, 0.12, 0.015], 0.082, 0.064); for (let i = 0; i < 5; i++) t.aro([0.159 + i * 0.002, 0.48 - i * 0.072, 0.043 - i * 0.004], 0.078 - i * 0.003, 0.022, { rot: [R(-0.12, 0.12), 0, R(-0.12, 0.12)], c: i % 2 ? '#454836' : '#38352c' });
    t.c = '#2c2620'; t.palo([0.17, 0.075, -0.02], [0.188, 0.062, 0.15], 0.066, 0.058).bola([0.192, 0.05, 0.2], [0.066, 0.046, 0.075]).bola([0.17, 0.035, -0.045], [0.056, 0.036, 0.05]); F.barro(t, 0.0135);
  });
  // ---------- pata de cangrejo ----------
  F.con(S.quitina, H.cuerpo, () => {
    const b = new Barro(); b.s = 0.012; b.alto = 0.004; b.rug = (x, y, z) => (ruido(x * 55, y * 55, z * 55) - 0.5) * 0.007; const A: V3 = [-0.165, 0.72, 0.06], B: V3 = [-0.205, 0.44, 0.13], C: V3 = [-0.245, 0.17, 0.165], D: V3 = [-0.262, 0, 0.18]; b.c = ROJO; b.palo(A, B, 0.062, 0.07).bola(B, [0.074, 0.05, 0.074], { c: '#8f2413' }).palo(add(B, [0, -0.02, 0]), C, 0.066, 0.04).palo(C, D, 0.04, 0.007, { c: PUNTA, s: 0.03 });
    for (let i = 0; i < 9; i++) { const t = i / 8, p = t < 0.4 ? add(A, sub(B, A), t / 0.4) : add(B, sub(C, B), (t - 0.4) / 0.6), a = i * 2.4, w = lerp(0.062, 0.042, t), v: V3 = [Math.cos(a), 0.25, Math.sin(a)]; b.palo(add(p, v, w * 0.8), add(p, v, w + 0.022), 0.011, 0.002, { c: '#d9a06a', s: 0.008 }); } F.barro(b, 0.0085, (p, n, c) => mezcla(c, tono('#cf7d48'), 0.25 * smooth(0.2, -0.9, n[2]) * smooth(0.1, 0.4, p[1])));
  });
  // jirones del calzón sobre la pata y vueltas de la bota
  F.con(S.costra, H.cuerpo, () => { for (const [c, ra, y0, y1] of [[[-0.168, 0.07], 0.112, 0.74, 0.5], [[0.157, 0.045], 0.112, 0.6, 0.44]] as const) F.tela(30, 6, (u, v) => { const a = u * 6.2832, w = ra - 0.022 + 0.05 * smooth(0, 0.5, v) + Math.sin(a * 7) * 0.008 * v + (ruido(Math.cos(a) * 4 + 5, v * 4, Math.sin(a) * 4 + 5) - 0.5) * 0.03; return [c[0] + Math.sin(a) * w, lerp(y0, y1, v) + Math.sin(a * 3) * 0.02 * v, c[1] + Math.cos(a) * w + v * 0.02]; }, { c: '#4d5130', rev: '#23251a', roto: (u, v) => smooth(0.35, 1.1, v + (ruido(Math.cos(u * 6.2832) * 5 + 9, 3, Math.sin(u * 6.2832) * 5 + 9) - 0.5) * 0.7) }); });
  // faldón de jirones que asoma bajo el cinturón
  F.con(S.costra, H.cuerpo, () => { F.mar = 0.6; for (const [k, y1, c] of [[0, 0.62, '#2c2b23'], [0.012, 0.7, '#3a382b']] as const) F.tela(64, 8, (u, v) => { const a = u * 6.2832, w = 0.19 + k + v * 0.045 + Math.sin(a * 11 + k * 90) * 0.009 * v; return [Math.sin(a) * w * 1.06, lerp(1.0, y1, v) + Math.sin(a * 5 + k * 50) * 0.02 * v, Math.cos(a) * w * 0.86 + 0.012]; }, { c: (u, v) => mezcla(tono(c), tono('#12130f'), 0.7 * ruido(u * 40, v * 3, k * 99)), rev: '#15150f', roto: (u, v) => smooth(0.2, 1, v + (ruido(Math.cos(u * 6.2832) * 5.5 + 9, k * 80, Math.sin(u * 6.2832) * 5.5 + 9) - 0.55) * 1.3 + (ruido(u * 70, 1, k * 30) - 0.5) * 0.3), mece: (u, v) => [v, u * 3, 0.018] }); });
  // ---------- abrigo ----------
  F.con(S.costra, H.cuerpo, () => {
    const paño = (u: number, v: number): V3 => { const p = abrigo(u, v), n = ruido(p[0] * 7 + 3, p[1] * 5, p[2] * 7 + 3); F.mar = 0.45 + 0.45 * Math.max(smooth(0.22, 0.02, v), smooth(0.55, 0.95, v)) + 0.25 * (n - 0.5); return mezcla(mezcla(tono(PANO), tono('#34432f'), smooth(0.5, 0.85, n) * 0.7), tono('#14202a'), smooth(0.55, 0.2, n) * 0.7); };
    F.tela(96, 46, (u, v) => abrigo(u, v), { c: paño, rev: '#1b3350', rs: S.lino, grueso: 0.012, roto: (u, v) => smooth(0.83, 1.02, v + (ruido(u * 23, 1, 5) - 0.5) * 0.17 + (ruido(u * 60, 2, 5) - 0.5) * 0.06), mece: (u, v) => [smooth(0.45, 1, v), u * 1.4, 0.03] });
    F.mar = 0.25; for (const s of [0, 1]) { const U = (k: number) => (s ? 1 - k : k);
      F.tela(8, 26, (a, v) => abrigo(U(a * lerp(0.105, 0.03, smooth(0.1, 0.42, v))), 0.045 + v * 0.36, 0.012 + 0.016 * Math.sin(a * 3.14) + 0.006 * (1 - v)), { c: (a, v) => mezcla(tono('#2b4a50'), tono('#1a2c31'), ruido(a * 4, v * 9, s * 7)), rev: '#1b3350', grueso: 0.008 });
      F.con(S.metal, H.cuerpo, () => { F.tubo(Array.from({ length: 70 }, (_, i) => abrigo(U(0), 0.02 + (i / 69) * 0.93, 0.004)), () => 0.0075, 6, ORO, { mece: t => [smooth(0.45, 1, 0.02 + t * 0.93), U(0) * 1.4, 0.03] }); F.tubo(Array.from({ length: 34 }, (_, i) => { const v = i / 33; return abrigo(U(lerp(0.105, 0.03, smooth(0.1, 0.42, v))), 0.045 + v * 0.36, 0.014 + 0.006 * (1 - v)); }), () => 0.0065, 6, ORO);
        for (let i = 0; i < 7; i++) { const v = 0.1 + i * 0.048, p = abrigo(U(lerp(0.075, 0.022, smooth(0.1, 0.42, (v - 0.045) / 0.36))), v, 0.034); F.bola(p, [0.014, 0.014, 0.009], 8, '#c79a44'); } });
      // carteras de los bolsillos
      F.tela(9, 5, (a, v) => abrigo(U(0.11 + a * 0.11), 0.47 + v * 0.07 + Math.abs(a - 0.5) * -0.016 * v, 0.014 + v * 0.008), { c: '#29474d', grueso: 0.007 }); F.con(S.metal, H.cuerpo, () => F.tubo(Array.from({ length: 13 }, (_, i) => abrigo(U(0.11 + (i / 12) * 0.11), 0.54 - Math.abs(i / 12 - 0.5) * 0.016, 0.024)), () => 0.005, 5, ORO)); }
    // cuello alzado
    F.tela(40, 6, (u, v) => { const a = 0.78 + u * (6.2832 - 1.56), w = lerp(0.1, 0.152, v ** 0.8); return [-Math.sin(a) * w * 1.08, 1.5 + v * 0.155 - 0.035 * v * Math.cos(a), Math.cos(a) * w - 0.012]; }, { c: '#27434a', rev: '#1b3350', grueso: 0.01 }); F.con(S.metal, H.cuerpo, () => F.tubo(Array.from({ length: 41 }, (_, i) => { const a = 0.78 + (i / 40) * (6.2832 - 1.56); return [-Math.sin(a) * 0.1642, 1.655 - 0.035 * Math.cos(a), Math.cos(a) * 0.152 - 0.012] as V3; }), () => 0.006, 6, ORO));
  });
  // ---------- cinturón, tahalí y hebillas ----------
  F.con(S.cuero, H.cuerpo, () => {
    const vuelta = (y: number, k: number, al = 0): V3[] => Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 6.2832; return [Math.sin(a) * (0.196 + k), y + Math.sin(a + 0.6) * al, Math.cos(a) * (0.164 + k)]; }); cinta(F, vuelta(1.015, 0.004), () => 0.062, [0, 1, 0], '#3a271a', 0.22); cinta(F, vuelta(0.955, 0.016, 0.03), () => 0.034, [0, 1, 0], '#2c1f17', 0.3);
    cinta(F, curva([[0.17, 1.5, 0.05], [0.1, 1.4, 0.145], [0, 1.24, 0.162], [-0.11, 1.08, 0.15], [-0.18, 0.99, 0.08]], 24), () => 0.05, [0.6, 0.8, 0.1], '#44301f', 0.2); for (const [x, l] of [[0.05, 0.24], [-0.045, 0.17], [0.1, 0.13]]) cinta(F, curva([[x, 1.0, 0.176], [x + 0.012, 0.93, 0.19], [x - 0.004, 1 - l, 0.192]], 10), t => 0.03 - t * 0.008, [1, 0, 0], '#33241a', 0.18, t => [t, x * 9, 0.012]);
    F.con(S.metal, H.cuerpo, () => { const h = new Barro(); h.s = 0.006; h.c = '#a8822f'; h.caja([0, 1.015, 0.182], [0.05, 0.042, 0.009], 0.006).caja([0, 1.015, 0.186], [0.033, 0.025, 0.03], 0.004, { cut: true, s: 0.002 }).palo([0, 1.015, 0.186], [0.046, 1.015, 0.19], 0.005).bola([0, 1.062, 0.184], [0.016, 0.012, 0.01]).bola([0, 0.968, 0.184], [0.016, 0.012, 0.01]); F.barro(h, 0.0055); });
  });
  const B = traza(F, R); mangas(F, R); pinza(F, r); mano(F); cabeza(F, B); barba(F, B); F.en(crecida, () => sombrero(F, R)); costras(F, R, r); F.cocer(); return F;
}
/** Manga derecha con su vuelta y puño de encaje; la izquierda, arrancada, deja salir la pinza. */
function mangas(F: Figura, R: (a: number, b: number) => number) {
  const codo: V3 = [-0.475, 1.215, -0.005], muñ: V3 = [-0.425, 1.1, 0.215];
  const paño = (p: V3, c: V3): V3 => { const n = ruido(p[0] * 9, p[1] * 7, p[2] * 9 + 6); F.mar = clamp(0.3 + 0.6 * smooth(1.33, 1.5, p[1]) + 0.3 * (n - 0.5)); return mezcla(mezcla(c, tono('#37472f'), smooth(0.5, 0.85, n) * 0.7), tono('#131e27'), smooth(0.5, 0.2, n) * 0.7); };
  F.con(S.costra, H.cuerpo, () => {
    const b = new Barro(); b.s = 0.045; b.alto = 0.018; b.c = PANO; b.rug = (x, y, z) => Math.sin((y * 1.15 - x * 0.35 + z * 0.9) * 62 + ruido(x * 11, y * 11, z * 11) * 7) * 0.0075 + (ruido(x * 30, y * 30, z * 30) - 0.5) * 0.01; b.bola([-0.262, 1.45, -0.012], [0.105, 0.098, 0.098]).palo([-0.3, 1.43, -0.01], codo, 0.092, 0.085).palo(codo, muñ, 0.086, 0.08); F.barro(b, 0.014, (p, n, c) => paño(p, c)); F.mar = 0.4;
    const d = nz(sub(muñ, codo)); F.en(marco(add(muñ, d, -0.012), d, [-1, 0.2, 0]), () => { const f = (u: number, v: number, o = 0): V3 => { const a = u * 6.2832, k = 1 + 0.16 * Math.max(0, Math.cos(a)), w = lerp(0.09, 0.132, v ** 0.8) * k + o + Math.sin(a * 5) * 0.004 * v; return [Math.sin(a) * w, 0.03 - v * (0.135 + 0.05 * Math.max(0, Math.cos(a)) ** 2), Math.cos(a) * w]; }; F.tela(44, 10, (u, v) => f(1 - u, v), { c: (u, v) => mezcla(tono('#2a474e'), tono('#1a2b30'), ruido(u * 14, v * 5, 3)), rev: '#1b3350', grueso: 0.01 }); F.con(S.metal, H.cuerpo, () => { for (const v of [0.03, 0.985]) F.tubo(Array.from({ length: 45 }, (_, i) => f(i / 44, v, 0.007)), () => 0.0075, 6, ORO); for (let i = 0; i < 4; i++) F.bola(f(0.9 + i * 0.07 - (i > 1 ? 1 : 0), 0.5, 0.012), [0.013, 0.013, 0.013], 8, '#c79a44'); });
      F.con(S.lino, H.cuerpo, () => { for (const [y0, w0, w1, n] of [[0.03, 0.056, 0.128, 9], [0.045, 0.048, 0.098, 11]]) F.tela(70, 5, (u, v) => { const a = u * 6.2832, w = lerp(w0, w1, v) + Math.sin(a * n) * 0.012 * v; return [Math.sin(a) * w, y0 + v * 0.05 + Math.cos(a * n * 2) * 0.007 * v, Math.cos(a) * w]; }, { c: '#cfc3a4', rev: '#c3b796', grueso: 0.004, roto: (u, v) => smooth(0.75, 1.25, v) }); }); });
    // hombro izquierdo y manga rota
    const e = new Barro(); e.s = 0.04; e.alto = 0.016; e.c = PANO; e.rug = b.rug; e.bola([0.262, 1.45, -0.012], [0.108, 0.1, 0.1]).palo([0.3, 1.43, -0.005], [0.36, 1.32, 0.005], 0.095, 0.088); F.barro(e, 0.014, (p, n, c) => paño(p, c)); F.mar = 0.6;
    const D = nz([0.06, -0.11, 0.01]); F.en(marco([0.345, 1.345, 0.002], D, [0, 0, 1]), () => F.tela(40, 9, (u, v) => { const a = u * 6.2832, w = 0.092 + v * 0.03 + Math.sin(a * 6) * 0.009 * v + (ruido(Math.cos(a) * 3 + 5, v * 3, Math.sin(a) * 3 + 5) - 0.5) * 0.03; return [Math.sin(a) * w, v * 0.17, Math.cos(a) * w]; }, { c: '#24393c', rev: '#1b3350', roto: (u, v) => smooth(0.25, 1.15, v + (ruido(Math.cos(u * 6.2832) * 6 + 9, 1, Math.sin(u * 6.2832) * 6 + 9) - 0.5) * 0.8) }));
  });
  // algas que le cuelgan del hombro, en hojas largas y rizadas
  F.con(S.lino, H.cuerpo, () => { for (let i = 0; i < 22; i++) { const a = -1.1 + ((i * 0.618) % 1) * 3.3, L = R(0.16, 0.4), w = R(0.02, 0.042), k = R(0, 9), hx = Math.cos(a), hz = Math.sin(a), o = R(0, 0.02), c = tono(['#4c5a34', '#747d56', '#333f29', '#8b8763', '#5d4a2e'][i % 5]);
    F.tela(2, 7, (u, v) => { const q = (u - 0.5) * w * Math.sin(Math.min(1, v * 3 + 0.35) * 1.57) * (1 - v * 0.55), cae = smooth(0, 0.3, v), z = Math.sin(v * 7 + k) * 0.014 * v; return [0.262 + hx * (0.055 + 0.06 * cae + o + z) - hz * q, 1.545 - v * L - 0.03 * (1 - cae) * v, hz * (0.06 + 0.06 * cae + o + z) - 0.012 + hx * q + Math.sin(v * 9 + k) * 0.008]; }, { c: (u, v) => mezcla(c, tono('#22291a'), 0.6 * (1 - Math.abs(u - 0.5) * 1.4) * (1 - v)), grueso: 0.003, roto: (u, v) => Math.max(smooth(0.7, 1.05, v), smooth(0.35, 0.75, Math.abs(u - 0.5)) * 0.6), mece: (u, v) => [v, k, 0.03] }); } });
}
/** Brazo de cangrejo: segmentos rojos con nudos y una pinza de dos dedos negros. El dedo de fuera se abre con su hueso. */
function pinza(F: Figura, r: () => number) {
  const rug = (x: number, y: number, z: number) => (ruido(x * 48, y * 48, z * 48) - 0.5) * 0.008, panza = (c: V3, k: number) => mezcla(c, tono('#e39a62'), k);
  F.con(S.quitina, H.brazo, () => {
    const b = new Barro(); b.s = 0.014; b.alto = 0.005; b.rug = rug; b.c = '#6c2010'; b.palo([0.3, 1.42, 0], [0.41, 1.22, 0.015], 0.052, 0.062).bola([0.416, 1.2, 0.02], [0.074, 0.055, 0.07], { c: '#5a150b' }).palo([0.42, 1.18, 0.025], [0.452, 1.075, 0.07], 0.056, 0.076, { c: ROJO }).bola([0.456, 1.055, 0.082], [0.084, 0.06, 0.08], { c: '#6c2010' });
    for (let i = 0; i < 13; i++) { const t = r(), a = r() * 6.28, p: V3 = [lerp(0.38, 0.456, t), lerp(1.26, 1.06, t), lerp(0.01, 0.08, t)], v: V3 = [Math.cos(a), 0.1, Math.sin(a)]; b.palo(add(p, v, 0.055), add(p, v, 0.088), 0.012, 0.002, { c: '#e0a36c', s: 0.01 }); } F.barro(b, 0.009);
    F.en(GARRA, () => {
      const p = new Barro(); p.s = 0.03; p.alto = 0.006; p.rug = rug; p.c = ROJO; p.bola([0, 0.03, 0], [0.058, 0.07, 0.054]).bola([0, 0.145, 0], [0.09, 0.13, 0.062]).bola([-0.03, 0.2, 0], [0.07, 0.09, 0.055]).bola([0.028, 0.185, 0.012], [0.06, 0.08, 0.05]);
      const f = curva([[-0.05, 0.24, 0], [-0.078, 0.33, 0.004], [-0.066, 0.42, 0.01], [-0.02, 0.49, 0.016]], 10); for (let i = 0; i < 10; i++) p.palo(f[i], f[i + 1], lerp(0.05, 0.013, i / 10), lerp(0.05, 0.013, (i + 1) / 10), { c: i > 5 ? PUNTA : i > 4 ? '#5e1a10' : ROJO, s: 0.02 }); for (let i = 1; i < 8; i++) p.bola(add(f[i], [lerp(0.044, 0.016, i / 10), 0, 0]), lerp(0.013, 0.006, i / 8), { c: i > 5 ? '#2a1712' : '#ecc79a', s: 0.006 });
      for (let i = 0; i < 9; i++) { const t = i / 8, x = -0.088 * Math.sin(0.5 + t * 2.1) - 0.004, y = 0.03 + t * 0.25; p.palo([x * 0.9, y, 0], [x * 1.22, y + 0.012, 0.006], 0.013, 0.003, { c: '#e0a36c', s: 0.01 }); } p.bola([0.052, 0.225, 0.02], [0.034, 0.034, 0.05], { c: '#d9a637', s: 0.012 }); F.barro(p, 0.0095, (q, n, c) => mezcla(panza(c, 0.3 * smooth(0.2, 0.95, n[2]) * smooth(0.34, 0.16, q[1]) * (0.3 + 0.7 * ruido(q[0] * 30, q[1] * 30, 1))), tono('#4a120a'), 0.6 * smooth(0.1, -0.8, n[2])));
      F.h = H.pinza; const d = new Barro(); d.s = 0.02; d.alto = 0.005; d.rug = rug; const g = curva([[0.048, 0.22, 0.004], [0.1, 0.3, 0.006], [0.098, 0.4, 0.01], [0.036, 0.482, 0.016]], 10); for (let i = 0; i < 10; i++) d.palo(g[i], g[i + 1], lerp(0.045, 0.011, i / 10), lerp(0.045, 0.011, (i + 1) / 10), { c: i > 5 ? PUNTA : i > 4 ? '#5e1a10' : '#862b14' }); for (let i = 1; i < 8; i++) d.bola(add(g[i], [-lerp(0.04, 0.014, i / 10), 0, 0]), lerp(0.012, 0.006, i / 8), { c: i > 5 ? '#2a1712' : '#ecc79a', s: 0.006 }); for (let i = 1; i < 5; i++) d.palo(g[i], add(g[i], [0.062 - i * 0.005, 0.01, 0.004]), 0.012, 0.002, { c: '#e0a36c', s: 0.01 }); F.barro(d, 0.0082); F.h = H.brazo; });
  });
}
/** Mano derecha sobre el bastón, con el índice hecho tentáculo que trepa por él. El puño del bastón guarda una esmeralda negra encendida por dentro. */
function mano(F: Figura) {
  const base: V3 = [-0.505, 0, 0.37], alto: V3 = [-0.4, 1.42, 0.3], P = (t: number) => add(base, sub(alto, base), t), eje = nz(sub(alto, base)), g = P(0.765), x = nz(cr(eje, [0, 0, 1])), z = cr(x, eje), en = (a: number, w: number, y: number): V3 => add(add(add(g, x, Math.cos(a) * w), z, Math.sin(a) * w), eje, y);
  F.con(S.madera, H.cuerpo, () => { const pts = Array.from({ length: 30 }, (_, i) => { const t = i / 29, k = Math.sin(t * 3.1); return add(add(P(t), x, (Math.sin(t * 13) * 0.009 + Math.sin(t * 31) * 0.004) * k), z, Math.cos(t * 17) * 0.007 * k); }); F.tubo(pts, t => 0.014 + 0.007 * t + 0.0055 * Math.max(0, Math.sin(t * 41)) ** 3, 9, (t, a) => mezcla(tono('#4b3021'), tono('#7a5436'), ruido(t * 60, a * 6, 1)));
    // raíces que agarran la gema
    for (let i = 0; i < 6; i++) { const a = i * 1.047, w = (h: number, k: number) => add(add(add(P(1), x, Math.cos(a + h * 6) * k), z, Math.sin(a + h * 6) * k), eje, h); F.tubo(curva([w(-0.03, 0.012), w(0.01, 0.036), w(0.055, 0.056), w(0.1, 0.046), w(0.125 + (i % 2) * 0.02, 0.022)], 14), t => 0.0105 - t * 0.0065, 7, '#54382a'); } });
  F.con(S.ojo, H.cuerpo, () => { const c = add(P(1), eje, 0.06), n = 7, ve = (a: number, w: number, h: number) => add(add(add(c, x, Math.cos(a) * w), z, Math.sin(a) * w), eje, h), col = tono('#0c3b2a'), cara = (...p: V3[]) => { const m = nz(cr(sub(p[1], p[0]), sub(p[2], p[0]))), o = sub(p[0], c), s = m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0 ? -1 : 1, b = F.n; p.forEach(v => F.pon(v, [m[0] * s, m[1] * s, m[2] * s], col)); for (let i = 1; i < p.length - 1; i++) if (s > 0) F.idx.push(b, b + i, b + i + 1); else F.idx.push(b, b + i + 1, b + i); }; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, m = (a + b) / 2; cara(ve(a, 0.034, 0.034), ve(b, 0.034, 0.034), ve(m, 0.047, 0.004)); cara(ve(a, 0.034, 0.034), ve(m, 0.047, 0.004), ve(m - 6.2832 / n, 0.047, 0.004)); cara(ve(m, 0.047, 0.004), ve(m + 6.2832 / n, 0.047, 0.004), ve(b, 0.0, -0.05)); cara(ve(a, 0.034, 0.034), ve(b, 0.034, 0.034), ve(0, 0, 0.044)); } }, 0.2);
  F.con(S.piel, H.cuerpo, () => {
    const b = new Barro(); b.s = 0.014; b.alto = 0.003; b.c = CARNE; b.rug = (X, Y, Z) => (ruido(X * 90, Y * 90, Z * 90) - 0.5) * 0.004; const m: V3 = [-0.42, 1.1, 0.24], pl = en(-1.35, 0.036, 0.0); b.palo(m, pl, 0.04, 0.036).bola(pl, [0.038, 0.042, 0.03]); for (let i = 0; i < 3; i++) { const y = -0.036 + i * 0.026, rr = 0.0148 - Math.abs(i - 1.2) * 0.0012; const L = Array.from({ length: 8 }, (_, k) => en(-1.0 + k * 0.52, 0.036 + (k === 2 || k === 4 ? 0.004 : 0), y + k * 0.0015)); b.hilo(L, t => rr * (1 - t * 0.28), { s: 0.007 }); for (const k of [2, 4]) b.bola(L[k], rr * 1.13, { s: 0.006 }); } b.hilo([en(-1.7, 0.036, 0.02), en(-2.5, 0.04, 0.036), en(-3.3, 0.036, 0.042), en(-3.9, 0.034, 0.04)], t => 0.0165 - t * 0.004, { s: 0.008 }); F.barro(b, 0.0055, (p, n, c) => mezcla(c, tono('#8c5a3e'), 0.45 * ruido(p[0] * 60, p[1] * 60, p[2] * 60)));
    const T = Array.from({ length: 58 }, (_, i) => { const t = i / 57, k = smooth(0.82, 1, t); return add(en(-1.15 + t * 13.4, 0.034 + 0.004 * (1 - t) + k * 0.032 * t, 0.045 + t * 0.2 + k * 0.02), x, 0); }), rt = (t: number) => 0.0165 * (1 - t * 0.78); const ej = F.tubo(T, t => rt(t) * (1 + 0.05 * Math.sin(t * 160)), 9, (t, a) => mezcla(tono(CARNE), tono('#a56a45'), t * 0.7)); ventosas(F, ej, i => { const e = ej[i], c = add(g, eje, (e.p[0] - g[0]) * eje[0] + (e.p[1] - g[1]) * eje[1] + (e.p[2] - g[2]) * eje[2]), v = nz(sub(e.p, c)); return nz(add(cr(e.t, v), v, 0.3)); }, 0.1);
  });
}
/** La cabeza va un punto más grande que el cuerpo. */
const TALLA = 1.1, CUELLO: V3 = [0, 1.6, 0], crecida = new THREE.Matrix4().makeTranslation(...CUELLO).multiply(new THREE.Matrix4().makeScale(TALLA, TALLA, TALLA)).multiply(new THREE.Matrix4().makeTranslation(-CUELLO[0], -CUELLO[1], -CUELLO[2]));
const alMundo = (p: V3): V3 => add(CUELLO, sub(p, CUELLO), TALLA), aLaCara = (p: V3): V3 => add(CUELLO, sub(p, CUELLO), 1 / TALLA);
/** Manchas de la piel, iguales en la cara y en el arranque de los tentáculos. */
const piel = (p: V3, c: V3): V3 => mezcla(mezcla(c, tono('#7d6a4a'), 0.5 * smooth(0.55, 0.8, ruido(p[0] * 28, p[1] * 28, p[2] * 28))), tono('#8a5a44'), 0.4 * smooth(1.77, 1.82, p[1]));
/** Cara: ceño caído, pómulos y cuencas hondas de ahogado; nariz comida, branquias y ojos de pulpo. De ella nacen los tentáculos, sin costura. */
function cabeza(F: Figura, barba: Tentaculo[]) {
  F.en(crecida, () => { F.con(S.piel, H.cabeza, () => {
    const b = new Barro(); b.s = 0.022; b.alto = 0.004; b.c = CARNE; b.rug = (x, y, z) => (ruido(x * 70, y * 70, z * 70) - 0.5) * 0.004 + Math.sin(y * 330 + ruido(x * 30, y * 20, z * 30) * 5) * 0.0011 * smooth(1.765, 1.8, y);
    b.bola([0, 1.8, -0.008], [0.102, 0.115, 0.115]).bola([0, 1.728, 0.036], [0.081, 0.1, 0.084]).palo([-0.045, 1.66, 0.042], [0.045, 1.66, 0.042], 0.055).palo([0, 1.5, -0.01], [0, 1.66, 0], 0.07);
    for (const s of PAR) b.bola([s * 0.064, 1.722, 0.078], [0.031, 0.021, 0.033]).bola([s * 0.037, 1.744, 0.139], [0.026, 0.0185, 0.03], { cut: true, s: 0.012, c: '#4a261e' });
    b.palo([0, 1.768, 0.12], [0, 1.712, 0.137], 0.0135, 0.0175, { s: 0.014 }); for (const s of PAR) { b.bola([s * 0.014, 1.706, 0.128], [0.013, 0.01, 0.014], { s: 0.01 }).bola([s * 0.0085, 1.699, 0.146], [0.0036, 0.007, 0.009], { cut: true, s: 0.003, c: '#2c1512' }); b.hilo([[s * 0.017, 1.735, 0.128], [s * 0.037, 1.7275, 0.13], [s * 0.06, 1.738, 0.111]], 0.0064, { s: 0.007, c: '#a06a4a' });
      // párpado y ceja: bajan hacia la nariz y tapan medio ojo
      b.hilo([[s * 0.013, 1.746, 0.134], [s * 0.034, 1.7565, 0.137], [s * 0.064, 1.763, 0.113]], 0.0085, { s: 0.006, c: '#a8764e' }).hilo([[s * 0.006, 1.762, 0.134], [s * 0.034, 1.776, 0.137], [s * 0.086, 1.806, 0.084]], t => 0.0185 + 0.004 * Math.sin(t * 3.1) - 0.006 * t, { s: 0.02, c: '#b9875a' }); }
    for (const s of PAR) b.palo([s * 0.004, 1.786, 0.137], [s * 0.007, 1.76, 0.148], 0.003, 0.002, { cut: true, s: 0.006, c: '#6d4230' });
    b.palo([-0.03, 1.685, 0.115], [0.03, 1.685, 0.115], 0.0125, 0.0125, { s: 0.012, c: '#b57a58' }).bola([0, 1.6655, 0.14], [0.028, 0.0085, 0.035], { cut: true, s: 0.005, c: '#1c0a0b' }).palo([-0.022, 1.649, 0.118], [0.022, 1.649, 0.118], 0.0105, 0.0105, { s: 0.01, c: '#a5674a' });
    for (const s of PAR) for (let i = 0; i < 3; i++) b.palo([s * (0.094 + i * 0.001), 1.742 - i * 0.017, 0.055 - i * 0.004], [s * 0.099, 1.725 - i * 0.017, 0.03 - i * 0.004], 0.0042, 0.003, { cut: true, s: 0.004, c: '#6b2f28' });
    for (const T of barba) for (let i = 0; i < T.raiz && i < T.P.length - 1; i++) { const n = T.P.length - 1; b.palo(aLaCara(T.P[i]), aLaCara(T.P[i + 1]), (T.r(i / n) * mango(i, T.raiz)) / TALLA, (T.r((i + 1) / n) * mango(i + 1, T.raiz)) / TALLA, { s: 0.018 }); }
    F.barro(b, 0.0062, (p, n, c) => piel(p, c));
  });
  F.con(S.ojo, H.cabeza, () => { for (const s of PAR) { const c: V3 = [s * 0.0365, 1.7435, 0.1095]; F.bola(c, 0.0195, 16, '#a9a57c'); F.luz = 0.09; F.bola([c[0] - s * 0.002, c[1], c[2] + 0.0118], [0.0112, 0.0108, 0.0092], 14, '#6fe8ae'); F.luz = 0; F.bola([c[0] - s * 0.002, c[1], c[2] + 0.0193], [0.0068, 0.0024, 0.0028], 10, '#040605'); } }); });
}
/** Tricornio de fieltro podrido: dos picos altos por delante, alas caídas a los lados y galón de oro. */
function sombrero(F: Figura, R: (a: number, b: number) => number) {
  // giro desde el frente, vuelo y alto del filo del ala
  const ALA = [[0, 0.154, 0.128], [0.2, 0.16, 0.146], [0.5, 0.184, 0.27], [0.66, 0.196, 0.245], [0.98, 0.232, 0.13], [1.32, 0.27, 0.042], [1.6, 0.278, 0.004], [2.0, 0.236, 0.08], [2.55, 0.2, 0.17], [3.1416, 0.186, 0.188]];
  const ala = (u: number, v: number, o = 0): V3 => { const a = u * 6.283185, b = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), [w, h] = tabla(ALA, b), k = v ** 1.15, sx = Math.sin(a), cz = Math.cos(a), rr = lerp(0.112, w, v ** 0.75) + o + 0.03 * Math.sin(v * 3.14) * smooth(1.3, 0.5, b), mord = v > 0.85 ? (ruido(sx * 5 + 40, 3, cz * 5 + 9) - 0.5) * 0.035 + (ruido(sx * 15 + 40, 5, cz * 15 + 40) - 0.5) * 0.014 : 0; return [sx * rr, 1.822 + (sx > 0 ? 0.94 : 1.05) * h * k - 0.012 * Math.sin(v * 3.14) + mord + (ruido(sx * 6 + 9, v * 4, cz * 6 + 9) - 0.5) * 0.012, cz * rr * 1.06 - 0.004]; };
  F.en(new THREE.Matrix4().makeTranslation(0, 1.82, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.07, -0.1, 0.05))).multiply(new THREE.Matrix4().makeTranslation(0, -1.82, 0)), () => {
    const paño = (x: number, y: number, z: number): V3 => { const n = ruido(x * 13 + 2, y * 13, z * 13 + 2); return mezcla(mezcla(tono('#22343b'), tono('#3a4833'), smooth(0.55, 0.85, n) * 0.6), tono('#10191f'), smooth(0.5, 0.2, n) * 0.75); };
    F.con(S.costra, H.cabeza, () => { F.mar = 0.7; const b = new Barro(); b.s = 0.03; b.alto = 0.01; b.c = '#23363a'; b.rug = (x, y, z) => (ruido(x * 22, y * 22, z * 22) - 0.5) * 0.016; b.bola([0, 1.86, -0.004], [0.113, 0.055, 0.12]).bola([0, 1.915, -0.012], [0.104, 0.09, 0.108]); F.barro(b, 0.013, p => paño(...p));
      F.tela(120, 8, (u, v) => ala(0.5 - u, v), { c: (u, v) => paño(...ala(0.5 - u, v)), grueso: 0.011 }); });
    F.con(S.cuero, H.cabeza, () => F.tubo(Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 6.2832; return [Math.sin(a) * 0.11, 1.822, Math.cos(a) * 0.117 - 0.002] as V3; }), () => 0.0125, 7, '#2a1d15'));
    F.con(S.metal, H.cabeza, () => { F.tubo(Array.from({ length: Math.round(120 / F.q) + 1 }, (_, i, L = Math.round(120 / F.q)) => ala(i / L + 0.5, 1)), () => 0.0068, 5, ORO); });
    // coral, estrella y percebes agarrados al ala
    F.con(S.coral, H.cabeza, () => { const rama = (p: V3, d: V3, L: number, w: number, n: number) => { const q = add(p, nz(d), L), m = add(add(p, nz(d), L * 0.5), [R(-1, 1), R(-1, 1), R(-1, 1)], L * 0.12); F.tubo(curva([p, m, q], 5), t => w * (1 - t * 0.35), 6, (t: number) => mezcla(tono('#8f2f26'), tono('#d9785a'), t)); if (n > 0) for (let i = 0; i < 2 + (n > 1 ? 1 : 0); i++) rama(q, add(nz(d), [R(-1, 1), R(-0.3, 1), R(-1, 1)], 0.75), L * R(0.6, 0.85), w * 0.66, n - 1); }; const p = ala(0.235, 0.8, 0.004); rama(p, [0.35, 0.95, 0.15], 0.042, 0.0085, 2); rama(add(p, [-0.02, 0.0, 0.03]), [-0.1, 0.9, 0.5], 0.034, 0.007, 2);
      for (let i = 0; i < 46; i++) { const u = i < 26 ? R(0.7, 0.86) : R(0, 1), v = R(0.3, 1), a = ala(u, v), b = ala(u + 0.004, v), c = ala(u, v - 0.03); let n = nz(cr(sub(b, a), sub(c, a))); const out: V3 = [a[0], 0.02, a[2]]; if (n[0] * out[0] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]]; percebe(F, add(a, n, 0.005), n, R(0.006, 0.0135), ['#8f9484', '#a49d86', '#6f7a70'][i % 3]); } });
  });
}
/** El arranque de barro adelgaza justo donde el tubo engorda, y así no se ve la junta. */
const mango = (i: number, raiz: number) => lerp(1.1, 0.9, smooth(raiz - 4, raiz, i));
interface Tentaculo { P: V3[]; r: (t: number) => number; eje: V3; fase: number; amp: number; L: number; vent: boolean; /** Cuántos tramos funde la cara. */ raiz: number }
/** Traza la barba: capas de tentáculos que nacen del labio, la quijada, las sienes y la nuca, sin atravesarse. */
function traza(F: Figura, R: (a: number, b: number) => number): Tentaculo[] {
  const L: Tentaculo[] = [], puestos: [V3, number][] = [], echa = (p: V3, d: V3, largo: number, w: number, o: { riza: number; desde?: number; onda?: number; peso?: number; eje?: V3; vent?: boolean; raiz?: number }) => {
    const n = Math.max(12, Math.round((largo * 56) / F.q)), r = (t: number) => w * (1 - 0.85 * t ** 1.2), eje = nz(o.eje ?? [d[0] * 0.5, 0.15, 1]), P = crece(alMundo(p), d, largo, n, { peso: o.peso ?? 1, onda: o.onda ?? 0.5, f: R(0, 6.28), riza: o.riza, desde: o.desde ?? 0.62, eje, r, tope: TOPE, otros: puestos }); P.forEach((q, i) => { if (i > 3) puestos.push([q, r(avance(i / n))]); }); L.push({ P, r: s => r(avance(s)), eje, fase: R(0, 1), amp: lerp(0.02, 0.05, clamp(largo / 0.6)), L: largo, vent: o.vent !== false, raiz: Math.max(3, P.findIndex((_, i) => avance(i / n) * largo > (o.raiz ?? 0.06))) });
  }, cara = (a: number, y: number, k = 1): V3 => [Math.sin(a) * 0.074 * k, y, 0.036 + Math.cos(a) * 0.07 * k];
  // debajo: relleno corto que tapa el cuello
  for (const a of [0, 0.42, -0.42, 0.85, -0.85, 1.25, -1.25, 1.65, -1.65]) echa(cara(a, 1.642 + Math.abs(a) * 0.02, 0.85), [Math.sin(a) * 0.7, -0.8, Math.cos(a) * 0.7], R(0.27, 0.4), 0.021, { riza: (a > 0 ? 1 : -1) * R(2, 5), vent: false });
  // los dos del bigote, los más gordos y largos: dejan ver la boca
  for (const s of PAR) echa([s * 0.043, 1.692, 0.1], [s * 0.42, -0.8, 0.5], s > 0 ? 0.7 : 0.62, 0.0265, { riza: s * 4.6, desde: 0.74, onda: 0.5, peso: 1.3, raiz: 0.07 });
  // la cortina: cae casi a plomo, ondeando, más larga en el centro
  for (let i = 0; i < 13; i++) { const a = (i - 6) * 0.215 + R(-0.05, 0.05), l = 0.62 - Math.abs(a) * 0.12 + R(-0.1, 0.07); echa(cara(a, 1.65 + Math.abs(a) * 0.024), [Math.sin(a) * 0.95, -0.75, Math.cos(a) * 0.85 + 0.1], l, R(0.0195, 0.0235), { riza: (i % 2 ? 1 : -1) * R(3.6, 6), desde: R(0.62, 0.78), onda: R(0.55, 0.95), peso: 1.55 }); }
  // por encima, desde el labio y los pómulos
  for (const [a, l, w, z] of [[0.52, 0.55, 0.0215, 4.4], [-0.56, 0.6, 0.021, -5], [0.86, 0.5, 0.021, -5.2], [-0.9, 0.47, 0.0205, 5.4], [1.14, 0.44, 0.0205, 5.8], [-1.18, 0.5, 0.021, -5.6]] as const) echa(cara(a, 1.688 + (a > 0 ? 0.006 : 0), 1.02), [Math.sin(a) * 1.1, -0.5, Math.cos(a) * 0.9 + 0.15], l, w, { riza: z, desde: 0.66, onda: 0.8, peso: 1.35 });
  for (const [a, l, w, z] of [[1.42, 0.43, 0.0215, 6.4], [-1.5, 0.45, 0.0215, -6], [1.72, 0.38, 0.0205, -5.4], [-1.76, 0.36, 0.0205, 6.2]] as const) echa(cara(a, 1.7 + (Math.abs(a) - 1.3) * 0.1, 1.05), [Math.sin(a) * 1.15, -0.45, Math.cos(a) * 0.9 + 0.3], l, w, { riza: z, desde: 0.55, onda: 0.9, peso: 1.2 });
  // sienes y nuca, bajo el sombrero
  for (const s of PAR) { echa([s * 0.088, 1.765, 0.035], [s * 1.1, -0.5, 0.45], s > 0 ? 0.4 : 0.36, 0.02, { riza: s * 6.2, desde: 0.52, onda: 1, peso: 1.15 }); echa([s * 0.094, 1.758, -0.015], [s * 1.2, -0.55, -0.05], 0.38, 0.02, { riza: s * -5.6, desde: 0.55, onda: 0.9, peso: 1.1 }); echa([s * 0.072, 1.735, -0.06], [s * 0.8, -0.5, -0.7], 0.4, 0.0205, { riza: s * 4.4, eje: [0.5 * s, 0.1, -1], onda: 0.8 }); echa([s * 0.028, 1.725, -0.09], [s * 0.3, -0.5, -0.9], 0.38, 0.0205, { riza: s * -4.4, eje: [0, 0.1, -1], onda: 0.8 }); }
  return L;
}
function barba(F: Figura, L: Tentaculo[]) {
  F.con(S.piel, H.cabeza, () => L.forEach((T, k) => {
    const mo = k * 7.3, a0 = (k * 0.618) % 1, n = T.P.length - 1, sal = Math.max(1, T.raiz - 3), P = T.P.slice(sal), m = n - sal, t0 = sal / n, mt = (t: number) => t0 + t * (1 - t0), mv = (t: number) => avance(mt(t)); F.mece = [0, T.fase, T.amp];
    const ej = F.tubo(P, t => T.r(mt(t)) * lerp(0.87, 1, smooth(0, 3.2, t * m)) * (1 + (0.045 * Math.sin(t * T.L * 420 + mo) + (ruido(t * T.L * 60, mo, 2) - 0.5) * 0.1) * smooth(0, 0.15, t)), 10, (t, a, p) => { const lomo = 0.5 + 0.5 * Math.cos((a - a0) * 6.2832), m = ruido(t * T.L * 48, a * 4, mo); return mezcla(piel(aLaCara(p), tono(CARNE)), mezcla(mezcla(mezcla(tono('#d3a672'), tono(CARNE), lomo), tono('#7d4c30'), smooth(0.48, 0.85, m) * lomo * 0.85), tono('#9c4c2a'), smooth(0.5, 1, t) * 0.6), smooth(0.02, 0.22, t)); }, { mece: t => [mv(t), T.fase, T.amp] });
    if (T.vent) ventosas(F, ej, i => { const a = ej[Math.max(0, i - 2)].t, b = ej[Math.min(ej.length - 1, i + 2)].t, c = sub(b, a), l = Math.hypot(...c), dn = nz(add(nz(cr(ej[i].t, T.eje)), [0, 0, 0.25])); return l > 0.12 ? nz(c) : dn; }, 0.16, mv);
  }));
}
/** Lo que el mar le ha ido pegando: percebes, mejillones y una estrella en el hombro. */
function costras(F: Figura, R: (a: number, b: number) => number, r: () => number) {
  F.con(S.coral, H.cuerpo, () => {
    const G = ['#8f9484', '#a8a088', '#6f7a70', '#b9ad92']; for (let i = 0; i < 90; i++) { const u = r(), v = i < 40 ? R(0.05, 0.3) : R(0.3, 0.88), p = abrigo(u, v, 0.006), a = abrigo(u + 0.006, v, 0.006), b = abrigo(u, v + 0.01, 0.006), n = nz(cr(sub(a, p), sub(b, p))); percebe(F, p, n, R(0.007, 0.017), G[i % 4]); }
    const hombro = (a: number, b: number, c: V3): [V3, V3] => { const n: V3 = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; return [add(c, n, 0.1), n]; }; for (let i = 0; i < 44; i++) { const [p, n] = hombro(R(-2.6, 0.2), R(0.1, 1.5), [-0.262, 1.45, -0.012]); percebe(F, p, n, R(0.008, 0.021), G[(i * 3) % 4]); } for (let i = 0; i < 26; i++) { const t = r(), a = R(-2.8, 0.4), c: V3 = [lerp(-0.31, -0.47, t), lerp(1.42, 1.22, t), -0.005], n = nz([Math.sin(a), 0.35, Math.cos(a)]); percebe(F, add(c, n, 0.088), n, R(0.006, 0.014), G[i % 4]); }
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, y = R(0.1, 0.5), w = lerp(0.07, 0.098, smooth(0.1, 0.5, y)); percebe(F, [0.165 + Math.sin(a) * w, y, 0.03 + Math.cos(a) * w], [Math.sin(a), 0.1, Math.cos(a)], R(0.006, 0.014), G[i % 4]); }
    // mejillones
    for (let i = 0; i < 9; i++) { const [p, n] = hombro(-1.5 + (i % 3) * 0.34, 0.62 + Math.floor(i / 3) * 0.24, [-0.262, 1.45, -0.012]), t = nz(cr(n, [0.3, 0.2 + (i % 2), 1])); F.con(S.ojo, H.cuerpo, () => F.bola(add(p, n, 0.012), [0.011, 0.025, 0.014], 9, i % 2 ? '#16233f' : '#22365c', [cr(t, n), nz(add(n, t, 0.7)), t])); }
    // estrella de mar
    { const b = new Barro(), [c, n] = hombro(-0.42, 0.72, [-0.262, 1.45, -0.012]), x = nz(cr(n, [0, 1, 0])), y = cr(n, x); b.s = 0.012; b.alto = 0.003; b.c = '#b9582c'; b.rug = (X, Y, Z) => (ruido(X * 150, Y * 150, Z * 150) - 0.5) * 0.006; b.bola(add(c, n, 0.008), 0.014); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, v = add(add([0, 0, 0], x, Math.cos(a)), y, Math.sin(a)); b.palo(add(c, n, 0.008), add(add(c, v, 0.052), n, -0.008), 0.0125, 0.005); } F.barro(b, 0.0045); }
  });
}
