export type Act = 'fire' | 'aim' | 'boost' | 'use' | 'home' | 'pause' | 'cruise' | 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'tabL' | 'tabR' | 'ult' | 'map' | 'dps' | 'dive' | 'auto' | 'ult2';
const KEYS: Record<string, Act[]> = { Space: ['boost'], KeyE: ['use'], KeyR: ['home'], Escape: ['pause', 'back'], KeyQ: ['cruise'], ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'], KeyW: ['up'], KeyS: ['down'], KeyA: ['left'], KeyD: ['right'], Enter: ['ok'], Tab: ['tabR'], KeyF: ['ult'], KeyM: ['map'], KeyG: ['dps'], KeyC: ['dive'], KeyT: ['auto'], KeyX: ['ult2'] };
const PAD: Record<number, Act[]> = { 0: ['ok', 'use'], 1: ['back'], 2: ['boost'], 3: ['home'], 4: ['tabL', 'ult'], 5: ['tabR', 'cruise'], 6: ['aim'], 7: ['fire'], 9: ['pause'], 10: ['boost'], 12: ['up'], 13: ['down', 'ult2'], 14: ['left'], 15: ['right'], 8: ['map'], 11: ['dive'] };
export type Device = 'kb' | 'pad' | 'touch';
/** Móvil o tableta: el dedo es el puntero principal. */
export const coarse = () => matchMedia('(pointer: coarse)').matches;
/** Teclado, ratón, mando y pantalla táctil a la vez; el último que se toca manda en los iconos. */
export class Input {
  down = new Set<Act>(); hit = new Set<Act>(); fwd = 0; turn = 0; lookX = 0; lookY = 0; wheel = 0; device: Device = coarse() ? 'touch' : 'kb'; padName = ''; sens = 1; invert = false; onDevice: () => void = () => {};
  private k = new Set<string>(); private m = new Set<number>(); private prev = new Set<Act>(); private dx = 0; private dy = 0; private rep = 0; private repDir: Act | null = null; private pads = new Set<Act>(); private fingerT = -1e9;
  /** Lo que marcan los mandos de la pantalla táctil: palanca (de -1 a 1), arrastre de la cámara en píxeles, botones apretados y toques sueltos, que cuentan aunque duren menos de un fotograma. */
  touch = { fwd: 0, turn: 0, dx: 0, dy: 0, down: new Set<Act>(), tap: new Set<Act>() }; /** Segundos desde que se movió la cámara. */ lookIdle = 0; locked = false; wantLock = false;
  constructor(private el: HTMLElement) {
    addEventListener('keydown', e => { if (e.code === 'Tab' || (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) { this.k.add(e.code); this.dev('kb'); } });
    addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.m.clear(); });
    // Tras cada toque el navegador inventa un clic de ratón: durante un segundo no se le hace caso.
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { this.fingerT = performance.now(); this.dev('touch'); } }, true); addEventListener('pointerup', e => { if (e.pointerType === 'touch') this.fingerT = performance.now(); }, true); const fake = () => performance.now() - this.fingerT < 1000;
    addEventListener('mousedown', e => { if (e.target === el && !fake()) { this.m.add(e.button); this.dev('kb'); if (this.wantLock && !document.pointerLockElement) this.lock(); } }); addEventListener('mouseup', e => this.m.delete(e.button)); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (fake()) return; if (this.locked || this.wantLock) { this.dx += e.movementX; this.dy += e.movementY; } if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.dev('kb'); }); addEventListener('wheel', e => (this.wheel += Math.sign(e.deltaY)), { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (was && !this.locked && this.wantLock) this.hit.add('pause'); });
    addEventListener('gamepadconnected', e => { this.padName = e.gamepad.id; this.dev('pad'); }); addEventListener('gamepaddisconnected', () => { this.padName = ''; this.dev('kb'); });
  }
  lock() { if (this.device === 'touch') return; try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* sin captura: el ratón sigue moviendo la cámara */ } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  /** Suelta la palanca y los botones de la pantalla. */
  release() { const t = this.touch; t.fwd = t.turn = t.dx = t.dy = 0; t.down.clear(); t.tap.clear(); }
  private dev(d: Device) { if (this.device !== d) { this.device = d; this.onDevice(); } }
  rumble(s: number, w: number, ms: number) { const g = navigator.getGamepads?.().find(x => x); const v = (g as unknown as { vibrationActuator?: { playEffect: (t: string, o: object) => Promise<unknown> } } | null)?.vibrationActuator; if (g && this.device === 'pad') v?.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: w }).catch(() => {}); }
  poll(dt: number) {
    const keep = this.hit.has('pause'); this.hit.clear(); if (keep) this.hit.add('pause'); const d = new Set<Act>(); for (const c of this.k) KEYS[c]?.forEach(a => d.add(a)); if (this.m.has(0)) d.add('fire'); if (this.m.has(2)) d.add('aim');
    let fwd = (this.k.has('KeyW') || this.k.has('ArrowUp') ? 1 : 0) - (this.k.has('KeyS') || this.k.has('ArrowDown') ? 1 : 0), turn = (this.k.has('KeyA') || this.k.has('ArrowLeft') ? 1 : 0) - (this.k.has('KeyD') || this.k.has('ArrowRight') ? 1 : 0); let lx = this.dx * 0.0024 * this.sens, ly = this.dy * 0.0022 * this.sens; this.dx = this.dy = 0;
    { const t = this.touch; if (t.fwd || t.turn) { fwd = t.fwd; turn = t.turn; } lx += t.dx * 0.0062 * this.sens; ly += t.dy * 0.0046 * this.sens; t.dx = t.dy = 0; for (const a of t.down) d.add(a); for (const a of t.tap) d.add(a); t.tap.clear(); }
    this.pads.clear(); const gp = navigator.getGamepads?.().find(g => g && g.connected && g.mapping === 'standard') ?? navigator.getGamepads?.().find(g => g && g.connected);
    if (gp) { const dz = (v: number) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), ax = gp.axes.map(dz); let used = false; gp.buttons.forEach((b, i) => { if (b.value > 0.35) { PAD[i]?.forEach(a => { d.add(a); this.pads.add(a); }); used = true; } }); if (ax[0] || ax[1] || ax[2] || ax[3]) used = true; if (used) this.dev('pad'); if (ax[1]) fwd = -ax[1]; if (ax[0]) turn = -ax[0]; const cu = (v: number) => Math.sign(v) * v * v; lx += cu(ax[2] ?? 0) * 3.0 * dt * this.sens; ly += cu(ax[3] ?? 0) * 2.0 * dt * this.sens; if (ax[1] < -0.5) d.add('up'); if (ax[1] > 0.5) d.add('down'); if (ax[0] < -0.5) d.add('left'); if (ax[0] > 0.5) d.add('right'); }
    for (const a of d) if (!this.prev.has(a)) this.hit.add(a); const dir = (['up', 'down', 'left', 'right'] as Act[]).find(a => d.has(a)) ?? null; if (dir && dir === this.repDir) { this.rep += dt; if (this.rep > 0.42) { this.rep = 0.3; this.hit.add(dir); } } else { this.rep = 0; this.repDir = dir; }
    this.lookIdle = lx || ly ? 0 : this.lookIdle + dt; this.prev = d; this.down = d; this.fwd = fwd; this.turn = turn; this.lookX = lx; this.lookY = ly * (this.invert ? -1 : 1);
  }
}
