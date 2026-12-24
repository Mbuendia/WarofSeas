// El archipiélago: qué isla toca en cada celda del mar y qué forma tiene. Sin dibujado.
// Todo sale de la semilla de la partida, así que nada de esto se guarda. OJO: si cambia una fórmula de aquí, cambian las islas de las partidas ya empezadas y sus puertos pueden quedar en el agua.
import { MARKETS, MASTERS_ISLAND, PIRATE_ISLAND, TORTUGA, zoneAt } from './config';
import { azar, fbm, hsh, ridge, vnoise } from './ruido';

export type Clima = 'templado' | 'tropical' | 'arido' | 'volcanico' | 'nevado';
export type Forma = 'colinas' | 'sierra' | 'medialuna' | 'atolon' | 'volcan' | 'mesa' | 'farallones' | 'cayos';
export type Punto = [number, number];
/** Todo lo que hace falta para levantar una isla generada. `R` es lo más lejos que llega la tierra desde el centro. */
export interface Plan {
  forma: Forma; clima: Clima; R: number; H: number; /** Semilla de lo que se reparte por encima: árboles, casas, rocas. */ sd: number;
  /** Desfase del ruido, cuánto retuerce la costa, giro y alargamiento. */ ox: number; oz: number; wob: number; c: number; s: number; e: number;
  /** Islotes: centro, radio y altura, en partes de R y de H. */ blobs: [number, number, number, number][];
  casas: number; torre: 'faro' | 'torre' | 'ruina' | null;
}
/** Isla de una celda: sale de una fórmula, así que se puede preguntar por ella sin haberla dibujado. Las de siempre llevan `molde`; las generadas, `plan`. */
export interface Cell { a: number; b: number; x: number; z: number; r: number; molde?: { k: number; s: number; sy: number; yaw: number }; plan?: Plan }

export const CELL = 950;
/** Sitios donde no cabe otra isla: casa, la calavera, los maestros y la Tortuga. */
const AVOID = [{ x: 0, z: -60, r: 520 }, { x: PIRATE_ISLAND.x, z: PIRATE_ISLAND.z, r: 560 }, { x: MASTERS_ISLAND.x, z: MASTERS_ISLAND.z, r: 330 }, { x: TORTUGA.x, z: TORTUGA.z, r: 400 }];
const free = (x: number, z: number, r: number) => !AVOID.some(q => Math.hypot(x - q.x, z - q.z) < q.r + r);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- las islas de siempre ----------
/** Radio y altura de los ocho moldes de antes de que cada partida tuviera sus islas. */
export const MOLDES: [number, number][] = [[95, 46], [130, 74], [75, 58], [165, 105], [110, 34], [60, 50], [145, 62], [85, 88]];
/** Centro de la isla de siempre en una celda. */
export const cellSpot = (a: number, b: number) => ({ x: (a + (hsh(a, b) - 0.5) * 0.6) * CELL, z: (b + (hsh(b + 9, a) - 0.5) * 0.6) * CELL });
/** Isla que había en la celda (a, b) cuando el mar era igual para todos. Ahí siguen los mercados y los puertos fundados entonces. */
export function oldCell(a: number, b: number): Cell | null {
  if (hsh(a * 7 + 3, b * 13 + 5) > 0.62) return null; const { x, z } = cellSpot(a, b), k = Math.floor(hsh(a + 77, b) * MOLDES.length), s = 0.85 + hsh(a, b + 33) * 0.75, r = MOLDES[k][0] * s; if (!free(x, z, r)) return null;
  return { a, b, x, z, r: r * 1.02 + 14, molde: { k, s, sy: s * (0.85 + hsh(a, 91) * 0.4), yaw: hsh(a + 5, b + 1) * 6.283 } };
}
/** La isla más cercana a un punto, buscando con `cell`. */
export function closest(cell: (a: number, b: number) => Cell | null, x: number, z: number): Cell | null { let o: Cell | null = null, d = 1e9; const a = Math.round(x / CELL), b = Math.round(z / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = cell(a + i, b + j), q = c ? Math.hypot(c.x - x, c.z - z) - c.r : 1e9; if (q < d) { d = q; o = c; } } return o; }
export const cellKey = (a: number, b: number) => a + ',' + b;
/** Celdas que una partida antigua tiene que conservar para que sus puertos sigan en tierra. */
export const anchors = (ports: { x: number; z: number }[]): string[] => [...new Set(ports.flatMap(p => { const c = closest(oldCell, p.x, p.z); return c ? [cellKey(c.a, c.b)] : []; }))];
/** Semilla para una partida que no la tiene: siempre la misma para el mismo texto. */
export function seedOf(text: string): number { let h = 7; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return ((h ^ (h >>> 15)) & 0x7fffffff) || 1; }
export const newSeed = () => 1 + Math.floor(Math.random() * 0x7ffffffe);

// ---------- las de cada partida ----------
type Peso<T> = [T, number][];
const pick = <T>(L: Peso<T>, r: number): T => { let t = r * L.reduce((n, q) => n + q[1], 0); for (const [k, w] of L) if ((t -= w) < 0) return k; return L[L.length - 1][0]; };
const SUR: Peso<Clima> = [['templado', 5], ['arido', 3], ['tropical', 2]], CALIDO: Peso<Clima> = [['tropical', 5], ['templado', 2], ['arido', 3]], HIERRO: Peso<Clima> = [['templado', 4], ['arido', 3], ['volcanico', 3]];
/** Clima de las islas en cada mar, en el orden de ZONES. */
const CLIMAS: Peso<Clima>[] = [SUR, SUR, SUR, SUR, SUR, CALIDO, CALIDO, [['volcanico', 5], ['tropical', 3], ['arido', 2]], HIERRO, HIERRO, [['volcanico', 5], ['templado', 3], ['arido', 2]], [['volcanico', 6], ['templado', 4]], [['tropical', 8], ['templado', 2]], [['volcanico', 1]], [['nevado', 1]], [['volcanico', 5], ['templado', 5]], [['volcanico', 6], ['tropical', 4]], [['nevado', 3], ['volcanico', 3], ['tropical', 4]]];
const FORMAS: Record<Clima, Peso<Forma>> = {
  templado: [['colinas', 5], ['sierra', 4], ['medialuna', 3], ['mesa', 3], ['cayos', 2], ['farallones', 2]],
  tropical: [['atolon', 4], ['cayos', 4], ['medialuna', 3], ['volcan', 3], ['colinas', 3]],
  arido: [['mesa', 5], ['sierra', 3], ['farallones', 3], ['colinas', 2], ['medialuna', 2]],
  volcanico: [['volcan', 6], ['farallones', 3], ['medialuna', 3], ['sierra', 3]],
  nevado: [['sierra', 5], ['farallones', 3], ['colinas', 3], ['mesa', 2], ['medialuna', 2]],
};
/** Radio y altura de cada forma: mínimo y máximo. */
const TALLA: Record<Forma, [number, number, number, number]> = { colinas: [80, 175, 26, 62], sierra: [115, 205, 46, 100], medialuna: [115, 200, 24, 58], atolon: [110, 190, 5, 9], volcan: [105, 195, 85, 160], mesa: [80, 170, 30, 66], farallones: [70, 140, 24, 60], cayos: [115, 200, 16, 42] };

function plan(w: number, a: number, b: number, x: number, z: number, cap: number): Plan | null {
  const q = (i: number) => azar(w, a, b, i), clima = pick(CLIMAS[zoneAt(x, z)] ?? SUR, q(10)); let forma = pick(FORMAS[clima], q(11)); if (cap < 95 && forma !== 'mesa') forma = q(12) < 0.5 ? 'farallones' : 'colinas';
  const [r0, r1, h0, h1] = TALLA[forma], big = q(13), R = Math.min(cap, r0 + (r1 - r0) * big), H = (h0 + (h1 - h0) * (big * 0.6 + q(14) * 0.4)) * Math.min(1, 0.45 + (0.55 * R) / r0), g = q(15) * 6.283, blobs: Plan['blobs'] = [];
  if (R < 48) return null;
  if (forma === 'cayos' || forma === 'farallones') { const n = forma === 'cayos' ? 3 + Math.floor(q(16) * 4) : 5 + Math.floor(q(16) * 6); for (let i = 0; i < n; i++) { const r = forma === 'cayos' ? 0.17 + 0.25 * q(30 + i) : 0.1 + 0.15 * q(30 + i), d = i ? (0.86 - r) * Math.sqrt(0.12 + 0.88 * q(50 + i)) : 0.1, t = g + i * 2.4 + q(70 + i) * 1.1; blobs.push([Math.sin(t) * d, Math.cos(t) * d, r, 0.45 + 0.55 * q(90 + i)]); } }
  const vive = zoneAt(x, z) < 12 && (clima === 'templado' || clima === 'tropical' || clima === 'arido') && forma !== 'farallones' && R > 80, t = q(18);
  return { forma, clima, R, H, sd: 1 + Math.floor(q(17) * 1e6), ox: q(19) * 700 + 40, oz: q(20) * 700 + 40, wob: { colinas: 0.75, sierra: 0.55, medialuna: 0.45, atolon: 0.42, volcan: 0.5, mesa: 0.8, farallones: 0.2, cayos: 0.4 }[forma], c: Math.cos(g), s: Math.sin(g), e: 1 + q(21) * 0.75, blobs, casas: vive && q(22) < 0.5 ? 4 + Math.floor(q(23) * 6) : 0, torre: forma === 'atolon' ? null : t < 0.2 ? 'faro' : t < 0.36 ? 'torre' : t < 0.52 ? 'ruina' : null };
}
/** Altura del suelo de una isla generada, en metros desde su centro. */
export function planH(p: Plan, x: number, z: number): number {
  const nx = x / p.R, nz = z / p.R, d = Math.hypot(nx, nz); if (d > 1.17) return -14.6;
  const wx = nx + (fbm(nx * 2.3 + p.ox, nz * 2.3 + p.oz, 3) - 0.44) * p.wob, wz = nz + (fbm(nx * 2.3 + p.oz + 31, nz * 2.3 + p.ox + 17, 3) - 0.44) * p.wob, u = p.c * wx - p.s * wz, v = p.s * wx + p.c * wz;
  // m: 0 en la orilla, 1 en lo más hondo de la tierra y negativo en el mar
  let m = -1, h = 1; const ro = Math.hypot(u, v);
  switch (p.forma) {
    case 'colinas': case 'mesa': m = 1 - Math.hypot(u, v * p.e) / 0.82; break;
    case 'volcan': m = 1 - Math.hypot(u, v * (1 + (p.e - 1) * 0.35)) / 0.84; break;
    case 'sierra': { const k = v - (p.e - 1.35) * 1.1 * (u * u - 0.25); m = 1 - Math.hypot(Math.max(0, Math.abs(u) - 0.5), k) / 0.33; break; }
    case 'medialuna': { const w = 0.48 * (1 - smooth(1.35, 2.5, Math.abs(Math.atan2(v, u)))) - 0.12; m = (w - Math.abs(ro - 0.55)) / 0.32 - 0.1; break; }
    case 'atolon': { const t = Math.atan2(v, u); m = (0.1 + (vnoise(Math.cos(t) * 1.7 + p.oz, Math.sin(t) * 1.7 + p.ox) - 0.4) * 0.3 - 0.4 * smooth(0.55, 0.15, Math.abs(t)) - Math.abs(ro - 0.7)) / 0.14; break; } // siempre con un paso a la laguna
    default: for (const [cx, cz, r, k] of p.blobs) { const q = 1 - Math.hypot(wx - cx, wz - cz) / r; if (q > m) { m = q; h = k; } }
  }
  m = Math.min(m, (1.02 - d) / 0.12); const orilla = -0.6 + 3.5 * smooth(0, 0.17, m) - 14 * smooth(0, 0.26, -m); if (m <= 0) return orilla;
  let y = 0; const n = (k: number, o: number) => ridge(nx * k + p.oz, nz * k + p.ox, o);
  switch (p.forma) {
    case 'colinas': y = smooth(0.08, 0.95, m) * (0.25 + 0.95 * n(1.5, 4)); break;
    case 'sierra': y = smooth(0.02, 1.15, m) * (0.15 + 1.15 * n(2, 5)); break;
    case 'medialuna': y = smooth(0.04, 1.05, m) * (0.2 + 1.1 * n(1.9, 5)); break;
    case 'atolon': y = smooth(0.25, 1, m) * (0.2 + 0.8 * fbm(nx * 4 + p.ox, nz * 4, 3)); break;
    case 'mesa': y = (0.58 * smooth(0.16, 0.27, m) + 0.42 * smooth(0.47, 0.57, m + (fbm(nx * 2 + p.oz, nz * 2, 3) - 0.44) * 0.5)) * (0.85 + 0.3 * fbm(nx * 3 + p.ox, nz * 3 + p.oz, 4)); break;
    case 'volcan': { const k = m ** 1.45 * (0.78 + 0.42 * n(2.4, 4)), top = 0.6; y = k > top ? Math.max(0.3, top - (k - top) * 1.7) : k; break; } // el cráter
    case 'farallones': y = h * (0.6 * smooth(0.02, 0.3, m) + 0.4 * smooth(0.2, 0.75, m)) * (0.72 + 0.5 * n(5, 4)); break;
    case 'cayos': y = h * smooth(0.1, 0.95, m) * (0.25 + 0.95 * n(2.2, 4)); break;
  }
  // riscos: el relieve se quiebra más cuanto más alto
  if (p.forma !== 'atolon') y += (ridge(x * 0.034 + p.ox, z * 0.034 + p.oz, 4) - 0.5) * (p.forma === 'volcan' ? 0.16 : 0.34) * smooth(0, 0.35, y);
  return orilla + y * p.H + (fbm(x * 0.09, z * 0.09 + p.oz, 3) - 0.44) * 2.2 * smooth(0, 0.35, m);
}
/** El mar de una partida: con la misma semilla salen siempre las mismas islas. */
export class Mundo {
  private memo = new Map<string, Cell | null>(); private fixed: Set<string>;
  constructor(readonly seed: number, kept: string[] = []) { this.fixed = new Set([...MARKETS.map(m => cellKey(...m.cell)), ...kept]); }
  /** ¿Es una de las que no cambian? */
  stays(a: number, b: number) { return this.fixed.has(cellKey(a, b)); }
  private spot(a: number, b: number): Punto | null {
    const w = this.seed; if (azar(w, a, b, 1) > 0.42 + 0.44 * vnoise(a * 0.37 + azar(w, 0, 0, 2) * 500, b * 0.37 + azar(w, 0, 0, 3) * 500)) return null; // a ratos archipiélago, a ratos mar abierto
    return [(a + (azar(w, a, b, 4) - 0.5) * 0.62) * CELL, (b + (azar(w, a, b, 5) - 0.5) * 0.62) * CELL];
  }
  /** Isla que toca en la celda (a, b), o nada. */
  cell(a: number, b: number): Cell | null { const k = cellKey(a, b); let c = this.memo.get(k); if (c === undefined) this.memo.set(k, (c = this.stays(a, b) ? oldCell(a, b) : this.make(a, b))); return c; }
  private make(a: number, b: number): Cell | null {
    const s = this.spot(a, b); if (!s) return null; const [x, z] = s; let r = 230; // lo que dejan las vecinas, con paso para los barcos
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) { if (this.stays(a + i, b + j)) { const o = oldCell(a + i, b + j); if (o) r = Math.min(r, Math.hypot(o.x - x, o.z - z) - o.r - 60); } else { const o = this.spot(a + i, b + j); if (o) r = Math.min(r, Math.hypot(o[0] - x, o[1] - z) / 2 - 30); } }
    const p = plan(this.seed, a, b, x, z, (r - 14) / 1.04); return p && free(x, z, p.R + 25) ? { a, b, x, z, r: p.R * 1.04 + 14, plan: p } : null;
  }
}

// ---------- lo que se pone encima ----------
export interface Sitios { /** Cimas para la carta, de mayor a menor. */ cimas: Punto[]; torre: Punto | null; casas: { x: number; z: number; yaw: number }[]; rocas: Punto[] }
const sitios = new WeakMap<Plan, Sitios>();
/** Dónde van la torre, el pueblo y las rocas de la orilla. */
export function sitesOf(p: Plan): Sitios {
  const m = sitios.get(p); if (m) return m; const q = (i: number, j: number) => azar(p.sd, i, j, 0), H = (x: number, z: number) => planH(p, x, z), out: Sitios = { cimas: [], torre: null, casas: [], rocas: [] }, N = 18, alto: [number, number, number][] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = ((i / N) * 2 - 1) * p.R, z = ((j / N) * 2 - 1) * p.R, y = H(x, z); if (y > 3) alto.push([y, x, z]); }
  alto.sort((s, t) => t[0] - s[0]); for (const [y, x, z] of alto) if (out.cimas.length < 5 && y > alto[0][0] * 0.4 && out.cimas.every(c => Math.hypot(c[0] - x, c[1] - z) > p.R * 0.42)) out.cimas.push([x, z]);
  const llano = (x: number, z: number, lo: number, hi: number) => { const y = H(x, z); return y > lo && y < hi && Math.hypot(H(x + 4, z) - y, H(x, z + 4) - y) < 1.7; };
  if (p.torre && alto.length) { if (p.H < 70 && p.forma !== 'farallones') out.torre = out.cimas[0]; else for (const [, x, z] of alto) if (llano(x, z, 5, 60)) { out.torre = [x, z]; break; } }
  if (p.casas) for (let i = 0; i < 240 && out.casas.length < p.casas; i++) { const o = out.casas[0], x = o ? o.x + (q(i, 1) - 0.5) * 96 : (q(i, 1) * 2 - 1) * p.R, z = o ? o.z + (q(i, 2) - 0.5) * 96 : (q(i, 2) * 2 - 1) * p.R; if (!llano(x, z, 3.1, 13) || out.casas.some(c => Math.hypot(c.x - x, c.z - z) < 11) || (out.torre && Math.hypot(out.torre[0] - x, out.torre[1] - z) < 10)) continue; out.casas.push({ x, z, yaw: Math.atan2(x, z) + (q(i, 3) - 0.5) * 0.9 }); }
  if (out.casas.length < 3) out.casas = [];
  for (let i = 0; i < 90 && out.rocas.length < 5; i++) { const t = q(i, 4) * 6.283, r = p.R * (0.35 + 0.65 * q(i, 5)), x = Math.sin(t) * r, z = Math.cos(t) * r, y = H(x, z); if (y > -4 && y < 0.4 && out.rocas.every(c => Math.hypot(c[0] - x, c[1] - z) > 30)) out.rocas.push([x, z]); }
  sitios.set(p, out); return out;
}
/** Costa de una isla generada para la carta: una línea cerrada por cada trozo de tierra o laguna, en metros desde su centro. */
export function coastOf(p: Plan, n = 26): Punto[][] {
  const L = p.R * 1.08, st = (2 * L) / n, V: number[] = [], at = (i: number, j: number) => V[j * (n + 1) + i], lines: Punto[][] = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) V.push(i && j && i < n && j < n ? planH(p, i * st - L, j * st - L) - 0.6 : -9);
  // cuadrados marchantes: cada arista cruzada se une con la siguiente dejando la tierra a la izquierda
  const next = new Map<number, number>(), id = (i: number, j: number, v: number) => (j * (n + 1) + i) * 2 + v, pt = (e: number): Punto => { const v = e & 1, k = e >> 1, i = k % (n + 1), j = (k - i) / (n + 1), a = at(i, j), b = v ? at(i, j + 1) : at(i + 1, j), t = a / (a - b); return [(i + (v ? 0 : t)) * st - L, (j + (v ? t : 0)) * st - L]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = (at(i, j) > 0 ? 1 : 0) | (at(i + 1, j) > 0 ? 2 : 0) | (at(i + 1, j + 1) > 0 ? 4 : 0) | (at(i, j + 1) > 0 ? 8 : 0), T = id(i, j, 0), D = id(i + 1, j, 1), B = id(i, j + 1, 0), I = id(i, j, 1), go = (x: number, y: number) => next.set(x, y);
    switch (c) { case 1: go(T, I); break; case 2: go(D, T); break; case 3: go(D, I); break; case 4: go(B, D); break; case 5: go(T, I); go(B, D); break; case 6: go(B, T); break; case 7: go(B, I); break; case 8: go(I, B); break; case 9: go(T, B); break; case 10: go(D, T); go(I, B); break; case 11: go(D, B); break; case 12: go(I, D); break; case 13: go(T, D); break; case 14: go(I, T); break; }
  }
  while (next.size) { const e0 = next.keys().next().value!, P: Punto[] = []; let e: number | undefined = e0; while (e !== undefined && next.has(e)) { P.push(pt(e)); const f: number = next.get(e)!; next.delete(e); e = f; } if (P.length > 3) lines.push(P); }
  return lines;
}
