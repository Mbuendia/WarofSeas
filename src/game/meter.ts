/** De dónde sale cada punto de daño. */
export type Src = 'canon' | 'ariete' | 'fuego' | 'ulti';
export const SRC: Src[] = ['canon', 'ariete', 'fuego', 'ulti'];
const MAX = 1800;
/** Cuaderno del artillero: daño hecho y recibido, segundo a segundo, durante el viaje. */
export class Meter {
  /** Cada fila es un segundo: cuatro orígenes y el daño recibido. */
  rows: Float64Array[] = []; cur = new Float64Array(5); private acc = 0; peak = 0; total = 0; hurtTotal = 0; busy = 0;
  reset() { this.rows.length = 0; this.cur.fill(0); this.acc = 0; this.peak = this.total = this.hurtTotal = this.busy = 0; }
  add(s: Src, n: number) { if (n > 0) { this.cur[SRC.indexOf(s)] += n; this.total += n; } }
  hurt(n: number) { this.cur[4] += n; this.hurtTotal += n; }
  step(dt: number) { this.acc += dt; while (this.acc >= 1) { this.acc -= 1; const r = this.cur, d = r[0] + r[1] + r[2] + r[3]; this.rows.push(r); if (this.rows.length > MAX) this.rows.shift(); if (d > 0) this.busy++; this.cur = new Float64Array(5); if (d > this.peak) this.peak = d; } }
  /** Fracción del segundo que se está apuntando. */
  get frac() { return this.acc; }
  /** Daño total de cada origen y, al final, el recibido. */
  get sums() { const s = [0, 0, 0, 0, 0]; for (const r of [...this.rows, this.cur]) for (let i = 0; i < 5; i++) s[i] += r[i]; return s; }
  /** Media de los últimos `n` segundos. */
  now(n = 3) { const L = this.rows, k = Math.min(n, L.length); if (!k) return 0; let s = 0; for (let i = L.length - k; i < L.length; i++) s += L[i][0] + L[i][1] + L[i][2] + L[i][3]; return s / k; }
  /** Media de los segundos en los que hiciste daño: lo que rinde el barco peleando. */
  get mean() { return this.busy ? this.total / this.busy : 0; }
}
