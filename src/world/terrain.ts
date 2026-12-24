import * as THREE from 'three';
import { FOG_U, GLSL_COMMON, GLSL_FOG, U, clamp, lerp, rng, smooth } from '../render/shared';
import { pieceDepth, pieceMaterial, shipUniforms } from '../render/mats';
import { C, PB, TR, type Mat, type V3 } from '../ships/pieces';

// ruido de valor en CPU
const hsh = (x: number, y: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const vnoise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hsh(i, j), hsh(i + 1, j), u), lerp(hsh(i, j + 1), hsh(i + 1, j + 1), u), v); };
export const fbm = (x: number, y: number, o = 5) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; } return s; };
const ridge = (x: number, y: number) => { let a = 0.5, s = 0; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(vnoise(x, y) * 2 - 1)); x = x * 2.1 + 5.3; y = y * 2.1 + 1.7; a *= 0.5; } return s; };

/** Suelo de isla. Con `selva`, la roca es más oscura y la hierba y el musgo trepan por las laderas. */
export function terrainMaterial(far: boolean, selva = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, FOG_U(), { uMats: U.uMats, uTime: U.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uMats; varying vec3 vWP; varying vec3 vWN; uniform float uTime;\n' + (far ? '#define FOG_FAR\n' : '') + (selva ? '#define SELVA\n' : '') + GLSL_COMMON + GLSL_FOG)
      .replace('#include <map_fragment>', /* glsl */`
        vec3 n=normalize(vWN); vec3 bw=pow(abs(n),vec3(4.)); bw/=bw.x+bw.y+bw.z; vec3 q=vWP;
        #define TRI(l,s) (texture(uMats,vec3(q.zy*s,l))*bw.x+texture(uMats,vec3(q.xz*s,l))*bw.y+texture(uMats,vec3(q.xy*s,l))*bw.z)
        vec4 rk=TRI(5.,.045)*.6+TRI(5.,.21)*.4; vec4 fi=TRI(7.,.35)*.5+TRI(5.,.55)*.5; float ns=fbm(q.xz*.035),ns2=fbm(q.xz*.21+q.y*.1);
        float strata=vn(vec2(q.y*.55+ns*5.,ns*3.)); vec3 rock=mix(vec3(.23,.2,.17),vec3(.42,.37,.31),rk.b*1.2-.1+strata*.35)*(.5+rk.b*1.1);
        vec3 grass=mix(vec3(.075,.11,.025),vec3(.17,.17,.05),ns2)*(.45+fi.b*1.3); vec3 dirt=vec3(.22,.155,.095)*(.6+fi.b); vec3 sand=vec3(.52,.42,.28)*(.75+fi.b*.5);
        float sl=n.y+(ns2-.5)*.22; vec3 c=mix(rock,grass,smoothstep(.66,.84,sl)); c=mix(c,dirt,smoothstep(.62,.75,ns)*smoothstep(.7,.85,sl)*.75);
        float sh=q.y+(ns2-.5)*2.2; c=mix(sand,c,smoothstep(2.2,3.6,sh)*(1.-0.)); c=mix(c,rock,smoothstep(.62,.45,n.y));
        #ifdef SELVA
          float ver=fbm(q.xz*.11+q.y*.07),alto=smoothstep(3.,7.,q.y); vec3 musgo=mix(vec3(.035,.06,.014),vec3(.11,.135,.03),ns2)*(.35+fi.b*1.4); float pared=alto*smoothstep(.78,.5,n.y); c=mix(c,c*vec3(.46,.45,.42)*(.55+1.1*vn(vec2(q.x*.9+q.z*.7,q.y*.09))),pared); c=mix(c,musgo,alto*smoothstep(.12,.55,n.y+(ver-.42)*1.9)*.94); c*=1.-.4*pared*smoothstep(.55,.75,vn(vec2((q.x+q.z)*.55,q.y*.05+ns*4.)));
        #endif
        float wet=smoothstep(1.3,.35,q.y+(ns2-.5)*.5); c*=1.-wet*.45; c=mix(c,vec3(.05,.07,.045),smoothstep(-.5,-3.5,q.y)*.7);
        diffuseColor.rgb=c; float rgh=mix(.95,.35,wet); vec2 dn=(rk.xy*2.-1.)*mix(1.4,.5,smoothstep(.6,.85,n.y))+(fi.xy*2.-1.)*.6;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgh;')
      .replace('#include <normal_fragment_maps>', 'vec3 tx=normalize(cross(n,vec3(.0,.3,1.))),ty=cross(tx,n); normal=normalize((viewMatrix*vec4(normalize(n+tx*dn.x*.9+ty*dn.y*.9),0.)).xyz);')
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);');
  }; m.customProgramCacheKey = () => 'terreno' + far + selva; return m;
}
export function heightMesh(w: number, n: number, f: (x: number, z: number) => number, warp = 1): THREE.BufferGeometry {
  const p = new Float32Array((n + 1) ** 2 * 3), idx: number[] = []; let k = 0; const g = (i: number) => { const u = (i / n) * 2 - 1; return Math.sign(u) * Math.abs(u) ** warp * w / 2; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = g(i), z = g(j); p[k++] = x; p[k++] = f(x, z); p[k++] = z; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; if (Math.max(p[a * 3 + 1], p[a * 3 + 4], p[b * 3 + 1], p[b * 3 + 4]) < -13.5) continue; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}

// ---------- vegetación ----------
let leafTex: THREE.Texture | null = null;
function leaves() {
  if (leafTex) return leafTex; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, r = rng(9);
  for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 225, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d * 0.92; g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.6); const l = 26 + r() * 30, v = 0.55 + r() * 0.75; g.strokeStyle = `rgb(${58 * v | 0},${84 * v | 0},${34 * v | 0})`; g.lineWidth = 3.2; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(l * Math.cos(k * 0.2), l * Math.sin(k * 0.2)); g.stroke(); } g.restore(); }
  g.lineWidth = 7; g.strokeStyle = '#6d6a34'; g.beginPath(); g.moveTo(700, 505); g.lineTo(700, 10); g.stroke(); for (let i = 0; i < 58; i++) for (const s of [-1, 1]) { const y = 480 - i * 8.1, l = 165 * Math.sin(Math.min(1, (i + 4) / 28) * 1.57) * (1 - (i / 61) ** 3), v = 0.65 + r() * 0.6; g.strokeStyle = `rgb(${86 * v | 0},${108 * v | 0},${42 * v | 0})`; g.lineWidth = 4.6; g.beginPath(); g.moveTo(700, y); g.quadraticCurveTo(700 + s * l * 0.6, y - 34, 700 + s * l, y - 14 + r() * 16); g.stroke(); }
  g.fillStyle = '#6a5038'; g.fillRect(900, 0, 124, 512); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${30 + r() * 90 | 0},${22 + r() * 60 | 0},${14 + r() * 40 | 0},.5)`; g.fillRect(900 + r() * 124, r() * 512, 3 + r() * 5, 14 + r() * 40); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (leafTex = t);
}
function foliageMat(far: boolean) {
  const m = new THREE.MeshStandardMaterial({ map: leaves(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 1.3 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, FOG_U(), { uTime: U.uTime }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWP; attribute float aSw;').replace('#include <begin_vertex>', 'vec3 transformed=position; vec3 ip=instanceMatrix[3].xyz; float ph=ip.x*.13+ip.z*.17; transformed.x+=sin(uTime*1.4+ph+position.y*.2)*.07*aSw+sin(uTime*4.1+ph*3.+position.x*2.)*.03*aSw; transformed.z+=cos(uTime*1.1+ph+position.y*.3)*.06*aSw; vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + (far ? '#define FOG_FAR\n' : '') + GLSL_COMMON + GLSL_FOG).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.35; material.specularF90=.06;').replace('#include <emissivemap_fragment>', 'vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*max(-dot(normal,sv),0.)*.09;').replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);'); };
  m.customProgramCacheKey = () => 'hojas' + far; return m;
}
class TreeGeo { p: number[] = []; n: number[] = []; uv: number[] = []; sw: number[] = []; i: number[] = [];
  card(c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, ctr: THREE.Vector3, u: [number, number, number, number], sw: number) { const s = this.p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = c.clone().addScaledVector(x, a).addScaledVector(y, b), n = q.clone().sub(ctr).normalize(); this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.uv.push(a < 0 ? u[0] : u[1], b < 0 ? u[2] : u[3]); this.sw.push(sw); } this.i.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  trunk(pts: V3[], r0: number, r1: number) { const s = this.p.length / 3, N = 7; pts.forEach((q, j) => { const r = lerp(r0, r1, j / (pts.length - 1)); for (let k = 0; k <= N; k++) { const a = (k / N) * 6.283; this.p.push(q[0] + Math.sin(a) * r, q[1], q[2] + Math.cos(a) * r); this.n.push(Math.sin(a), 0, Math.cos(a)); this.uv.push(0.9 + (k / N) * 0.09, (q[1] * 0.15) % 1); this.sw.push(j / pts.length); } }); for (let j = 0; j < pts.length - 1; j++) for (let k = 0; k < N; k++) { const a = s + j * (N + 1) + k, b = a + N + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); } }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aSw', new THREE.Float32BufferAttribute(this.sw, 1)); g.setIndex(this.i); return g; } }
let trees: THREE.BufferGeometry[] | null = null;
function treeGeos() {
  if (trees) return trees; const r = rng(21), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), L: [number, number, number, number] = [0.02, 0.48, 0.02, 0.98];
  const crown = (t: TreeGeo, c: THREE.Vector3, R: V3, n: number, s: number) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.acos(1 - 2 * r()), k = 0.45 + 0.55 * r(), o = V(Math.sin(a) * Math.sin(b) * R[0] * k, Math.cos(b) * R[1] * k, Math.cos(a) * Math.sin(b) * R[2] * k), z = r() * 6.283, tilt = (r() - 0.5) * 1.6, x = V(Math.cos(z), 0, Math.sin(z)).multiplyScalar(s), y = V(-Math.sin(z) * Math.sin(tilt), Math.cos(tilt), Math.cos(z) * Math.sin(tilt)).multiplyScalar(s * 0.9); t.card(c.clone().add(o), x, y, c.clone().add(V(0, -R[1] * 0.6, 0)), L, 1); } };
  const pine = new TreeGeo(); pine.trunk([[0, -1, 0], [0.12, 2.4, 0.05], [0.0, 4.8, 0.2], [0.25, 7, 0.1]], 0.3, 0.13); for (const [x, z] of [[1.6, 0.6], [-1.4, 0.9], [0.2, -1.7]] as const) pine.trunk([[0.1, 5, 0.1], [x * 0.6, 6.3, z * 0.6], [x, 7, z]], 0.11, 0.05); crown(pine, V(0.1, 7.7, 0.1), [3.4, 1.15, 3.4], 46, 1.35);
  const cyp = new TreeGeo(); cyp.trunk([[0, -1, 0], [0, 1.2, 0]], 0.17, 0.12); for (let i = 0; i < 34; i++) { const h = 0.7 + (i / 34) * 8.4, w = 0.95 * Math.sin(Math.min(1, (h + 0.5) / 3) * 1.57) * (1 - (h / 10.2) ** 2.2), a = i * 2.4; cyp.card(V(Math.sin(a) * w * 0.35, h, Math.cos(a) * w * 0.35), V(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(w + 0.15), V(0, 1.05, 0), V(0, h - 1.5, 0), L, h * 0.12); }
  const palm = new TreeGeo(); const tp: V3[] = []; for (let i = 0; i <= 7; i++) { const t = i / 7; tp.push([t * t * 1.5, -1 + t * 8, t * 0.35]); } palm.trunk(tp, 0.24, 0.14); const top = V(1.5, 7, 0.35); for (let i = 0; i < 17; i++) { const a = i * 2.399 + r(), up = 0.75 - (i / 17) * 1.25, d = V(Math.sin(a), 0, Math.cos(a)), sd = V(Math.cos(a), 0, -Math.sin(a)); let p = top.clone(), el = up; const len = 3.4 + r() * 0.7, S = 6; const s0 = palm.p.length / 3; for (let k = 0; k <= S; k++) { const w = 0.72; for (const q of [-1, 1]) { const e = p.clone().addScaledVector(sd, q * w).add(V(0, -Math.abs(q) * 0.22, 0)), nn = V(d.x * -Math.sin(el), Math.cos(el), d.z * -Math.sin(el)); palm.p.push(e.x, e.y, e.z); palm.n.push(nn.x + d.x * 0.3, nn.y, nn.z + d.z * 0.3); palm.uv.push(q < 0 ? 0.51 : 0.857, 0.02 + (k / S) * 0.96); palm.sw.push(1 + (k / S) * 3); } p = p.clone().addScaledVector(d, (Math.cos(el) * len) / S).add(V(0, (Math.sin(el) * len) / S, 0)); el -= 0.3; } for (let k = 0; k < S; k++) { const q = s0 + k * 2; palm.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const bush = new TreeGeo(); crown(bush, V(0, 0.5, 0), [1.0, 0.6, 1.0], 11, 0.75);
  return (trees = [pine.done(), cyp.done(), palm.done(), bush.done()]);
}
const mats: Record<string, THREE.Material> = {};
export function plant(parent: THREE.Object3D, spots: { x: number; y: number; z: number; k: number; s: number }[], far: boolean) {
  const G = treeGeos(), m = (mats['f' + far] ??= foliageMat(far)); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < 4; k++) { const L = spots.filter(s => s.k === k); if (!L.length) continue; const im = new THREE.InstancedMesh(G[k], m, L.length); L.forEach((s, i) => { q.setFromEuler(e.set((hsh(i, 3) - 0.5) * 0.12, hsh(i, 7) * 6.28, (hsh(i, 11) - 0.5) * 0.12)); im.setMatrixAt(i, M.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.s, s.s * (0.85 + hsh(i, 5) * 0.4), s.s))); }); im.castShadow = !far; im.receiveShadow = true; im.computeBoundingSphere(); parent.add(im); }
}
export function scatter(f: (x: number, z: number) => number, R: number, n: number, seed: number, kinds: number[], ok: (x: number, z: number, y: number) => boolean = () => true, /** Monte cerrado: sin claros y también en cuestas. */ denso = false) {
  const r = rng(seed), out: Parameters<typeof plant>[1] = []; for (let t = 0; t < n * 5 && out.length < n; t++) { const x = (r() * 2 - 1) * R, z = (r() * 2 - 1) * R, y = f(x, z); if (y < 3 || !ok(x, z, y)) continue; const s = Math.hypot(f(x + 1.5, z) - y, f(x, z + 1.5) - y) / 1.5; if (s > (denso ? 1.5 : 0.75) || fbm(x * 0.03 + seed, z * 0.03) < (denso ? 0.3 : 0.4)) continue; const k = kinds[Math.floor(r() * kinds.length)]; out.push({ x, y: y - 0.15, z, k, s: (k === 3 ? 0.9 : 0.8) + r() * 0.6 }); } return out;
}

// ---------- casas y construcciones ----------
/** Casa de entramado: zócalo de piedra, vigas vistas, tejado con vuelo, puerta, ventanas y chimenea. */
export function house(b: PB, x: number, y: number, z: number, yaw: number, w: number, d: number, h: number, o: { roof?: Mat; wall?: Mat; stone?: boolean; chimney?: boolean; lit?: boolean; pitch?: number } = {}) {
  const roof = o.roof ?? C.teja, wall = o.wall ?? C.yeso, rh = w * (o.pitch ?? 0.52), beam = C.robleOsc; let smoke: V3 | null = null;
  b.at(TR(x, y, z, yaw), () => {
    b.piece('casa', 0, C.piedra, () => { b.quad([-w / 2 - 0.1, -3, d / 2 + 0.1], [w / 2 + 0.1, -3, d / 2 + 0.1], [w / 2 + 0.1, 0.7, d / 2 + 0.1], [-w / 2 - 0.1, 0.7, d / 2 + 0.1], 0.28); b.quad([w / 2 + 0.1, -3, d / 2 + 0.1], [w / 2 + 0.1, -3, -d / 2 - 0.1], [w / 2 + 0.1, 0.7, -d / 2 - 0.1], [w / 2 + 0.1, 0.7, d / 2 + 0.1], 0.28); b.quad([-w / 2 - 0.1, -3, -d / 2 - 0.1], [-w / 2 - 0.1, -3, d / 2 + 0.1], [-w / 2 - 0.1, 0.7, d / 2 + 0.1], [-w / 2 - 0.1, 0.7, -d / 2 - 0.1], 0.28); b.quad([w / 2 + 0.1, -3, -d / 2 - 0.1], [-w / 2 - 0.1, -3, -d / 2 - 0.1], [-w / 2 - 0.1, 0.7, -d / 2 - 0.1], [w / 2 + 0.1, 0.7, -d / 2 - 0.1], 0.28); b.quad([-w / 2 - 0.1, 0.7, d / 2 + 0.1], [w / 2 + 0.1, 0.7, d / 2 + 0.1], [w / 2 + 0.1, 0.7, -d / 2 - 0.1], [-w / 2 - 0.1, 0.7, -d / 2 - 0.1]); });
    b.piece('casa', 0, o.stone ? C.piedra : wall, () => { const u = o.stone ? 0.28 : 0.4; b.quad([-w / 2, 0.7, d / 2], [w / 2, 0.7, d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2], u); b.quad([w / 2, 0.7, -d / 2], [-w / 2, 0.7, -d / 2], [-w / 2, h, -d / 2], [w / 2, h, -d / 2], u); b.quad([w / 2, 0.7, d / 2], [w / 2, 0.7, -d / 2], [w / 2, h, -d / 2], [w / 2, h, d / 2], u); b.quad([-w / 2, 0.7, -d / 2], [-w / 2, 0.7, d / 2], [-w / 2, h, d / 2], [-w / 2, h, -d / 2], u); for (const s of [-1, 1]) { const zz = (s * d) / 2; b.quad([-w / 2, h, zz], [w / 2, h, zz], [0, h + rh, zz], [0, h + rh, zz], u); } });
    if (!o.stone) b.piece('casa', 0, beam, () => { for (const s of [-1, 1]) { const zz = s * (d / 2 + 0.03); for (const k of [-1, 0, 1]) b.beam([(k * w) / 2, 0.6, zz], [(k * w) / 2, h, zz], 0.19, 0.14, [0, 0, 1]); for (const yy of [0.75, h * 0.55, h]) b.beam([-w / 2, yy, zz], [w / 2, yy, zz], 0.14, 0.2); b.beam([-w / 2, h * 0.55, zz], [0, h, zz], 0.13, 0.15); b.beam([w / 2, h * 0.55, zz], [0, h, zz], 0.13, 0.15); b.beam([0, h, zz], [0, h + rh, zz], 0.16, 0.14, [0, 0, 1]); b.beam([-w / 4, h, zz], [0, h + rh * 0.55, zz], 0.12, 0.12); b.beam([w / 4, h, zz], [0, h + rh * 0.55, zz], 0.12, 0.12); } for (const s of [-1, 1]) for (let i = 0; i <= 3; i++) b.beam([s * (w / 2 + 0.03), 0.6, lerp(-d / 2, d / 2, i / 3)], [s * (w / 2 + 0.03), h, lerp(-d / 2, d / 2, i / 3)], 0.16, 0.16, [1, 0, 0]); for (const s of [-1, 1]) for (const yy of [0.75, h * 0.55, h]) b.beam([s * (w / 2 + 0.03), yy, -d / 2], [s * (w / 2 + 0.03), yy, d / 2], 0.14, 0.18); });
    b.piece('tejado', 0, roof, () => { const ov = 0.55, L = Math.hypot(w / 2 + ov, rh * (1 + (2 * ov) / w)), dz = d / 2 + 0.6; for (const s of [-1, 1]) { const ex = s * (w / 2 + ov), ey = h - (rh * 2 * ov) / w; b.grid(8, 5, (u, v) => { const zz = lerp(-dz, dz, u), sag = Math.sin(u * 3.14) * Math.sin(v * 3.14) * -0.12; return [lerp(ex, 0, v), lerp(ey, h + rh + 0.06, v) + sag + 0.1, zz]; }, (u, v) => [(u * dz * 2) / 2.6, (v * L) / 2.6], () => [s * 0.5, 0.8, 0]); b.use(beam); b.quad([ex, ey, -dz], [ex, ey, dz], [0, h + rh - 0.06, dz], [0, h + rh - 0.06, -dz]); b.use(roof); } b.use(beam); for (const s of [-1, 1]) for (const k of [-1, 1]) b.beam([k * (w / 2 + ov), h - (rh * 2 * ov) / w, s * dz], [0, h + rh + 0.03, s * dz], 0.1, 0.24); b.use(roof); b.tube([[0, h + rh + 0.12, -dz], [0, h + rh + 0.02, 0], [0, h + rh + 0.12, dz]], 0.13, 7); });
    b.piece('puerta', 0, C.roble, () => { b.box([w * 0.18, 1.0, d / 2 + 0.1], [1.0, 2.1, 0.1]); b.use(beam); b.beam([w * 0.18 - 0.6, 0, d / 2 + 0.12], [w * 0.18 - 0.6, 2.15, d / 2 + 0.12], 0.14, 0.14, [0, 0, 1]); b.beam([w * 0.18 + 0.6, 0, d / 2 + 0.12], [w * 0.18 + 0.6, 2.15, d / 2 + 0.12], 0.14, 0.14, [0, 0, 1]); b.beam([w * 0.18 - 0.75, 2.2, d / 2 + 0.12], [w * 0.18 + 0.75, 2.2, d / 2 + 0.12], 0.16, 0.18); b.use(C.hierro); for (const q of [0.5, 1.6]) b.box([w * 0.18 - 0.1, q, d / 2 + 0.16], [0.75, 0.07, 0.02]); b.use(C.piedra); b.box([w * 0.18, -0.12, d / 2 + 0.55], [1.5, 0.3, 0.9]); });
    const win = (px: number, py: number, pz: number, ry: number) => b.at(TR(px, py, pz, ry), () => b.piece('ventana', 0, { c: o.lit === false ? '#2b2a26' : '#ffb35a', l: 7, e: o.lit === false ? 0 : 0.42 }, () => { b.quad([-0.38, -0.45, 0.05], [0.38, -0.45, 0.05], [0.38, 0.45, 0.05], [-0.38, 0.45, 0.05]); b.use(beam); b.beam([0, -0.5, 0.07], [0, 0.5, 0.07], 0.05, 0.05, [0, 0, 1]); b.beam([-0.4, 0, 0.07], [0.4, 0, 0.07], 0.05, 0.05); for (const k of [-1, 1]) { b.beam([k * 0.42, -0.52, 0.06], [k * 0.42, 0.52, 0.06], 0.09, 0.1, [0, 0, 1]); b.beam([-0.5, k * 0.5, 0.07], [0.5, k * 0.5, 0.07], 0.12, 0.09); b.use(C.roble); b.box([k * 0.68, 0, 0.09], [0.4, 0.95, 0.05]); b.use(beam); } }));
    win(-w * 0.25, 1.75, d / 2 + 0.03, 0); if (h > 4) { win(-w * 0.25, h * 0.78, d / 2 + 0.03, 0); win(w * 0.25, h * 0.78, d / 2 + 0.03, 0); } for (const s of [-1, 1]) for (const q of [-0.22, 0.22]) win(s * (w / 2 + 0.03), h > 4 ? h * 0.75 : 1.8, d * q, (s * Math.PI) / 2);
    if (o.chimney !== false) b.piece('chimenea', 0, C.piedra, () => { const cx = w * 0.26, cy = h + rh * 0.35, cz = -d * 0.22; for (const [px, pz, sx, sz] of [[0, 0.4, 0.8, 0], [0, -0.4, 0.8, 0], [0.4, 0, 0, 0.8], [-0.4, 0, 0, 0.8]]) b.quad([cx + px - sx / 2, cy, cz + pz - sz / 2], [cx + px + sx / 2, cy, cz + pz + sz / 2], [cx + px + sx / 2, h + rh + 1.1, cz + pz + sz / 2], [cx + px - sx / 2, h + rh + 1.1, cz + pz - sz / 2], 0.3); b.box([cx, h + rh + 1.15, cz], [1.0, 0.18, 1.0]); const v = new THREE.Vector3(cx, h + rh + 1.4, cz).applyMatrix4(b.mx!); smoke = [v.x, v.y, v.z]; });
  }); return smoke as V3 | null;
}
export function tower(b: PB, x: number, y: number, z: number, r: number, h: number, light: boolean): V3 {
  b.at(TR(x, y, z), () => { b.piece('torre', 0, C.piedra, () => { b.lathe([0, 0, 0], [[r * 1.25, -4], [r * 1.12, 0.6], [r, 1.2], [r * 0.9, h * 0.5], [r * 0.84, h], [r * 1.12, h + 0.5], [r * 1.12, h + 1.5]], 22, 1, 1, 0.28); b.lathe([0, h + 0.55, 0], [[r * 1.1, 0], [0, 0.02]], 18); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.at(TR(Math.sin(a) * r * 1.06, h + 1.75, Math.cos(a) * r * 1.06, a), () => b.box([0, 0, 0], [r * 0.3, 0.6, 0.35])); } });
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, yy = 2 + (i / 4) * (h - 2); b.at(TR(Math.sin(a) * r * 0.97, yy, Math.cos(a) * r * 0.97, a), () => b.piece('saetera', 0, { c: '#ffb050', l: 7, e: 0.5 }, () => { b.quad([-0.16, -0.5, 0.05], [0.16, -0.5, 0.05], [0.16, 0.5, 0.05], [-0.16, 0.5, 0.05]); b.use(C.piedra); b.box([0, 0.6, 0.05], [0.6, 0.18, 0.25]); b.box([0, -0.6, 0.05], [0.6, 0.18, 0.25]); })); }
    if (light) { b.piece('fanal', 0, C.robleOsc, () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.beam([Math.sin(a) * r * 0.55, h + 0.6, Math.cos(a) * r * 0.55], [Math.sin(a) * r * 0.55, h + 3.2, Math.cos(a) * r * 0.55], 0.14, 0.14, [0, 0, 1]); } b.use(C.teja); b.lathe([0, h + 3.1, 0], [[r * 0.95, 0], [r * 0.5, 0.9], [0, 1.9]], 14, 1, 1, 0.4); b.use(C.hierro); b.lathe([0, h + 0.7, 0], [[0.12, 0], [0.12, 0.7], [0.65, 1.0], [0.7, 1.25], [0.6, 1.25]], 12); b.use({ c: '#ff8a2a', l: 7, e: 1 }); b.ball([0, h + 2.05, 0], [0.45, 0.4, 0.45], 10); }); } });
  return [x, y + h + 2.3, z];
}
export function rockPile(b: PB, x: number, y: number, z: number, n: number, s: number) { for (let i = 0; i < n; i++) { const a = b.r() * 6.283, d = b.r() * s * 1.6, k = s * (0.35 + b.r() * 0.65), sd = b.r() * 90; b.piece('roca', 0, C.roca, () => b.grid(9, 6, (u, v) => { const t = u * 6.283, q = v * 3.1416, nx = Math.sin(t) * Math.sin(q), ny = Math.cos(q), nz = Math.cos(t) * Math.sin(q), m = 0.72 + fbm(nx * 1.7 + sd + 9, ny * 1.7 + nz * 1.3 + 9, 3) * 0.8; return [x + Math.sin(a) * d + nx * k * m, y + ny * k * m * 0.75, z + Math.cos(a) * d + nz * k * m]; }, (u, v) => [u * 2, v * 1.4], p => [p[0] - x - Math.sin(a) * d, p[1] - y, p[2] - z - Math.cos(a) * d])); } }
export function staticMesh(b: PB, far: boolean) { const u = shipUniforms(0.45); u.uWet.value = 99; const m = new THREE.Mesh(b.geometry(), pieceMaterial(u, far)); m.customDepthMaterial = pieceDepth(u); m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); return m; }

// ---------- archipiélago infinito ----------
/** Centro de la isla que toca en una celda. */
export const cellSpot = (a: number, b: number) => ({ x: (a + (hsh(a, b) - 0.5) * 0.6) * CELL, z: (b + (hsh(b + 9, a) - 0.5) * 0.6) * CELL });
/** Isla de una celda: sale de una fórmula, así que se puede preguntar por ella sin haberla dibujado. */
export interface Cell { x: number; z: number; r: number; k: number; s: number; sy: number; yaw: number }
export interface Isle extends Cell { group: THREE.Group }
export const CELL = 950;
export class Archipelago {
  root = new THREE.Group(); isles = new Map<string, Isle | null>(); private tpl: { g: THREE.Group; r: number; f: (x: number, z: number) => number; h: number }[] = []; private memo = new Map<string, Cell | null>(); private rims: [number, number][][] = [];
  constructor(private avoid: { x: number; z: number; r: number }[]) {
    const tm = terrainMaterial(true); for (let k = 0; k < 8; k++) this.tpl.push(this.template(k, tm));
  }
  private template(k: number, tm: THREE.Material) {
    const R = [95, 130, 75, 165, 110, 60, 145, 85][k], H = [46, 74, 58, 105, 34, 50, 62, 88][k], sd = k * 31.7 + 3, rocky = k % 3 === 2, g = new THREE.Group();
    const f = (x: number, z: number) => { const a = Math.atan2(z, x), rr = Math.hypot(x, z) / (R * (0.72 + 0.5 * fbm(Math.cos(a) * 1.4 + sd, Math.sin(a) * 1.4 + sd, 3))); const m = 1 - smooth(0.25, 1, rr), base = (ridge(x / R * 1.5 + sd, z / R * 1.5) - 0.25) * 1.5; let y = m * (0.22 + base * (rocky ? 1.05 : 0.8)) * H; if (rocky) y = Math.max(y, 0) ** 0.94 * (1 + 0.15 * Math.sin(y * 0.6)); const shore = smooth(1.12, 0.86, rr) * (rocky ? 7 : 3.4); return y + shore - 14 * smooth(0.92, 1.28, rr) + (fbm(x * 0.09, z * 0.09 + sd, 3) - 0.45) * 2.4 * m - 0.6; };
    const m = new THREE.Mesh(heightMesh(R * 2.7, 104, f), tm); m.receiveShadow = true; m.castShadow = false; g.add(m); plant(g, scatter(f, R, rocky ? 90 : 260, k + 5, k % 2 ? [0, 0, 1, 3] : [2, 2, 3, 0]), true);
    const b = new PB(); let any = false; let bx = 0, bz = 0, by = -99; for (let i = 0; i < 400; i++) { const x = (hsh(i, k) - 0.5) * R * 1.3, z = (hsh(i, k + 50) - 0.5) * R * 1.3, y = f(x, z); if (y > by) { by = y; bx = x; bz = z; } }
    if (k === 1 || k === 5) { tower(b, bx, by - 0.6, bz, 3.2, 13, true); any = true; } if (k === 3) { tower(b, bx, by - 1, bz, 4, 10, false); any = true; }
    if (k === 0 || k === 4 || k === 6) { let n = 0; for (let i = 0; i < 300 && n < 9; i++) { const x = (hsh(i, k + 90) - 0.5) * R * 1.5, z = (hsh(i, k + 140) - 0.5) * R * 1.5, y = f(x, z); if (y < 3.2 || y > 11) continue; if (Math.hypot(f(x + 4, z) - y, f(x, z + 4) - y) > 1.7) continue; house(b, x, y, z, hsh(i, 2) * 6.28, 6, 7, 3.6 + (n % 2) * 1.6); n++; any = true; } }
    if (any) g.add(staticMesh(b, true)); return { g, r: R, f, h: H };
  }
  /** Isla que toca en la celda (a, b), o nada. */
  cell(a: number, b: number): Cell | null {
    const key = a + ',' + b, m = this.memo.get(key); if (m !== undefined) return m; let c: Cell | null = null;
    if (hsh(a * 7 + 3, b * 13 + 5) <= 0.62) { const { x, z } = cellSpot(a, b), k = Math.floor(hsh(a + 77, b) * this.tpl.length), s = 0.85 + hsh(a, b + 33) * 0.75, r = this.tpl[k].r * s; if (!this.avoid.some(q => Math.hypot(x - q.x, z - q.z) < q.r + r)) c = { x, z, r: r * 1.02 + 14, k, s, sy: s * (0.85 + hsh(a, 91) * 0.4), yaw: hsh(a + 5, b + 1) * 6.283 }; }
    this.memo.set(key, c); return c;
  }
  /** Altura del terreno de una isla en un punto del mundo. */
  height(c: Cell, x: number, z: number) { const dx = (x - c.x) / c.s, dz = (z - c.z) / c.s, q = Math.cos(c.yaw), w = Math.sin(c.yaw); return this.tpl[c.k].f(q * dx - w * dz, w * dx + q * dz) * c.sy; }
  /** Contorno de la costa de cada molde, para el mapa: ángulo y radio en coordenadas del molde. */
  rim(k: number): [number, number][] { return (this.rims[k] ??= Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, t = this.tpl[k]; let r = t.r * 1.3; while (r > 6 && t.f(Math.sin(a) * r, Math.cos(a) * r) < 0.6) r -= 3; return [a, r] as [number, number]; })); }
  /** Islas deterministas por celda: el mundo no se acaba. */
  update(x: number, z: number) {
    const cx = Math.round(x / CELL), cz = Math.round(z / CELL), keep = new Set<string>(); let made = 0;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const a = cx + i, b = cz + j, key = a + ',' + b; keep.add(key); if (this.isles.has(key) || made > 2) continue; const c = this.cell(a, b); if (!c) { this.isles.set(key, null); continue; }
      const g = this.tpl[c.k].g.clone(); g.position.set(c.x, 0, c.z); g.rotation.y = c.yaw; g.scale.set(c.s, c.sy, c.s); g.updateMatrixWorld(true); this.root.add(g); this.isles.set(key, { ...c, group: g }); made++; }
    // Lejos, entre la bruma, basta con parte del bosque.
    for (const v of this.isles.values()) if (v) { const f = clamp(1.25 - Math.hypot(v.x - x, v.z - z) / 1300, 0.22, 1); for (const o of v.group.children) if (o instanceof THREE.InstancedMesh) o.count = Math.ceil(o.instanceMatrix.count * f); }
    for (const [k, v] of this.isles) if (!keep.has(k)) { v?.group.removeFromParent(); this.isles.delete(k); }
  }
  near(x: number, z: number, out: Isle[]) { out.length = 0; for (const v of this.isles.values()) if (v && Math.hypot(v.x - x, v.z - z) < v.r + 90) out.push(v); return out; }
}
export { clamp };
