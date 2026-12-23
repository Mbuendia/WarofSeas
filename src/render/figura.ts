import * as THREE from 'three';
import { HUESOS, S } from '../ships/escultura';
import { FOG_U, GLSL_COMMON, GLSL_FOG, U } from './shared';

/** Lo que mueve a una figura: sus huesos, cuánto se le mece la barba y por dónde se parte con el barco. */
export interface FiguraU { uHues: { value: THREE.Matrix4[] }; uMece: { value: number }; uSplit: { value: THREE.Vector4 }; uDonde: { value: THREE.Matrix4 } }
export const figuraU = (): FiguraU => ({ uHues: { value: Array.from({ length: HUESOS }, () => new THREE.Matrix4()) }, uMece: { value: 1 }, uSplit: { value: new THREE.Vector4(0, 0, 1, 1) }, uDonde: { value: new THREE.Matrix4() } });

const FIG_V = /* glsl */`
attribute vec4 aTin,aSup,aMov; uniform mat4 uHues[${HUESOS}]; uniform float uTime,uMece; varying vec3 vRest; varying vec4 vSup;
// Los tentáculos y los jirones culebrean desde la raíz; después cada hueso lleva lo suyo. Lo que cuelga de la cabeza la sigue menos cuanto más cerca de la punta.
mat3 figAnim(inout vec3 P,inout vec3 N){ float t=aMov.y,k=t*t*aMov.w*uMece; vRest=P; vSup=vec4(aSup.x,aSup.yzw/255.); if(k>0.){ float a=uTime*1.15+aMov.z*6.28318; P+=vec3(sin(a-t*3.4)+.35*sin(a*2.3-t*6.),sin(a*.71-t*2.)*.45,cos(a*.83-t*2.7))*k; } int h=int(aMov.x+.5); mat4 M=uHues[h]; if(h==1){ float s=t*.85; M=M*(1.-s)+uHues[0]*s; } mat3 B=mat3(M); P=(M*vec4(P,1.)).xyz; N=B*N; return B; }`;
const FIG_F = /* glsl */`
uniform vec4 uSplit; uniform mat4 uDonde; varying vec3 vRest; varying vec4 vSup;
// Bordes comidos de la tela y corte del barco al partirse.
bool falta(){ float r=vSup.z; if(r>.004){ float n=vn(vRest.xy*vec2(34.,15.)+vRest.z*27.)*.6+vn(vec2(vRest.x+vRest.z,vRest.y)*95.)*.4; if(r>.42+.58*n) return true; } return uSplit.x>.5&&uSplit.z*((uDonde*vec4(vRest,1.)).z-uSplit.y)<0.; }`;

function hook(mat: THREE.Material, key: string, fn: (s: THREE.WebGLProgramParametersWithUniforms) => void) { mat.onBeforeCompile = fn as never; mat.customProgramCacheKey = () => key; }

/** Material de las figuras esculpidas: piel de pulpo, costra, caparazón, metal, cuero, lino, pelo... todo en una malla, con relieve proyectado por los tres ejes. */
export function figuraMaterial(u: FiguraU, far = false) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 1.35 });
  hook(mat, 'figura' + far, s => {
    Object.assign(s.uniforms, u, FOG_U(), { uMats: U.uMats, uTime: U.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vTin; varying vec3 vRN,vWP; varying mat3 vRV;\n' + FIG_V)
      .replace('#include <beginnormal_vertex>', 'vec3 P_=position,N_=normal; mat3 B_=figAnim(P_,N_); vRN=normal; vRV=normalMatrix*B_; vec3 objectNormal=N_;')
      .replace('#include <begin_vertex>', 'vec3 transformed=P_; vTin=aTin; vWP=(modelMatrix*vec4(P_,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uMats; uniform float uTime; varying vec4 vTin; varying vec3 vRN,vWP; varying mat3 vRV; vec3 gB=vec3(0.);\n' + (far ? '#define FOG_FAR\n' : '') + GLSL_COMMON + GLSL_FOG + FIG_F + /* glsl */`
        vec4 tri(float l,float s,vec3 w,float f){ vec4 a=texture(uMats,vec3(vRest.zy*s,l)),b=texture(uMats,vec3(vRest.xz*s+.37,l)),c=texture(uMats,vec3(vRest.xy*s+.71,l)); vec2 A=a.xy*2.-1.,B=b.xy*2.-1.,C=c.xy*2.-1.; gB=(vec3(0.,A.y,A.x)*w.x+vec3(B.x,0.,B.y)*w.y+vec3(C,0.)*w.z)*f; return a*w.x+b*w.y+c*w.z; }`)
      .replace('#include <map_fragment>', /* glsl */`
        if(falta()) discard; int id=int(vSup.x+.5); vec3 base=pow(clamp(vTin.rgb,0.,1.),vec3(2.2)),w=pow(abs(normalize(vRN+1e-5)),vec3(4.)); w/=w.x+w.y+w.z; float ao=clamp(vTin.a,0.,1.),rg=.8,mt=0.,piel=0.; vec4 tx;
        if(id==${S.piel}){ tx=tri(11.,3.1,w,.85); base*=mix(vec3(.42,.27,.24),vec3(1.22,1.2,1.12),smoothstep(.2,.72,tx.b)); rg=tx.a*.95+.04; piel=1.; }
        else if(id==${S.costra}){ tx=tri(10.,3.1,w,1.3); float k=vSup.w,v=vn(vRest.xy*5.+vRest.z*4.)*.6+vn(vRest.yz*15.+3.)*.4,m=smoothstep(.5,.62,tx.b)*smoothstep(.92-k,1.16-k,v),s=smoothstep(.24,.5,tx.b)*(1.-smoothstep(.5,.54,tx.b)); base=mix(base,vec3(.045,.062,.02),smoothstep(.54,.8,v)*.6*k); base*=.5+tx.b*1.3; base=mix(base,base*2.6+vec3(.03,.038,.036),s*(.12+.75*k)); base=mix(base,mix(vec3(.1,.108,.088),vec3(.27,.255,.2),smoothstep(.52,.95,tx.b)*(.5+.7*vn(vRest.zy*30.))),m*.85); rg=.46+tx.a*.36; gB*=.55+.45*k; }
        else if(id==${S.quitina}){ tx=tri(12.,3.4,w,.8); base*=.45+tx.b*1.25; base=mix(base,base*1.5+vec3(.05,.03,.02),smoothstep(.62,.86,tx.b)); rg=tx.a*.8+.04; }
        else if(id==${S.metal}){ tx=tri(1.,3.,w,.7); float v=smoothstep(.5,.78,vn(vRest.xy*22.+vRest.z*15.)*.7+vn(vRest.yz*60.)*.3); base*=.6+tx.b*.9; mt=1.-v*.75; base=mix(base,vec3(.07,.17,.13),v*.8); rg=.34+tx.a*.35+v*.3; }
        else if(id==${S.cuero}){ tx=tri(7.,2.6,w,1.6); base*=.5+tx.b; rg=.4+tx.a*.3; }
        else if(id==${S.lino}){ tx=tri(3.,1.7,w,.9); base*=.55+tx.b*.95; rg=.92; }
        else if(id==${S.coral}){ tx=tri(5.,4.6,w,1.7); base*=.4+tx.b*1.3; rg=.8; }
        else if(id==${S.pelo}){ tx=tri(8.,1.5,w,1.1); base*=.45+tx.b*1.3; rg=.55; }
        else if(id==${S.madera}){ tx=tri(0.,1.1,w,1.4); base*=.4+tx.b*1.4; rg=.55+tx.a*.25; }
        else if(id==${S.tez}){ tx=tri(7.,3.4,w,.4); base*=.72+tx.b*.56; rg=.46+tx.a*.12; piel=.8; }
        else { rg=.07; }
        diffuseColor.rgb=max(base,vec3(.002));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rg,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mt;')
      .replace('#include <normal_fragment_maps>', 'vec3 nr=normalize(vRN+1e-5); normal=normalize(vRV*(nr+gB-nr*dot(nr,gB)));')
      .replace('#include <emissivemap_fragment>', /* glsl */`
        if(vSup.y>.004) totalEmissiveRadiance+=base*vSup.y*9.*(.88+.12*sin(uTime*7.)*sin(uTime*4.3));
        if(piel>0.){ vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float nl=dot(normal,sv); totalEmissiveRadiance+=base*vec3(1.,.42,.26)*uSunCol*(smoothstep(-.45,.35,nl)-max(nl,0.))*.075*piel*ao; }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao*mix(.6,1.,ao); reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(.35,1.,ao); reflectedLight.directSpecular=min(reflectedLight.directSpecular*mix(.2,1.,ao),vec3(5.));')
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);');
  });
  return mat;
}
export function figuraDepth(u: FiguraU) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  hook(mat, 'figura-prof', s => {
    Object.assign(s.uniforms, u, { uTime: U.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FIG_V).replace('#include <begin_vertex>', 'vec3 transformed=position,N_=vec3(0.,1.,0.); figAnim(transformed,N_);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON + FIG_F).replace('#include <map_fragment>', 'if(falta()) discard;');
  });
  return mat;
}
