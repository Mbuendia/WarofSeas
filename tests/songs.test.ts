import { describe, expect, it } from 'vitest';
import { CANCIONES, Songs, type Reproductor } from '../src/game/songs';

/** Un <audio> de mentira que apunta lo que le piden. */
class Falso { src = ''; volume = 1; paused = true; private on = new Map<string, () => void>(); play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } addEventListener(k: string, f: () => void) { this.on.set(k, f); } emit(k: string) { if (k !== 'playing') this.paused = true; this.on.get(k)?.(); } }
const lista = ['a', 'b', 'c'].map(id => ({ id, title: id.toUpperCase() })), nuevo = (l = lista) => { const el = new Falso(), s = new Songs(el as unknown as Reproductor, l, 0); s.set(true, 0.7); return { el, s }; };

describe('canciones', () => {
  it('cada canción tiene su archivo, y no sobra ninguno', () => {
    expect(Object.keys(import.meta.glob('/public/musica/*.mp3', { query: '?url' })).sort()).toEqual(CANCIONES.map(c => `/public/musica/${c.id}.mp3`).sort());
  });
  it('espera al primer toque', () => { const { el, s } = nuevo(); expect(el.paused).toBe(true); s.wake(); expect(el.paused).toBe(false); });
  it('suenan en bucle: tras la última vuelve la primera', () => { const { el, s } = nuevo(); s.wake(); const oidas = [el.src]; for (let i = 0; i < 3; i++) { el.emit('ended'); el.emit('playing'); oidas.push(el.src); expect(el.paused).toBe(false); } expect(oidas).toEqual(['a', 'b', 'c', 'a'].map(x => `musica/${x}.mp3`)); });
  it('se callan sin música, sin voces o en segundo plano', () => { const { el, s } = nuevo(); s.wake(); s.set(true, 0); expect(el.paused).toBe(true); s.set(true, 0.5); expect(el.paused).toBe(false); s.hush(true); expect(el.paused).toBe(true); s.hush(false); expect(el.paused).toBe(false); s.set(false, 0.5); expect(el.paused).toBe(true); expect(s.ok).toBe(false); });
  it('si no llega ningún archivo, deja paso a la música sintetizada', () => { const { el, s } = nuevo(); s.wake(); el.emit('error'); el.emit('error'); expect(s.ok).toBe(true); el.emit('error'); expect(s.ok).toBe(false); expect(nuevo([]).s.ok).toBe(false); });
});
