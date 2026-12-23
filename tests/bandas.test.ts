import { describe, expect, it } from 'vitest';
import { BUCLE, Bandas, PIEZAS, type Pieza } from '../src/game/bandas';

/** Una mesa de sonido de mentira: solo lleva la hora y apunta qué arranca, desde dónde y cuándo para. */
class Mesa {
  currentTime = 0; suenan: { s: number; loop: boolean; tramo: number[]; para?: number; onended?: () => void }[] = [];
  createGain() { const g = { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect: (n: unknown) => n }; return g; }
  createBufferSource() { const o = { s: 0, loop: false, loopStart: 0, loopEnd: 0, tramo: [] as number[], para: undefined as number | undefined, onended: undefined as (() => void) | undefined, connect: (n: unknown) => n, start: (_: number, s: number) => { o.s = s; o.tramo = [o.loopStart, o.loopEnd]; this.suenan.push(o); }, stop: (t: number) => { o.para = t; } }; return o; }
  decodeAudioData(b: ArrayBuffer) { return Promise.resolve({ duration: b.byteLength }); }
}
const nueva = (trae: (k: Pieza) => Promise<ArrayBuffer> = () => Promise.resolve(new ArrayBuffer(8))) => { const m = new Mesa(); return { m, b: new Bandas(m as unknown as BaseAudioContext, {} as AudioNode, trae) }; };

describe('música de las escenas', () => {
  it('cada pieza tiene su archivo, y no sobra ninguno', () => { expect(Object.keys(import.meta.glob('/public/musica/escenas/*.mp3', { query: '?url' })).sort()).toEqual(PIEZAS.map(k => `/public/musica/escenas/${k}.mp3`).sort()); });
  it('avisa cuando ya no hay nada que esperar', async () => { const { b } = nueva(); expect(b.pide('acecho')).toBe(false); await b.espera('acecho'); expect(b.pide('acecho')).toBe(true); expect(b.pon('acecho')).toBe(true); expect(b.cual).toBe('acecho'); });
  it('la persecución da vueltas y la entrega no', async () => { const { m, b } = nueva(); await b.espera('acecho'); await b.espera('entrega'); b.pon('acecho'); expect(m.suenan[0].loop).toBe(true); expect(m.suenan[0].tramo).toEqual(BUCLE.acecho); b.pon('entrega'); expect(m.suenan[1].loop).toBe(false); expect(m.suenan[0].para).toBeDefined(); });
  it('solo se mueve si se ha separado de la imagen', async () => { const { m, b } = nueva(); await b.espera('acecho'); b.pon('acecho'); m.currentTime = 6.05; b.pon('acecho', 6); expect(m.suenan).toHaveLength(1); m.currentTime = 9; b.pon('acecho', 21.2); expect(m.suenan).toHaveLength(2); expect(m.suenan[1].s).toBe(21.2); m.currentTime = 10; b.pon('acecho', 22.2); expect(m.suenan).toHaveLength(2); });
  it('si no llega el archivo no bloquea nada, y la próxima vez lo vuelve a pedir', async () => { let n = 0; const { m, b } = nueva(() => (++n, Promise.reject(new Error('sin red')))); await b.espera('acecho'); expect(b.pide('acecho')).toBe(true); expect(b.pon('acecho')).toBe(false); expect(b.cual).toBeNull(); expect(m.suenan).toHaveLength(0); expect(b.pide('acecho')).toBe(false); await b.espera('acecho'); expect(n).toBe(2); });
  it('al acabar deja sitio a la música de siempre', async () => { const { m, b } = nueva(); await b.espera('entrega'); b.pon('entrega'); m.suenan[0].onended!(); expect(b.cual).toBeNull(); expect(b.pide('entrega')).toBe(false); await b.espera('entrega'); b.pon('entrega'); b.calla(2); expect(b.cual).toBeNull(); expect(m.suenan[1].para).toBeCloseTo(2.05); });
});
