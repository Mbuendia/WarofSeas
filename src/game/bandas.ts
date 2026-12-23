/** Música grabada para las escenas de la Esmeralda Negra. Va encajada con la cámara, así que se puede llevar a un segundo concreto. */
export type Pieza = 'acecho' | 'entrega';
export const PIEZAS: Pieza[] = ['acecho', 'entrega'];
/** Segundos entre los que da vueltas la persecución: los dos extremos suenan igual y el salto no se oye. */
export const BUCLE: Partial<Record<Pieza, [number, number]>> = { acecho: [23.9, 78.3] };
/** Lo que puede separarse la música de la imagen antes de recolocarla, y lo que tarda en cruzarse consigo misma al hacerlo. */
const HOLGURA = 0.12, CRUCE = 0.07;
const baja = async (k: Pieza) => { const r = await fetch(`musica/escenas/${k}.mp3`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(k); return r.arrayBuffer(); };

export class Bandas {
  readonly out: GainNode; /** Lo que suena ahora. */ cual: Pieza | null = null; private discos = new Map<Pieza, AudioBuffer | null>(); private viene = new Map<Pieza, Promise<void>>(); private src: AudioBufferSourceNode | null = null; private paso: GainNode | null = null; private t0 = 0;
  constructor(private c: BaseAudioContext, to: AudioNode, private trae = baja) { this.out = c.createGain(); this.out.connect(to); }
  /** Se cumple cuando la pieza está lista o cuando ya se sabe que no va a llegar. */
  espera(k: Pieza): Promise<void> {
    if (this.discos.has(k)) return Promise.resolve(); let p = this.viene.get(k);
    if (!p) { p = this.trae(k).then(b => this.c.decodeAudioData(b)).then(b => void this.discos.set(k, b), () => void this.discos.set(k, null)).then(() => void this.viene.delete(k)); this.viene.set(k, p); } return p;
  }
  /** La pide si hace falta. Verdadero si ya no hay nada que esperar. */
  pide(k: Pieza): boolean { void this.espera(k); return this.discos.has(k); }
  /** Pone la pieza desde el segundo `s`. Si ya sonaba, solo la mueve cuando se había separado de la imagen. Falso si no hay archivo: que suene la sintetizada. */
  pon(k: Pieza, s = 0): boolean {
    const b = this.discos.get(k), c = this.c; if (!b) { this.discos.delete(k); return false; } if (this.cual === k && Math.abs(c.currentTime - this.t0 - s) < HOLGURA) return true;
    this.suelta(CRUCE); const n = c.createBufferSource(), g = c.createGain(), t = c.currentTime, L = BUCLE[k]; n.buffer = b; if (L) { n.loop = true; [n.loopStart, n.loopEnd] = L; } g.gain.setValueAtTime(s > 0 ? 0 : 1, t); g.gain.linearRampToValueAtTime(1, t + CRUCE); n.connect(g).connect(this.out); n.start(t, s); n.onended = () => { if (this.src === n) this.calla(0); }; this.src = n; this.paso = g; this.t0 = t - s; this.cual = k; return true;
  }
  /** Se apaga en `s` segundos y deja libre la memoria. */
  calla(s = 2.5) { if (this.cual) this.discos.delete(this.cual); this.suelta(s); this.cual = null; }
  private suelta(s: number) { const n = this.src, g = this.paso, t = this.c.currentTime; this.src = this.paso = null; if (!n || !g) return; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + s); n.stop(t + s + 0.05); }
}
