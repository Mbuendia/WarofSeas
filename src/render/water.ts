import * as THREE from 'three';
import { DOCK } from '../core/config';
import { FOG_U, GLSL_COMMON, GLSL_FOG, Pass, U, bake, hdrRT, rng, smooth } from './shared';

const G = 9.81, NW = 22, ND = 40, WIND = 0.9;
/** Oleaje: suma de olas de Gerstner con dispersión real. La GPU dibuja y la CPU calcula la misma ola. */
class Swell {
  dx = new Float32Array(NW); dz = new Float32Array(NW); k = new Float32Array(NW); a = new Float32Array(NW); w = new Float32Array(NW); ph0 = new Float32Array(NW); ph = new Float32Array(NW);
  sea = 0.45; gpu: THREE.Vector4[] = [];
  constructor() {
    const r = rng(77); let e = 0;
    for (let i = 0; i < NW; i++) {
      const f = i / (NW - 1), L = 6.5 * (118 / 6.5) ** f * (0.93 + r() * 0.14), k = (2 * Math.PI) / L;
      const spread = 0.35 + 0.75 * (1 - f), ang = WIND + (r() + r() + r() - 1.5) * spread;
      this.dx[i] = Math.sin(ang); this.dz[i] = Math.cos(ang); this.k[i] = k; this.w[i] = Math.sqrt(G * k); this.ph0[i] = r() * 6.283;
      const q = Math.log(L / 52); this.a[i] = Math.exp(-(q * q) / 1.5) * L ** 0.8; e += this.a[i] ** 2 / 2;
    }
    const s = 2.3 / 4 / Math.sqrt(e); // altura significativa de 2,3 m con mar = 1
    for (let i = 0; i < NW; i++) { this.a[i] *= s; this.gpu.push(new THREE.Vector4(this.dx[i], this.dz[i], this.k[i], this.a[i])); }
  }
  tick(t: number) { for (let i = 0; i < NW; i++) this.ph[i] = (this.ph0[i] - this.w[i] * t) % (2 * Math.PI); }
  shelter(x: number, z: number) { return 0.3 + 0.7 * smooth(70, 300, Math.hypot(x - DOCK.x, z - DOCK.z)); }
  /** Altura y pendiente de la superficie en un punto del mundo. */
  sample(x: number, z: number, out: { h: number; nx: number; nz: number }, iters = 2) {
    const amp = this.sea * this.shelter(x, z); let px = x, pz = z, h = 0, sx = 0, sz = 0;
    for (let it = 0; it <= iters; it++) {
      let ox = 0, oz = 0; h = 0; sx = 0; sz = 0; const last = it === iters;
      for (let i = 0; i < NW; i++) {
        const p = (this.dx[i] * px + this.dz[i] * pz) * this.k[i] + this.ph[i], a = this.a[i] * amp, s = Math.sin(p);
        ox -= this.dx[i] * a * s; oz -= this.dz[i] * a * s;
        if (last) { h += a * Math.cos(p); sx -= this.dx[i] * this.k[i] * a * s; sz -= this.dz[i] * this.k[i] * a * s; }
      }
      if (!last) { px = x - ox; pz = z - oz; }
    }
    out.h = h; out.nx = -sx; out.nz = -sz; return out;
  }
}
export const swell = new Swell();
const tmp = { h: 0, nx: 0, nz: 0 };
export const waterH = (x: number, z: number, it = 1) => swell.sample(x, z, tmp, it).h;

const WAVE_GLSL = /* glsl */`
uniform vec4 uW[${NW}]; uniform float uPh[${NW}]; uniform float uSea; uniform vec2 uDock;
float shelter(vec2 g){ return .3+.7*smoothstep(70.,300.,length(g-uDock)); }
void swell(vec2 g,float cell,out vec3 d,out vec2 sl,out float jac){
  d=vec3(0); vec2 n=vec2(0); float ny=1.; float amp=uSea*shelter(g);
  for(int i=0;i<${NW};i++){ vec4 w=uW[i]; float p=dot(w.xy,g)*w.z+uPh[i]; float a=w.w*amp*smoothstep(2.,5.,6.2831/(w.z*cell)); float s=sin(p),c=cos(p);
    d.xz-=w.xy*a*s; d.y+=a*c; n+=w.xy*w.z*a*s; ny-=w.z*a*c; }
  sl=-n/max(ny,.25); jac=ny;
}`;

interface Stamp { x: number; z: number; r: number; len: number; yaw: number; h: number; foam: number }
const RIP = 1024, RSIZE = 340;
/** Malla fina junto al barco: 4 cm por celda, para anillos, burbujas y los remolinos de las palas. */
const FIN = 1024, FSIZE = 46, NV = 24;

export class Water {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private det: { rt: THREE.WebGLRenderTarget; p: Pass; w: Float32Array }[] = [];
  private rip: THREE.WebGLRenderTarget[] = []; private ripP: Pass; private stampMesh: THREE.InstancedMesh; private stampScene = new THREE.Scene(); private stampCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fin: THREE.WebGLRenderTarget[] = []; private finP: Pass; private fines: Stamp[] = []; private fc = new THREE.Vector2(); private ff = new THREE.Vector2(); private vort: { x: number; z: number; g: number; r: number; t: number }[] = []; private fineLive = 0;
  private stamps: Stamp[] = []; private center = new THREE.Vector2(); private acc = 0; readonly MAXS = 420;
  u: Record<string, THREE.IUniform>;

  constructor(private r: THREE.WebGLRenderer, quality: number) {
    const rand = rng(5);
    for (const [T, l0, l1, st] of [[41, 0.9, 11, 0.055], [6.7, 0.14, 1.5, 0.05]] as const) {
      const w = new Float32Array(ND * 4), k0 = (2 * Math.PI) / T; let n = 0;
      while (n < ND) {
        const L = l0 * (l1 / l0) ** ((n + rand()) / ND), ang = WIND + (rand() + rand() + rand() - 1.5) * 1.5, k = (2 * Math.PI) / L;
        const i = Math.round((Math.sin(ang) * k) / k0), j = Math.round((Math.cos(ang) * k) / k0); if (!i && !j) { n++; continue; }
        const kk = Math.hypot(i, j) * k0; w.set([i, j, (st / kk) * (0.6 + rand() * 0.8), rand() * 6.283], n * 4); n++;
      }
      const rt = hdrRT(512, 512, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
      const p = new Pass(/* glsl */`uniform vec4 uC[${ND}]; uniform float uP[${ND}];
        void main(){ vec2 s=vec2(0); float h=0.; for(int i=0;i<${ND};i++){ vec4 c=uC[i]; float p=6.2831853*dot(c.xy,vUv)+uP[i]; float e=exp(1.1*(sin(p)-1.))*1.6; h+=c.z*e; s+=c.xy*${k0.toFixed(6)}*c.z*1.1*cos(p)*e; }
        gl_FragColor=vec4(s,dot(s,s),h); }`, { uC: { value: Array.from({ length: ND }, (_, i) => new THREE.Vector4(w[i * 4], w[i * 4 + 1], w[i * 4 + 2], 0)) }, uP: { value: new Array(ND).fill(0) } });
      (p as unknown as { k0: number }).k0 = k0; this.det.push({ rt, p, w });
    }
    for (let i = 0; i < 2; i++) this.rip.push(hdrRT(RIP, RIP));
    this.ripP = new Pass(/* glsl */`uniform sampler2D uR; uniform vec2 uOff; uniform float uDecay; 
      void main(){ vec2 uv=vUv+uOff,e=vec2(1./${RIP}.,0.); vec4 c=texture2D(uR,uv);
        if(any(lessThan(uv,e.xx))||any(greaterThan(uv,1.-e.xx))){ gl_FragColor=vec4(0); return; }
        vec4 l=texture2D(uR,uv-e.xy),r=texture2D(uR,uv+e.xy),d=texture2D(uR,uv-e.yx),t=texture2D(uR,uv+e.yx);
        float n=(l.r+r.r+d.r+t.r)*.25; float v=c.g+(n-c.r)*.52; v*=.991; float h=(c.r+v)*.9965;
        vec2 q=abs(vUv-.5)*2.; float edge=smoothstep(1.,.88,max(q.x,q.y));
        float f=mix(c.b,(l.b+r.b+d.b+t.b)*.25,.045)*uDecay; f=max(f-.00012,0.);
        gl_FragColor=vec4(h*edge,v*edge,min(f,2.2)*edge,1.); }`, { uR: { value: null }, uOff: { value: new THREE.Vector2() }, uDecay: { value: 0.9965 } });
    for (let i = 0; i < 2; i++) this.fin.push(hdrRT(FIN, FIN));
    this.finP = new Pass(/* glsl */`uniform sampler2D uR; uniform vec2 uOff,uC; uniform vec4 uV[${NV}]; uniform int uN;
      void main(){ vec2 p=(vUv-.5)*${FSIZE}.+uC,vel=vec2(0),e=vec2(1./${FIN}.,0.); for(int i=0;i<${NV};i++){ if(i>=uN) break; vec4 v=uV[i]; vec2 d=p-v.xy; vel+=vec2(-d.y,d.x)*v.z*exp(-dot(d,d)/(v.w*v.w)); }
        vec2 uv=vUv+uOff-vel/(60.*${FSIZE}.); if(any(lessThan(uv,e.xx))||any(greaterThan(uv,1.-e.xx))){ gl_FragColor=vec4(0); return; }
        vec4 c=texture2D(uR,uv),l=texture2D(uR,uv-e.xy),r=texture2D(uR,uv+e.xy),d=texture2D(uR,uv-e.yx),t=texture2D(uR,uv+e.yx);
        float n=(l.r+r.r+d.r+t.r)*.25,v=(c.g+(n-c.r)*.62)*.99; v+=((l.g+r.g+d.g+t.g)*.25-c.g)*.03; float h=(c.r+v)*.9955; vec2 q=abs(vUv-.5)*2.; float edge=smoothstep(1.,.86,max(q.x,q.y));
        float f=mix(c.b,(l.b+r.b+d.b+t.b)*.25,.02)*.9885; f=max(f-.0006,0.); gl_FragColor=vec4(h*edge,v*edge,min(f,1.7)*edge,1.); }`, { uR: { value: null }, uOff: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uV: { value: Array.from({ length: NV }, () => new THREE.Vector4()) }, uN: { value: 0 } });
    const q = new THREE.PlaneGeometry(2, 2); q.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(this.MAXS * 2), 2));
    this.stampMesh = new THREE.InstancedMesh(q, new THREE.ShaderMaterial({
      vertexShader: 'attribute vec2 aS; varying vec2 vS; varying vec2 vP; void main(){ vS=aS; vP=position.xy; gl_Position=vec4((instanceMatrix*vec4(position,1.)).xy,0.,1.); }',
      fragmentShader: 'varying vec2 vS; varying vec2 vP; void main(){ float d=dot(vP,vP); if(d>1.) discard; float g=(1.-d)*(1.-d); gl_FragColor=vec4(0.,vS.x*g,vS.y*g,0.); }',
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, transparent: true,
    }), this.MAXS); this.stampMesh.frustumCulled = false; this.stampScene.add(this.stampMesh);
    // Encaje de espuma
    const foam = new THREE.DataTexture(bake(r, /* glsl */`
      float w(vec2 p,float n){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec2 c=h22(mod(i+o,n)+n*3.1); float d=length(o+c-f); if(d<a){b=a;a=d;}else b=min(b,d);} return b-a; }
      float pv(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(mod(i,n)),h21(mod(i+vec2(1,0),n)),f.x),mix(h21(mod(i+vec2(0,1),n)),h21(mod(i+vec2(1,1),n)),f.x),f.y); }
      void main(){ vec2 u=vUv; vec2 q=u+vec2(pv(u*8.,8.)-.5,pv(u*8.+3.,8.)-.5)*.09; float a=1.-smoothstep(0.,.42,w(q*7.,7.)),b=1.-smoothstep(0.,.45,w(q*16.+.3,16.)),c=1.-smoothstep(0.,.6,w(q*41.,41.));
        float m=pv(u*5.,5.)*.55+pv(u*11.,11.)*.3+pv(u*23.,23.)*.15; float v=max(a*.95,b*.72)*.62+c*.2+m*.35; gl_FragColor=vec4(clamp(v,0.,1.),c,m,1.); }`, 512, 512), 512, 512);
    foam.wrapS = foam.wrapT = THREE.RepeatWrapping; foam.generateMipmaps = true; foam.minFilter = THREE.LinearMipmapLinearFilter; foam.magFilter = THREE.LinearFilter; foam.anisotropy = 8; foam.needsUpdate = true;

    this.u = {
      uW: { value: swell.gpu }, uPh: { value: swell.ph }, uSea: { value: 0.45 }, uDock: { value: new THREE.Vector2(DOCK.x, DOCK.z) }, uCenter: { value: new THREE.Vector2() },
      uD1: { value: this.det[0].rt.texture }, uD2: { value: this.det[1].rt.texture }, uRip: { value: null }, uRipC: { value: new THREE.Vector2() }, uFin: { value: null }, uFinC: { value: new THREE.Vector2() },
      uFoam: { value: foam }, uPre: { value: null }, uPreD: { value: null }, uProjI: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() },
      uShMap: { value: null }, uShMat: { value: new THREE.Matrix4() }, uSkyLow: U.uSkyLow, uAmb: U.uAmb, uTime: U.uTime, uRes: { value: new THREE.Vector2() }, ...FOG_U(),
    };
    this.mesh = new THREE.Mesh(this.grid(quality), new THREE.ShaderMaterial({
      uniforms: this.u, defines: quality > 0 ? { SSR: '' } : {},
      vertexShader: GLSL_COMMON + WAVE_GLSL + /* glsl */`
        uniform vec2 uCenter,uRipC; uniform sampler2D uRip; varying vec3 vW; varying vec2 vG; varying vec3 vS; varying vec4 vC; varying float vVZ;
        void main(){ vec2 g=position.xz+uCenter; vec3 d; vec2 s; float j; swell(g,position.y,d,s,j);
          vec2 ru=(g-uRipC)/${RSIZE}.+.5; float rh=0.; if(ru.x>0.&&ru.y>0.&&ru.x<1.&&ru.y<1.) { rh=textureLod(uRip,ru,0.).r; rh=rh/(1.+abs(rh)*.45); }
          vec3 l=vec3(position.x+d.x,d.y+rh,position.z+d.z); vG=g; vS=vec3(s,j); vW=l+vec3(uCenter.x,0.,uCenter.y);
          vec4 mv=viewMatrix*vec4(vW,1.); vVZ=-mv.z; gl_Position=projectionMatrix*mv; vC=gl_Position; }`,
      fragmentShader: GLSL_COMMON + GLSL_FOG + /* glsl */`
        #include <packing>
        uniform sampler2D uD1,uD2,uRip,uFin,uFoam,uPre,uPreD,uShMap,uSkyLow; uniform vec2 uRipC,uFinC; uniform mat4 uProjI,uProj,uShMat; uniform vec3 uAmb; uniform float uTime,uSea;
        varying vec3 vW; varying vec2 vG; varying vec3 vS; varying vec4 vC; varying float vVZ;
        float vz(vec2 uv){ float d=textureLod(uPreD,uv,0.).r; vec4 p=uProjI*vec4(0.,0.,d*2.-1.,1.); return -p.z/p.w; }
        float shadow(vec3 w){ vec4 s=uShMat*vec4(w,1.); s.xyz/=s.w; if(s.x<.01||s.y<.01||s.x>.99||s.y>.99||s.z>1.) return 1.; float r=0.; vec2 t=vec2(1.4/4096.);
          for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*t; r+=step(s.z-.0003,unpackRGBAToDepth(textureLod(uShMap,s.xy+o,0.))); } return r*.25; }
        void main(){
          vec3 toC=cameraPosition-vW; float dist=length(toC); vec3 V=toC/dist; vec2 suv=vC.xy/vC.w*.5+.5;
          vec2 g=vG; mat2 m=mat2(.86,-.51,.51,.86);
          float f2=smoothstep(90.,12.,dist),f1=smoothstep(1500.,120.,dist);
          vec4 a=texture2D(uD1,g/41.),b=texture2D(uD1,m*g/137.+.37),c=texture2D(uD2,g/6.7),e=texture2D(uD2,m*g/17.3+.2);
          float ch=.72+.5*uSea; vec2 sl=vS.xy+(a.xy*.95+(b.xy*m)*.8)*ch*(.35+.65*f1)+(c.xy*.62*f2+(e.xy*m)*.7)*ch;
          float var=((a.z-dot(a.xy,a.xy))+(b.z-dot(b.xy,b.xy))*.7+(c.z-dot(c.xy,c.xy))*.5+(e.z-dot(e.xy,e.xy))*.5+(1.-f2)*.004+(1.-f1)*.02)*ch*ch;
          vec2 ru=(g-uRipC)/${RSIZE}.+.5; vec4 rp=vec4(0); if(all(greaterThan(ru,vec2(.01)))&&all(lessThan(ru,vec2(.99)))){ rp=texture2D(uRip,ru); float ex=1./${RIP}.,cs=${(RSIZE / RIP).toFixed(5)}*2.;
            sl+=clamp(vec2(texture2D(uRip,ru+vec2(ex,0.)).r-texture2D(uRip,ru-vec2(ex,0.)).r,texture2D(uRip,ru+vec2(0.,ex)).r-texture2D(uRip,ru-vec2(0.,ex)).r)/cs*1.5,-.7,.7); }
          vec4 fi=vec4(0); vec2 fu=(g-uFinC)/${FSIZE}.+.5; if(dist<110.&&all(greaterThan(fu,vec2(.01)))&&all(lessThan(fu,vec2(.99)))){ fi=texture2D(uFin,fu); float ex=1./${FIN}.; fi.a=smoothstep(110.,35.,dist);
            sl+=clamp(vec2(texture2D(uFin,fu+vec2(ex,0.)).r-texture2D(uFin,fu-vec2(ex,0.)).r,texture2D(uFin,fu+vec2(0.,ex)).r-texture2D(uFin,fu-vec2(0.,ex)).r)*${(FIN / FSIZE / 2).toFixed(3)},-1.1,1.1)*fi.a; }
          vec3 N=normalize(vec3(-sl.x,1.,-sl.y)); float nv=dot(N,V); if(nv<.02){ N=normalize(N+V*(.02-nv)); nv=.02; }
          vec3 L=uSunDir; float sh=dist<260.?shadow(vW+vec3(0.,.05,0.)):1.;
          float ro=clamp(sqrt(.0022+var*1.5),.045,.5);
          float F=.02+.98*pow(1.-nv,5.)/(1.+18.*ro*ro);
          vec3 R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R);
          vec3 rc=textureLod(uSkyLow,skyUV(R),clamp(ro*7.,0.,4.)).rgb;
          rc=mix(rc,fogCol(R),exp(-R.y*18.)*.5);
          #ifdef SSR
          if(dist<420.){ vec3 o=(viewMatrix*vec4(vW,1.)).xyz,rd=normalize((viewMatrix*vec4(reflect(-V,normalize(mix(mix(N,normalize(vec3(-vS.x,1.,-vS.y)),.74),vec3(0,1,0),mix(.12,.8,smoothstep(12.,110.,dist))))),0.)).xyz); float t=.22,hit=0.,pt=0.; vec2 hu=vec2(0);
            for(int i=0;i<30;i++){ vec3 p=o+rd*t; if(p.z>-.1) break; vec4 q=uProj*vec4(p,1.); vec2 uv=q.xy/q.w*.5+.5; if(uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.) break; float sz=vz(uv); float dz=-p.z-sz; if(dz>0.&&dz<3.+t*.8&&sz<2000.){ float lo=pt,hi=t; for(int k=0;k<5;k++){ float mt=(lo+hi)*.5; vec3 pm=o+rd*mt; vec4 qm=uProj*vec4(pm,1.); vec2 um=qm.xy/qm.w*.5+.5; if(-pm.z-vz(um)>0.){ hi=mt; uv=um; } else lo=mt; } hu=uv; float er=abs(-(o+rd*hi).z-vz(uv)); hit=1.-smoothstep(.3+hi*.04,1.2+hi*.16,er); if(hit>.01) break; hit=0.; } pt=t; t*=1.17; t+=.1; }
            if(hit>0.){ vec2 bl=vec2(.0011,.0026)*clamp(t*.12,.6,2.2); vec2 ed=smoothstep(vec2(0.),vec2(.08),hu)*smoothstep(vec2(1.),vec2(.92),hu); rc=mix(rc,min((textureLod(uPre,hu,0.).rgb*2.+textureLod(uPre,hu+bl,0.).rgb+textureLod(uPre,hu-bl,0.).rgb+textureLod(uPre,hu+bl*vec2(1.,-1.),0.).rgb+textureLod(uPre,hu+bl*vec2(-1.,1.),0.).rgb)/6.,vec3(8.)),ed.x*ed.y*hit*mix(.92,.6,smoothstep(40.,300.,dist))); } }
          #endif
          // Refracción y absorción
          float sz=vz(suv),th=sz-vVZ; vec2 ruv=suv+N.xz*vec2(.045,.06)*clamp(th*.35,0.,1.)*clamp(9./dist,.05,1.); float rz=vz(ruv); if(rz<vVZ){ ruv=suv; rz=sz; } float thick=max(rz-vVZ,0.);
          vec3 ab=exp(-thick*vec3(.42,.115,.085)); vec3 bed=textureLod(uPre,ruv,0.).rgb;
          vec3 sun=uSunCol*(.35+.65*sh); vec3 sc=vec3(.0035,.028,.034); float hgt=max(vW.y+uSea*.4,0.);
          float k1=hgt*pow(max(dot(vec3(L.x,0.,L.z),-V),0.),4.)*pow(.5-.5*dot(L,N),2.);
          vec3 body=sc*(uAmb*2.6+sun*(.12+.34*nv*nv))+vec3(.006,.085,.07)*sun*k1*.85*sh+vec3(.004,.05,.045)*sun*clamp(-rp.r,0.,.6)*.06;
          vec3 col=mix(body,bed,ab*step(thick,60.));
          // Sol: GGX con la varianza del oleaje, para que el destello se deshaga a lo lejos
          vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),al=ro*ro+.0006,d2=nh*nh*(al*al-1.)+1.; float D=al*al/(3.14159*d2*d2); float nl=max(dot(N,L),0.);
          float FS=.02+.98*pow(1.-max(dot(V,H),0.),5.); vec3 spec=uSunCol*min(D*FS*.25/max(nl*(1.-al*.5)+al*.5,.05)/max(nv,.08),90.)*nl*sh;
          col=mix(col,rc,F)+spec;
          // Espuma: crestas que rompen, estelas y orillas
          float fz=texture2D(uFoam,g/11.3+vec2(uTime*.006,0.)).r*.6+texture2D(uFoam,m*g/3.7-vec2(0.,uTime*.01)).r*.4;
          float cap=smoothstep(.74-.05*uSea,.36,vS.z)*1.15+smoothstep(.34,.95,(a.w+b.w)*.55)*.0; cap*=smoothstep(.35,.9,uSea);
          cap+=smoothstep(.52,.9,length(a.xy+b.xy*m)*2.2)*.22*smoothstep(.6,1.4,uSea);
          float sr=mix(.22,2.6,smoothstep(45.,150.,dist)); float shore=(th>0.&&dist<900.)?smoothstep(sr,.0,th)*mix(.7,1.,smoothstep(45.,150.,dist))*(.62+.38*sin(th*3.2-uTime*1.7+fz*4.)):0.;
          float dth=fwidth(th); shore*=smoothstep(0.,.05+dth*1.5,th)*smoothstep(.3,.05,dth*clamp(12./dist,.05,1.))*.8; float fa=clamp(cap+min(rp.b,.86+.1*rp.b)+shore,0.,1.25); float fm=smoothstep(1.02-fa,1.38-fa*.92,fz)*smoothstep(0.,.18,fa);
          fm=mix(fm,fa*.55,smoothstep(120.,420.,dist));
          // Espuma fina: burbujas y encaje pequeño donde bate la pala
          if(fi.b>.01){ float z1=texture2D(uFoam,g/1.45).r,z2=texture2D(uFoam,m*g/.53).r,bz=z1*.55+z2*.45,fb=min(fi.b*1.6,.9+.25*smoothstep(.55,1.5,fi.b))*fi.a; float ff=smoothstep(.86-fb*.72,1.02-fb*.6,bz)*smoothstep(0.,.1,fb); fm=max(fm,ff*.93); col+=vec3(.012,.075,.07)*sun*min(fb,1.)*.28*(1.-ff); }
          vec3 fcol=vec3(.86,.9,.92)*(uAmb*1.25+uSunCol*.3*max(dot(normalize(mix(N,vec3(0,1,0),.4)),L),0.)*sh);
          col=mix(col,fcol,clamp(fm,0.,.96)); col+=vec3(.01,.06,.06)*sun*rp.b*.1*(1.-fm);
          gl_FragColor=vec4(applyFog(col,vW),1.);
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  private grid(q: number) {
    const A = [256, 384, 640][q], R = [150, 230, 380][q], R0 = 0.4, RM = 9500, pos = new Float32Array((A + 1) * (R + 1) * 3), idx = new Uint32Array(A * R * 6);
    let n = 0; const rad = (j: number) => { const f = j / R; return R0 + (RM - R0) * (0.0105 * f + 0.9895 * f ** 6.2); };
    for (let j = 0; j <= R; j++) { const r = rad(j), cell = Math.max(rad(j + 1) - r, (r * 6.283) / A); for (let i = 0; i <= A; i++) { const t = (i / A) * Math.PI * 2; pos[n++] = Math.sin(t) * r; pos[n++] = cell; pos[n++] = Math.cos(t) * r; } }
    n = 0; for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx[n++] = a; idx[n++] = b; idx[n++] = a + 1; idx[n++] = a + 1; idx[n++] = b; idx[n++] = b + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
  }
  setQuality(q: number) { this.mesh.geometry.dispose(); this.mesh.geometry = this.grid(q); this.mesh.material.defines = q > 0 ? { SSR: '' } : {}; this.mesh.material.needsUpdate = true; }
  /** Empuja el agua en un punto: estelas, salpicaduras, cascos. */
  stamp(x: number, z: number, r: number, h: number, foam: number, yaw = 0, len = r) { if (this.stamps.length < this.MAXS) this.stamps.push({ x, z, r, len, yaw, h, foam }); }

  /** Lo mismo que stamp pero en la malla fina que acompaña al barco. */
  fine(x: number, z: number, r: number, h: number, foam: number, yaw = 0, len = r) { if (this.fines.length < this.MAXS && Math.abs(x - this.ff.x) < FSIZE * 0.47 && Math.abs(z - this.ff.y) < FSIZE * 0.47) this.fines.push({ x, z, r: Math.max(r, 0.06), len: Math.max(len, 0.06), yaw, h, foam }); }
  /** Remolino que gira, arrastra la espuma y se apaga solo. */
  swirl(x: number, z: number, g: number, r: number) { if (Math.abs(x - this.ff.x) > FSIZE * 0.45 || Math.abs(z - this.ff.y) > FSIZE * 0.45) return; if (this.vort.length >= NV) this.vort.shift(); this.vort.push({ x, z, g, r, t: 0 }); }
  private put(list: Stamp[], to: THREE.WebGLRenderTarget, cx: number, cz: number, size: number) {
    const M = new THREE.Matrix4(), at = this.stampMesh.geometry.getAttribute('aS') as THREE.InstancedBufferAttribute, k = 2 / size; list.forEach((s, i) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); M.set(c * s.r * k, n * s.len * k, 0, (s.x - cx) * k, -n * s.r * k, c * s.len * k, 0, (s.z - cz) * k, 0, 0, 1, 0, 0, 0, 0, 1); this.stampMesh.setMatrixAt(i, M); at.setXY(i, s.h, s.foam); });
    this.stampMesh.count = list.length; this.stampMesh.instanceMatrix.needsUpdate = true; at.needsUpdate = true; const ac = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(to); this.r.render(this.stampScene, this.stampCam); this.r.autoClear = ac; list.length = 0;
  }
  update(dt: number, t: number, focus: THREE.Vector3, cam: THREE.PerspectiveCamera) {
    swell.tick(t); this.u.uSea.value = swell.sea;
    for (const d of this.det) {
      const P = d.p.u.uP.value as number[], k0 = (d.p as unknown as { k0: number }).k0;
      for (let i = 0; i < ND; i++) { const kk = Math.hypot(d.w[i * 4], d.w[i * 4 + 1]) * k0; P[i] = (d.w[i * 4 + 3] - Math.sqrt(G * kk + 7.4e-5 * kk ** 3) * t) % (2 * Math.PI); }
      d.p.render(this.r, d.rt);
    }
    // Simulación de ondas y espuma a paso fijo
    const cell = RSIZE / RIP, cx = Math.round(focus.x / cell) * cell, cz = Math.round(focus.z / cell) * cell;
    this.acc = Math.min(this.acc + dt, 1 / 20); let first = true; const fcell = FSIZE / FIN, fx = Math.round(focus.x / fcell) * fcell, fz = Math.round(focus.z / fcell) * fcell; this.ff.set(fx, fz); this.fineLive = this.fines.length || this.vort.length ? 6 : this.fineLive - dt;
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      (this.ripP.u.uOff.value as THREE.Vector2).set((cx - this.center.x) / RSIZE, (cz - this.center.y) / RSIZE); this.center.set(cx, cz);
      this.ripP.u.uR.value = this.rip[0].texture; this.ripP.render(this.r, this.rip[1]); this.rip.reverse();
      if (first && this.stamps.length) this.put(this.stamps, this.rip[0], cx, cz, RSIZE);
      if (this.fineLive > 0) { const F = this.finP.u; (F.uOff.value as THREE.Vector2).set((fx - this.fc.x) / FSIZE, (fz - this.fc.y) / FSIZE); this.fc.set(fx, fz); (F.uC.value as THREE.Vector2).set(fx, fz); let n = 0; for (const v of this.vort) { v.t += 1 / 60; const k = Math.exp(-v.t * 1.05) * smooth(0, 0.12, v.t); (F.uV.value as THREE.Vector4[])[n++].set(v.x, v.z, v.g * k, v.r * (1 + v.t * 0.14)); if (this.fines.length < this.MAXS) this.fines.push({ x: v.x, z: v.z, r: v.r * 0.42, len: v.r * 0.42, yaw: 0, h: -0.0016 * Math.abs(v.g) * k, foam: 0.006 * k }); } this.vort = this.vort.filter(v => v.t < 3.6); F.uN.value = n;
        F.uR.value = this.fin[0].texture; this.finP.render(this.r, this.fin[1]); this.fin.reverse(); if (this.fines.length) this.put(this.fines, this.fin[0], fx, fz, FSIZE); }
      first = false;
    }
    this.r.setRenderTarget(null);
    this.u.uRip.value = this.rip[0].texture; (this.u.uRipC.value as THREE.Vector2).copy(this.center); this.u.uFin.value = this.fin[0].texture; (this.u.uFinC.value as THREE.Vector2).copy(this.fc);
    (this.u.uCenter.value as THREE.Vector2).set(cam.position.x, cam.position.z);
    (this.u.uProj.value as THREE.Matrix4).copy(cam.projectionMatrix); (this.u.uProjI.value as THREE.Matrix4).copy(cam.projectionMatrixInverse);
  }
}
