/** Música del juego: melodías propias de taberna y de alta mar, tocadas con instrumentos sintetizados. No descarga nada. */
export type Mood = 'puerto' | 'mar' | 'combate' | 'fin' | 'presagio';
/** Nota: grado MIDI (0 = silencio) y duración en corcheas. */
export type Note = [number, number];
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** «D4» o «C#5» a número MIDI; «-» es silencio. */
export const midi = (s: string) => (s === '-' ? 0 : SEMI[s[0]] + (s.includes('#') ? 1 : s.includes('b') ? -1 : 0) + 12 * (Number(s.at(-1)) + 1));
const tune = (s: string): Note[] => s.trim().split(/[\s|]+/).map(x => { const [n, d] = x.split(':'); return [midi(n), Number(d ?? 1)]; });

/** Compás de 6/8. Cada acorde dura un compás: bajo, quinta y las tres notas del rasgueo. */
const CH: Record<string, number[]> = { Dm: [38, 45, 62, 65, 69], C: [36, 43, 60, 64, 67], Am: [33, 40, 57, 60, 64], Bb: [34, 41, 58, 62, 65], F: [41, 36, 60, 65, 69], Gm: [31, 38, 58, 62, 67], A: [33, 40, 57, 61, 64], D: [38, 45, 62, 66, 69], G: [31, 38, 59, 62, 67] };
export interface Song { chords: string[]; tune: Note[] }
/** Giga de taberna: suena en puerto, y más deprisa en combate. */
export const GIGA: Song = {
  chords: 'Dm Dm C Am Bb F Gm Dm F C Gm Dm F C A Dm'.split(' '),
  tune: tune(`A4:2 F4 D4:2 E4 | F4:2 G4 A4:3 | G4:2 E4 C4:2 D4 | E4:3 A3:2 C4 | D4:2 F4 Bb4:2 A4 | A4 G4 F4 C5:3 | Bb4 A4 G4 E4:2 F4 | D4:5 -
    C5:2 C5 A4:2 F4 | G4:2 A4 G4:2 E4 | D5:2 Bb4 G4:2 A4 | Bb4 A4 F4 A4:3 | C5:2 D5 C5:2 A4 | G4 A4 Bb4 C5:2 G4 | A4:2 E4 C#4:2 E4 | D4:5 -`),
};
/** Canción de alta mar: lenta, con mucho aire entre frase y frase. */
export const MAR: Song = {
  chords: 'Dm Dm C C Bb F A A Dm F C Gm Bb C Dm Dm'.split(' '),
  tune: tune(`D4:3 F4:3 | A4:6 | G4:3 E4:3 | C4:6 | D4:3 F4:2 G4 | A4:4 F4:2 | E4:6 | -:6
    A4:3 D5:3 | C5:4 A4:2 | G4:6 | Bb4:3 A4:2 G4 | F4:3 D4:3 | E4:4 C4:2 | D4:6 | -:6`),
};
/** Fiesta en la isla: la giga en re mayor. */
export const FIN: Song = {
  chords: 'D D G A D G A D'.split(' '),
  tune: tune('A4:2 A4 F#4:2 A4 | D5:2 C#5 D5:3 | B4:2 D5 B4:2 G4 | A4:3 E4:3 | F#4:2 A4 D5:2 F#5 | E5 D5 B4 D5:3 | C#5:2 B4 A4:2 G4 | F#4 E4 D4:3 -'),
};
/** La Esmeralda Negra: un latido, dos cuerdas que no se ponen de acuerdo y un lamento que baja. */
export const PRESAGIO: Song = {
  chords: 'Dm Dm Bb A Dm Gm A Dm'.split(' '),
  tune: tune('D4:3 Eb4:3 | D4:6 | F4:3 E4:3 | C#4:6 | A4:3 Bb4:3 | G4:4 F4:2 | E4:3 C#4:3 | D4:6'),
};
const PLAN: Record<Mood, { song: Song; beat: number }> = { puerto: { song: GIGA, beat: 0.2 }, mar: { song: MAR, beat: 0.3 }, combate: { song: GIGA, beat: 0.158 }, fin: { song: FIN, beat: 0.17 }, presagio: { song: PRESAGIO, beat: 0.27 } };
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class Music {
  readonly out: GainNode; mood: Mood = 'puerto'; private string: AudioBuffer; private noise: AudioBuffer; private reed: PeriodicWave; private box: BiquadFilterNode; private next = 0; private step = 0; private pass = 0; private cur: Mood = 'puerto'; private at: Map<number, Note> = new Map();
  constructor(private c: BaseAudioContext, to: AudioNode, room: AudioNode) {
    this.out = c.createGain(); this.out.connect(to); const wet = c.createGain(); wet.gain.value = 0.7; this.out.connect(wet).connect(room);
    // Cuerda pulsada (Karplus-Strong) en re3: un solo golpe grabado que luego se transporta.
    const sr = c.sampleRate, N = Math.round(sr / hz(50) - 0.5), L = Math.round(sr * 2.2); this.string = c.createBuffer(1, L, sr); const s = this.string.getChannelData(0); let low = 0; for (let i = 0; i < L; i++) { if (i < N) { low += (Math.random() * 2 - 1 - low) * 0.55; s[i] = low; } else s[i] = (s[i - N] * 0.5 + s[i - N + (i > N ? -1 : 0)] * 0.5) * 0.9965; } let top = 0; for (const x of s) top = Math.max(top, Math.abs(x)); for (let i = 0; i < L; i++) s[i] = (s[i] / top) * Math.min(1, (L - i) / (sr * 0.15));
    this.noise = c.createBuffer(1, Math.round(sr * 0.5), sr); const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // Lengüeta de concertina y caja que la redondea.
    const h = [0, 1, 0.55, 0.62, 0.3, 0.34, 0.16, 0.2, 0.09, 0.1, 0.05]; this.reed = c.createPeriodicWave(new Float32Array(h.length), new Float32Array(h)); this.box = c.createBiquadFilter(); this.box.type = 'lowpass'; this.box.frequency.value = 2400; this.box.Q.value = 0.6; this.box.connect(this.out); this.start('puerto');
  }
  private start(m: Mood) { this.cur = m; this.step = 0; this.pass = 0; this.at.clear(); let t = 0; for (const n of PLAN[m].song.tune) { this.at.set(t, n); t += n[1]; } }
  /** Programa lo que falte hasta `until`. Los cambios de ambiente entran al empezar un compás. */
  tick(until: number) {
    if (this.next < this.c.currentTime - 0.5) this.next = this.c.currentTime + 0.08; // vuelve de una pausa: no intenta recuperar lo perdido
    while (this.next < until) { if (this.step % 6 === 0 && this.mood !== this.cur) this.start(this.mood); this.beat(this.next); this.next += PLAN[this.cur].beat; if (++this.step >= PLAN[this.cur].song.chords.length * 6) { this.step = 0; this.pass++; } }
  }
  private env(t: number, g: number, at: number, dur: number, rel: number, to: AudioNode = this.out) { const e = this.c.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + at); e.gain.setValueAtTime(g, t + Math.max(at, dur)); e.gain.linearRampToValueAtTime(0, t + Math.max(at, dur) + rel); e.connect(to); return e; }
  private pluck(t: number, m: number, g: number) { const s = this.c.createBufferSource(); s.buffer = this.string; s.playbackRate.value = hz(m) / hz(50); const e = this.c.createGain(); e.gain.value = g; s.connect(e).connect(this.out); s.start(t); }
  private squeeze(t: number, m: number, d: number, g: number) { const e = this.env(t, g, 0.035, d * 0.86, 0.07, this.box); for (const k of [-5, 6]) { const o = this.c.createOscillator(); o.setPeriodicWave(this.reed); o.frequency.value = hz(m); o.detune.value = k; o.connect(e); o.start(t); o.stop(t + d + 0.15); } }
  /** Flautín: casi un seno, con soplo al entrar y vibrato en las largas. */
  private whistle(t: number, m: number, d: number, g: number) { const e = this.env(t, g, 0.05, d * 0.9, 0.12), o = this.c.createOscillator(), o2 = this.c.createOscillator(), g2 = this.c.createGain(); o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = o2.frequency.value = hz(m); g2.gain.value = 0.22; o.connect(e); o2.connect(g2).connect(e); if (d > 0.5) { const v = this.c.createOscillator(), vg = this.c.createGain(); v.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(hz(m) * 0.007, t + d * 0.7); v.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency); v.start(t); v.stop(t + d + 0.2); } for (const q of [o, o2]) { q.start(t); q.stop(t + d + 0.2); } this.hiss(t, 0.05, hz(m) * 2, g * 0.35); }
  private hiss(t: number, d: number, f: number, g: number, type: BiquadFilterType = 'bandpass') { const s = this.c.createBufferSource(); s.buffer = this.noise; const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, this.c.sampleRate * 0.45); const e = this.c.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(b).connect(e).connect(this.out); s.start(t, Math.random() * 0.2, d + 0.02); }
  private drum(t: number, f: number, g: number) { const o = this.c.createOscillator(), e = this.c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.22); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(e).connect(this.out); o.start(t); o.stop(t + 0.32); this.hiss(t, 0.045, 900, g * 0.4, 'lowpass'); }
  private beat(t: number) {
    const s = this.step, k = s % 6, bar = Math.floor(s / 6), P = PLAN[this.cur], [b, f, ...x] = CH[P.song.chords[bar]], n = this.at.get(s), d = n ? n[1] * P.beat : 0, hi = bar >= P.song.chords.length / 2;
    if (this.cur === 'mar') { // arpegio y nota tendida; la melodía entra una vuelta sí y otra no
      this.pluck(t, k === 0 ? b : [0, x[0], x[1], x[2], x[1], x[0]][k], k === 0 ? 0.36 : 0.15); if (k === 0) { this.squeeze(t, b + 12, P.beat * 6, 0.034); this.squeeze(t, f + 12, P.beat * 6, 0.025); }
      if (n && n[0] && this.pass % 2 === 0) { if (hi) this.whistle(t, n[0] + 12, d, 0.075); else this.squeeze(t, n[0], d, 0.08); } return;
    }
    if (this.cur === 'presagio') { // late el bajo, las cuerdas graves rozan a medio tono y la tensión sube con cada vuelta
      if (k === 0) this.drum(t, 62, 0.8); if (k === 1) this.drum(t, 54, 0.5); if (bar % 4 === 3 && k > 2) this.drum(t, 84 + k * 6, 0.3); if (k === 0) { this.squeeze(t, b, P.beat * 6.2, 0.1); this.squeeze(t, b + 12, P.beat * 6.2, 0.05); if (bar % 2) this.squeeze(t, b + 13, P.beat * 6, 0.022); }
      this.pluck(t, k % 2 ? b + 12 : b + (k === 2 && bar % 2 ? 13 : 24), 0.13); if (this.pass > 0 && k % 2) this.hiss(t, 0.05, 3400, 0.05); if (n && n[0]) { this.whistle(t, n[0] + 12, d, 0.05); this.squeeze(t, n[0], d, 0.05); if (this.pass % 2) this.whistle(t, n[0] + 18, d, 0.02); } return;
    }
    if (this.cur === 'combate') { // tambores de abordaje, bajo a contrapié y la giga por encima
      if (k === 0) this.drum(t, 98, 0.62); else if (k === 3) this.drum(t, 78, 0.5); else if (k === 5 || (k === 2 && bar % 2)) this.drum(t, 128, 0.26); if (k === 2 || k === 4) this.hiss(t, 0.05, 4200, 0.07);
      this.pluck(t, k % 3 === 0 ? b : k === 2 || k === 5 ? f : b + 12, 0.2); if (n && n[0]) { this.squeeze(t, n[0], Math.min(d, 0.34), 0.062); if (this.pass % 2) this.squeeze(t, n[0] - 12, Math.min(d, 0.34), 0.04); } return;
    }
    const fin = this.cur === 'fin'; if (k === 0) this.pluck(t, b, 0.27); else if (k === 3) this.pluck(t, f, 0.2); else if (k !== 1 || bar % 4 === 3) x.forEach((m, i) => this.pluck(t + i * 0.011, m, 0.062));
    if (fin || this.pass % 3 === 1) { if (k === 0) this.drum(t, 92, 0.3); if (k === 3) this.drum(t, 120, 0.17); if (k === 5) this.hiss(t, 0.04, 5200, 0.035); }
    // En puerto la tercera vuelta es solo de cuerda, para que la giga no canse.
    if (n && n[0] && (fin || this.pass % 3 !== 2)) { if (fin || !hi) this.squeeze(t, n[0], d, 0.058); if (fin || hi) this.whistle(t, n[0] + 12, d, fin ? 0.035 : 0.045); }
  }
}
