import type * as THREE from 'three';
import { build, type Spec } from './build';
import { esculpe, type Quien } from './figuras';
/** Monta la malla de un barco o esculpe a un personaje fuera del hilo principal para que la imagen no se pare. */
const ser = (g: THREE.BufferGeometry, tr: Transferable[]) => { const a: Record<string, [ArrayLike<number>, number, boolean]> = {}; for (const k in g.attributes) { const t = g.attributes[k] as THREE.BufferAttribute; a[k] = [t.array, t.itemSize, t.normalized]; tr.push((t.array as Float32Array).buffer as ArrayBuffer); } const i = g.index ? g.index.array : null; if (i) tr.push((i as Uint32Array).buffer as ArrayBuffer); return { a, i }; };
self.onmessage = (e: MessageEvent<{ key: string; spec?: Spec; quien?: Quien }>) => {
  const { key, spec, quien } = e.data, tr: Transferable[] = [], sale = (m: object) => (self as unknown as Worker).postMessage({ key, ...m }, tr); if (quien) { sale({ mallas: esculpe(quien).map(g => ser(g, tr)) }); return; }
  const { hull, geo, sails, lid, ...rest } = build(spec!); void hull; sale({ geo: ser(geo, tr), sails: ser(sails, tr), lid: ser(lid, tr), rest });
};
