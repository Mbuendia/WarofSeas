import * as THREE from 'three';
import { PIRATE_ISLAND } from '../core/config';
import { lerp, smooth } from '../render/shared';
import { barrel, build } from '../ships/build';
import { C, PB, TR, sailor, type V3 } from '../ships/pieces';
import { sailMaterial, shipUniforms } from '../render/mats';
import { fbm, heightMesh, plant, rockPile, scatter, staticMesh, terrainMaterial, tower } from './terrain';

/** Alto del suelo en ejes de la isla: +z mira a tu casa y ahí se abre la cala. */
export function pirateH(x: number, z: number): number {
  const a = Math.atan2(x, z), rr = Math.hypot(x, z + 20) / (165 * (0.82 + 0.36 * fbm(Math.cos(a) * 1.5 + 9, Math.sin(a) * 1.5 + 4, 3))), cove = Math.exp(-(x * x) / 1500) * smooth(-10, 70, z), m = 1 - smooth(0.2, 1, rr);
  const crag = Math.max(0, fbm(x * 0.021 + 5, z * 0.021 + 2) - 0.3) * 1.9, wall = smooth(0.35, 0.72, rr) * smooth(1, 0.78, rr) * (1 - Math.exp(-(x * x) / 2600) * smooth(-40, 20, z));
  let y = 3.2 * smooth(1.08, 0.9, rr) + m * crag * 26 + wall * (16 + 30 * fbm(x * 0.045, z * 0.045 + 7, 4)) - 15 * smooth(0.95, 1.25, rr); y = lerp(y, -7, cove * smooth(0, 1, (z - 18) / 40));
  const w = 62 - smooth(10, 40, z) * 22, lane = smooth(w, w - 24, Math.abs(x)) * smooth(-34, -14, z); return lerp(y, lerp(3, -9, smooth(17, 52, z)), lane);
}
export interface PirateIsle { root: THREE.Group; fires: V3[]; lights: THREE.PointLight[]; dock: THREE.Vector3; yaw: number; toWorld: (p: V3) => THREE.Vector3 }
const BONE = { c: '#b3a58a', l: C.roca.l }, DARKB = { c: '#5b5142', l: C.roca.l };
export function buildPirate(): PirateIsle {
  const root = new THREE.Group(), land = new THREE.Mesh(heightMesh(470, 170, pirateH, 1.2), terrainMaterial(true)); land.receiveShadow = land.castShadow = true; root.add(land); const b = new PB(), fires: V3[] = [];
  // --- la calavera: una peña de 80 m tallada
  const S = 38, sk: V3 = [0, 41, -52], g = (x: number, s: number) => Math.exp(-(x * x) / (2 * s * s));
  b.piece('calavera', 0, BONE, () => b.grid(150, 110, (u, v) => {
    const th = u * 6.28318, ph = v * 3.14159, nx = Math.sin(th) * Math.sin(ph), ny = Math.cos(ph), nz = Math.cos(th) * Math.sin(ph), fr = smooth(0.05, 0.6, nz), ax = Math.abs(nx);
    let r = 1 + 0.05 * smooth(0, 1, ny) - 0.13 * g(ax - 0.95, 0.16) * g(ny + 0.05, 0.24); // sienes
    r += fr * (0.13 * g(ny - 0.2, 0.085) * g(ax - 0.36, 0.27) + 0.15 * g(ny + 0.27, 0.11) * g(ax - 0.58, 0.13) - 0.5 * g(ny + 0.01, 0.135) * g(ax - 0.37, 0.155) - 0.42 * g(ny + 0.33, 0.1) * g(ax, 0.055 + Math.max(0, -ny - 0.2) * 0.35));
    const jaw = smooth(-0.3, -0.62, ny); r += fr * jaw * 0.12 * g(ax, 0.36); if (nz > 0.2 && ny < -0.42 && ny > -0.86) { const tooth = Math.abs(Math.sin(nx * 25)); r += fr * g(ax, 0.42) * (0.05 * tooth ** 0.5 - 0.02) * smooth(-0.86, -0.78, ny) * smooth(-0.42, -0.5, ny); r -= fr * 0.07 * g(ny + 0.665, 0.016) * g(ax, 0.4); }
    r += (fbm(nx * 3.1 + 7, ny * 3.1 + nz * 2.3, 5) - 0.45) * 0.09 + (fbm(nx * 11 + 3, ny * 11 + nz * 9, 3) - 0.45) * 0.025; const cr = Math.abs(fbm(nx * 2.2 + 1, ny * 2.6 + nz, 4) - 0.47); r -= 0.03 * smooth(0.02, 0, cr);
    return [sk[0] + nx * r * S * 0.9, sk[1] + ny * r * S * (ny < 0 ? 1.12 : 1), sk[2] + nz * r * S];
  }, (u, v) => [u * 26, v * 16], p => [p[0] - sk[0], p[1] - sk[1], p[2] - sk[2]]));
  for (const s of [-1, 1]) { b.piece('ojo', 0, { c: '#ff5a18', l: 7, e: 0.5 }, () => b.ball([s * 13.2, 40.6, -52 + 17], [3.4, 2.8, 2.4], 12)); fires.push([s * 13.2, 41, -30]); } b.piece('garganta', 0, DARKB, () => b.box([0, 9, -23], [13, 15, 9]));
  // --- fortín: empalizada, torres, puerta y braseros
  for (const [x, z, h] of [[-34, 14, 15], [34, 14, 15], [-58, -14, 19], [58, -14, 19]] as const) { const p = tower(b, x, pirateH(x, z) - 1.5, z, 4, h, true); fires.push(p); }
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const x = s * (9 + i * 1.62), z = 14 + Math.sin(i * 0.4) * 0.6; b.piece('estaca', 0, C.robleOsc, () => { const y = pirateH(x, z), h = 6.2 + b.r() * 1.6; b.tube([[x, y - 1, z], [x + (b.r() - 0.5) * 0.4, y + h - 1, z], [x, y + h, z]], t => 0.72 * (t > 0.8 ? 0.45 : 1), 7); }); }
  const brazier = (x: number, z: number) => { const y = Math.max(pirateH(x, z), 1.4); b.piece('brasero', 0, C.hierro, () => { for (let i = 0; i < 3; i++) { const a = i * 2.09; b.beam([x + Math.sin(a) * 0.8, y - 0.4, z + Math.cos(a) * 0.8], [x - Math.sin(a) * 0.3, y + 2.1, z - Math.cos(a) * 0.3], 0.12, 0.12, [0, 0, 1]); } b.lathe([x, y + 1.7, z], [[0.3, 0], [0.8, 0.35], [0.95, 0.75], [0.85, 0.75], [0.6, 0.4]], 10); b.use({ c: '#ff6a1a', l: 7, e: 1 }); b.ball([x, y + 2.35, z], [0.7, 0.3, 0.7], 8); }); fires.push([x, y + 2.6, z]); };
  for (const [x, z] of [[-7.5, 17], [7.5, 17], [-16, 4], [16, 4]]) brazier(x, z);
  // --- muelle largo de la cala, banderas y postes con cráneos
  for (let z = 14; z <= 104; z += 4.5) for (const x of [-3.1, 3.1]) b.piece('pilote', 0, C.robleOsc, () => b.tube([[x, -10, z], [x + (b.r() - 0.5) * 0.4, 2.4 + (Math.round(z) % 2 ? 1.6 : 0) + b.r(), z]], 0.27, 8)); for (let z = 12; z < 104; z += 0.52) if (b.r() > 0.05) b.piece('tablon', 0, b.r() < 0.4 ? C.robleOsc : C.roble, () => { const j = (b.r() - 0.5) * 0.7; b.beam([-3.5 + j, 1.75 + b.r() * 0.05, z], [3.5 + j, 1.75 + b.r() * 0.05, z + (b.r() - 0.5) * 0.12], 0.44, 0.1, [0, 1, 0]); });
  for (let i = 0; i < 6; i++) { const x = i % 2 ? 3.5 : -3.5, z = 26 + i * 14; b.piece('pica', 0, C.robleOsc, () => { b.tube([[x, 0, z], [x, 5.6, z]], 0.12, 6); b.use(C.hueso); b.ball([x, 5.85, z], [0.32, 0.36, 0.38], 10); b.box([x, 5.55, z + 0.1], [0.34, 0.25, 0.4]); b.use(C.brea); b.ball([x - 0.13, 5.88, z + 0.3], [0.09, 0.1, 0.1], 6); b.ball([x + 0.13, 5.88, z + 0.3], [0.09, 0.1, 0.1], 6); }); if (i % 2 === 0) { fires.push([-x, 4.6, z]); b.piece('antorcha', 0, C.robleOsc, () => { b.tube([[-x, 0, z], [-x, 4.3, z]], 0.1, 6); b.use({ c: '#ff8a30', l: 7, e: 1 }); b.ball([-x, 4.5, z], [0.2, 0.3, 0.2], 7); }); } }
  for (const [x, z, r] of [[-12, 12, 0.4], [12, 11, -0.4], [-6, 40, 1.4], [5.5, 60, 2.2]] as const) for (let k = 0; k < 3; k++) barrel(b, 'barril', 0, [x + k * 0.7, 0, z + r * k], () => Math.max(1.8, pirateH(x, z)));
  // --- montaña de oro
  b.piece('tesoro', 0, C.oro, () => { const x = 0, z = -4, y = 2.7; b.grid(26, 10, (u, v) => { const a = u * 6.283, r = v * 5.2; return [x + Math.sin(a) * r, y + 3.1 * (1 - v) ** 1.3 + (fbm(Math.sin(a) * r + 9, Math.cos(a) * r, 2) - 0.4) * 0.7, z + Math.cos(a) * r]; }, (u, v) => [u * 9, v * 4], () => [0, 1, 0]); for (let i = 0; i < 90; i++) { const a = b.r() * 6.283, r = 1 + b.r() * 5; b.ball([x + Math.sin(a) * r, y + 3.0 * (1 - Math.min(1, r / 5.2)) ** 1.3 + 0.15, z + Math.cos(a) * r], [0.22, 0.09, 0.22], 6); } });
  for (const [i, [x, z, r, p]] of ([[-5, 2, 0.4, 'brazos'], [5, 2.5, -0.4, 'brazos'], [-9, -2, 0.8, 'brazos'], [9, -1, -0.8, 'brazos'], [-2.2, 26, 0, 'pie'], [2.2, 38, 3, 'pie'], [-1.5, 60, 0.4, 'pie'], [1.8, 82, 0, 'pie']] as const).entries()) sailor(b, 'pirata', 0, [x, z > 14 ? 1.82 : pirateH(x, z), z], r, p, { tunic: ['#2b2529', '#5a1f1b', '#3a3326'][i % 3] });
  rockPile(b, -74, -2, 74, 10, 8); rockPile(b, 78, -2, 66, 10, 9); rockPile(b, -120, -3, 40, 8, 8); rockPile(b, 118, -3, 26, 8, 9); rockPile(b, 30, -2.4, 96, 5, 4); rockPile(b, -34, -2.6, 100, 5, 4.4); root.add(staticMesh(b, true));
  // --- pecios encallados y banderas negras
  for (const [cls, x, z, y, r, tz] of [[4, -52, 88, -1.2, 0.7, 0.42], [2, 60, 92, 0, -1.1, -0.5], [6, 104, 58, -2.2, -2.0, 0.5]] as const) { const w = build({ cls, faction: 'pirata', weapon: 0, guns: 0, age: 1, armor: 0, ram: 0, sails: 0, crewless: true }), u = shipUniforms(1); u.uWet.value = 3; u.uDmg.value = 0.8; for (let i = 0; i < 24; i++) { const t = 0.12 + Math.random() * 0.76, s = Math.random() < 0.5 ? 1 : -1, p = w.hull.p(t, 0.3 + Math.random() * 0.65); u.uHoles.value[i].set(p[0] * s, p[1], p[2], w.hull.d.B * (0.05 + Math.random() * 0.13)); } u.uHoleN.value = 24; u.uMast.value.forEach((m, i) => { if (i !== 0) m.makeScale(0, 0, 0).setPosition(0, -500, 0); }); u.uFurl.value = 0.25; const g2 = new THREE.Group(), pm = staticWreck(w.geo, u), sm = sailMaterial(u, 'pirata'), sl = new THREE.Mesh(w.sails, sm.mat); sl.frustumCulled = false; for (let i = 0; i < 14; i++) u.uSH.value[i].set((Math.random() - 0.5) * 10, 4 + Math.random() * 12, 0, 1.4); u.uSHN.value = 14; g2.add(pm, sl); g2.position.set(x, y, z); g2.rotation.set(0.1, r, tz); root.add(g2); }
  const fu = shipUniforms(0.9); for (const [x, y, z, w, h] of [[-34, 36, 14, 7, 5], [34, 36, 14, 7, 5], [0, 90, -52, 16, 11]] as const) root.add(flag(x, y, z, w, h)); void fu;
  plant(root, scatter(pirateH, 190, 130, 8, [2, 3, 3, 2], (x, z, y) => y > 4 && Math.hypot(x, z + 52) > 44 && !(Math.abs(x) < 40 && z > -20)), true);
  const lights = [0, 1].map(i => { const l = new THREE.PointLight('#ff6a24', 620, 90, 2); l.position.set(i ? 13 : -13, 41, -24); root.add(l); return l; });
  const yaw = Math.atan2(-PIRATE_ISLAND.x, -PIRATE_ISLAND.z); root.position.set(PIRATE_ISLAND.x, 0, PIRATE_ISLAND.z); root.rotation.y = yaw; root.updateMatrixWorld(true); const toWorld = (p: V3) => new THREE.Vector3(...p).applyMatrix4(root.matrixWorld);
  return { root, fires, lights, dock: toWorld([0, 0, 128]), yaw, toWorld };
}
import { pieceDepth, pieceMaterial, drawEmblem } from '../render/mats';
import { FOG_U, GLSL_COMMON, GLSL_FOG, U } from '../render/shared';
export function staticWreck(g: THREE.BufferGeometry, u: ReturnType<typeof shipUniforms>) { const m = new THREE.Mesh(g, pieceMaterial(u, true)); m.customDepthMaterial = pieceDepth(u); m.receiveShadow = true; return m; }
export function flag(x: number, y: number, z: number, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 360; const g = c.getContext('2d')!; g.fillStyle = '#16141a'; g.fillRect(0, 0, 512, 360); g.save(); g.translate(256, 180); drawEmblem(g, 'calavera', 330, '#d8cfbb', '#16141a'); g.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, FOG_U(), { uTime: U.uTime }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWP;').replace('#include <begin_vertex>', `vec3 transformed=position; float k=uv.x; transformed.z+=sin(k*7.-uTime*5.)*k*${(h * 0.16).toFixed(2)}; transformed.y-=k*k*${(h * 0.12).toFixed(2)}; vWP=(modelMatrix*vec4(transformed,1.)).xyz;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n#define FOG_FAR\n' + GLSL_COMMON + GLSL_FOG).replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);'); }; m.customProgramCacheKey = () => 'bandera' + h;
  const geo = new THREE.PlaneGeometry(w, h, 24, 6); geo.translate(w / 2, 0, 0); const o = new THREE.Group(), f = new THREE.Mesh(geo, m); f.position.y = -h / 2; const p = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.025, h * 0.035, h * 2.4, 8), new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.9 })); p.position.y = -h * 0.95; o.add(f, p); o.position.set(x, y, z); o.rotation.y = -0.4; return o;
}
