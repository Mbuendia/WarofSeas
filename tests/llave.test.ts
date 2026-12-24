import { describe, expect, it } from 'vitest';
import { Llave, huella, tecla, tercio } from '../src/core/llave';

const clave = ['S+KeyX', 'S+KeyY', 'ArrowUp'], da = async (k: Llave, L: string[], cada = 0.5) => { let ok = false; for (const [i, g] of L.entries()) ok = await k.gesto(g, i * cada); return ok; };
describe('combinación secreta', () => {
  it('solo abre con los gestos exactos, en orden y sin pararse', async () => {
    const h = await huella(clave), n = () => new Llave(3, h); expect(await da(n(), clave)).toBe(true); expect(await da(n(), ['KeyA', 'S+KeyX', ...clave])).toBe(true);
    expect(await da(n(), clave.slice(1))).toBe(false); expect(await da(n(), [...clave].reverse())).toBe(false); expect(await da(n(), ['KeyX', 'KeyY', 'ArrowUp'])).toBe(false); expect(await da(n(), clave, 4)).toBe(false);
  });
  it('lee las teclas y los toques', () => {
    expect(tecla({ code: 'KeyX', shiftKey: true })).toBe('S+KeyX'); expect(tecla({ code: 'ArrowUp', shiftKey: false })).toBe('ArrowUp'); expect(tecla({ code: 'ShiftLeft', shiftKey: true })).toBe('');
    expect([10, 400, 843].map(x => tercio(x, 50, 844, 390))).toEqual(['T0', 'T1', 'T2']); expect(tercio(10, 300, 844, 390)).toBe('');
  });
});
