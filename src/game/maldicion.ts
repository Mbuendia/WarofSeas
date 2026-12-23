import * as THREE from 'three';
import { MALDICIONES, SHIPS } from '../core/config';
import { hullOf } from '../core/state';
import { FOG_U, GLSL_COMMON, GLSL_FOG, U, clamp, damp, lerp, smooth } from '../render/shared';
import { waterH } from '../render/water';
import { P } from './fx';
import type { Game } from './game';
import type { Vessel } from './vessel';

const R = Math.random, a = new THREE.Vector3(), b = new THREE.Vector3(), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3();
/** Radio del remolino, y de su boca; alcance de los tentáculos y cuántos hay. */
const BOCA = 13, ANCHO = 62, ALCANCE = 135, BRAZOS = 26, PRESAS = 6;
/** El remolino: un disco sobre el agua que finge el embudo siguiendo la mirada hacia dentro. */
function swirl(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const A = 56, N = 16, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) { const t = (i / A) * Math.PI * 2, r = (j / N) ** 0.9; pos.push(Math.cos(t) * r, 0, Math.sin(t) * r); } for (let j = 0; j < N; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; idx.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uAmb: U.uAmb, uK: { value: 0 }, uC: { value: new THREE.Vector3() }, uR: { value: ANCHO }, ...FOG_U() },
    vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL_COMMON + GLSL_FOG + /* glsl */`uniform float uTime,uK,uR; uniform vec3 uAmb,uC; varying vec3 vW;
      float hondo(float r){ float q=r/uR; return -(34.*exp(-q*q*26.)+9.*exp(-q*q*5.))*uK; }
      void main(){ vec3 D=normalize(vW-cameraPosition),p=vW-vec3(uC.x,vW.y,uC.z); float r0=length(p.xz); float t=0.; bool hit=false; for(int i=0;i<40;i++){ float r=length(p.xz),d=p.y-hondo(r); if(d<.12){ hit=true; break; } if(r>uR*1.1) break; float s=clamp(d*.42,.12,4.); p+=D*s; }
        float r=length(p.xz),q=r/uR,an=atan(p.z,p.x); float e=.6,dh=(hondo(r+e)-hondo(max(0.,r-e)))/(2.*e); vec3 N=normalize(vec3(-dh*p.x/max(r,.01),1.,-dh*p.z/max(r,.01)));
        float tw=an*2.+9.*log(max(q,.02)*6.+.4)+uTime*(1.9+1.6/(q*3.+.35)); vec2 u=vec2(cos(tw),sin(tw)); float n=fbm(vec2(q*17.-uTime*.7,0.)+u*1.7),n2=fbm(vec2(q*38.-uTime*1.5,7.)+u*3.4); float band=.5+.5*sin(tw*2.+n*5.);
        float foam=.8*smoothstep(.62,1.05,band*.62+n*.55+.25*exp(-q*q*30.))*(.45+.55*n2)*smoothstep(1.02,.55,q); foam+=.5*exp(-pow((q-.24)*9.,2.))*n;
        vec3 deep=mix(vec3(.004,.02,.022),vec3(.012,.075,.085),smoothstep(0.,.8,q)); float li=max(dot(N,uSunDir),0.),fr=pow(1.-max(dot(-D,N),0.),4.); vec3 c=deep*(uAmb*1.6+uSunCol*.25*li)+fogCol(reflect(D,N))*fr*.2*smoothstep(.12,.5,q); vec3 H=normalize(uSunDir-D); c+=uSunCol*pow(max(dot(N,H),0.),90.)*.8*smoothstep(.1,.5,q);
        c+=vec3(.02,.85,.42)*(.9*exp(-q*q*62.)+.22*exp(-q*q*16.)*n)*uK; c=mix(c,vec3(.72,.86,.84)*(uAmb*1.25+uSunCol*(.12+.3*li)),clamp(foam,0.,1.)*(.35+.65*smoothstep(.05,.3,q)));
        float al=smoothstep(1.,.62,r0/uR)*uK; if(!hit) al*=.6; gl_FragColor=vec4(applyFog(c,vW),clamp(al*1.15,0.,1.)); }` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 16; return m;
}
/** Tentáculos: un tubo con ventosas que se enrosca en el sombreador según `aT` (subida, enrosque, fase, grosor). */
function arms(): THREE.InstancedMesh {
  const S = 12, L = 44, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; for (let j = 0; j <= L; j++) for (let i = 0; i <= S; i++) { const t = (i / S) * Math.PI * 2; pos.push(Math.cos(t), j / L, Math.sin(t)); nor.push(Math.cos(t), 0, Math.sin(t)); uv.push(i / S, j / L); } for (let j = 0; j < L; j++) for (let i = 0; i < S; i++) { const q = j * (S + 1) + i; idx.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(BRAZOS * 4), 4));
  // el eje va de y=0 a y=1; se dobla hacia +z, que es el lado de las ventosas
  const bend = /* glsl */`attribute vec4 aT; varying vec2 vT; varying float vWet;
    void brazo(float t,out vec3 c,out float th){ c=vec3(0.); th=0.; float n=14.,ds=t/n; for(float i=0.;i<n;i+=1.){ float s=(i+.5)*ds; th=.12*sin(uTime*1.7+aT.z+s*4.)*(1.-aT.y*.6)+aT.y*(2.6*s*s+3.4*s*s*s*s)-.35*(1.-s)*aT.y; c+=vec3(.05*sin(uTime*1.1+aT.z*2.+s*5.),cos(th),sin(th))*ds; } }`;
  const body = /* glsl */`float tt=position.y; vec3 cc; float th; brazo(tt,cc,th); float rr=aT.w*(1.-.9*pow(tt,.85))*(1.+.35*exp(-tt*9.)); vec3 ax=vec3(1.,0.,0.),bz=vec3(0.,-sin(th),cos(th)); vec3 ra=ax*position.x+bz*position.z; float suc=smoothstep(.45,.9,position.z)*.16*(.5+.5*sin(tt*150.)); vT=vec2(position.z,tt);`;
  const mat = new THREE.MeshStandardMaterial({ color: '#1d3a35', roughness: 0.34, metalness: 0.05 }); const patch = (s: { vertexShader: string; uniforms: Record<string, THREE.IUniform> }) => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\n' + bend); };
  mat.onBeforeCompile = s => { patch(s); Object.assign(s.uniforms, FOG_U()); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <beginnormal_vertex>', body + ' vec3 objectNormal=normalize(ra);').replace('#include <begin_vertex>', 'vec3 transformed=cc*aT.x+ra*rr*(1.+suc); vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec2 vT;\n#define FOG_FAR\n' + GLSL_COMMON + GLSL_FOG).replace('#include <color_fragment>', `#include <color_fragment>
      float in_=smoothstep(.35,.7,vT.x),ring=.5+.5*sin(vT.y*150.); float bl=fbm(vec2(vT.y*46.,vT.x*3.)); diffuseColor.rgb*=.4+1.5*bl*bl; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.5,.4)*(.45+.55*ring),in_*.85);`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.03,.9,.45)*(smoothstep(.7,1.,vT.y)*.14+smoothstep(.93,1.,ring)*in_*.22);').replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);'); };
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.onBeforeCompile = s => { patch(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', body + ' vec3 transformed=cc*aT.x+ra*rr;'); };
  const im = new THREE.InstancedMesh(g, mat, BRAZOS); im.customDepthMaterial = dep; im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; return im;
}
interface Arm { x: number; z: number; to: Vessel | null; ang: number; t: number; wait: number; len: number; w: number; ph: number; up: number; curl: number; wet: boolean }
/** Las dos definitivas de la Esmeralda Negra. Se cargan a la vez y se lanzan por separado. */
export class Maldicion {
  charge = [0, 0]; left = [0, 0]; root = new THREE.Group(); pool = swirl(); private im = arms(); private L: Arm[] = []; private prey: Vessel[] = []; /** Borde del remolino, para pintarlo en el mar. */ mark: { x: number; z: number; r: number } | null = null; private k = 0; private at = new THREE.Vector3(); private tick = 0; private told = [false, false]; private free = 0;
  constructor(private g: Game) { this.root.add(this.im); }
  /** ¿Llevas la Esmeralda? Entonces manda ella y no la definitiva de tu bando. */
  get worn() { return !!SHIPS[hullOf(this.g.save)].special?.curse; }
  ready(i: number) { return this.worn && this.charge[i] >= 1 && this.left[i] <= 0; }
  gain(n: number) { if (!this.worn) return; for (const i of [0, 1]) { if (this.left[i] > 0) continue; this.charge[i] = Math.min(1, this.charge[i] + n * (i ? 0.8 : 1) * this.g.st.charge); if (this.charge[i] >= 1 && !this.told[i]) { this.told[i] = true; this.g.audio.play('listo'); this.g.input.rumble(0.3, 0.5, 200); } } }
  clear() { this.left = [0, 0]; this.L.length = 0; this.prey = []; this.im.count = 0; this.k = 0; this.pool.visible = false; this.mark = null; }
  cast(i: number): boolean {
    const g = this.g, p = g.player, D = MALDICIONES[i]; if (!this.ready(i) || !p.alive) return false; this.charge[i] = 0; this.told[i] = false; this.left[i] = D.dur; this.tick = 0; g.ui.zone(D.name, D.desc); g.shake(0.4); g.input.rumble(1, 0.8, 600); g.audio.play('gemido', p.pos, 1.6, 0.7); g.audio.play('hundir', p.pos, 0.9, 0.6);
    if (i === 0) { this.at.copy(g.ult.look(Math.max(95, g.st.range * 1.1))); const dx = this.at.x - p.pos.x, dz = this.at.z - p.pos.z, d = Math.hypot(dx, dz) || 1, far = ANCHO * 0.6 + p.L * 0.5; if (d < far) { this.at.x = p.pos.x + (dx / d) * far; this.at.z = p.pos.z + (dz / d) * far; } this.k = 0; this.mark = { x: this.at.x, z: this.at.z, r: ANCHO }; }
    else { this.L.length = 0; this.free = 0; this.prey = g.enemies.filter(e => e.alive && !e.hidden && e.pos.distanceTo(p.pos) < ALCANCE + e.L * 0.4).sort((x, y) => x.pos.distanceTo(p.pos) - y.pos.distanceTo(p.pos)).slice(0, PRESAS); for (const e of this.prey) this.grab(e); while (this.L.length < 10) this.loose(); }
    return true;
  }
  private grab(e: Vessel) { const n = e.L > 40 ? 4 : 3; for (let k = 0; k < n && this.L.length < BRAZOS; k++) { const s = k % 2 ? 1 : -1; this.L.push({ x: s * (e.B * 0.5 + 1.6), z: (k / (n - 1) - 0.5) * e.L * 0.62, to: e, ang: s > 0 ? -Math.PI / 2 : Math.PI / 2, t: 0, wait: R() * 0.5 + k * 0.15, len: clamp(e.d.F * 1.4 + e.B * 1.1 + 9, 11, 40), w: clamp(e.B * 0.13, 0.55, 1.9), ph: R() * 9, up: 0, curl: 0, wet: false }); } }
  private loose() { const p = this.g.player, i = this.free++, A = i * 2.4 + R() * 0.5, d = p.L * 0.55 + 18 + R() * 42; this.L.push({ x: p.pos.x + Math.sin(A) * d, z: p.pos.z + Math.cos(A) * d, to: null, ang: A + Math.PI, t: 0, wait: R() * 0.9, len: 15 + R() * 13, w: 0.9 + R() * 0.7, ph: R() * 9, up: 0, curl: 0, wet: false }); }
  step(dt: number) {
    const g = this.g; if (this.worn && g.mode === 'mar') this.gain(dt / 95); this.tick += dt; const hit = this.tick >= 0.25; if (hit) this.tick -= 0.25; const was = [...this.left]; for (const i of [0, 1]) this.left[i] = Math.max(0, this.left[i] - dt);
    this.stepPool(dt, hit, was[0] > 0 && !this.left[0]); this.stepArms(dt, hit, was[1] > 0 && !this.left[1]);
  }
  private stepPool(dt: number, hit: boolean, end: boolean) {
    const g = this.g, on = this.left[0] > 0, m = this.pool, C = this.at; this.k = on ? Math.min(1, this.k + dt / 1.5) : Math.max(0, this.k - dt / 1.6); if (end) this.mark = null; m.visible = this.k > 0.01; if (!m.visible) return; const k = smooth(0, 1, this.k), y = waterH(C.x, C.z, 0);
    m.position.set(C.x, 0, C.z); m.scale.set(ANCHO, 1, ANCHO); m.material.uniforms.uK.value = k; (m.material.uniforms.uC.value as THREE.Vector3).set(C.x, y, C.z);
    if (!g.sim) { const q = m.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z); q.setY(i, waterH(C.x + x * ANCHO, C.z + z * ANCHO, 0) + 0.45 + 1.3 * smooth(1, 0.7, r)); } q.needsUpdate = true; for (let i = 0; i < 5; i++) { const w = R() * 6.283, r = lerp(BOCA, ANCHO * 0.95, R()), x = C.x + Math.cos(w) * r, z = C.z + Math.sin(w) * r, s = 9 + 12 * (1 - r / ANCHO); a.set(x, waterH(x, z, 0) + 1.6, z); g.fx.add(P.bruma, a, -Math.sin(w) * s - Math.cos(w) * 4, 0.6 + R() * 2.5, Math.cos(w) * s - Math.sin(w) * 4, 1 + R() * 0.8, 1.3, 5, 0.72, 0.9, 0.86, 0.3 * k); if (i < 2) g.fx.drop(a, -Math.sin(w) * s, 3 + R() * 6, Math.cos(w) * s, 0.06, 0, 0); if (i < 1) g.fx.add(P.chispa, b.set(C.x + (R() - 0.5) * 14, y - 3, C.z + (R() - 0.5) * 14), (R() - 0.5) * 5, 9 + R() * 14, (R() - 0.5) * 5, 1.1, 0.4, 0.06, 0.2, 1, 0.55, 0.9 * k); } }
    if (!on) return; if (R() < dt * 0.9) g.audio.play(R() < 0.5 ? 'hundir' : 'viento', a.set(C.x, 2, C.z), 0.7, 0.6 + R() * 0.3); g.shake(0.006);
    for (const e of [...g.enemies]) { if (!e.alive || e.hidden) continue; const dx = C.x - e.pos.x, dz = C.z - e.pos.z, d = Math.hypot(dx, dz) || 1, rg = ANCHO + 26 + e.L * 0.4; if (d > rg) continue; const f = 1 - d / rg, w = clamp(34 / e.L, 0.4, 1.4); e.body.vel.x += ((dx / d) * 24 * (0.35 + f) - (dz / d) * 17 * f) * w * k * dt; e.body.vel.z += ((dz / d) * 24 * (0.35 + f) + (dx / d) * 17 * f) * w * k * dt; e.body.w.y += 0.9 * f * w * dt; e.ai.stun = Math.max(e.ai.stun, 0.5);
      if (hit && d < ANCHO + e.L * 0.3) { const boca = d < BOCA + e.L * 0.22, chico = e !== g.boss && e.L < g.player.L * 0.75; a.set(e.pos.x, e.pos.y + e.d.F + 1, e.pos.z); g.hurtEnemy(e, boca && chico && this.k > 0.9 ? Math.max(e.hpMax * 0.2, g.ult.power) : g.ult.power * 0.25 * (boca ? 7 : 3.2), a, false, 'ulti'); if (boca) { e.body.w.x += (R() - 0.5) * 0.7; e.body.w.z += (R() - 0.5) * 0.9; g.audio.play('crujido', e.pos, 0.5, 0.7 + R() * 0.3); g.fx.splash(g.water, e.pos.x, e.pos.z, 1.6); } } }
  }
  private stepArms(dt: number, hit: boolean, end: boolean) {
    const g = this.g, on = this.left[1] > 0; if (!this.L.length) { this.im.count = 0; return; } const D = MALDICIONES[1], T = D.dur - this.left[1]; void end;
    const T4 = this.im.geometry.getAttribute('aT') as THREE.InstancedBufferAttribute; let n = 0;
    for (let i = this.L.length - 1; i >= 0; i--) { const s = this.L[i]; if ((s.wait -= dt) > 0) continue; s.t += dt; const e = s.to, gone = !on || (e && e.dead); s.up = damp(s.up, gone ? 0 : 1, gone ? 2.4 : 3.2, dt); s.curl = damp(s.curl, gone ? 0.25 : e ? 1 : 0.42 + 0.38 * Math.sin(s.t * 1.9 + s.ph), e ? 2.4 : 5, dt); if (gone && s.up < 0.03) { this.L.splice(i, 1); continue; }
      let x = s.x, z = s.z, yaw = s.ang; if (e) { const y = e.body.yaw, c = Math.cos(y), q = Math.sin(y); x = e.pos.x + c * s.x + q * s.z; z = e.pos.z - q * s.x + c * s.z; yaw = y + s.ang; } const h = waterH(x, z, 0); if (!s.wet) { s.wet = true; g.fx.splash(g.water, x, z, 2.2); g.audio.play('chapuzon', a.set(x, h, z), 0.8, 0.6 + R() * 0.3); } if (R() < dt * 5 && !g.sim) { g.fx.add(P.bruma, a.set(x + (R() - 0.5) * 3, h + 0.5, z + (R() - 0.5) * 3), (R() - 0.5) * 3, 1 + R() * 3, (R() - 0.5) * 3, 1, 0.8, 3, 0.75, 0.92, 0.86, 0.35); g.water.stamp(x, z, 2, (R() - 0.5) * 0.04, 0.25); }
      this.im.setMatrixAt(n, m4.compose(a.set(x, h - 1.5 - s.len * (1 - s.up), z), qt.setFromAxisAngle(UP, yaw), sc.setScalar(1))); T4.setXYZW(n, s.len, s.curl, s.ph, s.w); n++; }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = T4.needsUpdate = true; if (!on) return; g.shake(0.006);
    for (const e of this.prey) { if (!e.alive || T < 0.7) continue; e.ai.stun = Math.max(e.ai.stun, 0.6); const f = Math.exp(-2.2 * dt); e.body.vel.x *= f; e.body.vel.z *= f; e.body.w.z += Math.sin(T * 5 + e.L) * 1.1 * clamp(26 / e.L, 0.35, 1) * dt; e.body.vel.y -= 1.6 * dt; if (hit) { a.set(e.pos.x + (R() - 0.5) * e.B, e.pos.y + e.d.F + 1.2, e.pos.z + (R() - 0.5) * e.L * 0.4); g.hurtEnemy(e, g.ult.power * 0.25 * 6, a, false, 'ulti'); if (R() < 0.5) { g.debris.planks(a, b.set(0, 1, 0), 2, 0.4, 3, false); g.audio.play('crujido', e.pos, 0.6, 0.6 + R() * 0.5); } if (R() < 0.06) g.audio.play('grito', e.pos, 1, 0.8 + R() * 0.4); } }
    // si una presa se hunde, los brazos buscan otra
    if (hit && T < D.dur - 2) for (const e of g.enemies) if (e.alive && !e.hidden && !this.prey.includes(e) && this.prey.filter(q => q.alive).length < PRESAS && e.pos.distanceTo(g.player.pos) < ALCANCE) { this.prey.push(e); this.grab(e); break; }
  }
}
