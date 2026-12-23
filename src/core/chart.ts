/** Carta de marear: qué trozos del mar has visto ya. Una rejilla de bits que cabe en la partida guardada. */
export const CN = 408, CS = 120, CH = (CN * CS) / 2;
/** Lado de la carta antes de que hubiera mares más allá de la calavera: las guardadas así se recolocan al leerlas. */
const OLD = 216;
export class Chart {
  bits = new Uint8Array(Math.ceil((CN * CN) / 8)); /** Cambia cada vez que se descubre algo. */ ver = 0; n = 0; private dirty = false; private txt = '';
  constructor(s = '') { if (s) try { const b = atob(s); if (b.length === (OLD * OLD) / 8) { const o = (CN - OLD) / 2; for (let k = 0; k < OLD * OLD; k++) if (b.charCodeAt(k >> 3) >> (k & 7) & 1) { const q = (Math.floor(k / OLD) + o) * CN + (k % OLD) + o; this.bits[q >> 3] |= 1 << (q & 7); } this.dirty = true; } else { for (let i = 0; i < Math.min(b.length, this.bits.length); i++) this.bits[i] = b.charCodeAt(i); this.txt = s; } for (const v of this.bits) for (let k = v; k; k &= k - 1) this.n++; } catch { /* carta ilegible: se empieza en blanco */ } }
  private get(i: number, j: number) { if (i < 0 || j < 0 || i >= CN || j >= CN) return false; const k = j * CN + i; return (this.bits[k >> 3] >> (k & 7) & 1) === 1; }
  has(x: number, z: number) { return this.get(Math.floor((x + CH) / CS), Math.floor((z + CH) / CS)); }
  cell(i: number, j: number) { return this.get(i, j); }
  /** Descubre un círculo. Devuelve cuántas casillas eran nuevas. */
  reveal(x: number, z: number, r: number): number { let c = 0; const i0 = Math.max(0, Math.floor((x - r + CH) / CS)), i1 = Math.min(CN - 1, Math.floor((x + r + CH) / CS)), j0 = Math.max(0, Math.floor((z - r + CH) / CS)), j1 = Math.min(CN - 1, Math.floor((z + r + CH) / CS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (Math.hypot((i + 0.5) * CS - CH - x, (j + 0.5) * CS - CH - z) > r || this.get(i, j)) continue; const k = j * CN + i; this.bits[k >> 3] |= 1 << (k & 7); c++; } if (c) { this.n += c; this.ver++; this.dirty = true; } return c; }
  save(): string { if (this.dirty) { let s = ''; for (let i = 0; i < this.bits.length; i += 4096) s += String.fromCharCode(...this.bits.subarray(i, i + 4096)); this.txt = btoa(s); this.dirty = false; } return this.txt; }
}
