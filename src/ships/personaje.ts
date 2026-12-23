import * as THREE from 'three';
import { figuraDepth, figuraMaterial, figuraU } from '../render/figura';
import { clamp, damp, smooth, wrapPi } from '../render/shared';
import { EJE_PINZA, GOZNE } from './capitan';
import { H } from './escultura';
import { esculpe, type Quien } from './figuras';
import { desembala, type Paquete } from './forge';
import type { V3 } from './pieces';
import { encarga } from './taller';
import { GOZNE_JACK } from './vencejo';

const hechas = new Map<Quien, THREE.BufferGeometry[]>(), cola = new Map<Quien, Promise<THREE.BufferGeometry[]>>();
/** Pide un personaje al taller. Tarda alrededor de un segundo la primera vez; después ya está hecho. */
export function figura(q: Quien): Promise<THREE.BufferGeometry[]> {
  let p = cola.get(q); if (!p) cola.set(q, (p = encarga<{ mallas: Paquete[] }>('figura ' + q, { quien: q }).then(m => m.mallas.map(desembala), () => esculpe(q)).then(L => { for (const g of L) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.15, 0), 1.6); hechas.set(q, L); return L; }))); return p;
}
export const figuraLista = (q: Quien) => hechas.has(q);

const e = new THREE.Euler(), v = new THREE.Vector3(), w = new THREE.Vector3(), eje = new THREE.Vector3(), inv = new THREE.Matrix4();
/** Hasta dónde se dibuja la malla fina y hasta dónde se le ve, en metros. */
const CERCA = 26, LEJOS = 300;
/** Un personaje puesto en el juego: sus dos mallas, sus huesos y sus gestos. Mira a quien lo mira. */
export class Personaje {
  root = new THREE.Group(); u = figuraU(); /** Más viva la barba y el brazo en alto: de 0 a 1. */ furia = 0; /** Salta cada vez que chasquea la pinza. */ alCerrar: (() => void) | null = null;
  private cuerpo = new THREE.Group(); private mallas: THREE.Mesh[] = []; private mat = figuraMaterial(this.u); private prof = figuraDepth(this.u); private fin = false; private t = Math.random() * 40; private yaw = 0; private pit = 0; private vuelta = 0; private alza = 0; private chas = 2.5; private abre = 0;
  constructor(public quien: Quien, at: V3, escala = 1, split?: { value: THREE.Vector4 }) {
    this.root.position.set(...at); this.root.scale.setScalar(escala); this.root.updateMatrix(); this.u.uDonde.value.copy(this.root.matrix); if (split) this.u.uSplit = split; this.root.add(this.cuerpo); this.root.visible = false;
    const L = hechas.get(quien); if (L) this.viste(L); else void figura(quien).then(L => { if (!this.fin) this.viste(L); });
  }
  private viste(L: THREE.BufferGeometry[]) { for (const g of L) { const m = new THREE.Mesh(g, this.mat); m.customDepthMaterial = this.prof; m.castShadow = m.receiveShadow = true; this.mallas.push(m); this.cuerpo.add(m); } }
  /** Gira un hueso alrededor de su gozne; con padre, va a cuestas del otro. */
  private hueso(i: number, g: V3, x: number, y: number, z: number, padre = -1) { this.clava(this.u.uHues.value[i].makeRotationFromEuler(e.set(x, y, z, 'YXZ')), g, padre); }
  private clava(M: THREE.Matrix4, g: V3, padre: number) { M.setPosition(v.set(0, 0, 0)); w.set(...g).applyMatrix4(M); M.setPosition(g[0] - w.x, g[1] - w.y, g[2] - w.z); if (padre >= 0) M.premultiply(this.u.uHues.value[padre]); }
  update(dt: number, ojo: THREE.Vector3) {
    if (!this.mallas.length) return; const R = this.root; R.updateWorldMatrix(true, false); const D = v.setFromMatrixPosition(R.matrixWorld).distanceTo(ojo); R.visible = D < LEJOS; if (!R.visible) return; const fina = D < CERCA; this.mallas[0].visible = fina; this.mallas[1].visible = !fina; this.t += dt;
    // busca a quien mira: primero con la cabeza, luego con todo el cuerpo
    const l = w.copy(ojo).applyMatrix4(inv.copy(R.matrixWorld).invert()), a = Math.atan2(l.x, l.z), alto = Math.atan2(l.y - 1.7, Math.hypot(l.x, l.z)); this.vuelta += clamp(wrapPi(a - this.vuelta), -0.5, 0.5) * Math.min(1, dt * 0.9) * smooth(0.2, 0.5, Math.abs(wrapPi(a - this.vuelta))); this.yaw = damp(this.yaw, clamp(wrapPi(a - this.vuelta), -0.5, 0.5), 2.4, dt); this.pit = damp(this.pit, clamp(alto, -0.2, 0.3), 2, dt); this[this.quien](dt);
  }
  /** Se balancea con el barco, la barba le culebrea y de vez en cuando chasquea la pinza. */
  private capitan(dt: number) {
    const t = this.t, S = Math.sin, f = this.furia; this.cuerpo.rotation.set(S(t * 0.55) * 0.014, this.vuelta, S(t * 0.41) * 0.018); this.u.uMece.value = 1.5 + f * 0.9 + S(t * 0.3) * 0.3; this.hueso(H.cabeza, GOZNE.cabeza, 0.03 - this.pit * 0.7 + S(t * 0.62) * 0.03, this.yaw + S(t * 0.33) * 0.05, S(t * 0.47) * 0.035);
    this.alza = damp(this.alza, 0.22 + f * 0.75 + S(t * 0.5) * 0.08, 2.2, dt); this.hueso(H.brazo, GOZNE.brazo, -this.alza, this.alza * -0.12, 0.05 + S(t * 0.71) * 0.025);
    // abre despacio y cierra de golpe
    this.chas -= dt * (1 + f); const q = -this.chas; if (q > 1.05) { this.chas = 2.6 + Math.random() * 3.6; this.alCerrar?.(); } this.abre = q < 0 ? damp(this.abre, 0.1 + 0.05 * S(t * 1.3), 6, dt) : 0.1 + 0.46 * smooth(0, 0.75, q) - 0.56 * smooth(0.96, 1.05, q); this.clava(this.u.uHues.value[H.pinza].makeRotationAxis(eje.set(...EJE_PINZA), -this.abre), GOZNE.pinza, H.brazo);
  }
  /** Nunca está quieto del todo: se mece como si el muelle fuera cubierta, la mano habla sola y el pájaro vigila a golpes de cabeza. */
  private vencejo(dt: number) {
    const t = this.t, S = Math.sin, G = GOZNE_JACK; this.vuelta = clamp(this.vuelta, -0.4, 0.4); this.cuerpo.rotation.set(S(t * 0.83) * 0.014, this.vuelta, S(t * 0.61) * 0.026); this.hueso(H.cabeza, G.cabeza, 0.02 - this.pit * 0.6 + S(t * 0.97) * 0.035, this.yaw * 0.9 + S(t * 0.53) * 0.08, S(t * 0.37) * 0.05 - S(t * 0.61) * 0.05);
    this.hueso(H.mano, G.mano, S(t * 1.3) * 0.07 + S(t * 2.9) * 0.02, S(t * 0.9) * 0.09, S(t * 1.1 + 1) * 0.06); this.hueso(H.brazo, G.brazo, S(t * 0.7 + 2) * 0.035, S(t * 0.5) * 0.05, S(t * 0.6) * 0.03); if ((this.chas -= dt) <= 0) { this.chas = 0.5 + Math.random() * 2.2; this.alza = (Math.random() - 0.5) * 1.1; } this.abre = damp(this.abre, this.alza, 16, dt); this.hueso(H.pinza, G.pajaro, S(t * 0.4) * 0.04, this.abre, 0);
  }
  /** Abre la pinza dentro de `s` segundos; la cierra uno después, o antes si está furioso. */
  chasca(s: number) { this.chas = s; }
  dispose() { this.fin = true; this.root.removeFromParent(); this.mat.dispose(); this.prof.dispose(); }
}
