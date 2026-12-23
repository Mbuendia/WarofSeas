import * as THREE from 'three';
import { GLSL_COMMON, Pass, U, hdrRT } from './shared';

/** Cadena de dibujado: prepase (color+profundidad para el agua), escena con MSAA, rayos de sol, bloom y revelado. */
export class Post {
  pre!: THREE.WebGLRenderTarget; main!: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private ray!: THREE.WebGLRenderTarget;
  private down: Pass; private up: Pass; private rays: Pass; private out: Pass; hurt = 0; fade = 0; flash = 0;
  constructor(private r: THREE.WebGLRenderer) {
    this.down = new Pass(`uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; vec3 s(vec2 o){ vec3 c=texture2D(uT,vUv+o*uPx).rgb; if(uFirst>.5){ c=min(c,vec3(40.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.6,4.,l)*.9+.02; c/=1.+l*.04; } return c; }
      void main(){ vec3 c=s(vec2(0))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625; gl_FragColor=vec4(c,1.); }`, { uT: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.up = new Pass(`uniform sampler2D uT; uniform vec2 uPx; vec3 s(vec2 o){ return texture2D(uT,vUv+o*uPx).rgb; } void main(){ vec3 c=s(vec2(0))*4.+(s(vec2(1,0))+s(vec2(-1,0))+s(vec2(0,1))+s(vec2(0,-1)))*2.+s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)); gl_FragColor=vec4(c/16.*.85,1.); }`,
      { uT: { value: null }, uPx: { value: new THREE.Vector2() } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.rays = new Pass(GLSL_COMMON + `uniform sampler2D uD,uC; uniform vec2 uS; uniform float uI; void main(){ vec2 d=(uS-vUv)/28.*.85; vec2 p=vUv+d*h21(gl_FragCoord.xy); float a=0.,w=1.; for(int i=0;i<28;i++){ if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){ float z=step(.99999,texture2D(uD,p).r); vec3 c=texture2D(uC,p).rgb; a+=z*w*min(dot(c,vec3(.3)),2.5)*exp(-length((uS-p)*vec2(1.7,1.))*3.5); } w*=.955; p+=d; } gl_FragColor=vec4(vec3(a/14.*uI),1.); }`,
      { uD: { value: null }, uC: { value: null }, uS: { value: new THREE.Vector2() }, uI: { value: 0 } });
    this.out = new Pass(GLSL_COMMON + `uniform sampler2D uT,uB,uR; uniform vec3 uSunCol; uniform float uTime,uExp,uHurt,uFade,uFlash; uniform vec2 uRes;
      vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      void main(){ vec3 c=texture2D(uT,vUv).rgb; c+=texture2D(uB,vUv).rgb*.11; c+=uSunCol/10.*texture2D(uR,vUv).r*1.1;
        c*=uExp; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.09); c=aces(c);
        c=mix(c,c*c*(3.-2.*c),.18); vec2 q=vUv-.5; float vg=1.-dot(q,q)*.62; c*=vg; c=mix(c,vec3(.45,.02,.01)*(.4+c),uHurt*smoothstep(.18,.62,dot(q,q)*1.4)); c=mix(c,vec3(1.,.95,.85),uFlash);
        c*=1.-uFade; c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.016; gl_FragColor=vec4(c,1.); }`,
      { uT: { value: null }, uB: { value: null }, uR: { value: null }, uSunCol: U.uSunCol, uTime: U.uTime, uExp: { value: 1.0 }, uHurt: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2() } });
  }
  /** Con antialias, lo sólido se dibuja una sola vez: el agua se pinta después en el mismo búfer leyendo su copia ya resuelta. */
  private once = true;
  get depth() { return (this.once ? this.main : this.pre).depthTexture; }
  resize(w: number, h: number, q: number) {
    [this.pre, this.main, this.ray, ...this.mips].forEach(t => { t?.depthTexture?.dispose(); t?.dispose(); });
    this.once = q > 0; const ps = 0.5, pw = Math.max(2, Math.round(w * ps)), ph = Math.max(2, Math.round(h * ps));
    this.pre = this.once ? hdrRT(2, 2, { depthBuffer: true, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) }) : hdrRT(pw, ph, { depthBuffer: true, depthTexture: new THREE.DepthTexture(pw, ph, THREE.UnsignedIntType) });
    this.main = hdrRT(w, h, { depthBuffer: true, samples: q > 0 ? 4 : 0, ...(this.once ? { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) } : {}) }); this.ray = hdrRT(Math.max(2, w >> 2), Math.max(2, h >> 2)); this.mips = [];
    for (let i = 1; i <= 6; i++) this.mips.push(hdrRT(Math.max(2, w >> i), Math.max(2, h >> i)));
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, water: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, noPre: THREE.Object3D[], sun: THREE.DirectionalLight, godrays: boolean) {
    const r = this.r, vis = noPre.map(o => o.visible); r.shadowMap.needsUpdate = true;
    water.visible = false; noPre.forEach(o => (o.visible = false));
    const solid = this.once ? this.main : this.pre; r.setRenderTarget(solid); r.clear(); r.render(scene, cam);
    water.visible = true; noPre.forEach((o, i) => (o.visible = vis[i]));
    const u = water.material.uniforms; u.uPre.value = solid.texture; u.uPreD.value = solid.depthTexture; u.uShMap.value = sun.shadow.map?.texture ?? null; u.uShMat.value.copy(sun.shadow.matrix);
    if (this.once) { const c = r.autoClear; r.autoClear = false; water.layers.enable(1); noPre.forEach(o => o.layers.enable(1)); cam.layers.set(1); r.render(scene, cam); cam.layers.set(0); r.autoClear = c; } else { r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); }
    let src = this.main.texture as THREE.Texture, sw = this.main.width, sh = this.main.height;
    this.mips.forEach((m, i) => { this.down.u.uT.value = src; this.down.u.uPx.value.set(1 / sw, 1 / sh); this.down.u.uFirst.value = i ? 0 : 1; this.down.render(r, m); src = m.texture; sw = m.width; sh = m.height; });
    const ac = r.autoClear; r.autoClear = false;
    for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; this.up.u.uT.value = m.texture; this.up.u.uPx.value.set(1 / m.width, 1 / m.height); this.up.render(r, this.mips[i - 1]); }
    r.autoClear = ac;
    const sp = U.uSunDir.value.clone().multiplyScalar(1000).add(cam.position).project(cam), f = new THREE.Vector3(); cam.getWorldDirection(f);
    const facing = Math.max(0, f.dot(U.uSunDir.value)); this.rays.u.uI.value = godrays ? facing ** 3 * 0.5 : 0;
    this.rays.u.uD.value = solid.depthTexture; this.rays.u.uC.value = solid.texture; this.rays.u.uS.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); this.rays.render(r, this.ray);
    const o = this.out.u; o.uT.value = this.main.texture; o.uB.value = this.mips[0].texture; o.uR.value = this.ray.texture; o.uHurt.value = this.hurt; o.uFade.value = this.fade; o.uFlash.value = this.flash;
    this.out.render(r, null);
  }
}
