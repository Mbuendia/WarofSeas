import * as THREE from 'three';
import { TORTUGA } from '../core/config';
import { lerp, rng, smooth } from '../render/shared';
import { shipUniforms } from '../render/mats';
import { barrel, build } from '../ships/build';
import { C, PB, TR, type Mat, type V3 } from '../ships/pieces';
import { levantaPueblo, type Pueblo } from './cayona';
import { cajon, farola, rollo } from './harbor';
import { flag, staticWreck } from './pirate';
import { fbm, heightMesh, plant, rockPile, scatter, staticMesh, terrainMaterial } from './terrain';

/** Placas del caparazón: centros en ejes de la isla. */
const SCUTES: [number, number][] = [[-76, -14], [-38, -14], [0, -14], [38, -14], [76, -14], [-56, 22], [-19, 26], [19, 26], [56, 22], [-56, -50], [-19, -54], [19, -54], [56, -50]];
/** Las tres alturas del pueblo, la meseta del fuerte y el molino: x, z, radio y alto de cada rellano. */
export const PLAZA = 3.3, TERRAZA = 9.5, ALTO = 18.5, FUERTE = { x: 0, z: -16, r: 25, y: 43 }, MOLINO = { x: -64, z: 4, r: 8, y: 30 };
/** Camino tallado del pueblo alto al fuerte. */
export const CAMINO: V3[] = [[44, ALTO, 32], [52, 21, 25], [57, 26, 14], [51, 32, 0], [37, 38.5, -9], [22, FUERTE.y, -13]];
/** Por dónde baja el agua: x y fondo del cauce según z. */
export const cauceX = (z: number) => 15 * smooth(60, 84, z);
const cauceY = (z: number) => lerp(lerp(lerp(30.6, 16.9, smooth(17, 20.5, z)), 7.9, smooth(38, 41, z)), 1.7, smooth(56, 58.6, z)) - 3.4 * smooth(66, 92, z);
/** Alto de la lámina de agua del arroyo. */
export const aguaY = (z: number) => lerp(lerp(lerp(31.4, 17.7, smooth(18, 21, z)), 8.7, smooth(39, 41.6, z)), 2.5, smooth(57, 59, z)) - 2.45 * smooth(66, 90, z);
/** Alto del suelo en ejes de la isla: la tortuga mira a +x y el pueblo está en su costado, hacia +z. */
export function tortugaH(x: number, z: number): number {
  const n = fbm(x * 0.03 + 61, z * 0.03 + 5) - 0.45, rr = Math.hypot(x / 122, (z - 4) / 98) * (1 + n * 0.22), ax = Math.abs(x); let y = 3.2 * smooth(1.1, 0.93, rr) - 15 * smooth(0.98, 1.26, rr);
  // caparazón: cúpula con placas y surcos, y encima el monte de verdad, con sus barrancas
  const q = Math.hypot(x / 106, (z + 14) / 72); if (q < 1) { const d = Math.sqrt(1 - q * q); let a = 1e9, b = 1e9; for (const [cx, cz] of SCUTES) { const e = Math.hypot(x - cx, z - cz); if (e < a) { b = a; a = e; } else if (e < b) b = e; } y = Math.max(y, 3 + 37 * d ** 1.55 + (smooth(24, 0, a) * 5 - smooth(6, 0, b - a) * 4.5) * smooth(0, 0.5, d) + n * 3 + ((fbm(x * 0.075 + 11, z * 0.075 + 40, 4) - 0.45) * 9 - Math.abs(fbm(x * 0.05 + 3, z * 0.05 + 70, 3) - 0.44) * -7) * smooth(0, 0.35, d)); }
  y += 5 * Math.exp(-((q - 1.03) ** 2) / 0.0022) * (z > 34 ? 0.25 : 1);
  // cabeza sobre su cuello, aletas y cola
  const nk = Math.max(0, Math.min(1, (x - 96) / 52)), dn = Math.hypot(x - lerp(96, 148, nk), (z + 6) * 1.1); y = Math.max(y, lerp(-15, 15 + 5 * nk + (fbm(x * 0.14, z * 0.1 + 9, 3) - 0.45) * 5, smooth(25, 10, dn))); { const u = (x - 158) / 31, w = (z + 6) / 23, d = u * u + w * w; if (d < 1.5) y = Math.max(y, lerp(-14, 7 + 21 * Math.sqrt(Math.max(0, 1 - d)) * (1 - 0.25 * smooth(0.2, 0.9, u)) + (fbm(x * 0.16 + 4, z * 0.16, 3) - 0.45) * 2.6, smooth(1.5, 0.95, d))); }
  for (const [cx, cz, px, pz] of [[92, 78, 0.8, 0.6], [-92, 74, -0.75, 0.66], [92, -88, 0.8, -0.6], [-92, -84, -0.75, -0.66]]) { const t = Math.max(-1, Math.min(1, ((x - cx) * px + (z - cz) * pz) / 34)), d = Math.hypot(x - cx - px * t * 34, z - cz - pz * t * 34) / (15 - 5 * t); y = Math.max(y, lerp(-15, 4.6 + n * 5, smooth(1.7, 0.7, d))); }
  { const t = Math.max(0, Math.min(1, (-x - 104) / 34)), d = Math.hypot(x + 104 + t * 34, z + 14) / (12 - 8 * t); y = Math.max(y, lerp(-15, 4, smooth(1.9, 0.7, d))); }
  // explanada del pueblo y sus dos terrazas, tajadas en la ladera
  y = lerp(y, PLAZA, smooth(0, 1, 1.25 - Math.hypot(x / 74, (z - 72) / 22)) * smooth(55.5, 58.5, z));
  if (ax < 62 && z > 22 && z < 60) { const k = smooth(62, 54, ax); if (z > 34) y = lerp(y, Math.min(y, lerp(ALTO, TERRAZA, smooth(38.6, 41.6, z))), k * smooth(34, 37, z)); y = lerp(y, ALTO, smooth(24, 27, z) * smooth(39.4, 38, z) * smooth(53, 47, ax)); y = lerp(y, TERRAZA, smooth(40.6, 42.6, z) * smooth(58.6, 57, z) * k); }
  // meseta del fuerte, rellano del molino y el camino que sube
  { const R = Math.hypot(x - FUERTE.x, z - FUERTE.z); if (R < 60 && z > -4) y = lerp(y, Math.min(y, FUERTE.y - 2.2 - (R - FUERTE.r) * 0.42), smooth(-4, 6, z) * smooth(60, 46, R)); y = lerp(y, FUERTE.y, smooth(FUERTE.r + 4, FUERTE.r + 0.5, R)); } y = lerp(y, MOLINO.y, smooth(MOLINO.r + 6, MOLINO.r, Math.hypot(x - MOLINO.x, z - MOLINO.z)));
  let senda = 0; if (x > 14 && x < 64 && z > -22 && z < 40) { let D = 1e9, h = 0; for (let i = 0; i < CAMINO.length - 1; i++) { const a = CAMINO[i], b = CAMINO[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))), e = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t); if (e < D) { D = e; h = lerp(a[1], b[1], t); } } senda = smooth(5.5, 2.4, D); y = lerp(y, h, senda); }
  // la pared de detrás del pueblo: aristas y repisas
  if (ax < 62 && z > 6 && z < 27) { const w = fbm(x * 0.13 + 7, y * 0.12 + 3, 4) - 0.45, r = Math.abs(fbm(x * 0.09 + 31, z * 0.05 + 8, 3) - 0.45); y -= (1 - senda) * smooth(62, 50, ax) * smooth(6, 12, z) * smooth(27, 24.5, z) * smooth(19, 23, y) * (w * 9 + (0.16 - Math.min(r, 0.16)) * 26); }
  // el barranco de la fuente y el canal del muelle
  if (z > 6 && z < 94) { const e = Math.abs(x - cauceX(z)); if (e < 8) y = lerp(y, Math.min(y, cauceY(z)), smooth(6.4, 3.2, e) * smooth(8, 12, z)); }
  return lerp(y, -9, smooth(30, 16, Math.abs(x - 6)) * smooth(88, 108, z));
}
export interface TortugaIsle { root: THREE.Group; /** Faroles y hogueras, para las luces prestadas. */ fires: V3[]; /** Fuegos de verdad, con su tamaño. */ llamas: [V3, number][]; smokes: V3[]; dock: THREE.Vector3; yaw: number; toWorld: (p: V3) => THREE.Vector3; toLocal: (p: THREE.Vector3) => THREE.Vector3; /** El pueblo, que se levanta por partes cuando te acercas. */ pueblo: Pueblo | null; /** Con pocos gráficos se planta solo una parte del bosque. */ poda: (cuanto: number) => void; levanta: () => Generator<void, Pueblo> }
/** Dónde te espera Jack Vencejo, en la punta del muelle, y adónde mira. */
export const JACK: V3 = [-1.4, 1.82, 134];
/** La isla desnuda: monte, cara, muelle y bosque. El pueblo se construye aparte. */
export function buildTortuga(): TortugaIsle {
  const root = new THREE.Group(), Y = tortugaH, land = new THREE.Mesh(heightMesh(470, 230, Y, 1.25), terrainMaterial(true, undefined, true)); land.receiveShadow = land.castShadow = true; root.add(land); const b = new PB(), fires: V3[] = [], smokes: V3[] = [], llamas: [V3, number][] = [], EYE: Mat = { c: '#ffb347', l: 7, e: 0.8 };
  // --- la cara: ojos hundidos con hoguera, párpado y pico
  for (const s of [-1, 1]) { const x = 171, z = -6 + s * 15.5; b.piece('ojo', 0, C.brea, () => b.ball([x, 20, z], [4.4, 3.6, 3.2], 14)); b.piece('ojo', 0, EYE, () => b.ball([x + 1, 20, z + s * 2.1], [2.1, 2, 1.5], 12)); b.piece('pupila', 0, C.brea, () => b.ball([x + 1.6, 20, z + s * 3.35], [0.42, 1.7, 0.5], 10)); b.piece('parpado', 0, { c: '#57583a', l: C.roca.l }, () => { b.tube([[x - 7, 20.2, z + s * 1.2], [x - 3.5, 23.4, z + s * 2.4], [x + 1, 24.4, z + s * 2.7], [x + 5, 22.6, z + s * 1.5], [x + 7, 20.4, z]], t => 2.3 - Math.abs(t - 0.5) * 2.4, 10); b.tube([[x - 6, 18.6, z + s * 1.6], [x - 1, 16.2, z + s * 3], [x + 5, 17.4, z + s * 1.4]], t => 1.5 - Math.abs(t - 0.5) * 1.2, 9); }); fires.push([x + 1, 20.5, z + s * 4]); llamas.push([[x + 1, 20.5, z + s * 4], 2.4]); }
  { const PICO: Mat = { c: '#6a6450', l: C.roca.l }; b.piece('pico', 0, PICO, () => { b.grid(26, 16, (u, v) => { const a = (u - 0.5) * 3.3, q = v * 1.62, g = 1 + 0.16 * Math.exp(-((a * 3) ** 2)) + (fbm(a * 2 + 9, v * 5, 3) - 0.45) * 0.16, cae = Math.exp(-((a * 1.7) ** 2)) * smooth(0.55, 1, v) * 3.6; return [172 + Math.cos(a) * Math.sin(q) * 17 * g, 21.5 - (1 - Math.cos(q)) * 8.6 - cae + Math.cos(q) * 3.2, -6 + Math.sin(a) * Math.sin(q) * 17.4 * g]; }, (u, v) => [u * 9, v * 6], p => [p[0] - 168, p[1] - 8, p[2] + 6]); b.grid(20, 8, (u, v) => { const a = (u - 0.5) * 3.2, q = v * 1.5, g = 1 + (fbm(a * 2 + 30, v * 4, 3) - 0.45) * 0.14; return [171 + Math.cos(a) * Math.cos(q) * 15.4 * g, 7.6 - Math.sin(q) * 10, -6 + Math.sin(a) * Math.cos(q) * 16.4 * g]; }, (u, v) => [u * 9, v * 4], p => [p[0] - 168, p[1] - 9, p[2] + 6]); b.use(C.brea); b.grid(16, 1, (u, v) => { const a = (u - 0.5) * 3, r = lerp(15.6, 13, v); return [171 + Math.cos(a) * r, 7.4 + v * 3, -6 + Math.sin(a) * r * 1.08]; }, (u, v) => [u * 6, v], p => [p[0] - 168, 0, p[2] + 6]); for (const s of [-1, 1]) b.ball([187.2, 18, -6 + s * 2.6], [1.1, 0.7, 0.8], 7); }); }
  // --- muelle con costillas de ballena y faroles
  for (let z = 82; z <= 140; z += 4.4) for (const x of [-4, 2]) b.piece('pilote', 0, C.robleOsc, () => b.tube([[x, -11, z], [x + (b.r() - 0.5) * 0.3, Math.round(z / 4.4) % 3 ? 1.6 : 3.1, z]], 0.25, 8)); for (let z = 74; z < 141; z += 0.46) if (b.r() > 0.03) b.piece('tablon', 0, b.r() < 0.35 ? C.robleOsc : C.roble, () => { const j = (b.r() - 0.5) * 0.4, y = z < 80 ? lerp(3.32, 1.75, (z - 74) / 6) : 1.75; b.beam([-4.4 + j, y + b.r() * 0.03, z], [2.4 + j, y + b.r() * 0.03, z + (b.r() - 0.5) * 0.08], 0.4, 0.09, [0, 1, 0]); });
  for (let i = 0; i < 6; i++) { const z = 84 + i * 6; b.piece('costilla', 0, C.hueso, () => { for (const s of [-1, 1]) b.tube(Array.from({ length: 9 }, (_, k) => { const t = k / 8, a = t * 1.5; return [-1 + s * (4.75 * Math.cos(a) ** 0.8 + 0.3 * Math.sin(t * 9 + i)* 0.3), -1 + 9.1 * Math.sin(a) ** 0.9, z + 0.4 * t] as V3; }), t => 0.36 - t * 0.2, 8); }); }
  b.piece('espinazo', 0, C.hueso, () => { for (let i = 0; i < 17; i++) b.ball([-1, 8.1, 84 + i * 1.9], [0.42, 0.34, 0.5], 8); b.tube([[-1, 8.1, 83], [-1, 8.1, 116]], 0.2, 7); });
  for (const [x, z] of [[-4, 96], [2, 110], [-4, 122], [2, 137]] as const) farola(b, fires, x, 1.8, z, 2.9); for (let i = 0; i < 8; i++) { const z = 90 + i * 5.2; if (i % 3 === 0) cajon(b, 1.5, 1.8, z, 0.85, i); else if (i % 3 === 1) barrel(b, 'barril', 0, [-3.6, 0, z], () => 1.8); else rollo(b, 1.5, 1.8, z); }
  for (const [x, z, n, s] of [[-120, 40, 8, 5], [120, 44, 8, 5], [-70, -92, 9, 6], [70, -96, 9, 6], [134, -30, 6, 4], [134, 18, 6, 4], [184, -28, 5, 3], [-108, -40, 7, 5], [20, -100, 8, 5], [112, 26, 6, 6]] as const) rockPile(b, x, -2.2, z, n, s);
  cofre(b, [JACK[0] - 1.7, JACK[1], JACK[2] - 0.5], 0.5); root.add(staticMesh(b, true));
  { const w = build({ cls: 6, faction: 'pirata', weapon: 0, guns: 0, age: 1, armor: 0, ram: 0, sails: 0, crewless: true }), u = shipUniforms(1); u.uWet.value = 3; u.uDmg.value = 0.8; for (let i = 0; i < 24; i++) { const t = 0.12 + (i * 0.618 % 1) * 0.76, s = i % 2 ? 1 : -1, p = w.hull.p(t, 0.3 + (i * 0.377 % 1) * 0.65); u.uHoles.value[i].set(p[0] * s, p[1], p[2], w.hull.d.B * (0.05 + (i * 0.23 % 1) * 0.13)); } u.uHoleN.value = 24; u.uMast.value.forEach((m, i) => { if (i !== 0) m.makeScale(0, 0, 0).setPosition(0, -500, 0); }); const m = staticWreck(w.geo, u); m.position.set(84, -1, 92); m.rotation.set(0.12, 2.2, 0.5); root.add(m); }
  root.add(flag(-4.2, 13, 82, 5, 3.6));
  // --- la selva: monte cerrado en el lomo, palmas y uva de playa abajo
  const libre = (x: number, z: number) => Math.hypot(x - FUERTE.x, (z - FUERTE.z) * (z > FUERTE.z ? 0.62 : 1)) > FUERTE.r + 2 && Math.hypot(x - MOLINO.x, z - MOLINO.z) > MOLINO.r + 1 && !(Math.abs(x) < 63 && z > 24.5) && !(Math.abs(x) < 76 && z > 54) && Math.abs(x - cauceX(z)) > (z > 0 ? 6 : 0) && !CAMINO.some((p, i) => i > 0 && Math.hypot(x - (p[0] + CAMINO[i - 1][0]) / 2, z - (p[2] + CAMINO[i - 1][2]) / 2) < 6.5 || Math.hypot(x - p[0], z - p[2]) < 5);
  const monte = scatter(Y, 200, 760, 31, [0, 2, 3, 2, 3, 0, 3], (x, z, y) => y > 3.4 && x < 140 && libre(x, z), true); for (const t of monte) if (t.k !== 3) t.s *= 1.05 + (t.y > 9 ? 0.35 : 0);
  // y lo que cuelga de la pared: matas en las repisas
  { const r = rng(17); for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 118, z = 8 + r() * 18, y = Y(x, z); if (y < ALTO + 1.5 || Math.abs(x) < 6.5 || Math.hypot(x - MOLINO.x, z - MOLINO.z) < 10 || CAMINO.some(p => Math.hypot(x - p[0], z - p[2]) < 5)) continue; monte.push({ x, y: y - 0.4, z, k: 3, s: 0.7 + r() * 1.3 }); } }
  const talla = root.children.length; plant(root, monte, true); const bosque = root.children.slice(talla) as THREE.InstancedMesh[];
  const yaw = Math.atan2(-TORTUGA.x, -TORTUGA.z); root.position.set(TORTUGA.x, 0, TORTUGA.z); root.rotation.y = yaw; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), toWorld = (p: V3) => new THREE.Vector3(...p).applyMatrix4(root.matrixWorld);
  const isla: TortugaIsle = { root, fires, llamas, smokes, dock: toWorld([14, 0, 146]), yaw, toWorld, toLocal: p => p.clone().applyMatrix4(inv), pueblo: null, poda: k => { for (const o of bosque) o.count = Math.ceil(o.instanceMatrix.count * k); }, levanta: function* () { const p = yield* levantaPueblo(isla); return (isla.pueblo = p); } };
  return isla;
}
/** Cofre abierto, por si quieres pagar. */
function cofre(b: PB, at: V3, yaw: number) {
  b.at(TR(at[0], at[1], at[2], yaw), () => { b.piece('cofre', 0, C.roble, () => { b.box([0, 0.27, 0], [0.95, 0.5, 0.6]); b.at(TR(0, 0.52, -0.3, 0, 1, -1.9), () => { b.box([0, 0.06, 0.3], [0.95, 0.12, 0.6]); b.box([0, 0.15, 0.3], [0.95, 0.08, 0.36]); }); b.use(C.hierro); for (const s of [-0.36, 0, 0.36]) b.box([s, 0.27, 0], [0.07, 0.53, 0.64]); b.use(C.oro); b.ball([0, 0.5, 0], [0.42, 0.13, 0.25], 12); for (let i = 0; i < 18; i++) b.ball([(b.r() - 0.5) * 0.75, 0.55 + b.r() * 0.07, (b.r() - 0.5) * 0.42], [0.045, 0.014, 0.045], 6); }); });
}
