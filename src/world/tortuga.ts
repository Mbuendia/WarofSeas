import * as THREE from 'three';
import { TORTUGA } from '../core/config';
import { lerp, smooth } from '../render/shared';
import { shipUniforms } from '../render/mats';
import { barrel, build } from '../ships/build';
import { C, PB, TR, sailor, type Mat, type V3 } from '../ships/pieces';
import { cajon, farola, rollo } from './harbor';
import { flag, staticWreck } from './pirate';
import { fbm, heightMesh, house, plant, rockPile, scatter, staticMesh, terrainMaterial } from './terrain';

/** Placas del caparazón: centros en ejes de la isla. */
const SCUTES: [number, number][] = [[-76, -14], [-38, -14], [0, -14], [38, -14], [76, -14], [-56, 22], [-19, 26], [19, 26], [56, 22], [-56, -50], [-19, -54], [19, -54], [56, -50]];
/** Alto del suelo en ejes de la isla: la tortuga mira a +x y el pueblo está en su costado, hacia +z. */
export function tortugaH(x: number, z: number): number {
  const n = fbm(x * 0.03 + 61, z * 0.03 + 5) - 0.45, rr = Math.hypot(x / 122, (z - 4) / 98) * (1 + n * 0.22); let y = 3.2 * smooth(1.1, 0.93, rr) - 15 * smooth(0.98, 1.26, rr);
  // caparazón: cúpula con placas y surcos
  const q = Math.hypot(x / 106, (z + 14) / 72); if (q < 1) { const d = Math.sqrt(1 - q * q); let a = 1e9, b = 1e9; for (const [cx, cz] of SCUTES) { const e = Math.hypot(x - cx, z - cz); if (e < a) { b = a; a = e; } else if (e < b) b = e; } y = Math.max(y, 3 + 37 * d ** 1.55 + (smooth(24, 0, a) * 5 - smooth(6, 0, b - a) * 4.5) * smooth(0, 0.5, d) + n * 3); }
  y += 5 * Math.exp(-((q - 1.03) ** 2) / 0.0022) * (z > 34 ? 0.25 : 1);
  // cabeza sobre su cuello, aletas y cola
  const nk = Math.max(0, Math.min(1, (x - 96) / 52)), dn = Math.hypot(x - lerp(96, 148, nk), (z + 6) * 1.1); y = Math.max(y, lerp(-15, 15 + 5 * nk, smooth(25, 10, dn))); { const u = (x - 158) / 31, w = (z + 6) / 23, d = u * u + w * w; if (d < 1.5) y = Math.max(y, lerp(-14, 7 + 21 * Math.sqrt(Math.max(0, 1 - d)) * (1 - 0.25 * smooth(0.2, 0.9, u)), smooth(1.5, 0.95, d))); }
  for (const [cx, cz, ax, az] of [[92, 78, 0.8, 0.6], [-92, 74, -0.75, 0.66], [92, -88, 0.8, -0.6], [-92, -84, -0.75, -0.66]]) { const t = Math.max(-1, Math.min(1, ((x - cx) * ax + (z - cz) * az) / 34)), d = Math.hypot(x - cx - ax * t * 34, z - cz - az * t * 34) / (15 - 5 * t); y = Math.max(y, lerp(-15, 4.6 + n * 5, smooth(1.7, 0.7, d))); }
  { const t = Math.max(0, Math.min(1, (-x - 104) / 34)), d = Math.hypot(x + 104 + t * 34, z + 14) / (12 - 8 * t); y = Math.max(y, lerp(-15, 4, smooth(1.9, 0.7, d))); }
  // explanada del pueblo y canal del muelle
  y = lerp(y, 3.3, smooth(0, 1, 1.25 - Math.hypot(x / 74, (z - 72) / 22)) * smooth(46, 60, z)); return lerp(y, -9, smooth(30, 16, Math.abs(x - 6)) * smooth(88, 108, z));
}
export interface TortugaIsle { root: THREE.Group; fires: V3[]; smokes: V3[]; dock: THREE.Vector3; yaw: number; toWorld: (p: V3) => THREE.Vector3; toLocal: (p: THREE.Vector3) => THREE.Vector3 }
/** Dónde te espera Jack Vencejo, en la punta del muelle, y adónde mira. */
export const JACK: V3 = [-1.4, 1.82, 134];
export function buildTortuga(): TortugaIsle {
  const root = new THREE.Group(), Y = tortugaH, land = new THREE.Mesh(heightMesh(470, 190, Y, 1.1), terrainMaterial(true)); land.receiveShadow = land.castShadow = true; root.add(land); const b = new PB(), fires: V3[] = [], smokes: V3[] = [], EYE: Mat = { c: '#ffb347', l: 7, e: 0.8 };
  // --- la cara: ojos hundidos con hoguera, párpado y pico
  for (const s of [-1, 1]) { const x = 171, z = -6 + s * 15.5; b.piece('ojo', 0, C.brea, () => b.ball([x, 20, z], [4.4, 3.6, 3.2], 14)); b.piece('ojo', 0, EYE, () => b.ball([x + 1, 20, z + s * 2.1], [2.1, 2, 1.5], 12)); b.piece('parpado', 0, C.roca, () => b.tube([[x - 6, 20.5, z + s * 1.4], [x - 1, 24.4, z + s * 2.6], [x + 6, 21.6, z + s * 0.6]], t => 1.5 - Math.abs(t - 0.5), 8)); fires.push([x + 1, 20.5, z + s * 4]); }
  b.piece('pico', 0, C.roca, () => { b.tube([[176, 19, -6], [186, 16, -6], [191, 9, -6], [189, 4, -6]], t => 6 - t * 4.4, 10); for (const s of [-1, 1]) { b.use(C.brea); b.ball([187, 14.6, -6 + s * 2.4], [0.7, 0.6, 0.7], 7); } });
  // --- muelle con costillas de ballena y faroles
  for (let z = 82; z <= 140; z += 4.4) for (const x of [-4, 2]) b.piece('pilote', 0, C.robleOsc, () => b.tube([[x, -11, z], [x + (b.r() - 0.5) * 0.3, Math.round(z / 4.4) % 3 ? 1.6 : 3.1, z]], 0.25, 8)); for (let z = 78; z < 141; z += 0.46) if (b.r() > 0.03) b.piece('tablon', 0, b.r() < 0.35 ? C.robleOsc : C.roble, () => { const j = (b.r() - 0.5) * 0.4; b.beam([-4.4 + j, 1.75 + b.r() * 0.03, z], [2.4 + j, 1.75 + b.r() * 0.03, z + (b.r() - 0.5) * 0.08], 0.4, 0.09, [0, 1, 0]); });
  for (let i = 0; i < 6; i++) { const z = 84 + i * 6; b.piece('costilla', 0, C.hueso, () => { for (const s of [-1, 1]) b.tube([[-1 + s * 3.7, -1, z], [-1 + s * 4.7, 3.4, z], [-1 + s * 3.4, 6.6, z + 0.3], [-1 + s * 0.4, 8, z + 0.4]], t => 0.34 - t * 0.2, 8); }); }
  b.piece('espinazo', 0, C.hueso, () => { for (let i = 0; i < 17; i++) b.ball([-1, 8.1, 84 + i * 1.9], [0.42, 0.34, 0.5], 8); b.tube([[-1, 8.1, 83], [-1, 8.1, 116]], 0.2, 7); });
  for (const [x, z] of [[-4, 96], [2, 110], [-4, 122], [2, 137]] as const) farola(b, fires, x, 1.8, z, 2.9); for (let i = 0; i < 8; i++) { const z = 90 + i * 5.2; if (i % 3 === 0) cajon(b, 1.5, 1.8, z, 0.85, i); else if (i % 3 === 1) barrel(b, 'barril', 0, [-3.6, 0, z], () => 1.8); else rollo(b, 1.5, 1.8, z); }
  // --- taberna: medio galeón puesto del revés sobre paredes de tablas
  { const x = -34, z = 70, y = 3.2; b.at(TR(x, y, z, 0.12), () => {
    b.piece('taberna', 0, C.robleOsc, () => { for (const s of [-1, 1]) { for (let i = 0; i < 30; i++) b.beam([lerp(-13, 13, i / 29), -1.5, s * 4.6], [lerp(-13, 13, i / 29), 4.4, s * 4.6], 0.95, 0.22, [0, 0, 1]); for (let i = 0; i < 11; i++) b.beam([s * 13, -1.5, lerp(-4.6, 4.6, i / 10)], [s * 13, 4.4, lerp(-4.6, 4.6, i / 10)], 0.95, 0.22, [1, 0, 0]); } });
    b.piece('casco', 0, C.brea, () => { const P = (u: number, v: number): V3 => { const t = u * 2 - 1, w = 6.6 * (1 - Math.abs(t) ** 3.2) + 0.15, a = (v * 2 - 1) * 1.45; return [t * 17.5, 4 + 6.4 * Math.cos(a) ** 0.7 * (1 - 0.16 * t * t) + (Math.abs(t) > 0.8 ? (Math.abs(t) - 0.8) * 3 : 0), Math.sin(a) * w]; }; b.grid(30, 16, P, (u, v) => [u * 12, v * 5], p => [0, p[1] - 3, p[2]]); });
    b.piece('quilla', 0, C.roble, () => { b.tube([[-17, 10.2, 0], [-9, 10.8, 0], [9, 10.8, 0], [17, 10.2, 0], [19.4, 7, 0]], 0.42, 8); for (let i = 0; i < 9; i++) { const q = -14 + i * 3.5, t = q / 17.5, w = 6.6 * (1 - Math.abs(t) ** 3.2) + 0.35; b.tube([1.4, 1, 0.5, 0, -0.5, -1, -1.4].map(a => [q, 4.1 + 6.55 * Math.cos(a) ** 0.7 * (1 - 0.16 * t * t), Math.sin(a) * w] as V3), 0.17, 6); } });
    b.piece('luz', 0, { c: '#ffb35a', l: 7, e: 0.55 }, () => { for (const q of [-10, -6, 6, 10]) { b.box([q, 2.3, 4.74], [1.7, 1.5, 0.08]); } b.box([0, 1.7, 4.74], [2.1, 3.2, 0.08]); for (const q of [-8, 0, 8]) b.box([q, 7.2, 5.55], [1.1, 0.8, 0.5]); });
    b.piece('marco', 0, C.roble, () => { for (const q of [-10, -6, 6, 10]) { b.beam([q - 1, 2.3, 4.82], [q + 1, 2.3, 4.82], 0.1, 0.1); b.beam([q, 1.4, 4.82], [q, 3.2, 4.82], 0.1, 0.1, [0, 0, 1]); } for (const s of [-1, 1]) b.beam([s * 1.25, 0, 4.85], [s * 1.25, 3.5, 4.85], 0.3, 0.25, [0, 0, 1]); b.beam([-1.6, 3.5, 4.85], [1.6, 3.5, 4.85], 0.3, 0.3); b.beam([4, 4.2, 4.6], [4, 4.2, 7.4], 0.18, 0.18); b.box([4, 3.1, 6.6], [0.12, 1.5, 1.7]); b.use(C.oro); b.ball([4.09, 3.15, 6.6], [0.05, 0.42, 0.52], 10); b.ball([4.09, 3.3, 7.25], [0.05, 0.16, 0.18], 8); });
  }); for (const [q, w] of [[-12, 8], [-4, 9], [8, 8]] as const) { b.piece('mesa', 0, C.roble, () => { b.box([x + q, y + 0.85, z + w], [2, 0.1, 1]); for (const k of [-0.8, 0.8]) b.box([x + q + k, y + 0.4, z + w], [0.12, 0.85, 0.6]); }); barrel(b, 'barril', 0, [x + q + 2, 0, z + w], () => y); } fires.push([x - 3, y + 3.4, z + 7], [x + 8, y + 3.4, z + 7]); smokes.push([x - 9, y + 11, z]); }
  // --- chabolas en tierra y sobre pilotes
  for (const [x, z, r, w, d, h] of [[26, 66, -0.2, 6, 7, 3.6], [44, 72, -0.5, 6, 7, 5], [-62, 66, 0.4, 6, 7, 3.6], [60, 62, -0.7, 5.5, 6.5, 3.6]] as const) { const s = house(b, x, Y(x, z) - 0.1, z, r, w, d, h, { roof: x > 40 ? C.paja : { c: '#4a3b30', l: C.teja.l }, wall: { c: '#8a6b4a', l: undefined } }); if (s) smokes.push(s); }
  for (const [x, z, r] of [[-26, 100, 0.3], [40, 96, -0.4]] as const) { for (const dx of [-3.6, 3.6]) for (const dz of [-4, 4]) b.piece('pilote', 0, C.robleOsc, () => b.tube([[x + dx, -11, z + dz], [x + dx, 3, z + dz]], 0.24, 7)); b.piece('suelo', 0, C.robleOsc, () => b.box([x, 2.8, z], [9, 0.3, 10])); house(b, x, 2.9, z, r, 5.6, 6.4, 3.4, { roof: C.paja, wall: { c: '#7a5a3c', l: undefined }, chimney: false }); for (let i = 0; i < 26; i++) { const t = i / 25; b.piece('pasarela', 0, C.roble, () => b.beam([lerp(x, x < 0 ? x + 8 : x - 8, t) - 1, lerp(2.9, 3.4, t), lerp(z - 4, 80, t)], [lerp(x, x < 0 ? x + 8 : x - 8, t) + 1, lerp(2.9, 3.4, t), lerp(z - 4, 80, t)], 0.4, 0.09, [0, 1, 0])); } }
  // --- hogueras, cañones viejos, vecinos y basura de naufragio
  for (const [x, z] of [[8, 74], [-8, 66], [52, 82]] as const) { const y = Y(x, z); b.piece('hoguera', 0, C.robleOsc, () => { for (let i = 0; i < 6; i++) { const a = i * 1.05; b.beam([x + Math.sin(a) * 1.1, y, z + Math.cos(a) * 1.1], [x, y + 1.3, z], 0.16, 0.16, [0, 1, 0]); } b.use({ c: '#ff6a1a', l: 7, e: 1 }); b.ball([x, y + 0.4, z], [0.6, 0.4, 0.6], 8); }); fires.push([x, y + 0.9, z]); }
  for (const [x, z, r, p] of [[6, 77, 3, 'pie'], [10, 76.5, 4, 'brazos'], [-10, 68, 1.2, 'pie'], [-44, 79, 0.4, 'brazos'], [-37, 80, -0.6, 'pie'], [-27, 78.5, 0.2, 'pie'], [30, 73, 0.5, 'pie'], [-2.6, 104, 0.3, 'pie'], [0.6, 91, 2, 'pie'], [50, 84, 3, 'brazos']] as const) sailor(b, 'pirata', 0, [x, z > 88 ? 1.82 : Y(x, z), z], r, p, { tunic: ['#5a1f1b', '#2b2529', '#3a3326', '#6b5a33'][Math.abs(Math.round(x)) % 4] });
  for (const [x, z, n, s] of [[-120, 40, 8, 5], [120, 44, 8, 5], [-70, -92, 9, 6], [70, -96, 9, 6], [134, -30, 6, 4], [134, 18, 6, 4], [184, -28, 5, 3]] as const) rockPile(b, x, -2.2, z, n, s);
  cofre(b, [JACK[0] - 1.7, JACK[1], JACK[2] - 0.5], 0.5); root.add(staticMesh(b, true));
  { const w = build({ cls: 6, faction: 'pirata', weapon: 0, guns: 0, age: 1, armor: 0, ram: 0, sails: 0, crewless: true }), u = shipUniforms(1); u.uWet.value = 3; u.uDmg.value = 0.8; for (let i = 0; i < 24; i++) { const t = 0.12 + (i * 0.618 % 1) * 0.76, s = i % 2 ? 1 : -1, p = w.hull.p(t, 0.3 + (i * 0.377 % 1) * 0.65); u.uHoles.value[i].set(p[0] * s, p[1], p[2], w.hull.d.B * (0.05 + (i * 0.23 % 1) * 0.13)); } u.uHoleN.value = 24; u.uMast.value.forEach((m, i) => { if (i !== 0) m.makeScale(0, 0, 0).setPosition(0, -500, 0); }); const m = staticWreck(w.geo, u); m.position.set(84, -1, 92); m.rotation.set(0.12, 2.2, 0.5); root.add(m); }
  { const y = Y(0, -14); root.add(flag(0, y + 27, -14, 19, 13)); } root.add(flag(-4.2, 13, 82, 5, 3.6));
  plant(root, scatter(Y, 190, 210, 31, [2, 2, 3, 3, 0], (x, z, y) => y > 3.2 && Math.hypot(x, z + 14) > 12 && !(Math.abs(x) < 76 && z > 54) && x < 128), true);
  const yaw = Math.atan2(-TORTUGA.x, -TORTUGA.z); root.position.set(TORTUGA.x, 0, TORTUGA.z); root.rotation.y = yaw; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), toWorld = (p: V3) => new THREE.Vector3(...p).applyMatrix4(root.matrixWorld);
  return { root, fires, smokes, dock: toWorld([14, 0, 146]), yaw, toWorld, toLocal: p => p.clone().applyMatrix4(inv) };
}
/** Cofre abierto, por si quieres pagar. */
function cofre(b: PB, at: V3, yaw: number) {
  b.at(TR(at[0], at[1], at[2], yaw), () => { b.piece('cofre', 0, C.roble, () => { b.box([0, 0.27, 0], [0.95, 0.5, 0.6]); b.at(TR(0, 0.52, -0.3, 0, 1, -1.9), () => { b.box([0, 0.06, 0.3], [0.95, 0.12, 0.6]); b.box([0, 0.15, 0.3], [0.95, 0.08, 0.36]); }); b.use(C.hierro); for (const s of [-0.36, 0, 0.36]) b.box([s, 0.27, 0], [0.07, 0.53, 0.64]); b.use(C.oro); b.ball([0, 0.5, 0], [0.42, 0.13, 0.25], 12); for (let i = 0; i < 18; i++) b.ball([(b.r() - 0.5) * 0.75, 0.55 + b.r() * 0.07, (b.r() - 0.5) * 0.42], [0.045, 0.014, 0.045], 6); }); });
}
