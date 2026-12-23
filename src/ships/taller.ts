import Forge from './forge.worker?worker&inline';
let w: Worker | null = null, dead = false; const wait = new Map<string, { ok: (m: never) => void; no: () => void }>();
const cierra = () => { dead = true; for (const f of wait.values()) f.no(); wait.clear(); };
/** Encarga una pieza al taller, que modela fuera del hilo principal para que la imagen no se pare. Si el taller no abre, la promesa falla y quien la pidió la monta por su cuenta. */
export function encarga<T>(key: string, pedido: object): Promise<T> {
  if (!w && !dead) try { w = new Forge(); w.onmessage = e => { wait.get(e.data.key)?.ok(e.data as never); wait.delete(e.data.key); }; w.onerror = cierra; } catch { dead = true; }
  return dead ? Promise.reject(new Error('sin taller')) : new Promise<T>((ok, no) => { wait.set(key, { ok, no: () => no(new Error('sin taller')) }); w!.postMessage({ key, ...pedido }); });
}
