/** Reparto de los sonidos sueltos: cuántos pueden sonar a la vez y cuál se corta cuando ya no caben más. */
/** Tope en total y de cada clase. Por encima, un teléfono no llega a calcular el sonido a tiempo y se queda mudo. */
export const TOPE = 24, TOPE_CLASE = 8;
/** Segundos mínimos entre dos sonidos iguales, y lo que se añade por cada uno que ya está sonando. */
const HUECO = 0.028, APRIETO = 0.009;
/** Segundos que ocupa cada sonido. */
export const DURA: Record<string, number> = { canon: 1.2, explosion: 1.95, virote: 0.25, lanza: 0.4, fuego: 0.9, piedra: 0.25, madera: 0.2, crujido: 0.6, palo: 2.15, hundir: 3, chapuzon: 1.25, remo: 0.75, martillo: 0.15, hierro: 0.7, moneda: 0.45, botin: 0.7, comprar: 0.7, no: 0.25, mover: 0.15, campana: 2.3, cuerno: 1.8, listo: 1, trueno: 2.8, llamarada: 1.8, viento: 2.9, misil: 1.6, arpon: 0.8, cadena: 0.65, pinza: 0.25, gemido: 3.5, grito: 1.7, cohete: 1, jarana: 1.9, brindis: 1.05, gallina: 1, gallo: 1.5, cerdo: 0.75 };
/** `corta` lo apaga antes de tiempo; `fin` es cuando ya se puede soltar. */
export interface Voz { k: string; g: number; t0: number; fin: number; corta: ((t: number) => void) | null; suelta: () => void }

export class Voces {
  readonly L: Voz[] = []; private last = new Map<string, number>();
  /** Lo que se echaría de menos ahora: el volumen, cada vez menos según se apaga. */
  private peso(v: Voz, t: number) { return v.g * Math.max(0, 1 - Math.max(0, t - v.t0) / (v.fin - v.t0)); }
  /** Suelta los que ya han acabado. */
  limpia(t: number) { for (let i = this.L.length - 1; i >= 0; i--) if (this.L[i].fin <= t) { this.L[i].suelta(); this.L.splice(i, 1); } }
  /** ¿Cabe un sonido `k` de volumen `g`? Si está lleno, corta el que menos se oiga, salvo que el nuevo se oiga menos todavía. */
  cabe(k: string, g: number, t: number): boolean {
    this.limpia(t); const own = this.L.filter(v => v.k === k); if (t - (this.last.get(k) ?? -1) < HUECO + APRIETO * own.length) return false;
    const full = own.length >= TOPE_CLASE ? own : this.L.length >= TOPE ? this.L : null;
    if (full) { let w: Voz | null = null, m = g; for (const v of full) { const q = this.peso(v, t); if (v.corta && q < m) { m = q; w = v; } } if (!w) return false; w.corta!(t); w.corta = null; w.fin = t + 0.05; w.k = ''; w.g = 0; }
    this.last.set(k, t); return true;
  }
  entra(v: Voz) { this.L.push(v); }
}
