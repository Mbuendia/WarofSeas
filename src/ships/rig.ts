// Dónde cabe cada arma y hacia dónde puede tirar. Solo cuentas: lo usan el taller de cascos, el editor y las pruebas.
import { STEP, pieceOf, type Piece } from '../core/config';
import { MAXG } from '../render/mats';
import { wrapPi } from '../render/shared';
import { Hull, castles, dims, gunSlot, type Def, type G } from './build';

/** Estorbo de la cubierta: rectángulo centrado en x, z. Los altos además tapan el tiro. */
interface Block { x: number; z: number; rx: number; rz: number; tall: boolean }
interface Deck { d: Def; h: Hull; plats: { z0: number; z1: number; y: number }[]; blocks: Block[]; edge: number; gap: number; ports: number; memo: Map<number, Cut> }
/** Corte del barco a una altura de la eslora: lo más caro de calcular, así que se guarda cada 5 cm. */
interface Cut { y: number; dk: number; x: number; half: number }
export type Fit = '' | 'fuera' | 'estorbo' | 'junta' | 'tapada' | 'tapa' | 'bajo' | 'fijo';
export const WHY: Record<Fit, string> = { '': '', fuera: 'Se sale de la cubierta', estorbo: 'Ahí no cabe', junta: 'Demasiado cerca de otra pieza', tapada: 'Algo le tapa el tiro', tapa: 'Le taparía el tiro a otra pieza', bajo: 'Bajo cubierta solo cabe la pieza del arsenal', fijo: 'Este barco tiene sus puntos fijos' };

/** Cañones que van en torres: giran solos y no se colocan. El submarino no tiene cubierta donde poner más. */
export const barrels = (d: Def) => (d.haunt ? 99 : d.k < 10 ? 0 : d.k === 10 ? 8 : d.k === 11 ? 12 : d.k < 14 ? 4 : 99);
const cache = new Map<Def, Deck>();
export function deckOf(d: Def): Deck {
  let c = cache.get(d); if (c) return c;
  const h = new Hull(d), k = d.k, zs = h.p(0, 1)[2], zb = h.p(1, 1)[2], dk = (z: number) => h.deckY(h.tz(z)), blocks: Block[] = [], add = (x: number, z: number, rx: number, rz: number, tall = true) => blocks.push({ x, z, rx, rz, tall }), pair = (x: number, z: number, rx: number, rz: number, tall = true) => { add(x, z, rx, rz, tall); add(-x, z, rx, rz, tall); };
  const plats = castles(d, h).map(q => ({ z0: q.z0, z1: q.z1, y: Math.max(dk(q.z0), dk(q.z1), dk((q.z0 + q.z1) / 2)) + q.up }));
  if (k < 10) for (const m of d.masts) add(0, m.z, m.r + (k < 2 ? 0 : 0.35), m.r + (k < 2 ? 0 : 0.35));
  if (k >= 1 && k < 10) add(0, zs + (k >= 5 ? 3.3 : k === 1 ? 1.5 : 2.4), k === 1 ? 0.3 : 0.8, k === 1 ? 0.3 : 0.8, false); // timonel
  if (k >= 3 && k < 10) for (const z of [d.L * 0.13, -d.L * 0.12]) add(0, z, d.B * 0.13 + 0.15, 1.15, false); // escotillas
  if (k === 2 && d.L > 25) add(0, -9.6, 0.5, 0.5, false); // brasero del drakkar de ámbar
  if (k === 4) { add(0, zs + 4.1, 2.1, 3.3); add(0, (zs + 9 + zb - 7) / 2, 0.5, (zb - zs - 16) / 2, false); }
  if (k === 8) { for (const z of [6.2, 1.4]) add(0, z, 1.3, 1.5); pair(d.B / 2, 1, 2.4, 5.9); for (const z of [11, -5.5]) pair(2.2, z, 0.5, 0.6); }
  if (k === 9) { add(0, 10.5, 1.6, 2); add(0, -9.8, 1.9, 1.9); pair(5.6, -6.5, 0.3, 1.3, false); for (const [x, z] of [[3.1, 15], [3.1, 5.5], [2.8, -14]]) pair(x, z, 0.6, 0.7); }
  if (k === 12) { for (const z of [12.5, -15.5]) add(0, z, 3.3, 4.6); add(0, 3.2, 1.8, 2); add(0, -4.4, 1.3, 1.5); add(0, -7.5, 0.4, 0.4); pair(d.B * 0.36, -3.4, 0.9, 2.4); for (const z of [-0.6, -8.4]) pair(2.7, z, 0.5, 0.6); }
  else if (k === 13) { for (const z of [34.5, -36]) add(0, z, 3.2, 5.2); add(0, 24.5, 2.8, 4.8); add(0, 0, d.B * 0.37, 17); add(0, -22, 4.8, 1.4); add(0, -28, 3.6, 3.6, false); for (const z of [-5, 2.4]) pair(d.B * 0.37 + 0.9, z, 0.8, 2.9); }
  else if (k >= 10) { const big = k === 11, w = d.B * 0.28, z1 = big ? 16.4 : 14.6; add(0, 0, w + 1.9, z1); add(0, big ? 34 : 29, big ? 4.4 : 3.4, big ? 17.6 : 14.4); add(0, big ? -34 : -29, big ? 4.4 : 3.4, big ? 17.6 : 14.4); }
  c = { d, h, plats, blocks, edge: k === 2.5 ? 1.1 : ([0, 0.55, 0.75, 1.15, 1.6, 1.35, 1.5, 1.6, 1.65, 1.65][k] ?? 1.3), gap: d.L < 12 ? 1.1 : d.B > 12 ? 2.1 : d.B < 8 ? 1.4 : 1.7, ports: k === 7 ? 2 : k >= 5 && k < 12 ? 1 : 0, memo: new Map() };
  if (k === 3) c.edge = 1.15; cache.set(d, c); return c;
}
function cut(c: Deck, z: number): Cut { const k = Math.round(z * 20); let q = c.memo.get(k); if (!q) { const zz = k / 20, t = c.h.tz(zz), dk = c.h.deckY(t); let y = dk; for (const p of c.plats) if (zz >= p.z0 && zz <= p.z1) y = Math.max(y, p.y); c.memo.set(k, (q = { y, dk, x: c.h.xAt(t, c.h.sheer(t)), half: c.h.half(t) })); } return q; }
/** Altura de la cubierta más alta en ese punto. */
export const surface = (c: Deck, z: number) => cut(c, z).y;
/** Lo más a la borda que puede ir una pieza. */
export const rail = (c: Deck, z: number) => cut(c, z).x - c.edge;
/** Tramo de popa a proa con portas en esa cubierta. */
function portSpan(k: number): [number, number] { return k === 5 ? [-7, 8] : k === 6 ? [-14.5, 14.5] : k === 7 ? [-19, 21] : k === 8 ? [-28, 28] : k === 9 ? [-29, 29] : k === 10 ? [-25, 25] : [-28, 28]; }
const mountAt = (d: Def, p: Piece) => d.mounts?.find(m => Math.hypot(m.p[0] - p.x, m.p[2] - p.z) < 0.3);

export function seat(d: Def, h: Hull, p: Piece): G {
  const c = deckOf(d), k = d.k, m = mountAt(d, p), yaw = m ? ((m.yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) : p.a * STEP, sn = Math.sin(yaw), cs = Math.cos(yaw);
  if (m) return { base: m.p, muzzle: [m.p[0] + sn * 1.3, m.p[1] + 0.95, m.p[2] + cs * 1.3], deck: 0, yaw };
  if (p.d > 0) { const s = p.x < 0 ? -1 : 1, t = h.tz(p.z), y = h.deckY(t) - (k >= 10 ? 1.75 : k >= 8 || k === 5 ? 1.5 : 1.55) - (p.d - 1) * 2.15 - (k === 7 ? 0.5 : 0), x = h.xAt(t, y); return { base: [x * s, y, p.z], muzzle: [(x + (k >= 8 ? 1.8 : 1.3)) * s, y, p.z], deck: p.d, yaw: s > 0 ? Math.PI / 2 : Math.PI * 1.5 }; }
  const y = surface(c, p.z) + (k === 4 ? 0.36 : 0.03), f = k >= 8 ? 1.6 : 1.3; return { base: [p.x, y, p.z], muzzle: [p.x + sn * f, y + (k >= 8 ? 1.1 : 0.95), p.z + cs * f], deck: 0, yaw };
}
/** Radianes que cubre una pieza a cada lado de su rumbo. */
export function arcOf(d: Def, p: Piece) { const a = pieceOf(p.k).arc, m = mountAt(d, p); return m ? Math.min(m.arc, Math.max(a, 0.6)) : p.d ? Math.min(1.12, a) : d.L < 12 ? Math.min(Math.PI, a * 1.39) : a; }

const direct = (p: Piece) => { const k = pieceOf(p.k); return !k.lob && k.arc < 3; };
/** ¿Tiene `o` delante la pieza `p`? */
function covers(c: Deck, p: Piece, o: Piece) { if (p.d || o.d || !direct(p)) return false; const s = Math.sin(p.a * STEP), n = Math.cos(p.a * STEP), x = o.x - p.x, z = o.z - p.z, f = x * s + z * n; return f > 0.3 && f < 16 && Math.abs(x * n - z * s) < 0.75 && surface(c, o.z) > surface(c, p.z) - 0.9; }
/** Por qué no puede ir ahí una pieza; vacío si cabe. */
export function check(cls: number, p: Piece, others: Piece[]): Fit {
  const d = dims(cls), c = deckOf(d); if (!Number.isFinite(p.x + p.z)) return 'fuera';
  if (d.mounts) return !mountAt(d, p) ? 'fijo' : others.some(o => mountAt(d, o) === mountAt(d, p)) ? 'junta' : '';
  if (p.d > 0) {
    if (p.d > c.ports) return 'fuera'; if (p.k !== 'serie') return 'bajo'; const [a, b] = portSpan(d.k); if (p.z < a || p.z > b) return 'fuera'; if (d.k === 8 && Math.abs(p.z - 1) < 6.4) return 'estorbo';
    return others.some(o => o.d === p.d && o.x * p.x > 0 && Math.abs(o.z - p.z) < 2.4) ? 'junta' : '';
  }
  if (Math.abs(p.z) > d.L / 2 || Math.abs(p.x) > rail(c, p.z) + 0.02) return 'fuera'; for (const q of [-0.8, 0.8]) if (cut(c, p.z + q).x < Math.abs(p.x) + Math.min(0.5, c.edge * 0.6)) return 'fuera';
  const y = surface(c, p.z); for (const q of [-0.7, 0.7]) if (Math.abs(surface(c, p.z + q) - y) > 0.5) return 'estorbo';
  if (c.blocks.some(b => Math.abs(b.x - p.x) < b.rx + 0.45 && Math.abs(b.z - p.z) < b.rz + 0.45 && !(!b.tall && y > cut(c, p.z).dk + 0.5 && d.k >= 5 && b.rx > 0.85))) return 'estorbo';
  if (others.some(o => !o.d && Math.hypot(o.x - p.x, o.z - p.z) < c.gap)) return 'junta';
  if (direct(p)) {
    const s = Math.sin(p.a * STEP), n = Math.cos(p.a * STEP); for (let f = 0.5; f < d.L; f += 0.5) { const x = p.x + s * f, z = p.z + n * f; if (Math.abs(z) > d.L / 2 || Math.abs(x) > cut(c, z).half) break; if (surface(c, z) > y + 0.8 || c.blocks.some(b => b.tall && Math.abs(b.x - x) < b.rx + 0.2 && Math.abs(b.z - z) < b.rz + 0.2)) return 'tapada'; }
    if (others.some(o => covers(c, p, o))) return 'tapada';
  }
  return others.some(o => covers(c, o, p)) ? 'tapa' : '';
}

/** Piezas que admite el barco, sin contar las de las torres. `guns` son las que lleva por banda. */
export function capacity(cls: number, guns: number) { const d = dims(cls); return d.k === 0 ? 0 : Math.max(0, Math.min(d.mounts?.length ?? MAXG - 2 - 2 * barrels(d), 2 * (guns - barrels(d)))); }
export const mirror = (p: Piece): Piece => ({ ...p, x: -p.x, a: (24 - p.a) % 24 });
export const same = (a: Piece, b: Piece) => a.k === b.k && a.d === b.d && a.a === b.a && Math.abs(a.x - b.x) < 0.02 && Math.abs(a.z - b.z) < 0.02;
const cm = (x: number) => Math.round(x * 100) / 100;
/** Sitio libre más cercano a lo largo de la borda. */
function slide(cls: number, z: number, s: number, d: number, L: Piece[], pair = false): Piece | null {
  const c = deckOf(dims(cls)); for (let q = 0; q < c.d.L; q += 0.25) for (const e of q ? [q, -q] : [0]) { const zz = cm(z + e); if (Math.abs(zz) > c.d.L / 2) continue; const p: Piece = { k: 'serie', x: d ? s : cm(s * rail(c, zz)), z: zz, a: s > 0 ? 6 : 18, d }; if (!check(cls, p, L) && (!pair || !check(cls, mirror(p), [...L, p]))) return p; } return null;
}
/** Añade piezas en su sitio de siempre hasta llenar el barco. */
export function fill(cls: number, guns: number, L: Piece[]): Piece[] {
  const d = dims(cls), n = capacity(cls, guns), c = deckOf(d), out = [...L], /* el monitor y el crucero no tienen huecos de siempre: solo torres */ first = d.k >= 12 ? 99 : barrels(d); if (d.mounts) { for (const m of d.mounts) { const p: Piece = { k: 'serie', x: m.p[0], z: m.p[2], a: 0, d: 0 }; if (out.length < n && !check(cls, p, out)) out.push(p); } return out; }
  const at = (i: number) => { const g = gunSlot(d, c.h, i, 1), lv = Math.min(g.deck, c.ports); return { z: g.base[2], decks: [lv, ...[...Array(c.ports + 1).keys()].filter(q => q !== lv)] }; }, put = (p: Piece) => { const q = mirror(p); if (out.length + 2 <= n && !check(cls, p, out) && !check(cls, q, [...out, p])) out.push(p, q); };
  // De dos en dos, enfrentadas, en su hueco de siempre.
  for (let i = first; out.length + 2 <= n && i < 40; i++) { const { z, decks } = at(i); let p: Piece | null = null; for (const q of decks) if ((p = slide(cls, z, 1, q, out, true))) break; if (!p) break; out.push(p, mirror(p)); }
  // Las de más: las portas que queden libres y luego la cubierta, de la borda hacia dentro y del centro a los extremos.
  for (let q = 1; q <= c.ports; q++) for (let z = 0; z < d.L / 2 && out.length + 2 <= n; z += 0.2) for (const e of z ? [z, -z] : [0]) put({ k: 'serie', x: 1, z: cm(e), a: 6, d: q });
  for (let i = 0; i < d.B && out.length + 2 <= n; i += 0.5) for (let z = 0; z < d.L / 2 && out.length + 2 <= n; z += 0.25) for (const e of z ? [z, -z] : [0]) { const x = rail(c, e) - i; if (x > 0.4) put({ k: 'serie', x: cm(x), z: cm(e), a: 6, d: 0 }); }
  // Y si ya no caben parejas, sueltas.
  for (let i = first, k = 0; out.length < n && i < 40; i++, k = out.length) { const { z, decks } = at(i); for (const s of [1, -1]) for (const q of decks) { const p = out.length < n ? slide(cls, z, s, q, out) : null; if (p) { out.push(p); break; } } if (k === out.length) break; }
  return out;
}
const std = new Map<string, Piece[]>();
/** La colocación de siempre: mitad a cada banda. */
export function broadside(cls: number, guns: number): Piece[] { const k = `${cls}|${guns}`; let L = std.get(k); if (!L) std.set(k, (L = fill(cls, guns, []))); return L; }
/** Persecución: cuantas quepan mirando a proa, hasta la mitad, y el resto a las bandas. */
export function chase(cls: number, guns: number): Piece[] {
  const d = dims(cls), c = deckOf(d), cap = capacity(cls, guns); let best = broadside(cls, guns); if (d.mounts || !cap) return best; best = [];
  for (let n = Math.ceil(cap / 4) * 2; n > 0; n -= 2) {
    const out: Piece[] = []; for (let z = Math.floor(d.L / 2); z > -d.L / 2 && out.length < n; z -= 0.5) for (let x = c.gap / 2 + 0.05; x < d.B / 2 && out.length < n; x += 0.25) { const p: Piece = { k: 'serie', x: cm(x), z, a: 0, d: 0 }, q = mirror(p); if (!check(cls, p, out) && !check(cls, q, [...out, p])) out.push(p, q); }
    n = Math.min(n, out.length); const L = fill(cls, guns, out); if (L.length > best.length) best = L; if (best.length >= cap) break;
  } return best;
}
/** Las piezas que de verdad lleva el barco: lo guardado, sin lo que ya no quepa. */
export function rigOf(cls: number, guns: number, weapon: number, saved?: Piece[]): Piece[] {
  if (!saved) return broadside(cls, guns); const n = capacity(cls, guns), out: Piece[] = []; for (const p of saved) if (out.length < n && pieceOf(p.k).from <= weapon && !check(cls, p, out)) out.push(p); return out;
}
/** Piezas del arsenal a las que equivale lo que dispara hacia un rumbo (0 = proa). De serie, a una banda, son justo las de esa banda. */
export function power(cls: number, guns: number, rig: Piece[], bear: number): number {
  const d = dims(cls); if (d.k === 0) return guns; const b = Math.min(barrels(d), guns); let n = 0; for (const r of [0, Math.PI]) if (Math.abs(wrapPi(bear - r)) <= 2.45) n += b / 2;
  for (const p of rig) { const k = pieceOf(p.k), y = seat(d, deckOf(d).h, p).yaw; if (Math.abs(wrapPi(bear - y)) <= arcOf(d, p) + 1e-6) n += (k.dmg * (1 + (k.burn ?? 0))) / k.reload; } return n;
}
/** Lo mejor que puede dar en un solo rumbo. */
export const peak = (cls: number, guns: number, rig: Piece[]) => { let m = 0; for (let i = 0; i < 24; i++) m = Math.max(m, power(cls, guns, rig, i * STEP)); return m; };
