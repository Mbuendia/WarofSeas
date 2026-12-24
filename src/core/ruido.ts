// Ruido de valor en CPU y azar por coordenadas. Sin dibujado: de aquí sale la forma de todas las islas.
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const hsh = (x: number, y: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const vnoise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hsh(i, j), hsh(i + 1, j), u), mix(hsh(i, j + 1), hsh(i + 1, j + 1), u), v); };
export const fbm = (x: number, y: number, o = 5) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; } return s; };
export const ridge = (x: number, y: number, o = 5) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(vnoise(x, y) * 2 - 1)); x = x * 2.1 + 5.3; y = y * 2.1 + 1.7; a *= 0.5; } return s; };
/** Azar de 0 a 1 que depende de la semilla del mundo, de la celda y de para qué se pide. */
export function azar(w: number, a: number, b: number, i: number): number {
  let h = w | 0; for (const q of [a, b, i]) { h = Math.imul(h ^ (q | 0), 0x5bd1e995); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 15; }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
