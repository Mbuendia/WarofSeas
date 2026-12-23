import * as THREE from 'three';

/** Uniforms compartidos por todos los materiales. */
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.5, 0.4, 0.7).normalize() },
  uSunCol: { value: new THREE.Color(1, 1, 1) },
  uAmb: { value: new THREE.Color(0.3, 0.4, 0.5) },
  uSkyA: { value: null as THREE.Texture | null },
  uSkyB: { value: null as THREE.Texture | null },
  uSkyMix: { value: 0 },
  uSkyFog: { value: null as THREE.Texture | null },
  uSkyLow: { value: null as THREE.Texture | null },
  uFogD: { value: 1 / 330 },
  uFarD: { value: 1 / 2100 },
  uMistH: { value: 34 },
  /** Color propio de cada mar: tiñe la bruma y el cielo. */
  uTint: { value: new THREE.Color(1, 1, 1) },
  uWind: { value: new THREE.Vector3(0.6, 0, 0.8) },
  uMats: { value: null as THREE.Texture | null },
};

export const GLSL_COMMON = /* glsl */`
#ifndef MDH_COMMON
#define MDH_COMMON
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
vec2 skyUV(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5, sqrt(clamp(asin(clamp(d.y,0.,1.))*.63661977,0.,1.))); }
#endif
`;
export const GLSL_FOG = /* glsl */`
uniform sampler2D uSkyFog; uniform float uFogD,uFarD,uMistH; uniform vec3 uSunDir,uSunCol,uTint;
vec3 fogCol(vec3 d){
  vec3 s=normalize(vec3(d.x,max(d.y,0.)*.7+.03,d.z));
  vec3 c=textureLod(uSkyFog,skyUV(s),0.).rgb;
  float m=max(dot(d,uSunDir),0.);
  return (c*vec3(.93,.92,1.06)+uSunCol*(pow(m,20.)*.035+pow(m,4.)*.012))*uTint;
}
float fogAmt(vec3 a,vec3 b){
  vec3 r=b-a; float L=length(r);
  #ifdef FOG_FAR
    float t=L*uFarD; float low=exp(-max(b.y,0.)/16.)*smoothstep(160.,900.,L)*.75;
    return max((1.-exp(-pow(t,1.15)))*.94,low);
  #else
    float ea=exp(-max(a.y,0.)/uMistH), eb=exp(-max(b.y,0.)/uMistH);
    float m=abs(r.y)>.6?(ea-eb)*uMistH/r.y:.5*(ea+eb);
    return 1.-exp(-pow(L*uFogD*max(m,0.),1.7));
  #endif
}
vec3 applyFog(vec3 c,vec3 w){ vec3 d=normalize(w-cameraPosition); return mix(c,fogCol(d),fogAmt(cameraPosition,w)); }
`;
export const FOG_U = () => ({ uSkyFog: U.uSkyFog, uFogD: U.uFogD, uFarD: U.uFarD, uMistH: U.uMistH, uTint: U.uTint, uSunDir: U.uSunDir, uSunCol: U.uSunCol });

/** Pasada a pantalla completa. */
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export class Pass {
  scene = new THREE.Scene(); mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor(frag: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, ...extra,
    });
    this.mesh = new THREE.Mesh(fsGeo, mat); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }
  get u() { return this.mesh.material.uniforms; }
  render(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null) {
    r.setRenderTarget(target); r.render(this.scene, fsCam);
  }
}
/** Hornea un shader a bytes (se usa solo al cargar). */
export function bake(r: THREE.WebGLRenderer, frag: string, w: number, h: number, uniforms: Record<string, THREE.IUniform> = {}): Uint8Array<ArrayBuffer> {
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  const p = new Pass(GLSL_COMMON + frag, uniforms); p.render(r, rt);
  const out = new Uint8Array(w * h * 4);
  r.readRenderTargetPixels(rt, 0, 0, w, h, out); r.setRenderTarget(null);
  rt.dispose(); p.mesh.material.dispose();
  return out;
}
export const hdrRT = (w: number, h: number, o: THREE.RenderTargetOptions = {}) =>
  new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function rng(seed: number) {
  let s = (seed | 0) || 1;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
