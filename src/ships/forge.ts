import * as THREE from 'three';
import Forge from './forge.worker?worker&inline';
import { Hull, dims, type Built, type Spec } from './build';
import { getBuilt, hasBuilt, putBuilt, specKey } from './ship';
let w: Worker | null = null, dead = false; const wait = new Map<string, ((b: Built) => void)[]>();
type S = { a: Record<string, [Float32Array, number]>; i: Uint32Array | null };
const des = (s: S) => { const g = new THREE.BufferGeometry(); for (const k in s.a) g.setAttribute(k, new THREE.BufferAttribute(s.a[k][0], s.a[k][1])); if (s.i) g.setIndex(new THREE.BufferAttribute(s.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; };
/** Pide un barco al taller. Devuelve la malla lista para usar, sin tirones. */
export function warm(spec: Spec): Promise<Built> {
  const k = specKey(spec); if (hasBuilt(k)) return Promise.resolve(getBuilt(spec)); if (dead) return Promise.resolve(getBuilt(spec));
  if (!w) try { w = new Forge(); w.onmessage = e => { const m = e.data, b: Built = { ...m.rest, hull: new Hull(dims(m.rest.spec.cls)), geo: des(m.geo), sails: des(m.sails), lid: des(m.lid) }; putBuilt(m.key, b); wait.get(m.key)?.forEach(f => f(b)); wait.delete(m.key); }; w.onerror = () => { dead = true; for (const [q, L] of wait) { const b = getBuilt(JSON.parse(q)); L.forEach(f => f(b)); } wait.clear(); }; } catch { dead = true; return Promise.resolve(getBuilt(spec)); }
  return new Promise(ok => { const L = wait.get(k); if (L) L.push(ok); else { wait.set(k, [ok]); w!.postMessage({ key: k, spec: JSON.parse(k) }); } });
}
export const ready = (spec: Spec) => hasBuilt(specKey(spec));
