/** Canciones cantadas: un pirata y el coro de la tripulación. Suenan una tras otra y, al acabar la última, vuelve la primera. */
export interface Cancion { id: string; title: string }
/** Cada una es `public/musica/<id>.mp3`. */
export const CANCIONES: Cancion[] = [
  { id: 'mareas-de-hierro', title: 'Mareas de hierro' },
  { id: 'el-pez-de-hierro', title: 'El pez de hierro' },
  { id: 'fuego-por-babor', title: 'Fuego por babor' },
  { id: 'gaitas-y-canones', title: 'Gaitas y cañones' },
  { id: 'nadie-lo-vio-pasar', title: 'Nadie lo vio pasar' },
  { id: 'la-reina-negra', title: 'La Reina Negra' },
  { id: 'al-abordaje', title: 'Al abordaje' },
];
/** Lo que se usa de un <audio>; en las pruebas se cambia por uno de mentira. */
export type Reproductor = Pick<HTMLAudioElement, 'src' | 'volume' | 'paused' | 'play' | 'pause' | 'addEventListener'>;

export class Songs {
  i: number; private on = false; private tocado = false; private hidden = false; private tensa = false; private vol = 0; private fails = 0; private gain: GainNode | null = null;
  constructor(private el: Reproductor, readonly list: Cancion[] = CANCIONES, first = Math.floor(Math.random() * list.length)) {
    this.i = first; if (list.length) el.src = this.url(); el.addEventListener('ended', () => this.next()); el.addEventListener('playing', () => { this.fails = 0; });
    // Si un archivo no llega, prueba con la siguiente; si no llega ninguna, el juego vuelve a la música sintetizada.
    el.addEventListener('error', () => { if (++this.fails < this.list.length) this.next(); });
  }
  private url() { return `musica/${this.list[this.i].id}.mp3`; }
  /** Pasa el sonido por la mesa del juego. Al abrir el HTML con doble clic el navegador no lo permite y manda el volumen del propio <audio>. */
  wire(c: AudioContext, to: AudioNode) { this.gain = c.createGain(); this.gain.gain.value = 0; this.el.volume = 1; c.createMediaElementSource(this.el as HTMLAudioElement).connect(this.gain).connect(to); }
  /** Falso si no hay canciones que poner: entonces suena la música sintetizada. */
  get ok() { return this.on && this.list.length > 0 && this.fails < this.list.length; }
  get title() { return this.list[this.i]?.title ?? ''; }
  /** Volver a encenderlas les da otra oportunidad si antes no hubo red. */
  set(on: boolean, vol: number) { if (on && !this.on) this.fails = 0; this.on = on; this.vol = vol; this.sync(); }
  hush(off: boolean) { this.hidden = off; this.sync(); }
  /** Baja la canción del todo mientras suena la música de tensión; sigue corriendo por debajo. */
  tense(on: boolean) { if (this.tensa === on) return; this.tensa = on; this.sync(); }
  next() { if (!this.list.length) return; this.i = (this.i + 1) % this.list.length; this.el.src = this.url(); this.sync(); }
  /** El navegador no deja sonar nada hasta que se toca la pantalla: se llama en cada toque. */
  wake() { this.tocado = true; this.sync(); }
  /** Pone o para según los ajustes. */
  private sync() {
    const v = this.tensa ? 0 : this.vol * 0.6; if (this.gain) this.gain.gain.setTargetAtTime(v, this.gain.context.currentTime, 0.5); else this.el.volume = v;
    if (this.tocado && this.ok && this.vol > 0 && !this.hidden) { if (this.el.paused) void this.el.play().catch(() => {}); } else if (!this.el.paused) this.el.pause();
  }
}
