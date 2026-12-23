import * as THREE from 'three';
import { Hull, dims, type Built, type Spec } from './build';
import { getBuilt, hasBuilt, putBuilt, specKey } from './ship';
import { encarga } from './taller';
/** Una malla tal como viaja desde el taller. */
export type Paquete = { a: Record<string, [Float32Array | Uint8Array | Int8Array, number, boolean]>; i: Uint32Array | null };
export const desembala = (s: Paquete) => { const g = new THREE.BufferGeometry(); for (const k in s.a) g.setAttribute(k, new THREE.BufferAttribute(...s.a[k])); if (s.i) g.setIndex(new THREE.BufferAttribute(s.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; };
const cola = new Map<string, Promise<Built>>();
/** Pide un barco al taller. Devuelve la malla lista para usar, sin tirones. */
export function warm(spec: Spec): Promise<Built> {
  const k = specKey(spec); if (hasBuilt(k)) return Promise.resolve(getBuilt(spec)); let p = cola.get(k);
  if (!p) cola.set(k, (p = encarga<{ geo: Paquete; sails: Paquete; lid: Paquete; rest: Omit<Built, 'hull' | 'geo' | 'sails' | 'lid'> }>(k, { spec: JSON.parse(k) }).then(m => { const b: Built = { ...m.rest, hull: new Hull(dims(m.rest.spec.cls)), geo: desembala(m.geo), sails: desembala(m.sails), lid: desembala(m.lid) }; putBuilt(k, b); return b; }, () => getBuilt(spec)).finally(() => cola.delete(k)))); return p;
}
export const ready = (spec: Spec) => hasBuilt(specKey(spec));
