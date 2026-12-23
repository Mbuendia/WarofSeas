import type * as THREE from 'three';
import { build, type Spec } from './build';
/** Monta la malla de un barco fuera del hilo principal para que la imagen no se pare. */
const ser = (g: THREE.BufferGeometry, tr: Transferable[]) => { const a: Record<string, [ArrayLike<number>, number]> = {}; for (const k in g.attributes) { const t = g.attributes[k] as THREE.BufferAttribute; a[k] = [t.array, t.itemSize]; tr.push((t.array as Float32Array).buffer as ArrayBuffer); } const i = g.index ? g.index.array : null; if (i) tr.push((i as Uint32Array).buffer as ArrayBuffer); return { a, i }; };
self.onmessage = (e: MessageEvent<{ key: string; spec: Spec }>) => { const b = build(e.data.spec), tr: Transferable[] = []; const { hull, geo, sails, lid, ...rest } = b; void hull; const m = { key: e.data.key, geo: ser(geo, tr), sails: ser(sails, tr), lid: ser(lid, tr), rest }; (self as unknown as Worker).postMessage(m, tr); };
