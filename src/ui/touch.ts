import type { Game } from '../game/game';
import type { Act } from '../game/input';
import { clamp } from '../render/shared';
import { ICON } from './icons';

const R = 54, LIBRE = 0.14;
/** Mandos en pantalla: palanca a la izquierda, disparo a la derecha y el resto del mar para mirar. */
export class Touch {
  root = document.createElement('div'); private knob!: HTMLElement; private base!: HTMLElement; private fire!: HTMLElement; private ring!: SVGCircleElement; private stick: { id: number; x: number; y: number } | null = null; private looks = new Map<number, [number, number]>(); private held = new Map<number, [Act, HTMLElement]>(); private last = '';
  constructor(host: HTMLElement, private g: Game, private pause: () => void) {
    const b = (act: string, icon: string, name: string, cls = '') => `<button class="tb ${cls}" data-t="${act}" aria-label="${name}">${ICON[icon]}<span>${name}</span></button>`;
    this.root.id = 'tactil'; this.root.innerHTML = `<div class="palanca"><i></i></div><div class="arriba">${b('home', 'casa', 'Volver')}${b('map', 'mapa', 'Carta')}${b('pause', 'pausa', 'Pausa')}</div>${b('use', 'ancla', 'Atracar', 'usar')}${b('cruise', 'timon', 'Rumbo', 'rumbo-t')}${b('boost', 'viento', 'Boga', 'boga')}${b('dive', 'inmersion', 'Bajar', 'inmersion')}<button class="tb fuego" data-t="fire" aria-label="Disparar"><svg class="aro" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="100"/></svg>${ICON.bala}</button>`;
    host.append(this.root); this.base = this.root.querySelector('.palanca')!; this.knob = this.base.querySelector('i')!; this.fire = this.root.querySelector('.fuego')!; this.ring = this.fire.querySelector('circle')!;
    const el = this.root, T = g.input.touch; el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]'), a = t?.dataset.t as Act | undefined; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* el dedo ya se ha levantado */ }
      if (t && a) { if (a === 'pause') { this.pause(); return; } T.down.add(a); T.tap.add(a); t.classList.add('on'); this.held.set(e.pointerId, [a, t]); if (a === 'fire') this.looks.set(e.pointerId, [e.clientX, e.clientY]); return; }
      if (!this.stick && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.4) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.base.style.left = `${e.clientX}px`; this.base.style.top = `${e.clientY}px`; this.base.classList.add('on'); return; }
      this.looks.set(e.pointerId, [e.clientX, e.clientY]);
    });
    el.addEventListener('pointermove', e => {
      const s = this.stick; if (s?.id === e.pointerId) { let x = (e.clientX - s.x) / R, y = (e.clientY - s.y) / R; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } this.knob.style.transform = `translate(${x * R}px,${y * R}px)`; const z = (v: number) => (Math.abs(v) < LIBRE ? 0 : clamp((Math.abs(v) - LIBRE) / (0.86 - LIBRE)) * Math.sign(v)); T.fwd = -z(y); T.turn = -z(x); return; }
      const l = this.looks.get(e.pointerId); if (l) { T.dx += e.clientX - l[0]; T.dy += e.clientY - l[1]; l[0] = e.clientX; l[1] = e.clientY; }
    });
    const up = (e: PointerEvent) => { if (this.stick?.id === e.pointerId) this.center(); this.looks.delete(e.pointerId); const h = this.held.get(e.pointerId); if (h) { this.held.delete(e.pointerId); if (![...this.held.values()].some(q => q[0] === h[0])) { T.down.delete(h[0]); h[1].classList.remove('on'); } } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  private center() { this.stick = null; this.g.input.touch.fwd = this.g.input.touch.turn = 0; this.knob.style.transform = ''; this.base.classList.remove('on'); this.base.style.left = this.base.style.top = ''; }
  /** Al pausar o abrir una hoja no puede quedarse nada apretado. */
  release() { this.center(); this.looks.clear(); this.held.clear(); this.root.querySelectorAll('.tb.on').forEach(e => e.classList.remove('on')); this.g.input.release(); }
  frame() {
    const g = this.g, a = g.aim, use = g.canDock ? 'Atracar' : g.canLand ? 'Desembarcar' : g.mercado.at ? 'Comerciar' : g.canWin ? 'Tomar la isla' : g.ports.site ? 'Fundar un puerto' : '', gun = g.save.weapon > 0, k = `${use}|${gun}|${a.clamped}|${a.ready >= 1}|${g.cruise}|${g.esp.dives}|${g.esp.down}`;
    this.ring.style.strokeDashoffset = String(100 - clamp(a.ready) * 100); if (k === this.last) return; this.last = k; const u = this.root.querySelector<HTMLElement>('.usar')!; u.classList.toggle('ver', !!use); if (use) { u.querySelector('span')!.textContent = use; u.setAttribute('aria-label', use); }
    this.root.classList.toggle('sin', !gun); this.root.classList.toggle('con-lanz', !!g.esp.own); this.root.classList.toggle('sub', g.esp.dives); { const d = this.root.querySelector('.inmersion')!, t = g.esp.down ? 'Subir' : 'Bajar'; d.classList.toggle('fijo', g.esp.down); d.querySelector('span')!.textContent = t; d.setAttribute('aria-label', t); } this.fire.classList.toggle('mal', a.clamped); this.fire.classList.toggle('lista', a.ready >= 1); this.root.querySelector('.rumbo-t')!.classList.toggle('fijo', g.cruise);
  }
}
