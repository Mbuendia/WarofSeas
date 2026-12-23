import * as THREE from 'three';
import { FOG_U, GLSL_COMMON, GLSL_FOG, Pass, U, bake, clamp, hdrRT, lerp, smooth } from './shared';

const ATMO = /* glsl */`
uniform vec3 uSd,uMd,uSk,uMk; // dirección y fuerza del sol y de la luna
vec2 rsi(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; if(h<0.) return vec2(1e9,-1e9); h=sqrt(h); return vec2(-b-h,-b+h); }
vec3 scat(vec3 rd,vec3 uSd){
  const float R=6371e3,A=6471e3; const vec3 kR=vec3(5.5e-6,13e-6,22.4e-6); const float kM=9e-6;
  vec3 o=vec3(0,R+60.,0); float tmax=rsi(o,rd,A).y; vec2 pl=rsi(o,rd,R); if(pl.x>0.) tmax=min(tmax,pl.x);
  float st=tmax/18.,oR=0.,oM=0.,t=0.; vec3 tR=vec3(0),tM=vec3(0);
  float mu=dot(rd,uSd),g=.78,pR=3./(16.*3.14159)*(1.+mu*mu),pM=3./(8.*3.14159)*((1.-g*g)*(mu*mu+1.))/(pow(1.+g*g-2.*mu*g,1.5)*(2.+g*g));
  for(int i=0;i<18;i++){
    vec3 p=o+rd*(t+st*.5); float h=length(p)-R; float dR=exp(-h/8e3)*st,dM=exp(-h/1.2e3)*st; oR+=dR;oM+=dM;
    float js=rsi(p,uSd,A).y/6.,jt=0.,jR=0.,jM=0.;
    for(int j=0;j<6;j++){ vec3 q=p+uSd*(jt+js*.5); float jh=max(length(q)-R,0.); jR+=exp(-jh/8e3)*js; jM+=exp(-jh/1.2e3)*js; jt+=js; }
    vec3 a=exp(-(kM*1.1*(oM+jM)+kR*(oR+jR))); tR+=dR*a; tM+=dM*a; t+=st;
  }
  return 20.*(pR*kR*tR+pM*kM*tM);
}
/** Cielo despejado: lo que dispersa el sol, lo que dispersa la luna y el fondo de la noche. */
vec3 atmo(vec3 rd){ vec3 c=vec3(0); if(uSk.x>0.) c+=scat(rd,uSd)*uSk; if(uMk.z>0.) c+=scat(rd,uMd)*uMk+vec3(.05,.085,.16)*uMk*(.35+.65*exp(-max(rd.y,0.)*3.)); return c; }
vec3 dirOf(vec2 uv){ float a=(uv.x-.5)*6.2831853,e=uv.y*uv.y*1.5707963; return vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e)); }
`;
const CLOUD = /* glsl */`
precision highp sampler3D;
uniform sampler3D uN3; uniform float uT,uCover; uniform vec3 uSC,uKd;
const float H1=900.,H2=2500.,R=6371e3;
float shell(float s,float h){ float b=R*s; return -b+sqrt(b*b+2.*R*h+h*h); }
float dens(vec3 p,float alt,bool fine){
  float h=clamp((alt-H1)/(H2-H1),0.,1.); vec3 w=vec3(uT*9.,0.,uT*6.);
  float cov=texture(uN3,vec3((p.xz+w.xz)/31000.,.37)).r; cov=smoothstep(.62-uCover*.42,.98-uCover*.3,cov+.12);
  float base=texture(uN3,(p+w)/vec3(7200.,5200.,7200.)).r;
  float prof=smoothstep(0.,.14,h)*smoothstep(1.,.25+.4*cov,h);
  float d=base*prof-(1.-cov*.78); if(d<=0.) return 0.;
  if(fine){ vec4 n=texture(uN3,(p+w*1.3)/1300.); d-=(n.g*.62+n.b*.38)*.2*(1.-d); }
  return max(d,0.)*3.2;
}
void main(){
  vec3 rd=dirOf(vUv); vec3 sky=atmo(rd); vec3 col=vec3(0); float T=1.;
  float s=max(rd.y,.004); float t0=shell(s,H1),t1=min(shell(s,H2),t0+14000.);
  if(t0<90000.){
    const int N=44; float st=(t1-t0)/float(N),t=t0+st*h21(gl_FragCoord.xy); float mu=dot(rd,uKd);
    float ph=mix(.0796*(1.-.5)/pow(1.+.5-1.4*mu*.72,1.5)*2.4,.09,.35)+.35*pow(max(mu,0.),40.);
    vec3 amb=atmo(vec3(0,1,0))*2.4+vec3(.05,.06,.07)*uSk.x;
    float far=0.;
    for(int i=0;i<N;i++){
      if(T<.02) break; vec3 p=rd*t; float alt=p.y+dot(p.xz,p.xz)/(2.*R); float d=dens(p,alt,true);
      if(d>.001){
        float od=0.; for(int j=1;j<=5;j++){ float l=float(j*j)*26.; vec3 q=p+uKd*l; od+=dens(q,q.y+dot(q.xz,q.xz)/(2.*R),j<3)*l*.45; }
        float a=1.-exp(-d*st*.016); float lit=exp(-od*.016)*.75+exp(-od*.004)*.25; lit*=1.-exp(-d*9.)*.35;
        float hh=clamp((alt-H1)/(H2-H1),0.,1.);
        vec3 c=uSC*lit*ph*2.6+amb*(.35+.65*hh); col+=T*a*c; far+=T*a*t; T*=1.-a;
      }
      t+=st;
    }
    float w=1.-T; if(w>.001){ float dist=far/w; float k=exp(-dist/42000.); col=mix(sky*w,col,k); }
  }
  gl_FragColor=vec4(sky*T+col,T);
}`;

export class Sky {
  dome: THREE.Mesh; envScene = new THREE.Scene(); env: THREE.Texture | null = null;
  sun = new THREE.DirectionalLight(0xffffff, 8);
  private a = hdrRT(3072, 640, { wrapS: THREE.RepeatWrapping }); private b = hdrRT(3072, 640, { wrapS: THREE.RepeatWrapping }); private c = hdrRT(3072, 640, { wrapS: THREE.RepeatWrapping });
  private low = hdrRT(512, 128, { wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  private fogRT = hdrRT(256, 64, { wrapS: THREE.RepeatWrapping });
  private cloud: Pass; private fogP: Pass; private lowP: Pass; private strip = 0; private pm: THREE.PMREMGenerator; private envRT: THREE.WebGLRenderTarget | null = null; private envAge = 99;
  day = 0.34; cover = 0.3; private sd = new THREE.Vector3();
  /** Sol y luna de verdad; `sd` es el que alumbra en cada momento. */ private sunV = { value: new THREE.Vector3() }; private moonV = { value: new THREE.Vector3(0, 1, 0) }; private sunK = { value: new THREE.Vector3(1, 1, 1) }; private moonK = { value: new THREE.Vector3() }; private look = { value: new THREE.Vector4(0, 0.02, 0, 1) };
  private bS = { value: new THREE.Vector3() }; private bM = { value: new THREE.Vector3() }; private bSk = { value: new THREE.Vector3() }; private bMk = { value: new THREE.Vector3() };
  /** De 0 (día) a 1 (noche cerrada). */ night = 0;
  /** Presagio: con 1 cae la noche aunque sea mediodía y la luna llena se pone sobre ti, hacia el rumbo `omenAz`. */ omen = 0; omenAz = 0; /** Altura de esa luna, en radianes. */ omenEl = 0.92;
  private bakeSun = { value: new THREE.Vector3() }; private bakeCol = { value: new THREE.Color() };
  readonly STRIPS = 48;

  constructor(private r: THREE.WebGLRenderer) {
    const N = 64, atlas = bake(r, /* glsl */`
      float hh(vec3 p,float per){ p=mod(p,per); p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      vec3 h3(vec3 p,float per){ return vec3(hh(p,per),hh(p+7.3,per+0.),hh(p+13.7,per+0.)); }
      float vn3(vec3 p,float per){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float r=0.; for(int k=0;k<8;k++){ vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1); vec3 w=mix(1.-f,f,o); r+=w.x*w.y*w.z*hh(i+o,per);} return r; }
      float wo(vec3 p,float per){ vec3 i=floor(p),f=fract(p); float m=1.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z); vec3 c=mod(i+o,per); vec3 d=o+vec3(hh(c,per),hh(c+.37,per+99.),hh(c+.71,per+77.))-f; m=min(m,dot(d,d)); } return 1.-sqrt(m); }
      void main(){ vec2 px=floor(vUv*512.); vec2 c=floor(px/64.); vec3 p=vec3(mod(px,64.)+.5,c.y*8.+c.x+.5)/64.;
        float pe=vn3(p*4.,4.)*.5+vn3(p*8.,8.)*.27+vn3(p*16.,16.)*.15+vn3(p*32.,32.)*.08;
        float w1=wo(p*4.,4.)*.62+wo(p*8.,8.)*.26+wo(p*16.,16.)*.12; float b=clamp(pe*.55+w1*.62,0.,1.);
        gl_FragColor=vec4(b,wo(p*6.,6.)*.6+wo(p*12.,12.)*.4,wo(p*20.,20.),pe); }`, 512, 512);
    const vol = new Uint8Array(N * N * N * 4);
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) {
      const src = (((z >> 3) * 64 + y) * 512 + (z & 7) * 64) * 4;
      vol.set(atlas.subarray(src, src + N * 4), (z * N * N + y * N) * 4);
    }
    const n3 = new THREE.Data3DTexture(vol, N, N, N);
    n3.wrapS = n3.wrapT = n3.wrapR = THREE.RepeatWrapping; n3.minFilter = n3.magFilter = THREE.LinearFilter; n3.needsUpdate = true;
    const T = { value: 0 }, cov = { value: 0.55 };
    this.cloud = new Pass(GLSL_COMMON + ATMO + CLOUD, { uKd: this.bakeSun, uSd: this.bS, uMd: this.bM, uSk: this.bSk, uMk: this.bMk, uSC: this.bakeCol, uN3: { value: n3 }, uT: T, uCover: cov });
    this.fogP = new Pass(GLSL_COMMON + ATMO + 'void main(){ gl_FragColor=vec4(atmo(dirOf(vUv)),1.); }', { uSd: this.sunV, uMd: this.moonV, uSk: this.sunK, uMk: this.moonK });
    this.lowP = new Pass('uniform sampler2D uSkyA,uSkyB; uniform float uSkyMix; void main(){ gl_FragColor=mix(texture2D(uSkyA,vUv),texture2D(uSkyB,vUv),uSkyMix); }', { uSkyA: U.uSkyA, uSkyB: U.uSkyB, uSkyMix: U.uSkyMix });
    U.uSkyFog.value = this.fogRT.texture; U.uSkyLow.value = this.low.texture;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { uSkyA: U.uSkyA, uSkyB: U.uSkyB, uSkyMix: U.uSkyMix, uMoon: this.moonV, uLook: this.look, uTime: U.uTime, ...FOG_U() },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
      fragmentShader: GLSL_COMMON + GLSL_FOG + /* glsl */`
        uniform sampler2D uSkyA,uSkyB; uniform float uSkyMix,uTime; uniform vec3 uMoon; uniform vec4 uLook; varying vec3 vD; // uLook: noche, radio de la luna, presagio y si alumbra el sol
        float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
        void main(){ vec3 d=normalize(vD); vec2 uv=skyUV(d);
          vec4 s=mix(textureLod(uSkyA,uv,0.),textureLod(uSkyB,uv,0.),uSkyMix);
          float m=dot(d,uSunDir); float disc=smoothstep(.99985,.99994,m)*60.+pow(max(m,0.),1800.)*3.+pow(max(m,0.),220.)*.22;
          vec3 c=s.rgb*mix(vec3(1.),uTint,.7)+uSunCol*disc*s.a*s.a*uLook.w;
          if(uLook.x>.01){ // estrellas y luna llena con sus mares
            vec3 q=d*170.,ce=floor(q); float h=h31(ce); if(h>.972){ vec3 o=vec3(h31(ce+3.),h31(ce+5.),h31(ce+9.))*.5+.25; float b=smoothstep(.2,.03,length(q-ce-o)); c+=mix(vec3(.7,.82,1.),vec3(1.,.86,.66),h31(ce+1.))*b*(.12+pow(h31(ce+7.),7.)*1.9)*(.75+.25*sin(uTime*(2.+h*3.)+h*900.))*s.a*s.a*uLook.x; }
            float mm=dot(d,uMoon); if(mm>.9){ vec3 X=normalize(cross(vec3(0,1,0),uMoon)),Y=cross(uMoon,X); vec2 p=vec2(dot(d,X),dot(d,Y))/uLook.y; float r=length(p); float cut=min(s.a*1.25,1.);
              float hal=exp(-max(r-1.,0.)*1.1)*.2+exp(-max(r-1.,0.)*.22)*.07; c+=vec3(.66,.8,1.)*hal*uLook.x*(.35+.65*cut)*(1.+uLook.z*.6)*smoothstep(.9,.97,mm);
              if(r<1.02){ float ma=fbm(p*1.7+vec2(4.2,1.3)),cr=fbm(p*6.+9.); float al=mix(1.,.5,smoothstep(.42,.66,ma))*(.86+.28*cr); c=mix(c,vec3(1.,.96,.87)*al*(.86+.14*sqrt(max(1.-r*r,0.)))*2.4,smoothstep(1.02,.97,r)*cut*uLook.x); } } }
          c=mix(c,fogCol(d),exp(-max(d.y,0.)*26.)*.96);
          gl_FragColor=vec4(c,1.); }`,
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 2;
    const envDome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { uSkyLow: U.uSkyLow },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: GLSL_COMMON + 'uniform sampler2D uSkyLow; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=min(textureLod(uSkyLow,skyUV(vec3(d.x,abs(d.y),d.z)),1.).rgb,vec3(6.)); if(d.y<0.) c=mix(c,vec3(.02,.05,.06)+c*.25,smoothstep(0.,.12,-d.y)); gl_FragColor=vec4(c,1.); }',
    }));
    this.envScene.add(envDome); this.pm = new THREE.PMREMGenerator(r);
    const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.set(4096, 4096); s.bias = -0.0004; s.normalBias = 0.06; s.radius = 2;
    this.setSun(); this.full();
  }
  /** Día y noche: cerca de un tercio del ciclo es de noche, con luna llena. Lo que alumbra pasa del sol a la luna justo cuando ninguno de los dos da luz. */
  private setSun() {
    const w = this.day * Math.PI * 2, e = lerp(lerp(-0.22 + 0.97 * (0.5 - 0.5 * Math.cos(w)), 0.035, this.dusk), -0.24, this.omen), az = 0.95 + Math.sin(w) * 0.75, dir = (v: THREE.Vector3, a: number, h: number) => v.set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h));
    const S = dir(this.sunV.value, az, e), M = dir(this.moonV.value, az + 2.5, 0.5 + 0.22 * Math.cos(w)); if (this.omen > 0) M.lerp(dir(this.tmp, this.omenAz, this.omenEl), smooth(0, 1, this.omen)).normalize();
    const day = smooth(-0.17, 0.12, e), sunUp = smooth(-0.02, 0.05, e), moonUp = smooth(-0.03, -0.13, e), sol = e > -0.025; this.night = moonUp; this.sd.copy(sol ? S : M); U.uSunDir.value.copy(this.sd);
    const am = (h: number) => 1 / (Math.sin(h) + 0.15 * Math.pow(93.885 - (90 - h * 57.2958), -1.253)), a = am(sol ? Math.max(0, e) : 0.8), tr = (b: number) => Math.exp(-b * 8000 * a - 9e-6 * 1200 * 1.1 * a);
    const sy = Math.max(0, S.y), A = U.uAmb.value, g = 1 + this.omen * 0.25; A.setRGB(0.3 + 0.35 * sy, 0.4 + 0.5 * sy, 0.5 + 0.75 * sy).multiplyScalar(day * (1 - 0.5 * this.dusk)); A.r += 0.15 * (1 - day) * g; A.g += 0.22 * (1 - day) * g; A.b += 0.33 * (1 - day) * g;
    const k = sol ? 10.5 * (1 - 0.35 * this.dusk) * sunUp : 4.2 * moonUp * g, C = U.uSunCol.value; if (sol) C.setRGB(tr(5.5e-6) * k, tr(13e-6) * k, tr(22.4e-6) * k); else C.setRGB(0.6 * k, 0.8 * k, k);
    this.sun.color.copy(C).multiplyScalar(1 / Math.max(k, 1e-4)); this.sun.intensity = k; this.sunK.value.setScalar(e < -0.2 ? 0 : smooth(-0.2, -0.05, e)); const m = 0.17 * moonUp; this.moonK.value.set(m * 0.62, m * 0.85, m * 1.1); this.look.value.set(moonUp, lerp(0.024, 0.043, this.omen), this.omen, sol ? 1 : 0);
  }
  private tmp = new THREE.Vector3();
  private startBake() { this.strip = 0; this.bakeSun.value.copy(this.sd); this.bakeCol.value.copy(U.uSunCol.value); this.bS.value.copy(this.sunV.value); this.bM.value.copy(this.moonV.value); this.bSk.value.copy(this.sunK.value); this.bMk.value.copy(this.moonK.value); this.cloud.u.uT.value = U.uTime.value; this.cloud.u.uCover.value = this.cover; }
  private bakeStrip(i: number) {
    const w = this.c.width / this.STRIPS; this.c.scissorTest = true; this.c.scissor.set(i * w, 0, w, this.c.height); this.cloud.render(this.r, this.c);
  }
  /** Horneado completo (carga y saltos de escena). */
  full() {
    for (let k = 0; k < 2; k++) { this.startBake(); for (let i = 0; i < this.STRIPS; i++) this.bakeStrip(i); this.swap(); }
    this.startBake(); this.lowAndFog(); this.updateEnv();
  }
  private swap() { const t = this.a; this.a = this.b; this.b = this.c; this.c = t; U.uSkyA.value = this.a.texture; U.uSkyB.value = this.b.texture; U.uSkyMix.value = 0; }
  private lowAndFog() { this.fogP.render(this.r, this.fogRT); this.lowP.render(this.r, this.low); this.r.setRenderTarget(null); }
  private updateEnv() {
    const old = this.envRT; this.envRT = this.pm.fromScene(this.envScene, 0, 0.1, 100); this.env = this.envRT.texture; old?.dispose(); this.envAge = 0;
  }
  update(dt: number, focus: THREE.Vector3, scene: THREE.Scene, reach: number) {
    this.day = (this.day + dt / 900) % 1; this.setSun();
    this.bakeStrip(this.strip++); U.uSkyMix.value = clamp(this.strip / this.STRIPS);
    if (this.strip >= this.STRIPS) { this.swap(); this.startBake(); this.envAge++; if (this.envAge > 5) this.updateEnv(); }
    this.lowAndFog(); scene.environment = this.env;
    // Sombras: un cuadrado alrededor del barco, encajado a texeles para que no tiemble.
    const cam = this.sun.shadow.camera; if (cam.right !== reach) { cam.left = -reach; cam.right = reach; cam.top = reach; cam.bottom = -reach; cam.near = 1; cam.far = 700; cam.updateProjectionMatrix(); }
    const texel = (reach * 2) / this.sun.shadow.mapSize.x, z = this.sd, x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    const fx = Math.round(focus.dot(x) / texel) * texel, fy = Math.round(focus.dot(y) / texel) * texel, fz = focus.dot(z);
    const p = new THREE.Vector3().addScaledVector(x, fx).addScaledVector(y, fy).addScaledVector(z, fz);
    this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(z, 320); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld();
  }
  /** Caída de la tarde para la victoria (0 = hora normal, 1 = sol en el horizonte). */
  dusk = 0;
  setCover(c: number) { this.cover = c; }
  get golden() { return Math.max(this.night, 1 - smooth(0.1, 0.45, this.sunV.value.y)); }
}
