// Barcos de receta: el monitor, el lanzamisiles y el submarino, y los adornos de los de madera.
import { FACTIONS } from '../core/config';
import { lerp } from '../render/shared';
import { bridge, type Hull } from './build';
import { C, PB, TR, add, sailor, type Mat, type V3 } from './pieces';
import { BLANCO, GRIS, LUZ, NEGRO, anchors, box, cowl, funnel, lifeboat, portholes, prism, rails, tripod, turret, windows, type Ctx } from './steel';

const sides = [1, -1] as const, TAU = 6.28318;
/** Cascos de acero con familia propia: 12 monitor, 13 lanzamisiles, 14 submarino. */
export function rare(c: Ctx) { if (c.k === 12) monitor(c); else if (c.k === 13) cruiser(c); else sub(c); }

function monitor(c: Ctx) {
  const { b, d, h, spec, dk } = c, F = FACTIONS[spec.faction], band: Mat = { c: F.accent, l: 1, r: 0.5, m: 0.2 }, y = dk(0);
  turret(c, 12.5, dk(12.5), 2, 1.12, 0, 0, 0.15, true); turret(c, -15.5, dk(-15.5), 2, 1.12, Math.PI, 2, 0.15, true);
  // coraza de costado, atornillada
  for (const s of sides) for (let i = 0; i < 16; i++) b.piece('coraza', 0.69 + i * 0.001, NEGRO, () => { const t0 = lerp(0.06, 0.94, i / 16), t1 = lerp(0.06, 0.94, (i + 0.94) / 16), P = (u: number, v: number): V3 => { const p = h.p(lerp(t0, t1, u), lerp(0.72, 0.99, v), 0.26); return [p[0] * s, p[1], p[2]]; }; b.grid(3, 2, P, (u, v) => [u, v * 0.6], () => [s, 0, 0]); b.grid(3, 1, (u, v) => { const p = h.p(lerp(t0, t1, u), 0.99, v * 0.26); return [p[0] * s, p[1], p[2]]; }, (u, v) => [u, v * 0.2], () => [0, 1, 0]); b.use(C.hierro); for (const q of [0.12, 0.88]) for (const v of [0.2, 0.8]) b.ball(P(q, v), [0.09, 0.09, 0.09], 5); });
  // caseta de mando con mirillas, chimenea corta y ventiladores
  b.at(TR(0, 0, 3.2), () => { b.piece('puente', 0.72, GRIS, () => prism(b, [[-1.5, -1.6], [1.5, -1.6], [1.8, 0.4], [0.9, 1.9], [-0.9, 1.9], [-1.8, 0.4]], y, y + 2.3, 0.94)); b.piece('puente', 0.724, band, () => b.beam([-1.75, y + 2.36, 0], [1.75, y + 2.36, 0], 3.4, 0.14, [0, 1, 0])); b.piece('puente', 0.726, LUZ, () => windows(b, -0.8, 0.8, y + 1.5, 1.86, 3, 'z', 1, 0.28)); });
  funnel(c, -4.4, y, 1.05, 6.4, NEGRO, band, 0.02, 0.74, 1.1); for (const s of sides) for (const z of [-0.6, -8.4]) cowl(b, [s * 2.7, dk(z), z], 0.8, z > -4 ? 1 : -1);
  for (const s of sides) lifeboat(b, [s * (d.B * 0.36), y + 1.9, -3.4], s, 4.4); rails(c, t => h.sheer(t) - 0.05, 0.05, 0.95, () => false); anchors(c);
  b.mast = 1; b.piece('palo0', 0.75, GRIS, () => { b.tube([[0, y, -7.4], [0, 11, -7.6]], t => 0.2 * (1.1 - t * 0.6), 8); b.tube([[-1.8, 8.6, -7.5], [1.8, 8.6, -7.5]], 0.07, 6); }); flag(c, 11, -7.6, 2.8); b.mast = 0;
  if (!spec.crewless) for (let i = 0; i < 5; i++) if (!c.taken?.((i % 2 ? 1 : -1) * 3.1, -20 + i * 9)) sailor(b, 'marinero', 0.98, [(i % 2 ? 1 : -1) * 3.1, dk(-20 + i * 9) + 0.03, -20 + i * 9], i * 1.4, 'pie', { tunic: '#23303f' });
}
function flag(c: Ctx, h: number, z: number, w: number) { const { b } = c; b.piece('bandera', 0.955, { c: FACTIONS[c.spec.faction].accent, l: 3 }, () => { b.rigv = [5, 0, h, z, 0.8]; b.grid(9, 3, (u, v) => [0, h - 0.1 - v * w * 0.42, z - 0.1 - u * w], (u, v) => [u * 2, v]); }); b.rigv = [0, 0, 0, 0, 0]; }

function cruiser(c: Ctx) {
  const { b, d, h, spec, dk } = c, F = FACTIONS[spec.faction], band: Mat = { c: F.accent, l: 1, r: 0.5, m: 0.2 }, HULL: Mat = { c: '#9aa3a8', l: 9, r: 0.55, m: 0.3 }, y = dk(0), BW = d.B * 0.74;
  turret(c, 34.5, dk(34.5), 2, 0.95, 0, 0, 0.4); turret(c, -36, dk(-36), 2, 0.95, Math.PI, 2, 0.4);
  // celdas verticales: tapas con reborde, dos en fila
  b.piece('celdas', 0.7, NEGRO, () => { b.box([0, dk(24.5) + 0.35, 24.5], [5.4, 0.9, 9.4]); }); for (const [i, p] of (d.own ?? []).entries()) b.piece('celda', 0.705 + i * 0.002, GRIS, () => { b.box([p[0], dk(24.5) + 0.86, p[2]], [1.9, 0.16, 1.6]); b.use(i % 2 ? band : BLANCO); b.box([p[0], dk(24.5) + 0.95, p[2] + 0.62], [1.7, 0.06, 0.2]); b.use(C.hierro); b.beam([p[0] - 0.9, dk(24.5) + 0.98, p[2] - 0.7], [p[0] + 0.9, dk(24.5) + 0.98, p[2] - 0.7], 0.12, 0.1); });
  // superestructura de caras inclinadas
  b.piece('superestructura', 0.71, HULL, () => { prism(b, box(BW, 34), y - 0.2, y + 3.2, 0.93); }); for (const s of sides) b.piece('superestructura', 0.712, LUZ, () => { for (let i = 0; i < 12; i++) { const z = lerp(-15, 13, i / 11), x = s * BW * 0.487; b.quad([x, y + 1.35, z], [x, y + 1.35, z + 0.9], [x - s * 0.06, y + 1.85, z + 0.9], [x - s * 0.06, y + 1.85, z]); } });
  b.at(TR(0, 0, 11), () => { const w = BW * 0.9; b.piece('puente', 0.72, HULL, () => { prism(b, [[-w / 2, -4.6], [w / 2, -4.6], [w / 2, 2.4], [w * 0.3, 5], [-w * 0.3, 5], [-w / 2, 2.4]], y + 3.2, y + 7.4, 0.86); prism(b, [[-w * 0.4, -3.6], [w * 0.4, -3.6], [w * 0.4, 1.8], [w * 0.24, 3.8], [-w * 0.24, 3.8], [-w * 0.4, 1.8]], y + 7.4, y + 10.2, 0.88); prism(b, box(4.2, 4.2), y + 10.2, y + 12.8, 0.8); });
    b.piece('puente', 0.726, LUZ, () => { windows(b, -w * 0.21, w * 0.21, y + 8.4, 3.62, 7, 'z', 1, 0.75); for (const s of sides) windows(b, -2.8, 1.4, y + 8.4, s * w * 0.378, 5, 'x', s, 0.75); });
    b.piece('puente', 0.728, band, () => b.beam([-w * 0.36, y + 10.24, 0.2], [w * 0.36, y + 10.24, 0.2], 6.6, 0.12, [0, 1, 0]));
    // paneles de radar: octógonos en las cuatro caras
    for (const s of sides) b.piece('radar', 0.79, { c: '#c9c6b4', l: 1, r: 0.5, m: 0.1 }, () => { b.at(TR(s * w * 0.468, y + 5.6, -1.4, 0, 1, 0, -Math.PI / 2 * s), () => b.lathe([0, 0, 0], [[1.35, -0.1], [1.35, 0.16], [0, 0.18]], 8)); b.at(TR(s * 1.95, y + 5.7, 4.36, 0, 1, Math.PI / 2 - 0.12), () => b.lathe([0, 0, 0], [[1.15, -0.1], [1.15, 0.14], [0, 0.16]], 8)); }); });
  tripod(c, 9, y + 12, d.masts[0].h, 0, false); tripod(c, -17, y + 3, d.masts[1].h, 1, false);
  funnel(c, -1.4, y + 3, 1.9, 7.6, HULL, band, 0.12, 0.74, 1.5); funnel(c, -9.4, y + 3, 1.7, 6.8, HULL, band, 0.12, 0.75, 1.5);
  // plato de radar y esferas de comunicaciones
  b.piece('radar', 0.795, C.hierro, () => { b.at(TR(0, y + 14.6, 13.4, 0.5, 1, Math.PI / 2 - 0.3), () => b.lathe([0, 0, 0], [[0.1, -0.6], [0.25, 0], [1.4, 0.35], [2.3, 0.9], [2.2, 0.95], [1.3, 0.45], [0, 0.15]], 20)); b.use(BLANCO); for (const s of sides) { b.ball([s * 3.4, y + 8.6, 5.4], [1.05, 1.15, 1.05], 14); b.ball([s * 3.1, y + 4.6, -14.6], [1.2, 1.3, 1.2], 14); } });
  // cubierta de popa con lanzadores inclinados
  for (const s of sides) b.piece('tubos', 0.8, HULL, () => { for (let i = 0; i < 4; i++) { const z = -21.4 - (i % 2) * 0.95, yy = dk(-22) + 1.1 + (i > 1 ? 0.95 : 0); b.tube([[s * 0.9, yy, z], [s * 4.6, yy + 1.5, z]], 0.42, 10); b.use(band); b.tube([[s * 4.55, yy + 1.48, z], [s * 4.75, yy + 1.56, z]], 0.46, 10); b.use(HULL); } b.beam([s * 1.6, dk(-22) + 0.4, -21.9], [s * 3.8, dk(-22) + 0.9, -21.9], 2.4, 0.5); });
  for (const s of sides) { lifeboat(b, [s * (BW / 2 + 0.9), y + 3.9, -5], s, 5.6); lifeboat(b, [s * (BW / 2 + 0.9), y + 3.9, 2.4], s, 5.6); }
  b.piece('helipuerto', 0.7, BLANCO, () => { b.tube(Array.from({ length: 25 }, (_, i) => [Math.sin((i / 24) * TAU) * 3.4, dk(-28) + 0.08, -28 + Math.cos((i / 24) * TAU) * 3.4] as V3), 0.12, 5, false); for (const x of [-0.9, 0.9]) b.beam([x, dk(-28) + 0.08, -29.6], [x, dk(-28) + 0.08, -26.4], 0.34, 0.05, [0, 1, 0]); b.beam([-0.9, dk(-28) + 0.08, -28], [0.9, dk(-28) + 0.08, -28], 0.34, 0.05, [0, 1, 0]); });
  rails(c, t => h.sheer(t) - 0.1, 0.02, 0.98, () => false); portholes(c, d.F * 0.5, 22, 0.16, 0.84); anchors(c);
  if (!spec.crewless) for (let i = 0; i < 6; i++) if (!c.taken?.((i % 2 ? 1 : -1) * d.B * 0.41, (i - 2.5) * 7)) sailor(b, 'marinero', 0.98, [(i % 2 ? 1 : -1) * d.B * 0.41, dk((i - 2.5) * 7) + 0.03, (i - 2.5) * 7], i * 1.3, 'pie', { tunic: '#2c3a4a' });
}

/** Submarino de otro tiempo: remaches, latón, ojos de cristal y una cresta de púas. */
function sub(c: Ctx) {
  const { b, d, h, spec, dk } = c, F = FACTIONS[spec.faction], band: Mat = { c: F.accent, l: 1, r: 0.45, m: 0.3 }, LAT: Mat = { c: '#b98a3e', l: 1, r: 0.38, m: 0.8 }, HULL: Mat = { c: '#3c474c', l: 9, r: 0.5, m: 0.5 }, y = dk(0);
  turret(c, 13.6, dk(13.6), 1, 0.62, 0, 0, -0.1, true);
  // lomo: cubierta estrecha sobre el casco redondo
  b.piece('lomo', 0.69, HULL, () => b.grid(40, 8, (u, v) => { const t = lerp(0.06, 0.94, u), a = (v - 0.5) * Math.PI, w = Math.min(1.9, h.half(t) * 0.5); return [Math.sin(a) * w, h.sheer(t) - 0.3 + Math.cos(a) * 0.55, h.p(t, 1)[2]]; }, (u, v) => [u * 20, v * 2], p => [p[0], 0.9, 0]));
  // cuadernas de latón y remaches
  for (let i = 0; i < 15; i++) for (const s of sides) b.piece('zuncho', 0.7 + i * 0.001, LAT, () => { const t = lerp(0.1, 0.9, i / 14), pts = Array.from({ length: 13 }, (_, k) => { const p = h.p(t, lerp(0.1, 1, k / 12), 0.12); return [p[0] * s, p[1], p[2]] as V3; }); b.tube(pts, 0.085, 6, false); for (let k = 2; k < 12; k += 2) b.ball(pts[k], [0.17, 0.17, 0.17], 6); });
  // torre: planta de gota, con ventanas redondas encendidas
  const plan = (s: number): [number, number][] => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, z = Math.cos(a); return [Math.sin(a) * 1.55 * s * (z < 0 ? 1 - 0.55 * -z : 1), z * (z > 0 ? 3.1 : 4.6) * s]; });
  b.at(TR(0, 0, 1.4), () => { b.piece('torre mando', 0.72, HULL, () => { prism(b, plan(1.12), y - 0.1, y + 2.7, 0.93); prism(b, plan(1.0), y + 2.7, y + 4.6, 0.95); }); b.piece('torre mando', 0.724, LAT, () => { for (const [q, s] of [[2.72, 1.08], [4.62, 0.97]] as const) b.tube([...plan(s), plan(s)[0]].map(p => [p[0], y + q, p[1]] as V3), 0.1, 6, false); b.use(band); b.beam([0, y + 0.4, 3.52], [0, y + 2.5, 3.3], 0.5, 0.1, [0, 0, 1]); });
    for (const s of sides) for (const z of [1.5, -0.6]) b.piece('ojo', 0.73, LAT, () => { b.at(TR(s * (z > 0 ? 1.46 : 1.6), y + 1.55, z, 0, 1, 0, -Math.PI / 2 * s), () => { b.lathe([0, 0, 0], [[0.5, -0.1], [0.72, 0], [0.72, 0.16], [0.5, 0.18]], 18); b.use({ c: '#ffcf7a', l: 7, e: 0.85 }); b.lathe([0, 0, 0], [[0.52, 0.06], [0.3, 0.16], [0, 0.2]], 18); b.use(LAT); b.beam([-0.5, 0.18, 0], [0.5, 0.18, 0], 0.07, 0.07); b.beam([0, 0.18, -0.5], [0, 0.18, 0.5], 0.07, 0.07); }); });
    b.piece('periscopio', 0.79, C.hierro, () => { b.tube([[0.35, y + 4.4, 0.6], [0.35, y + 9.4, 0.6]], 0.13, 8); b.tube([[0.35, y + 9.3, 0.5], [0.35, y + 9.45, 1.0]], 0.19, 8); b.tube([[-0.4, y + 4.4, -0.4], [-0.4, y + 8, -0.4]], 0.1, 7); b.use({ c: '#9fe6ff', l: 7, e: 0.6 }); b.ball([0.35, y + 9.46, 1.05], [0.13, 0.13, 0.05], 8); });
    b.piece('timones torre', 0.76, HULL, () => { for (const s of sides) b.beam([s * 1.3, y + 2.2, 1.2], [s * 4.1, y + 2.05, 0.7], 1.7, 0.2, [0, 1, 0]); }); });
  // cresta de púas de proa a torre y de torre a popa: corta redes y quillas
  for (let i = 0; i < 17; i++) { const z = i < 6 ? lerp(27, 18.4, i / 5) : lerp(-5.4, -26, (i - 6) / 10), t = h.tz(z), q = 1.5 - Math.abs(z) * 0.03; b.piece('pua', 0.77 + i * 0.001, LAT, () => { const p: V3 = [0, h.sheer(t) + 0.12, z]; b.tube([p, add(p, [0, q, -0.75])], v => 0.2 * (1 - v * 0.9), 6); }); }
  // faros de proa y bocas de los tubos
  for (const s of sides) b.piece('faro proa', 0.78, LAT, () => { const t = 0.9, p = h.p(t, 0.72, 0.2); b.at(TR(p[0] * s, p[1], p[2], s * 0.35, 1, Math.PI / 2), () => { b.lathe([0, -0.4, 0], [[0, 0], [0.5, 0.1], [0.62, 0.7], [0.5, 0.72]], 16); b.use({ c: '#ffe2a0', l: 7, e: 1 }); b.lathe([0, -0.4, 0], [[0.52, 0.64], [0, 0.7]], 16); }); });
  for (const p of d.own ?? []) b.piece('tubos', 0.79, LAT, () => b.at(TR(p[0], p[1], p[2] - 1.5, 0, 1, Math.PI / 2), () => { b.lathe([0, 0, 0], [[0.62, -0.6], [0.62, 1.1], [0.46, 1.12], [0.44, 0.2]], 16); b.use(NEGRO); b.lathe([0, 0, 0], [[0.46, 0.9], [0, 0.9]], 16); }));
  // planos de popa
  b.piece('timones popa', 0.76, HULL, () => { for (const s of sides) b.beam([s * 0.8, -1.3, c.zs + 4], [s * 4.4, -1.3, c.zs + 3], 2.2, 0.24, [0, 1, 0]); });
  if (!spec.crewless) for (const [x, z] of [[0.5, 9.4], [-0.5, -7.4]]) sailor(b, 'marinero', 0.98, [x, dk(z) + 0.28, z], z > 0 ? 0 : 2.6, 'pie', { tunic: '#23303f' });
}

/** Lo que distingue a los barcos de madera de receta. */
export function relic(c: Ctx, id: string, poop = 0) {
  const { b, d, h, dk, zs, zb } = c, ember: Mat = { c: '#ff6a1a', l: 7, e: 1 }, ghost: Mat = { c: '#5ff0b8', l: 7, e: 0.8 };
  const bowl = (p: V3, r: number, fire: Mat, ord: number, tag = 'brasero') => b.piece(tag, ord, C.hierro, () => { for (let k = 0; k < 3; k++) { const a = k * 2.094; b.beam([p[0] + Math.sin(a) * r * 0.9, p[1], p[2] + Math.cos(a) * r * 0.9], [p[0] + Math.sin(a) * r * 0.4, p[1] + r * 1.7, p[2] + Math.cos(a) * r * 0.4], 0.09, 0.09, [0, 0, 1]); } b.lathe([p[0], p[1] + r * 1.3, p[2]], [[r * 0.3, 0], [r * 0.85, r * 0.35], [r, r * 0.8], [r * 0.9, r * 0.8], [r * 0.6, r * 0.4]], 12); b.use(fire); b.ball([p[0], p[1] + r * 2.1, p[2]], [r * 0.8, r * 0.42, r * 0.8], 9); });
  if (id === 'galeaza') { for (const s of sides) { bowl([s * 2.6, dk(zb - 6), zb - 6], 0.8, ember, 0.935); bowl([s * 3.1, dk(-20), -20], 0.7, ember, 0.94); } bowl([0, dk(zb - 3) + 0.2, zb - 3.4], 1.05, ember, 0.93); // dragón de bronce que escupe fuego por la proa
    b.piece('mascaron', 0.93, C.bronce, () => { const p = h.p(1, 1); b.tube([[0, p[1] - 0.4, p[2] - 1], [0, p[1] + 0.7, p[2] + 0.4], [0, p[1] + 1.1, p[2] + 1.7], [0, p[1] + 0.9, p[2] + 2.7]], t => 0.44 - t * 0.12, 10); b.use(ember); b.ball([0, p[1] + 0.88, p[2] + 2.75], [0.26, 0.26, 0.3], 9); }); }
  if (id === 'drakkar') { const amber: Mat = { c: '#ffab2e', l: 7, e: 0.6 }; for (const s of sides) for (let i = 0; i < 11; i++) b.piece('ambar', 0.94 + i * 0.001, amber, () => { const t = lerp(0.16, 0.86, i / 10), p = h.p(t, 0.86, 0.1); b.ball([p[0] * s, p[1], p[2]], [0.13, 0.17, 0.17], 7); }); bowl([0, dk(-9.6), -9.6], 0.5, amber, 0.945); }
  if (id === 'jabeque') for (const s of sides) b.piece('ojo', 0.94, BLANCO, () => { const t = 0.93, p = h.p(t, 0.76, 0.1); b.at(TR(p[0] * s, p[1], p[2], s * 1.2, 1, Math.PI / 2), () => { b.lathe([0, 0, 0], [[0, 0.08], [0.38, 0.04], [0.42, -0.04]], 16); b.use(C.brea); b.lathe([0, 0.05, 0], [[0, 0.08], [0.17, 0.02]], 12); }); });
  if (id === 'holandes') { for (const s of sides) for (let i = 0; i < 6; i++) { const z = lerp(-22, 24, i / 5), t = h.tz(z), p = h.p(t, 1); b.piece('anima', 0.94 + i * 0.002, C.hierro, () => { b.beam([p[0] * s, p[1], z], [p[0] * s * 1.05, p[1] + 2.3, z], 0.1, 0.1, [0, 0, 1]); b.use(ghost); b.ball([p[0] * s * 1.05, p[1] + 2.5, z], [0.26, 0.34, 0.26], 8); }); }
    // algas y percebes colgando de las bandas
    for (const s of sides) for (let i = 0; i < 26; i++) b.piece('alga', 0.95 + i * 0.0005, { c: i % 3 ? '#3f5a3c' : '#56704a', l: 3 }, () => { const t = lerp(0.06, 0.94, b.r()), a = lerp(0.55, 0.95, b.r()), L = 0.06 + b.r() * 0.16, pts = [0, 1, 2, 3].map(k => { const p = h.p(t + k * 0.002, a - k * L * 0.33, 0.24 + k * 0.03); return [p[0] * s, p[1], p[2]] as V3; }); b.tube(pts, q => 0.11 * (1 - q * 0.8), 5); }); }
  if (id === 'bergantin') b.piece('mascaron', 0.93, C.oro, () => { const p = h.p(1, 1); b.tube([[0, p[1] - 1.5, p[2] - 0.3], [0, p[1] - 0.5, p[2] + 0.4], [0, p[1] + 0.3, p[2] + 0.75]], t => 0.34 - t * 0.12, 9); b.ball([0, p[1] + 0.62, p[2] + 0.85], [0.21, 0.26, 0.22], 10); b.use({ c: '#a8231f', l: 3 }); b.tube([[0, p[1] + 0.85, p[2] + 0.72], [0, p[1] + 0.3, p[2] + 0.3], [0, p[1] - 1.2, p[2] - 0.4]], t => 0.26 + t * 0.14, 8); });
  if (id === 'esmeralda') cursed(c, poop);
  void zs;
}

/** Antorchas de la Esmeralda Negra, en coordenadas del barco: a lo largo de la borda y en la toldilla. */
export function torches(h: Hull): V3[] { const L: V3[] = []; for (const z of [27, 14, 1, -12]) for (const s of sides) { const p = h.p(h.tz(z), 1); L.push([s * (p[0] + 0.55), p[1] + 1.9, z]); } return L; }
function cursed(c: Ctx, poop: number) {
  const { b, d, h, dk, zs, spec } = c, GEM: Mat = { c: '#3dffa2', l: 7, e: 0.95 }, BONE: Mat = { c: '#b9bfa6', l: C.hueso.l, r: 0.8 }, ROT: Mat = { c: '#2c3a30', l: 3 };
  // mascarón: una ahogada de velo largo que alza la esmeralda
  b.piece('mascaron', 0.93, BONE, () => { const p = h.p(1, 1), q = (x: number, y: number, z: number): V3 => [x, p[1] + y, p[2] + z];
    b.tube([q(0, -2.6, -0.9), q(0, -1.4, 0.05), q(0, -0.3, 0.75), q(0, 0.5, 1.15)], t => 0.62 - t * 0.28, 12); b.ball(q(0, 0.98, 1.36), [0.26, 0.34, 0.28], 12); for (const s of sides) { b.tube([q(s * 0.3, 0.38, 1.1), q(s * 0.62, 0.75, 1.6), q(s * 0.2, 1.5, 2.15)], t => 0.13 - t * 0.05, 8); b.use(GEM); b.ball(q(s * 0.1, 1.04, 1.6), [0.05, 0.035, 0.04], 6); b.use(BONE); }
    b.use(ROT); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.7; b.tube([q(Math.sin(a) * 0.24, 1.2, 1.2), q(Math.sin(a) * 0.5, 0.4, 0.75), q(Math.sin(a) * 0.72, -0.9 - (i % 3) * 0.35, -0.1)], t => 0.14 * (1 - t * 0.7), 6); }
    b.use(GEM); b.lathe(q(0, 1.5, 2.2), [[0, -0.05], [0.42, 0.42], [0.46, 0.6], [0.26, 0.86], [0, 0.88]], 6); });
  // percebes, algas y cadenas rotas por las bandas
  for (const s of sides) for (let i = 0; i < 44; i++) b.piece('alga', 0.95 + i * 0.0004, { c: ['#23352b', '#34493a', '#1c2a24'][i % 3], l: 3 }, () => { const t = lerp(0.05, 0.95, b.r()), a = lerp(0.6, 1, b.r()), L = 0.08 + b.r() * 0.2, pts = [0, 1, 2, 3].map(k => { const p = h.p(t + k * 0.003 * (i % 2 ? 1 : -1), a - k * L * 0.33, 0.24 + k * 0.04); return [p[0] * s, p[1], p[2]] as V3; }); b.tube(pts, q => 0.13 * (1 - q * 0.8), 5); });
  for (const s of sides) for (let i = 0; i < 30; i++) b.piece('percebe', 0.96, BONE, () => { const p = h.p(lerp(0.04, 0.96, b.r()), lerp(0.42, 0.68, b.r()), 0.1); for (let k = 0; k < 4; k++) b.ball([(p[0] + 0.05) * s, p[1] + (b.r() - 0.5) * 0.7, p[2] + (b.r() - 0.5) * 0.9], [0.1, 0.14, 0.14], 5); });
  // costillar: donde falta tabla se ve arder la luz de dentro
  for (const s of sides) for (const [z, v] of [[24, 0.7], [8.5, 0.62], [-4.5, 0.74], [-19, 0.66]] as const) b.piece('brecha', 0.94, GEM, () => { const t = h.tz(z), P = (u: number, w: number, o: number): V3 => { const p = h.p(t + (u - 0.5) * 0.045 + Math.sin(w * 9 + z) * 0.004, v + (w - 0.5) * 0.12, o); return [p[0] * s, p[1], p[2]]; }; b.grid(4, 3, (u, w) => P(u, w, 0.19), (u, w) => [u, w], () => [s, 0, 0]); b.use(C.brea); for (let k = 0; k < 5; k++) b.tube([P(k / 4 - 0.1, -0.35, 0.24), P(k / 4 + 0.05, 0.5, 0.27), P(k / 4, 1.35, 0.24)], 0.15, 5); });
  // bocas de los arpones: mandíbulas de bronce verde con la punta encendida
  (d.own ?? []).forEach((p, i) => { const s = Math.sign(p[0]); b.at(TR(p[0], p[1], p[2], (s * Math.PI) / 2), () => b.piece('arponera', 0.965 + i * 0.001, c.trim, () => { b.at(TR(0, 0, 0, 0, 1, Math.PI / 2), () => b.lathe([0, 0, 0], [[0.95, -1.6], [1.0, -0.5], [0.82, 0.35], [0.66, 0.4], [0.6, -0.8]], 14)); b.use(BONE); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; b.tube([[Math.sin(a) * 0.82, Math.cos(a) * 0.82, 0.2], [Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.75], [Math.sin(a) * 0.5, Math.cos(a) * 0.5, 1.15]], t => 0.13 * (1 - t * 0.9), 5); } b.use(C.hierro); b.tube([[0, 0, -0.9], [0, 0, 1.2]], 0.1, 6); b.use(GEM); b.tube([[0, 0, 1.0], [0, 0, 1.9]], t => 0.24 * (1 - t), 6); })); });
  // antorchas
  for (const [i, p] of torches(h).entries()) b.piece('antorcha', 0.97 + i * 0.001, C.hierro, () => { const s = Math.sign(p[0]); b.beam([p[0] - s * 0.7, p[1] - 1.7, p[2]], [p[0], p[1] - 0.45, p[2]], 0.12, 0.12, [0, 0, 1]); b.lathe([p[0], p[1] - 0.5, p[2]], [[0.08, 0], [0.24, 0.15], [0.32, 0.5], [0.26, 0.5], [0.1, 0.2]], 8); });
  // jirones colgando de las vergas y cadenas del ancla
  for (const m of d.masts) for (const [y, w] of m.sails) for (let i = 0; i < 5; i++) { b.mast = d.masts.indexOf(m) + 1; b.piece('jiron', 0.965, { c: '#1b1f20', l: 3 }, () => { const x = (b.r() - 0.5) * w, z = m.z + 0.7 + m.r, L = 1.5 + b.r() * 3; b.grid(1, 5, (u, v) => [x + (u - 0.5) * 0.5 * (1 - v * 0.7) + Math.sin(v * 5 + i) * 0.15, y - v * L, z + Math.sin(v * 4 + i * 2) * 0.3], (u, v) => [u, v * 2], () => [0, 0, 1]); }); b.mast = 0; }
  if (spec.faction === 'pirata') captain(b, bridge(spec.cls));
  void dk; void poop; void zs;
}
/** Davy Jonás: capitán ahogado, con barba de cabos y algas, cuernas de coral, un farol de rape y un ancla por mano. */
function captain(b: PB, at: V3) {
  const COAT: Mat = { c: '#26332e', l: C.lona.l }, SKIN: Mat = { c: '#7d9a86', l: C.piel.l, r: 0.5 }, CORAL: Mat = { c: '#a8584a', l: C.hueso.l, r: 0.8 }, WEED: Mat = { c: '#3f5a3a', l: C.cuerda.l }, EYE: Mat = { c: '#6dffc0', l: 7, e: 1 }, tag = 'capitan', o = 0.985;
  b.at(TR(at[0], at[1], at[2], 0, 1.55), () => {
    b.piece(tag, o, COAT, () => { for (const s of sides) { b.use(C.cuero); b.tube([[0.12 * s, 0.75, 0], [0.14 * s, 0.4, 0.03], [0.15 * s, 0.05, 0]], 0.095, 8); b.ball([0.15 * s, 0.06, 0.08], [0.08, 0.07, 0.17], 8); }
      b.use(COAT); b.lathe([0, 0, 0], [[0.42, 0.28], [0.33, 0.6], [0.24, 0.98], [0.27, 1.25], [0.31, 1.46], [0.22, 1.56], [0.1, 1.6]], 16, 1, 0.75); b.use(C.bronce); for (let i = 0; i < 5; i++) b.ball([0.07, 0.95 + i * 0.12, 0.2], [0.02, 0.02, 0.02], 5); b.use(C.cuero); b.lathe([0, 0.93, 0], [[0.255, 0], [0.265, 0.04], [0.255, 0.09]], 14, 1, 0.78);
      for (let i = 0; i < 12; i++) { const a = i * 2.4; b.use(i % 2 ? CORAL : C.hueso); b.ball([Math.sin(a) * 0.27, 1.42 + Math.cos(a * 3) * 0.08, Math.cos(a) * 0.2], [0.05, 0.05, 0.05], 5); } });
    b.piece(tag, o + 0.001, SKIN, () => { b.ball([0, 1.82, 0.02], [0.13, 0.18, 0.15], 14); b.tube([[0, 1.82, 0.13], [0, 1.77, 0.21]], t => 0.035 - t * 0.012, 6); b.use(EYE); for (const s of sides) b.ball([s * 0.055, 1.86, 0.145], [0.026, 0.018, 0.02], 7);
      // barba: cabos, algas y una cadena
      for (let i = 0; i < 17; i++) { const a = (i / 16 - 0.5) * 2.5, L = 0.42 + ((i * 7) % 5) * 0.08; b.use(i % 3 === 0 ? C.cuerda : i % 3 === 1 ? WEED : { c: '#2c4434', l: C.cuerda.l }); b.tube([[Math.sin(a) * 0.11, 1.75, 0.05 + Math.cos(a) * 0.1], [Math.sin(a) * 0.17, 1.62, 0.1 + Math.cos(a) * 0.14], [Math.sin(a) * 0.2 + Math.sin(i * 3) * 0.03, 1.75 - L, 0.12 + Math.cos(a) * 0.14 + Math.sin(i * 5) * 0.03]], t => 0.034 * (1 - t * 0.7), 6); }
      b.use(C.hierro); for (let i = 0; i < 7; i++) b.ball([-0.05 + i * 0.012, 1.62 - i * 0.055, 0.28], [0.022, 0.03, 0.015], 5); });
    // bicornio roto y cuernas de coral
    b.piece(tag, o + 0.002, { c: '#171a1a', l: C.lona.l }, () => { b.lathe([0, 1.93, 0], [[0.16, 0], [0.15, 0.12], [0.08, 0.2], [0, 0.21]], 12); b.grid(12, 1, (u, v) => { const a = u * TAU, r = v ? 0.36 : 0.13; return [Math.sin(a) * r * 1.15, 1.94 + (v ? 0.1 + Math.abs(Math.cos(a)) * 0.2 : 0), Math.cos(a) * r * 0.75]; }, (u, v) => [u * 3, v], () => [0, 1, 0]); b.grid(12, 1, (u, v) => { const a = u * TAU, r = v ? 0.36 : 0.13; return [Math.sin(a) * r * 1.15, 1.935 + (v ? 0.1 + Math.abs(Math.cos(a)) * 0.2 : 0), Math.cos(a) * r * 0.75]; }, (u, v) => [u * 3, v], () => [0, -1, 0]);
      b.use(CORAL); for (const s of sides) { b.tube([[s * 0.12, 2.0, -0.02], [s * 0.26, 2.2, -0.04], [s * 0.3, 2.48, 0.02]], t => 0.036 * (1 - t * 0.6), 6); for (const [x, y, q, w] of [[0.24, 2.17, 0.42, 2.3], [0.29, 2.34, 0.17, 2.52], [0.3, 2.42, 0.42, 2.55]]) b.tube([[s * x, y, -0.02], [s * q, w, 0.03]], t => 0.024 * (1 - t * 0.7), 5); } });
    // farol de rape
    b.piece(tag, o + 0.003, SKIN, () => { b.tube([[0.06, 1.98, 0.12], [0.16, 2.34, 0.34], [0.26, 2.28, 0.62], [0.27, 2.02, 0.68]], t => 0.02 - t * 0.009, 6); b.use(EYE); b.ball([0.27, 1.96, 0.685], [0.05, 0.065, 0.05], 8); });
    // brazo izquierdo con ancla, derecho señalando
    b.piece(tag, o + 0.004, COAT, () => { b.tube([[0.28, 1.45, 0], [0.42, 1.2, 0.1], [0.4, 1.15, 0.42]], t => 0.1 - t * 0.02, 8); b.use(C.hierro); b.tube([[0.4, 1.15, 0.4], [0.4, 1.1, 0.95]], 0.04, 7); b.tube([[0.18, 1.18, 0.78], [0.27, 1.12, 0.95], [0.4, 1.1, 1.0], [0.53, 1.12, 0.95], [0.62, 1.18, 0.78]], 0.038, 7); for (const s of sides) b.tube([[0.4 + s * 0.22, 1.18, 0.78], [0.4 + s * 0.3, 1.2, 0.86]], t => 0.07 * (1 - t), 5);
      b.use(COAT); b.tube([[-0.28, 1.45, 0], [-0.44, 1.4, 0.24], [-0.42, 1.55, 0.6]], t => 0.095 - t * 0.02, 8); b.use(SKIN); b.ball([-0.42, 1.57, 0.66], [0.05, 0.055, 0.06], 7); b.tube([[-0.42, 1.59, 0.68], [-0.41, 1.62, 0.86]], t => 0.022 - t * 0.008, 5); });
  });
}
