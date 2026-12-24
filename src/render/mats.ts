import * as THREE from 'three';
import { FACTIONS, type FactionId } from '../core/config';
import { FOG_U, GLSL_COMMON, GLSL_FOG, U, bake } from './shared';

/** Capas de la textura de materiales. */
export const M = { madera: 0, hierro: 1, cuerda: 2, lona: 3, piedra: 4, yeso: 5, teja: 6, piel: 7, paja: 8, acero: 9, costra: 10, ventosa: 11, quitina: 12 } as const;
export const MAXH = 28, MAXG = 128;

export function initMaterials(r: THREE.WebGLRenderer) {
  const S = 512, N = 13, data = new Uint8Array(S * S * 4 * N);
  for (let l = 0; l < N; l++) data.set(bake(r, /* glsl */`
    #define LAYER ${l}
    float pv(vec2 p,vec2 n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(mod(i,n)),h21(mod(i+vec2(1,0),n)),f.x),mix(h21(mod(i+vec2(0,1),n)),h21(mod(i+vec2(1,1),n)),f.x),f.y); }
    float pf(vec2 u,vec2 n){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*pv(u*n+float(i)*7.,n); n*=2.; a*=.5; } return s; }
    vec3 H(vec2 u){ u=fract(u);
      #if LAYER==0
        float w=pf(u,vec2(2,5))*.05; float g=pv(vec2(u.x*5.,(u.y+w)*70.),vec2(5,70))*.5+pv(vec2(u.x*9.,(u.y+w*1.3)*150.),vec2(9,150))*.3+pv(vec2(u.x*22.,u.y*256.),vec2(22,256))*.2;
        float ring=.5+.5*sin((u.y+w*2.4)*6.2831*17.); float cr=smoothstep(.79,.9,pv(vec2(u.x*3.,(u.y+w)*46.),vec2(3,46)));
        vec2 k=u*vec2(2,4); vec2 ki=floor(k); vec2 kp=fract(k)-.25-.5*h22(ki+3.); float kn=smoothstep(.11,.02,length(kp*vec2(1.,.55)))*step(.62,h21(ki+9.));
        float h=g*.7+ring*.18-cr*.6-kn*.35; return vec3(h*.55,.34+g*.26+ring*.07-cr*.24-kn*.2+pf(u,vec2(3,3))*.12,.62+g*.25);
      #elif LAYER==1
        float d=0.; for(int i=0;i<2;i++){ float n=i==0?9.:17.; vec2 p=u*n,c=floor(p); float m=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); m=min(m,length(o+h22(mod(c+o,n)+float(i)*5.)-fract(p))); } d+=smoothstep(0.,.8,m)*(i==0?.6:.4); }
        float ru=smoothstep(.5,.72,pf(u,vec2(6,6))); return vec3(d*.35+pf(u,vec2(40,40))*.12,.5-ru*.14+d*.08,.38+ru*.45);
      #elif LAYER==2
        float s=u.y*4.+u.x*6.; float f=abs(fract(s)-.5)*2.; float t=sqrt(max(1.-f*f,0.)); float z=pv(vec2(s*9.,u.x*60.-u.y*20.),vec2(54,60)); return vec3(t*.9+z*.12,.3+t*.22+z*.08,.95);
      #elif LAYER==3
        vec2 p=u*110.; float wv=(sin(p.x*6.2831)*.5+.5)*step(.5,fract(p.y*.5))+(sin(p.y*6.2831)*.5+.5)*(1.-step(.5,fract(p.y*.5))); float st=pf(u,vec2(3,3)); return vec3(wv*.12+pf(u,vec2(7,5))*.35,.42+st*.18+wv*.03,.9);
      #elif LAYER==4
        vec2 q=u*vec2(5,9); q.x+=.5*mod(floor(q.y),2.); q+=(vec2(pv(u*12.,vec2(12)),pv(u*12.+4.,vec2(12)))-.5)*.22; vec2 c=floor(q),f=fract(q); float e=min(min(f.x,1.-f.x)*1.7,min(f.y,1.-f.y)); float b=smoothstep(.02,.17,e); float id=h21(mod(c,vec2(5,9))); float n=pf(u,vec2(14,14)); return vec3(b*.8+n*.45,(.3+id*.22)*mix(.5,1.,b)+n*.12,.85+.1*n);
      #elif LAYER==5
        float n=pf(u,vec2(5,5)),n2=pf(u,vec2(28,28)); float c=smoothstep(.028,.0,abs(pf(u,vec2(4,4))-.5))*smoothstep(.5,.65,pf(u+.3,vec2(3,3))); return vec3(n*.5+n2*.25-c*.5,.42+n*.14-c*.2,.92);
      #elif LAYER==6
        vec2 q=u*vec2(12,8); float row=floor(q.y); q.x+=.5*mod(row,2.); float cx=fract(q.x)-.5,fy=fract(q.y); float arc=sqrt(max(.25-cx*cx,0.))*2.; float lip=smoothstep(0.,.12,fy)*.4+(1.-fy)*.5; float id=h21(mod(vec2(floor(q.x),row),vec2(12,8))); return vec3(arc*.9+lip*.9+pf(u,vec2(20,20))*.2,(.28+id*.28)*mix(.45,1.,arc)*mix(.55,1.,smoothstep(0.,.16,fy)),.85);
      #elif LAYER==7
        float n=pf(u,vec2(20,20)); return vec3(n*.25,.44+n*.12,.88);
      #elif LAYER==9
        // plancha de acero pintada: costuras cada metro y doble fila de remaches
        vec2 q=u*vec2(2.,2.),f=fract(q); float id=h21(mod(floor(q),2.)+3.); vec2 e=min(f,1.-f); float seam=smoothstep(.0,.012,min(e.x,e.y)); vec2 rp=vec2(fract(u.x*28.)-.5,fract(u.y*28.)-.5)/28.*2.; float ru=1.,rl=min(length(vec2(rp.x,e.y-.045)),length(vec2(e.x-.045,rp.y))); float rv=smoothstep(.016,.004,rl); float dirt=pf(u,vec2(5,5)),st=pv(vec2(u.x*46.,u.y*3.),vec2(46,3)); return vec3(seam*.35+rv*.5+pf(u,vec2(9,9))*.12,.44+id*.03+dirt*.07-st*.035-(1.-seam)*.16+rv*.02,.42+dirt*.3);
      #elif LAYER==10
        // costra de mar: paño podrido con sal en los bultos y percebes a corros, cada uno con su boca
        float g=pf(u,vec2(7,7)),f=pf(u,vec2(27,27)),e=pf(u+.31,vec2(74,74)),z=smoothstep(.47,.62,pf(u+.57,vec2(4,4))),h=g*.7+f*.75+e*.3,m=0.;
        for(int i=0;i<3;i++){ float n=i==0?15.:i==1?28.:49.; vec2 p=u*n,c=floor(p); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y),id=mod(c+o,n)+float(i)*17.,q=h22(id); if(h21(id+3.)<mix(.95,i==0?.55:.4,z)) continue; vec2 v=o+.15+.7*q-fract(p); float a=atan(v.y,v.x),d=length(v)/(.2+.3*q.x*q.y+.06*sin(a*3.+q.x*30.)+.025*sin(a*9.+q.y*20.)),k=smoothstep(1.,.3,d)*(1.+.2*sin(a*9.+q.y*20.)*smoothstep(.2,.7,d))-.95*smoothstep(.36,.14,d+.1*q.y); h=max(h,h*.6+k*(i==0?1.8:i==1?1.15:.7)); m=max(m,smoothstep(1.,.6,d)*(1.-.85*smoothstep(.38,.16,d))); } }
        return vec3(h,m>.02?.52+m*.42:.06+.44*smoothstep(.3,.78,f*.62+e*.38),.97-m*.1);
      #elif LAYER==11
        // piel de pulpo: papilas blandas, poros y lunares
        float b=pf(u,vec2(5,5)),f=pf(u,vec2(44,44)),d=0.,s=0.; for(int i=0;i<2;i++){ float n=i==0?21.:8.; vec2 p=u*n,c=floor(p); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y),id=mod(c+o,n)+float(i)*31.,q=h22(id); float l=length(o+q-fract(p)); if(i==0) d=max(d,smoothstep(.62,.05,l)*(.4+.6*q.x)); else s=max(s,smoothstep(.12+.36*q.y*q.y,.04,l)); } }
        return vec3(b*.7+d*.7+f*.35,.6-s*.36+(f-.5)*.34+d*.08,.3+f*.24+s*.08);
      #elif LAYER==12
        // caparazón: gránulos en relieve, picaduras y brillo desigual
        float b=pf(u,vec2(4,4)),f=pf(u,vec2(50,50)),d=0.,k=0.; for(int i=0;i<2;i++){ float n=i==0?23.:47.; vec2 p=u*n,c=floor(p); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y),id=mod(c+o,n)+float(i)*11.,q=h22(id); float l=length(o+.15+.7*q-fract(p))/(.18+.26*q.x*q.x); if(i==0) d=max(d,smoothstep(1.,.2,l)*step(.45,q.y)); else k=max(k,smoothstep(1.,.3,l)*step(.6,q.y)); } }
        return vec3(b*.8+d*1.1-k*.35+f*.12,.36+b*.26+d*.34-k*.12,.3+b*.2+k*.2);
      #else
        float n=pv(vec2(u.x*160.,u.y*7.+pv(u*20.,vec2(20))*1.),vec2(160,7))*.6+pv(vec2(u.x*70.,u.y*12.),vec2(70,12))*.4; return vec3(n,.24+n*.36,.98);
      #endif
    }
    void main(){ float e=1./512.; vec3 c=H(vUv),x=H(vUv+vec2(e,0.)),y=H(vUv+vec2(0.,e)); vec2 n=vec2(c.x-x.x,c.x-y.x)*3.2; vec3 nn=normalize(vec3(n,1.)); gl_FragColor=vec4(nn.xy*.5+.5,clamp(c.y,0.,1.),clamp(c.z,0.,1.)); }`, S, S), l * S * S * 4);
  const t = new THREE.DataArrayTexture(data, S, S, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  U.uMats.value = t;
}

const TBN = /* glsl */`
mat3 tbnOf(vec3 N,vec3 p,vec2 uv){ vec3 a=dFdx(p),b=dFdy(p); vec2 c=dFdx(uv),d=dFdy(uv); vec3 q=cross(b,N),r=cross(N,a); vec3 T=q*c.x+r*d.x,B=q*c.y+r*d.y; float m=max(dot(T,T),dot(B,B)); float s=m<=0.?0.:inversesqrt(m); return mat3(T*s,B*s,N); }`;

const SHIP_V = /* glsl */`
attribute vec3 aCol; attribute vec4 aMat; attribute vec3 aPiv; attribute vec4 aInf; attribute vec4 aRig;
uniform float uBuild,uTime,uRowT,uSteer; uniform vec3 uFrom; uniform vec2 uRowA; uniform vec4 uGun[${MAXG / 2}]; uniform float uTur[4]; uniform float uRot; uniform vec4 uDip; uniform mat4 uMast[4];
varying vec3 vCol; varying vec4 vMt; varying vec3 vLoc; varying vec2 vTu; varying float vSeed; varying float vSolid; varying vec3 vWP;
mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1,0,0,0,c,s,0,-s,c); }
mat3 ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0,-s,0,1,0,s,0,c); }
mat3 rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0,-s,c,0,0,0,1); }
// Dos piezas por vector: retroceso y giro de cada una.
vec2 gunAt(int q){ vec4 g=uGun[q/2]; return q%2==0?g.xy:g.zw; }
// Remo: ciclo ataque - pasada - salida - recuperación, con la pala girada al volver.
mat3 oarM(float sd,out float th){ float am=sd>0.?uRowA.x:uRowA.y; th=uRowT+(am<0.?3.14159:0.); am=abs(am); float w=th-.32*sin(th); vec2 q=sd>0.?uDip.xy:uDip.zw; float sw=cos(w)*.62*am, dp=mix(mix(q.y,q.x,.35),mix(q.y,q.x,smoothstep(-.4,.35,sin(w))),am);
  float fe=mix(.25,smoothstep(-.42,-.02,sin(w))*1.42,am); mat3 A=ry(-sw*1.)*rz(-dp); mat3 S=mat3(sd,0,0,0,1,0,0,0,1); return S*A*rx(fe); }
void shipAnim(inout vec3 P,inout vec3 N){
  int rig=int(aInf.z+.5); float am=max(abs(uRowA.x),abs(uRowA.y)); float w0=uRowT-.32*sin(uRowT);
  if(rig==1){ float th; mat3 m=oarM(aRig.w,th); P=aRig.xyz+m*P; N=m*N; if(aRig.w<0.) N=-N; }
  else if(rig==2){ mat3 m=rx((-cos(w0)*.42-.08)*am); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  else if(rig==3){ mat3 m=rx((-cos(w0)*.42-.08)*am); vec3 hip=vec3(aPiv.x*0.+aRig.x,aRig.y-.5,aRig.z); vec3 sh=hip+m*vec3(0.,.5,0.); float th; mat3 om=oarM(sign(aPiv.x),th); vec3 hd=aPiv+om*vec3(-abs(P.z),0.,0.); 
    float t=aRig.w; vec3 el=mix(sh,hd,.5)+vec3(sign(sh.x-aPiv.x*.0)*.05,-.2+.0*t,0.12); vec3 c=mix(mix(sh,el,t),mix(el,hd,t),t); vec3 d=normalize(mix(el-sh,hd-el,t)); vec3 X=normalize(cross(vec3(0,1,0.01),d)),Y=cross(d,X); vec2 o=P.xy; P=c+X*o.x+Y*o.y; N=normalize(X*N.x+Y*N.y+d*N.z*.2); }
  // Pieza de cubierta: retrocede por donde mira (x, z) y gira sobre su base (aPiv).
  else if(rig==4){ vec2 g=gunAt(int(aRig.w+.5)); P-=vec3(aRig.x,0.,aRig.z)*aRig.y*g.x; mat3 m=ry(g.y); P=aPiv+m*(P-aPiv); N=m*N; }
  else if(rig==5){ float k=aRig.w; float a=uTime*7.-k*5.; P+=vec3(cos(a*.6)*.12,sin(a)*.10,sin(a*.8)*.05)*k; N=normalize(N+vec3(0.,0.,cos(a)*.5)); }
  else if(rig==6){ float q=fract(uTime*.95+aRig.w); float a=q<.62?-1.9*smoothstep(0.,.62,q):-1.9*(1.-smoothstep(.62,.72,q)); mat3 m=rx(a); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  else if(rig==7){ float a=sin(uTime*1.3+aRig.w*40.)*.035; mat3 m=rz(a)*rx(a*.7); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  else if(rig==8){ mat3 m=ry(uSteer*.55); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  // Brazo de catapulta: w lleva el número de pieza y, por encima de ${MAXG}, su rumbo en pasos de 15 grados.
  else if(rig==9){ int q=int(aRig.w+.5); float y=float(q/${MAXG})*.2617994; vec2 g=gunAt(q%${MAXG}); mat3 m=ry(y+g.y)*rx(1.5*g.x)*ry(-y); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  else if(rig==10){ int q=int(aRig.w+.5); P.z-=gunAt(q/16).x*1.5; mat3 m=ry(uTur[q%16]); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  else if(rig==11){ mat3 m=rx(uRot); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  else if(rig==12){ mat3 m=rz(uRot*2.3*aRig.w); P=aRig.xyz+m*(P-aRig.xyz); N=m*N; }
  // Gente y animales de tierra: gestos sobre un gozne (aRig.xyz). w lleva el rumbo en 64 pasos y, en los decimales, a qué compás va cada uno.
  else if(rig>12){ float f=fract(aRig.w)*6.28318;
#ifdef USE_INSTANCING
    f+=float(gl_InstanceID)*2.4;
#endif
    float q=floor(aRig.w)*.09817477, a=0.; mat3 m; vec3 off=vec3(0.);
    if(rig==13) m=rx(sin(uTime*5.4+f)*.52); // paso
    else if(rig==14){ a=fract(uTime*.14+f*.159); m=rx(-1.05*smoothstep(0.,.1,a)*(1.-smoothstep(.26,.38,a))); } // trago
    else if(rig==15){ off.y=abs(sin(uTime*4.6+f))*.15; m=ry(sin(uTime*2.3+f)*.6)*rz(sin(uTime*4.6+f)*.07); } // baile
    else if(rig==16){ a=fract(uTime*.55+f*.159); m=rx(.95*smoothstep(0.,.08,a)*(1.-smoothstep(.2,.3,a))+.6*smoothstep(.36,.42,a)*(1.-smoothstep(.5,.6,a))); } // picotea
    else if(rig==17) m=ry(sin(uTime*5.+f)*.4); // menea la cola
    else if(rig==18) m=rz(sin(uTime*.9+f)*.09)*rx(sin(uTime*.63+f)*.07); // borracho
    else if(rig==19) m=rx(-1.1*abs(sin(uTime*3.2+f))); // golpea
    else m=rz(sin(uTime*4.2+f)*.32)*rx(sin(uTime*2.1+f)*.1); // saluda
    m=ry(q)*m*ry(-q); P=aRig.xyz+m*(P-aRig.xyz)+off; N=m*N; }
  vLoc=P; int mi=int(aInf.w+.5); if(mi>0){ mat4 mm=uMast[mi-1]; P=(mm*vec4(P,1.)).xyz; N=mat3(mm)*N; }
  vSolid=(mi==0&&rig==0)?1.:0.;
  float o=aInf.x; if(o>=0.&&uBuild<1.){ const float W=.055; float t=clamp((uBuild*(1.+W)-o)/W,0.,1.); if(t<=0.){ P=vec3(0.,-400.,0.); } else {
      float e=1.-pow(1.-min(t*1.12,1.),3.); float k=aInf.y>5.?0.:1.-e; vec3 pv=rig==1?aRig.xyz:aPiv; vec3 rn=vec3(h11(aInf.y*91.),h11(aInf.y*37.+2.),h11(aInf.y*53.+5.))-.5;
      mat3 m=ry(rn.x*5.*k)*rx(rn.y*4.*k); P=pv+m*(P-pv)*min(1.,t*7.); N=m*N; P+=(uFrom+rn*vec3(3.,.5,5.)-pv)*k; P.y+=aInf.y>5.?0.:sin(e*3.14159)*(1.6+rn.z*1.5); P+=normalize(N)*0.; } }
}`;
const SHIP_F = /* glsl */`
uniform sampler2DArray uMats; uniform vec4 uHoles[${MAXH}]; uniform int uHoleN; uniform float uAge,uDmg,uTime,uWet; uniform vec4 uSplit,uGlow;
varying vec3 vCol; varying vec4 vMt; varying vec3 vLoc; varying vec2 vTu; varying float vSeed; varying float vSolid; varying vec3 vWP;
// Boquetes astillados siguiendo la veta y corte del casco al partirse
float rim(){ float r=1.; if(vSolid>.5){ float g=vn(vec2(vTu.x*3.+vSeed*17.,vTu.y*34.))*.6+vn(vec2(vTu.x*11.,vTu.y*90.+vSeed*9.))*.4; float pl=h11(vSeed*77.);
    for(int i=0;i<uHoleN;i++){ vec4 h=uHoles[i]; float d=length((vLoc-h.xyz)*vec3(1.,1.,.8))/h.w; r=min(r,d-(.62+g*.62+pl*.18-.2)); } }
  if(uSplit.x>.5){ float j=(vn(vec2(vLoc.y*2.3,vLoc.x*1.7))-.5)*uSplit.w*1.6+(h11(floor(vLoc.y*5.)+vSeed*50.)-.5)*uSplit.w*1.3; r=min(r,uSplit.z*(vLoc.z-uSplit.y+j)*1.4); }
  return r; }`;

export type ShipUniforms = {
  /** Transparencia de las velas propias al apuntar (0 = opacas). */
  uFade: THREE.IUniform<number>;
  uBuild: { value: number }; uRowT: { value: number }; uSteer: { value: number }; uFrom: { value: THREE.Vector3 }; uRowA: { value: THREE.Vector2 };
  /** Por pieza, dos números: retroceso y cuánto se desvía de su rumbo para apuntar. */ uGun: { value: number[] }; uTur: { value: number[] }; uRot: { value: number }; uDip: { value: THREE.Vector4 }; uMast: { value: THREE.Matrix4[] }; uHoles: { value: THREE.Vector4[] }; uHoleN: { value: number };
  uAge: { value: number }; uDmg: { value: number }; uWet: { value: number }; uSplit: { value: THREE.Vector4 }; /** Resplandor de la definitiva: color y fuerza. */ uGlow: { value: THREE.Vector4 };
  uFurl: { value: number }; uFill: { value: number }; uGust: { value: number }; uSH: { value: THREE.Vector4[] }; uSHN: { value: number };
};
export function shipUniforms(age = 0.3): ShipUniforms {
  return { uFade: { value: 0 },
    uBuild: { value: 1 }, uRowT: { value: 0 }, uSteer: { value: 0 }, uFrom: { value: new THREE.Vector3(8, 0, 0) }, uRowA: { value: new THREE.Vector2() },
    uGun: { value: new Array(MAXG * 2).fill(0) }, uTur: { value: [0, 0, 0, 0] }, uRot: { value: 0 }, uDip: { value: new THREE.Vector4(0.33, 0.1, 0.33, 0.1) }, uMast: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, uHoles: { value: Array.from({ length: MAXH }, () => new THREE.Vector4()) }, uHoleN: { value: 0 },
    uAge: { value: age }, uDmg: { value: 0 }, uWet: { value: 0.3 }, uSplit: { value: new THREE.Vector4(0, 0, 1, 1) }, uGlow: { value: new THREE.Vector4(1, 1, 1, 0) },
    uFurl: { value: 1 }, uFill: { value: 0.7 }, uGust: { value: 0 }, uSH: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uSHN: { value: 0 },
  };
}

function hook(mat: THREE.Material, key: string, fn: (s: THREE.WebGLProgramParametersWithUniforms) => void) { mat.onBeforeCompile = fn as never; mat.customProgramCacheKey = () => key; }

/** Material único para barcos, puerto y casas: todas las piezas en una sola malla. */
export function pieceMaterial(u: ShipUniforms, far = false) {
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 1.35 });
  hook(mat, 'pieza' + far, s => {
    Object.assign(s.uniforms, u, FOG_U(), { uMats: U.uMats, uTime: U.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON + SHIP_V)
      .replace('#include <beginnormal_vertex>', 'vec3 P_=position,N_=normal; shipAnim(P_,N_); vec3 objectNormal=N_;')
      .replace('#include <begin_vertex>', `vec3 transformed=P_; vCol=aCol; vMt=aMat*vec4(255.,1.,1.,1.); vTu=uv; vSeed=aInf.y;
#ifdef USE_INSTANCING
  vWP=(modelMatrix*instanceMatrix*vec4(P_,1.)).xyz; vSeed=fract(vSeed+float(gl_InstanceID)*.37);
#else
  vWP=(modelMatrix*vec4(P_,1.)).xyz;
#endif
`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\n' + (far ? '#define FOG_FAR\n' : '') + GLSL_COMMON + GLSL_FOG + TBN + SHIP_F)
      .replace('#include <map_fragment>', /* glsl */`
        float rm=rim(); if(rm<0.) discard;
        vec4 tx=texture(uMats,vec3(vTu,floor(vMt.x+.5))); bool wood=vMt.x<.5; vec3 base=vCol*(.72+.56*h11(vSeed*131.));
        float ag=uAge; if(wood){ float n=vn(vLoc.zy*vec2(1.3,2.7)+vSeed*9.); vec3 grey=vec3(dot(base,vec3(.4)))*vec3(1.05,1.,.93)+.02; base=mix(base,grey,ag*(.35+.5*n)); }
        base*=mix(1.,tx.b*2.1,.95); float rg=vMt.y*(.55+tx.a*.55),mt=vMt.z;
        if(mt>.3){ float ru=smoothstep(.62-ag*.5,.95-ag*.4,vn(vLoc.xy*3.+vLoc.z*2.)+(1.-tx.b)*.3); base=mix(base,vec3(.21,.09,.045)*(.6+tx.b),ru*ag); mt*=1.-ru*ag*.9; rg=mix(rg,.95,ru*ag); }
        float wl=smoothstep(uWet+.35,uWet-.25,vLoc.y+(vn(vLoc.zx*1.6)-.5)*.5)*step(uWet,50.); if(uWet<50.){ float al=smoothstep(uWet+.05,uWet-.5,vLoc.y)*.55*(.4+ag); base=mix(base,vec3(.03,.045,.025),al*vSolid); base*=1.-wl*.42*vSolid; rg=mix(rg,.28,wl*vSolid*.8); }
        float soot=uDmg*smoothstep(.45,.8,vn(vLoc.zy*.55+3.)*.7+vn(vLoc.zy*2.)*.3); base*=1.-soot*.7;
        if(rm<.42){ float k=smoothstep(.42,.0,rm); base=mix(base,wood?vec3(.42,.27,.13)*(.5+tx.b):base,smoothstep(.16,.02,rm)*.75); base*=1.-smoothstep(.12,.3,rm)*k*1.1; }
        diffuseColor.rgb=max(base,vec3(.003));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rg,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mt;')
      .replace('#include <normal_fragment_maps>', 'vec2 nx=(tx.xy*2.-1.)*(1.+uAge*.7); normal=normalize(tbnOf(normal,-vViewPosition,vTu)*vec3(nx,1.));')
      .replace('#include <emissivemap_fragment>', 'if(vMt.w>.01){ float fl=.85+.15*sin(uTime*9.+vSeed*60.)*sin(uTime*5.3+vSeed*20.); totalEmissiveRadiance+=vCol*vMt.w*9.*fl; } if(uGlow.w>.002){ float rm=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.); float bd=smoothstep(.72,1.,sin(vLoc.z*.55-uTime*8.+vLoc.y*.7)); totalEmissiveRadiance+=uGlow.rgb*uGlow.w*(rm*.42+bd*(.05+.22*rm)+.006); }')
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);');
  });
  return mat;
}
export function pieceDepth(u: ShipUniforms) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  hook(mat, 'pieza-prof', s => {
    Object.assign(s.uniforms, u, { uTime: U.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON + SHIP_V).replace('#include <begin_vertex>', 'vec3 transformed=position,N_=vec3(0.,1.,0.); shipAnim(transformed,N_); vTu=uv; vSeed=aInf.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\n' + GLSL_COMMON + SHIP_F).replace('#include <map_fragment>', 'if(rim()<0.) discard;');
  });
  return mat;
}

// ---------- velas ----------
const SAIL_V = /* glsl */`
attribute vec4 aS; attribute vec4 aT; attribute vec4 aI; // u,v,ancho,alto | anclaje a la verga, tipo | orden, semilla, palo, emblema
uniform float uFurl,uFill,uGust,uBuild,uTime; uniform mat4 uMast[4]; varying vec4 vS; varying vec4 vI; varying vec3 vR; varying vec3 vWP;
float dsp(vec2 q,float w,float h,float sd){ float a=1.-q.x*q.x*.82, b=sin(3.14159*pow(clamp(q.y,0.,1.),.72)*.86); float f=uFill*(.9+.1*sin(uTime*1.7+sd*9.));
  float d=f*a*b*.24*min(w,h*1.3); float lf=(1.-abs(uFill)*.72); d+=sin(q.x*5.+uTime*5.1+sd*30.+q.y*2.)*.035*w*lf*q.y; d+=(sin(q.y*11.-uTime*9.+q.x*3.)*.012+sin(q.x*17.+q.y*6.+uTime*12.)*.006)*w*(.35+.65*q.y)*(.5+uGust); return d; }
void sailAnim(inout vec3 P,inout vec3 N){ float bt=aI.x<0.?1.:clamp((uBuild*1.06-aI.x)/.06,0.,1.); float fu=uFurl*bt*bt*(3.-2.*bt); vec2 q=aS.xy; float w=aS.z,h=aS.w,k=smoothstep(.05,.6,fu);
  float d=dsp(q,w,h,aI.y)*k, e=.03; float dx=(dsp(q+vec2(e,0.),w,h,aI.y)-dsp(q-vec2(e,0.),w,h,aI.y))*k/(2.*e*w*.5), dy=-(dsp(q+vec2(0.,e),w,h,aI.y)-dsp(q-vec2(0.,e),w,h,aI.y))*k/(2.*e*h);
  vec3 r=aT.xyz+vec3(0.,-.12*h*.2*q.y,0.); float roll=(1.-fu); P=mix(r,P,fu); vec3 dir=aT.w<.5?vec3(0,0,1):vec3(1,0,0); P+=dir*d; P+=dir*roll*sin(q.y*25.)*.035*h*.25; P.y+=roll*cos(q.y*25.)*.03*h*.2;
  N=aT.w<.5?normalize(vec3(-dx,-dy,1.)):normalize(vec3(1.,-dy,-dx)); if(aI.x>=0.&&uBuild*1.06<aI.x) P=vec3(0.,-400.,0.);
  vR=position; int mi=int(aI.z+.5); if(mi>0){ mat4 mm=uMast[mi-1]; P=(mm*vec4(P,1.)).xyz; N=mat3(mm)*N; } vS=aS; vI=aI; }`;
const SAIL_F = /* glsl */`
uniform float uAge; uniform vec4 uSH[16]; uniform int uSHN; uniform vec4 uSplit; varying vec4 vS; varying vec4 vI; varying vec3 vR; varying vec3 vWP;
bool torn(){ vec2 q=vS.xy; float n=vn(vR.xy*vec2(2.,1.4)+vR.z*2.+vI.y*40.); float nf=vn(vR.xy*9.+vR.z*7.);
  float e=min((1.-abs(q.x)),(1.-q.y)*1.3); if(e<(uAge-.45)*.24*(n+.35*nf)) return true; if(uAge>.6&&vn(vR.xy*.85+vR.z+vI.y*70.)*.8+nf*.2>1.02-uAge*.22) return true;
  for(int i=0;i<uSHN;i++){ float d=length((vR-uSH[i].xyz)*vec3(1.,.72,1.))/uSH[i].w; if(d<.65+.5*nf+.2*n) return true; } return false; }`;
let emblems: THREE.Texture | null = null;
/** Paño de la Esmeralda Negra: luto y calavera, sea del bando que sea. */
const LUTO = { pattern: 'calavera', sail: '#1c2021', accent: '#8fd8b6' };
export function sailMaterial(u: ShipUniforms, f: FactionId, haunt = false) {
  emblems ??= emblemAtlas(); const F = haunt ? LUTO : FACTIONS[f], pat = ['lisa', 'rayas', 'cruz', 'leon', 'barras', 'estrella', 'calavera'].indexOf(F.pattern);
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.92, metalness: 0, envMapIntensity: 1.3 });
  hook(mat, 'vela', s => {
    Object.assign(s.uniforms, u, FOG_U(), { uMats: U.uMats, uTime: U.uTime, uEmb: { value: emblems }, uPat: { value: pat }, uC1: { value: new THREE.Color(F.sail) }, uC2: { value: new THREE.Color(F.accent) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SAIL_V).replace('#include <beginnormal_vertex>', 'vec3 P_=position,N_; sailAnim(P_,N_); vec3 objectNormal=N_;').replace('#include <begin_vertex>', 'vec3 transformed=P_; vWP=(modelMatrix*vec4(P_,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uMats; uniform sampler2D uEmb; uniform float uFade; uniform int uPat; uniform vec3 uC1,uC2;\n' + GLSL_COMMON + GLSL_FOG + TBN + SAIL_F)
      .replace('#include <map_fragment>', /* glsl */`
        if(torn()||fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<uFade) discard; vec2 q=vS.xy; vec2 m=vec2(q.x*vS.z*.5,q.y*vS.w); vec2 su=m/2.2+vI.y*7.; vec4 tx=texture(uMats,vec3(su,3.)); vec3 c=uC1;
        if(uPat==1){ float st=step(.5,fract(q.x*2.75+.25)); c=mix(uC1,uC2,st); }
        else if(uPat==4){ float st=step(.5,fract(q.x*2.25+.25)); c=mix(uC1,uC2,st); }
        else if(uPat>=2&&vI.w>.5){ float s=min(vS.z,vS.w)*.62; vec2 e=vec2(q.x*vS.z*.5,(q.y-.5)*vS.w)/s; if(abs(e.x)<.5&&abs(e.y)<.5){ float id=uPat==2?0.:uPat==3?1.:uPat==5?2.:3.; vec2 eu=vec2((e.x+.5+id)/4.,.5-e.y); float a=texture(uEmb,eu).a; c=mix(c,uC2,a*(.82+.18*vn(m*9.))); } }
        float seam=smoothstep(.045,.0,abs(fract(m.x/1.15)-.5)*1.15)*.16+smoothstep(.05,.02,abs(q.y-.33)*vS.w)*.1+smoothstep(.05,.02,abs(q.y-.66)*vS.w)*.1;
        float stain=vn(m*.55+vI.y*20.)*.6+vn(m*2.1)*.4; c*=.86+tx.b*.3-seam; c=mix(c,c*vec3(.62,.55,.43),smoothstep(.42,.95,stain)*(.22+uAge*.75)); c=mix(c,c*.72,smoothstep(.8,1.,q.y)*.4);
        float remi=step(.985-uAge*.06,h21(floor(m*1.1)+floor(vI.y*90.)))*step(.5,uAge); c=mix(c,c.gbr*.4+vec3(.18,.15,.11),remi*.6); diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize(tbnOf(normal,-vViewPosition,su)*vec3((tx.xy*2.-1.)*.8,1.));')
      .replace('#include <emissivemap_fragment>', 'vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); totalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*uSunCol*max(-dot(normal,sv),0.)*.17;')
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);');
  });
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  hook(depth, 'vela-prof', s => {
    Object.assign(s.uniforms, u, { uTime: U.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SAIL_V).replace('#include <begin_vertex>', 'vec3 transformed=position,N_; sailAnim(transformed,N_);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON + SAIL_F).replace('#include <map_fragment>', 'if(torn()) discard;');
  });
  return { mat, depth };
}

/** Dibujo de los cuatro emblemas (cruz, león de San Marcos de frente, estrella, calavera). */
export function drawEmblem(g: CanvasRenderingContext2D, kind: string, s: number, col: string, hole: string | null) {
  const cut = (f: () => void) => { if (hole) { g.fillStyle = hole; f(); g.fillStyle = col; } else { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over'; } };
  const disc = (x: number, y: number, r: number, ry = r, a = 0) => { g.beginPath(); g.ellipse(x * s, y * s, r * s, ry * s, a, 0, 7); g.fill(); };
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'cruz') for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.beginPath(); g.moveTo(-0.055 * s, 0); g.lineTo(-0.075 * s, -0.24 * s); g.quadraticCurveTo(-0.1 * s, -0.36 * s, -0.19 * s, -0.45 * s); g.lineTo(0.19 * s, -0.45 * s); g.quadraticCurveTo(0.1 * s, -0.36 * s, 0.075 * s, -0.24 * s); g.lineTo(0.055 * s, 0); g.fill(); g.restore(); }
  else if (kind === 'leon') {
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { g.save(); g.scale(k, 1); g.translate(0.1 * s, -0.05 * s); g.rotate(-1.15 + i * 0.3); g.beginPath(); g.ellipse(0, -0.24 * s, 0.035 * s, (0.19 - i * 0.008) * s, 0, 0, 7); g.fill(); g.restore(); }
    for (let i = 0; i < 16; i++) { g.save(); g.rotate((i / 16) * Math.PI * 2); g.beginPath(); g.moveTo(-0.06 * s, -0.14 * s); g.quadraticCurveTo(0.02 * s, -0.22 * s, 0.03 * s, -0.255 * s); g.quadraticCurveTo(0.07 * s, -0.19 * s, 0.06 * s, -0.14 * s); g.fill(); g.restore(); }
    disc(0, 0, 0.17); disc(-0.115, -0.135, 0.045); disc(0.115, -0.135, 0.045);
    cut(() => { disc(-0.065, -0.035, 0.026, 0.016); disc(0.065, -0.035, 0.026, 0.016); g.beginPath(); g.moveTo(-0.035 * s, 0.035 * s); g.lineTo(0.035 * s, 0.035 * s); g.lineTo(0, 0.07 * s); g.fill(); g.strokeStyle = hole ?? '#000'; g.lineWidth = 0.012 * s; g.beginPath(); g.moveTo(0, 0.07 * s); g.quadraticCurveTo(-0.03 * s, 0.115 * s, -0.075 * s, 0.09 * s); g.moveTo(0, 0.07 * s); g.quadraticCurveTo(0.03 * s, 0.115 * s, 0.075 * s, 0.09 * s); g.stroke(); });
    g.beginPath(); g.rect(-0.13 * s, 0.24 * s, 0.26 * s, 0.17 * s); g.fill(); cut(() => { g.fillRect(-0.006 * s, 0.25 * s, 0.012 * s, 0.15 * s); for (let i = 0; i < 3; i++) for (const k of [-0.105, 0.03]) g.fillRect(k * s, (0.275 + i * 0.04) * s, 0.075 * s, 0.01 * s); });
  } else if (kind === 'estrella') {
    const sq = (r: number) => { for (let k = 0; k < 2; k++) { g.save(); g.rotate((k * Math.PI) / 4); g.fillRect(-r * s, -r * s, 2 * r * s, 2 * r * s); g.restore(); } };
    sq(0.3); cut(() => sq(0.255)); sq(0.22); cut(() => sq(0.13)); sq(0.095); cut(() => disc(0, 0, 0.045));
  } else if (kind === 'calavera') {
    g.lineWidth = 0.055 * s; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(-0.33 * k * s, 0.12 * s); g.lineTo(0.33 * k * s, 0.4 * s); g.stroke(); for (const q of [[-0.33 * k, 0.12], [0.33 * k, 0.4]]) { disc(q[0], q[1] - 0.03, 0.04); disc(q[0], q[1] + 0.03, 0.04); } }
    cut(() => disc(0, 0.02, 0.25, 0.3)); disc(0, -0.1, 0.23, 0.22); g.beginPath(); g.roundRect(-0.125 * s, 0.04 * s, 0.25 * s, 0.19 * s, 0.04 * s); g.fill();
    cut(() => { disc(-0.095, -0.06, 0.066, 0.06, 0.25); disc(0.095, -0.06, 0.066, 0.06, -0.25); g.beginPath(); g.moveTo(0, 0.02 * s); g.lineTo(-0.035 * s, 0.085 * s); g.lineTo(0.035 * s, 0.085 * s); g.fill(); for (let i = -2; i <= 2; i++) g.fillRect((i * 0.045 - 0.006) * s, 0.135 * s, 0.012 * s, 0.1 * s); });
  }
}
function emblemAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d')!;
  ['cruz', 'leon', 'estrella', 'calavera'].forEach((k, i) => { g.save(); g.translate(256 + i * 512, 256); drawEmblem(g, k, 512, '#fff', null); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
