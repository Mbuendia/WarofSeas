import * as THREE from 'three';
import { Music, type Mood } from './music';
import { Songs } from './songs';
import { Bandas, type Pieza } from './bandas';
import { DURA, Voces } from './voces';
/** Todo el sonido se sintetiza menos las canciones cantadas y la música de las escenas, que están en public/musica. */
/** Volumen de la música de las escenas respecto al que elige el jugador. */
const FUERZA = 1.1;
/** Sonidos de batalla que se dejan grabados al empezar: ponerlos cuesta una décima parte que sintetizarlos en cada disparo. */
const GRABADOS = ['canon', 'explosion', 'madera', 'crujido', 'chapuzon', 'hierro', 'virote', 'lanza', 'fuego', 'piedra', 'arpon', 'cadena', 'misil', 'martillo', 'moneda', 'palo', 'hundir'], TOMAS = 3;
/** Fuera de estos tonos la grabación se notaría estirada y se sintetiza. */
const TONO = [0.75, 1.45];
/** Tope final: deja igual lo que no llega a 0,8 y redondea lo que pasa, para que nunca chasquee. */
const redondea = () => { const n = 4097, w = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, y = Math.abs(x) * 4; w[i] = Math.sign(x) * (y < 0.8 ? y : 0.8 + 0.19 * Math.tanh((y - 0.8) / 0.19)); } return w; };
export class Audio2 {
  private c: AudioContext | null = null; private master!: GainNode; private noise!: AudioBuffer; private sea!: GainNode; private wind!: GainNode; private music: Music | null = null; private bandas: Bandas | null = null; private rev!: ConvolverNode; vol = 0.7; ear = new THREE.Vector3(); right = new THREE.Vector3(1, 0, 0); mood: Mood = 'puerto'; readonly cantadas = new Songs(new Audio()); private songs = 0.7;
  /** Por aquí pasa todo lo suelto (disparos, golpes) antes de juntarse con el mar y la música. */ private fx!: GainNode; private voces = new Voces(); private tomas = new Map<string, AudioBuffer[]>(); private callado = false; private visto = 0; private desde = 0;
  start() { if (this.c) { this.cantadas.wake(); this.despierta(); return; } const A = window.AudioContext; if (!A) return; const c = (this.c = new A({ latencyHint: 'balanced' })); this.master = c.createGain(); this.master.gain.value = this.vol; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; const pre = c.createGain(), tope = c.createWaveShaper(); pre.gain.value = 0.25; tope.curve = redondea(); this.master.connect(comp).connect(pre).connect(tope).connect(c.destination);
    this.fx = c.createGain(); const fc = c.createDynamicsCompressor(); fc.threshold.value = -12; fc.ratio.value = 6; fc.attack.value = 0.002; fc.release.value = 0.18; const fg = c.createGain(); fg.gain.value = 0.95; this.fx.connect(fc).connect(fg).connect(this.master); c.onstatechange = () => this.despierta();
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const ir = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 3.2; } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.28; this.rev.connect(rg).connect(this.master); fg.connect(this.rev);
    const loop = (f: number, q: number, type: BiquadFilterType, lfo: number, dep: number) => { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.7; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = lfo; lg.gain.value = dep; l.connect(lg).connect(b.frequency); s.connect(b).connect(g).connect(this.master); s.start(); l.start(); g.gain.value = 0; return g; }; this.sea = loop(420, 0.4, 'lowpass', 0.11, 210); this.wind = loop(780, 1.6, 'bandpass', 0.07, 330); this.music = new Music(c, this.master, this.rev); this.music.out.gain.value = this.songs; this.bandas = new Bandas(c, this.master); this.bandas.out.gain.value = this.songs * FUERZA; if (location.protocol !== 'file:') this.cantadas.wire(c, this.master); this.cantadas.wake(); void this.graba(); }
  /** El teléfono puede parar el sonido por su cuenta (una llamada, falta de fuelle): si el juego está a la vista, se vuelve a poner. */
  private despierta() { const c = this.c; if (c && c.state !== 'running' && c.state !== 'closed' && !this.callado && !document.hidden) c.resume().catch(() => {}); }
  /** Deja grabadas unas tomas de cada sonido de batalla. Hasta que están, se sintetizan. */
  private async graba() {
    const sr = this.c!.sampleRate; for (const k of GRABADOS) { const L: AudioBuffer[] = []; for (let i = 0; i < TOMAS; i++) { try { const o = new OfflineAudioContext(1, Math.ceil(sr * DURA[k]), sr); this.synth(k, 0, 1, o.destination); L.push(await o.startRendering()); } catch { return; } } this.tomas.set(k, L); }
  }
  setVol(v: number) { this.vol = v; if (this.c) this.master.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  /** Volumen de la música y si se quieren canciones cantadas o solo las melodías. */
  setMusic(v: number, voces: boolean) { this.songs = v; this.cantadas.set(voces, v); if (!this.c) return; this.music?.out.gain.setTargetAtTime(v, this.c.currentTime, 0.1); this.bandas?.out.gain.setTargetAtTime(v * FUERZA, this.c.currentTime, 0.1); }
  /** Música de una escena: se pide con tiempo (verdadero si no hay nada que esperar), se pone en el segundo que toque y se apaga. Mientras suena callan las demás. */
  pide(k: Pieza) { return this.songs <= 0 || (this.bandas?.pide(k) ?? true); }
  espera(k: Pieza) { return this.bandas?.espera(k) ?? Promise.resolve(); }
  banda(k: Pieza, s = 0) { this.bandas?.pon(k, s); }
  calla(s?: number) { this.bandas?.calla(s); }
  /** Con la pestaña o la aplicación en segundo plano no suena nada. */
  hush(off: boolean) { this.cantadas.hush(off); this.callado = off; if (this.c) (off ? this.c.suspend() : this.c.resume()).catch(() => {}); }
  private burst(t: number, dur: number, f0: number, f1: number, type: BiquadFilterType, q: number, g: number, out: AudioNode, rate = 1) { const c = out.context, s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = rate; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const a = c.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(a).connect(out); s.start(t, Math.random() * 2, dur + 0.05); }
  private tone(t: number, dur: number, f0: number, f1: number, type: OscillatorType, g: number, out: AudioNode, at = 0.004) { const c = out.context, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur); const a = c.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + at); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(out); o.start(t); o.stop(t + dur + 0.05); }
  /** Una sílaba: garganta de sierra que pasa por la boca, dos formantes en paralelo. */
  private voz(t: number, dur: number, f0: number, boca: number, g: number, out: AudioNode) { const c = out.context, o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.94, t); o.frequency.linearRampToValueAtTime(f0 * 1.06, t + dur * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.86, t + dur); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + Math.min(0.05, dur * 0.3)); a.gain.linearRampToValueAtTime(0.0001, t + dur); for (const [k, q, n] of [[1, 5, 1], [2.3, 8, 0.55]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = boca * k; b.Q.value = q; const h = c.createGain(); h.gain.value = n * 2.2; o.connect(b).connect(h).connect(a); } a.connect(out); o.start(t); o.stop(t + dur + 0.03); }
  play(k: string, p: THREE.Vector3 | null = null, vol = 1, rate = 1) {
    if (!this.c || this.vol <= 0) return; const c = this.c, t0 = c.currentTime; let t = t0, g = vol, pan = 0, cut = 18000; if (p) { const dx = p.x - this.ear.x, dz = p.z - this.ear.z, d = Math.hypot(dx, dz); g *= 1 / (1 + (d / 42) ** 1.5); pan = d > 1 ? ((dx * this.right.x + dz * this.right.z) / d) * 0.75 : 0; t += d / 340; cut = 18000 / (1 + d / 60); } if (!(g >= 0.008) || !this.voces.cabe(k, p ? g : g + 1, t0)) return;
    const o = c.createGain(); o.gain.value = g; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; const pn = c.createStereoPanner(); pn.pan.value = pan; o.connect(f).connect(pn).connect(this.fx); const r = rate * (0.94 + Math.random() * 0.12), L = rate >= TONO[0] && rate <= TONO[1] ? this.tomas.get(k) : undefined, voz = { k, g: p ? g : g + 1, t0, fin: t + (DURA[k] ?? 3) / (L ? r : 1) + 0.05, corta: null as ((t: number) => void) | null, suelta: () => pn.disconnect() }; this.voces.entra(voz);
    if (!L) { this.synth(k, t, r, o); return; } const s = c.createBufferSource(); s.buffer = L[Math.floor(Math.random() * L.length)]; s.playbackRate.value = r; s.connect(o); s.start(t); voz.corta = q => { o.gain.setTargetAtTime(0, q, 0.008); s.stop(q + 0.045); };
  }
  /** Las recetas de los sonidos. Valen igual en directo que para grabarlos. */
  private synth(k: string, t: number, r: number, o: AudioNode) {
    switch (k) {
      case 'canon': this.burst(t, 0.09, 6000, 1500, 'lowpass', 0.5, 1.1, o); this.burst(t, 1.1, 900 * r, 60, 'lowpass', 0.7, 1.3, o, 0.7); this.tone(t, 0.55, 120 * r, 28, 'sine', 1.2, o); break;
      case 'explosion': for (let i = 0; i < 3; i++) { this.burst(t + i * 0.09, 1.7, 1400 * r, 50, 'lowpass', 0.6, 1.3, o, 0.6); } this.tone(t, 1.1, 90 * r, 20, 'sine', 1.4, o); break;
      case 'virote': this.tone(t, 0.16, 260 * r, 90, 'triangle', 0.6, o); this.burst(t, 0.13, 3500, 900, 'bandpass', 1.4, 0.35, o); break;
      case 'lanza': this.tone(t, 0.3, 150 * r, 50, 'triangle', 0.9, o); this.burst(t, 0.2, 2200, 500, 'bandpass', 1.2, 0.6, o); break;
      case 'fuego': this.burst(t, 0.8, 500 * r, 1700, 'bandpass', 0.7, 0.75, o); this.tone(t, 0.25, 110, 50, 'triangle', 0.5, o); break;
      case 'piedra': this.burst(t, 0.16, 1200, 2600, 'bandpass', 1.6, 0.18, o); break;
      case 'madera': this.burst(t, 0.09, 1500 * r, 500, 'bandpass', 2.2, 1, o); this.tone(t, 0.08, 330 * r, 140, 'triangle', 0.5, o); break;
      case 'crujido': for (let i = 0; i < 7; i++) this.burst(t + i * 0.028 + Math.random() * 0.05, 0.07 + Math.random() * 0.12, (700 + Math.random() * 1900) * r, 260, 'bandpass', 2.6, 0.95, o); this.burst(t, 0.5, 420 * r, 80, 'lowpass', 0.7, 0.9, o); break;
      case 'palo': for (let i = 0; i < 16; i++) this.burst(t + (i / 16) ** 1.7 * 1.3, 0.09, (260 + Math.random() * 1200) * r, 160, 'bandpass', 5, 0.8, o); this.burst(t + 1.25, 0.8, 900 * r, 70, 'lowpass', 0.6, 1, o); break;
      case 'hundir': this.burst(t, 2.6, 260 * r, 50, 'lowpass', 0.8, 1.2, o, 0.6); for (let i = 0; i < 14; i++) this.tone(t + 0.4 + Math.random() * 2.4, 0.13, 130 + Math.random() * 130, 330 + Math.random() * 160, 'sine', 0.16, o, 0.03); for (let i = 0; i < 9; i++) this.burst(t + Math.random() * 1.6, 0.14, 500 * r, 180, 'bandpass', 4, 0.8, o); break;
      case 'chapuzon': this.burst(t, 0.75, 900 * r, 260, 'bandpass', 0.6, 0.9, o); this.burst(t + 0.06, 1.1, 3800, 900, 'highpass', 0.4, 0.2, o); break;
      case 'remo': this.burst(t, 0.42, 620 * r, 330, 'bandpass', 1, 0.2, o); this.burst(t + 0.26, 0.4, 2600, 1300, 'bandpass', 0.7, 0.07, o); break;
      case 'martillo': this.tone(t, 0.06, 900 * r, 420, 'triangle', 0.5, o); this.burst(t, 0.05, 2400 * r, 900, 'bandpass', 3, 0.7, o); break;
      case 'hierro': this.tone(t, 0.6, 1870 * r, 1840 * r, 'sine', 0.2, o); this.tone(t, 0.35, 2960 * r, 2930 * r, 'sine', 0.13, o); this.burst(t, 0.03, 5000, 3000, 'highpass', 1, 0.4, o); break;
      case 'moneda': this.tone(t, 0.16, 1560 * r, 1560 * r, 'sine', 0.12, o); this.tone(t + 0.05, 0.3, 2340 * r, 2340 * r, 'sine', 0.11, o); break;
      case 'botin': [784, 988, 1175, 1568].forEach((q, i) => this.tone(t + i * 0.06, 0.4, q, q, 'triangle', 0.17, o)); break;
      case 'comprar': [392, 587, 784].forEach((q, i) => this.tone(t + i * 0.05, 0.5, q, q, 'triangle', 0.2, o)); this.burst(t, 0.06, 1800, 700, 'bandpass', 2, 0.6, o); break;
      case 'no': this.tone(t, 0.16, 170, 120, 'square', 0.09, o); break; case 'mover': this.tone(t, 0.05, 620, 560, 'triangle', 0.08, o); break;
      case 'campana': [523, 1244, 1710, 2480].forEach((q, i) => this.tone(t, 2.2 / (i + 1), q, q, 'sine', 0.24 / (i + 1), o)); break;
      case 'cuerno': for (const [q, d] of [[98, 0], [147, 0.05], [196, 0.42]]) { this.tone(t + d, 1.7 - d, q * r * 0.98, q * r, 'sawtooth', 0.2, o, 0.14); this.tone(t + d, 1.7 - d, q * r * 0.5, q * r * 0.5, 'triangle', 0.24, o, 0.1); } this.burst(t, 1.5, 500, 260, 'bandpass', 1.5, 0.16, o); break;
      case 'listo': [392, 523, 659, 784].forEach((q, i) => this.tone(t + i * 0.07, 0.7, q, q, 'triangle', 0.16, o)); break;
      case 'trueno': this.burst(t, 0.12, 7000, 1800, 'highpass', 0.5, 0.9, o); for (let i = 0; i < 5; i++) this.burst(t + 0.05 + i * 0.16 * Math.random() + i * 0.09, 1.6, 420 * r, 40, 'lowpass', 0.6, 1.2 - i * 0.15, o, 0.5); break;
      case 'llamarada': this.burst(t, 1.3, 260 * r, 1500, 'bandpass', 0.6, 1, o); this.burst(t + 0.1, 1.6, 900, 120, 'lowpass', 0.6, 0.8, o, 0.6); break;
      case 'viento': this.burst(t, 2.4, 240 * r, 900, 'bandpass', 2.4, 0.9, o, 0.8); this.burst(t + 0.2, 2.6, 1500, 300, 'bandpass', 3, 0.3, o); break;
      case 'misil': this.burst(t, 1.5, 420 * r, 3200, 'bandpass', 0.8, 0.8, o, 0.4); this.burst(t, 0.5, 900 * r, 90, 'lowpass', 0.7, 0.9, o); break;
      case 'arpon': this.tone(t, 0.22, 210 * r, 60, 'sawtooth', 0.4, o); this.burst(t, 0.5, 900 * r, 3600, 'bandpass', 1.6, 0.5, o); this.tone(t, 0.7, 880 * r, 300 * r, 'sine', 0.09, o, 0.05); break;
      // la Tortuga: voces hechas de dientes de sierra con dos formantes, y su corral
      case 'jarana': for (let i = 0; i < 9; i++) this.voz(t + Math.random() * 1.5, 0.1 + Math.random() * 0.16, (105 + Math.random() * 120) * r, 420 + Math.random() * 500, 0.1, o); for (let i = 0; i < 3; i++) this.tone(t + Math.random() * 1.4, 0.12, 2300 + Math.random() * 900, 2200, 'sine', 0.04, o); break;
      case 'brindis': for (const q of [98, 123, 147, 165, 196]) this.voz(t + Math.random() * 0.07, 0.5 + Math.random() * 0.2, q * r * (0.98 + Math.random() * 0.04), 640, 0.13, o); for (let i = 0; i < 4; i++) this.tone(t + 0.55 + i * 0.07, 0.2, 2500 + Math.random() * 900, 2400, 'sine', 0.06, o); break;
      case 'gallina': for (let i = 0; i < 4; i++) this.voz(t + i * 0.17 + Math.random() * 0.05, i === 3 ? 0.28 : 0.07, (i === 3 ? 560 : 400) * r, 1300, 0.13, o); break;
      case 'gallo': for (const [d, l, q] of [[0, 0.16, 520], [0.2, 0.14, 660], [0.38, 0.24, 780], [0.66, 0.7, 640]]) this.voz(t + d, l, q * r, 1500, 0.2, o); break;
      case 'cerdo': for (let i = 0; i < 3; i++) { this.voz(t + i * 0.24, 0.13, (78 + Math.random() * 30) * r, 380, 0.24, o); this.burst(t + i * 0.24, 0.12, 620 * r, 300, 'bandpass', 3, 0.3, o); } break;
      case 'cadena': for (let i = 0; i < 9; i++) { const q = t + i * 0.045 + Math.random() * 0.03; this.burst(q, 0.05, (3200 + Math.random() * 2600) * r, 1800, 'bandpass', 7, 0.5, o); this.tone(q, 0.07, (1500 + Math.random() * 900) * r, 1300 * r, 'triangle', 0.07, o); } break;
      case 'pinza': this.burst(t, 0.04, 2600 * r, 1100, 'bandpass', 3, 1.3, o); this.tone(t, 0.06, 540 * r, 180, 'triangle', 0.7, o); this.burst(t + 0.05, 0.12, 1500 * r, 500, 'bandpass', 4, 0.6, o); break;
      case 'gemido': for (const [q, d] of [[62, 0], [65.5, 0.2], [93, 0.5]]) this.tone(t + d, 3.4 - d, q * r * 1.25, q * r * 0.72, 'sawtooth', 0.17, o, 1.1); this.burst(t, 3.2, 300 * r, 130, 'bandpass', 5, 0.7, o, 0.5); break;
      case 'grito': this.scream(t, r, o); break;
      case 'cohete': this.burst(t, 0.9, 700, 2800, 'bandpass', 3, 0.22, o); break;
    }
  }
  /** Un marinero muerto de miedo: garganta de sierra que sube y se quiebra, filtrada por los formantes de una «a». */
  private scream(t: number, r: number, out: AudioNode) {
    const c = out.context, dur = 0.9 + Math.random() * 0.7, src = c.createGain(), env = c.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(0.9, t + 0.07); env.gain.setValueAtTime(0.9, t + dur * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, t + dur); env.connect(out);
    const f = 300 * r, vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 8.5; vg.gain.setValueAtTime(4, t); vg.gain.linearRampToValueAtTime(38, t + dur); vib.connect(vg); vib.start(t); vib.stop(t + dur + 0.05);
    for (const [type, k, g] of [['sawtooth', 1, 0.5], ['square', 1.006, 0.16]] as const) { const o = c.createOscillator(), a = c.createGain(); o.type = type; a.gain.value = g; o.frequency.setValueAtTime(f * k, t); o.frequency.exponentialRampToValueAtTime(f * 1.9 * k, t + dur * 0.28); o.frequency.setValueAtTime(f * 1.9 * k, t + dur * 0.55); o.frequency.exponentialRampToValueAtTime(f * 0.95 * k, t + dur); vg.connect(o.frequency); o.connect(a).connect(src); o.start(t); o.stop(t + dur + 0.05); }
    for (const [hz, q, g] of [[820, 7, 1.1], [1280, 9, 0.8], [2750, 9, 0.35]]) { const b = c.createBiquadFilter(), a = c.createGain(); b.type = 'bandpass'; b.frequency.value = hz * (0.92 + r * 0.08); b.Q.value = q; a.gain.value = g; src.connect(b).connect(a).connect(env); } this.burst(t, dur * 0.9, 1900, 1300, 'bandpass', 1.6, 0.12, out);
  }
  /** Si el reloj del sonido lleva dos segundos clavado aunque diga que funciona, lo para y lo arranca. */
  private vigila(t: number) { const c = this.c!, n = performance.now(); if (t !== this.visto || c.state !== 'running' || n - this.desde > 6000) { this.visto = t; this.desde = n; } else if (n - this.desde > 2000) { this.desde = n; c.suspend().then(() => this.despierta(), () => {}); } }
  /** Viento, mar y música según lo que pasa. */
  update(sea: number, speed: number) { const c = this.c; if (!c) return; const t = c.currentTime; this.voces.limpia(t); this.vigila(t); this.sea.gain.setTargetAtTime(0.10 + sea * 0.11 + speed * 0.05, t, 0.6); this.wind.gain.setTargetAtTime(0.012 + sea * 0.03, t, 0.8); if (this.music) { const escena = !!this.bandas?.cual, tenso = escena || this.mood === 'presagio'; this.cantadas.tense(tenso); this.music.mood = this.mood; if (this.songs > 0 && !escena && (tenso || !this.cantadas.ok)) this.music.tick(t + 0.25); } }
}
