export type Act = 'fire' | 'aim' | 'boost' | 'use' | 'home' | 'pause' | 'cruise' | 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'tabL' | 'tabR' | 'ult' | 'map';
const KEYS: Record<string, Act[]> = { Space: ['boost'], KeyE: ['use'], KeyR: ['home'], Escape: ['pause', 'back'], KeyQ: ['cruise'], ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'], KeyW: ['up'], KeyS: ['down'], KeyA: ['left'], KeyD: ['right'], Enter: ['ok'], Tab: ['tabR'], KeyF: ['ult'], KeyM: ['map'] };
const PAD: Record<number, Act[]> = { 0: ['ok', 'use'], 1: ['back'], 2: ['boost'], 3: ['home'], 4: ['tabL', 'ult'], 5: ['tabR', 'cruise'], 6: ['aim'], 7: ['fire'], 9: ['pause'], 10: ['boost'], 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'], 8: ['map'] };
/** Teclado, ratón y mando a la vez; el último que se toca manda en los iconos. */
export class Input {
  down = new Set<Act>(); hit = new Set<Act>(); fwd = 0; turn = 0; lookX = 0; lookY = 0; wheel = 0; device: 'kb' | 'pad' = 'kb'; padName = ''; sens = 1; invert = false; onDevice: () => void = () => {};
  private k = new Set<string>(); private m = new Set<number>(); private prev = new Set<Act>(); private dx = 0; private dy = 0; private rep = 0; private repDir: Act | null = null; private pads = new Set<Act>(); locked = false; wantLock = false;
  constructor(private el: HTMLElement) {
    addEventListener('keydown', e => { if (e.code === 'Tab' || (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) { this.k.add(e.code); this.dev('kb'); } });
    addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.m.clear(); });
    addEventListener('mousedown', e => { if (e.target === el) { this.m.add(e.button); this.dev('kb'); if (this.wantLock && !document.pointerLockElement) this.lock(); } }); addEventListener('mouseup', e => this.m.delete(e.button)); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (this.locked || this.wantLock) { this.dx += e.movementX; this.dy += e.movementY; } if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.dev('kb'); }); addEventListener('wheel', e => (this.wheel += Math.sign(e.deltaY)), { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (was && !this.locked && this.wantLock) this.hit.add('pause'); });
    addEventListener('gamepadconnected', e => { this.padName = e.gamepad.id; this.dev('pad'); }); addEventListener('gamepaddisconnected', () => { this.padName = ''; this.dev('kb'); });
  }
  lock() { try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* sin captura: el ratón sigue moviendo la cámara */ } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  private dev(d: 'kb' | 'pad') { if (this.device !== d) { this.device = d; this.onDevice(); } }
  rumble(s: number, w: number, ms: number) { const g = navigator.getGamepads?.().find(x => x); const v = (g as unknown as { vibrationActuator?: { playEffect: (t: string, o: object) => Promise<unknown> } } | null)?.vibrationActuator; if (g && this.device === 'pad') v?.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: w }).catch(() => {}); }
  poll(dt: number) {
    const keep = this.hit.has('pause'); this.hit.clear(); if (keep) this.hit.add('pause'); const d = new Set<Act>(); for (const c of this.k) KEYS[c]?.forEach(a => d.add(a)); if (this.m.has(0)) d.add('fire'); if (this.m.has(2)) d.add('aim');
    let fwd = (this.k.has('KeyW') || this.k.has('ArrowUp') ? 1 : 0) - (this.k.has('KeyS') || this.k.has('ArrowDown') ? 1 : 0), turn = (this.k.has('KeyA') || this.k.has('ArrowLeft') ? 1 : 0) - (this.k.has('KeyD') || this.k.has('ArrowRight') ? 1 : 0); let lx = this.dx * 0.0024 * this.sens, ly = this.dy * 0.0022 * this.sens; this.dx = this.dy = 0;
    this.pads.clear(); const gp = navigator.getGamepads?.().find(g => g && g.connected && g.mapping === 'standard') ?? navigator.getGamepads?.().find(g => g && g.connected);
    if (gp) { const dz = (v: number) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), ax = gp.axes.map(dz); let used = false; gp.buttons.forEach((b, i) => { if (b.value > 0.35) { PAD[i]?.forEach(a => { d.add(a); this.pads.add(a); }); used = true; } }); if (ax[0] || ax[1] || ax[2] || ax[3]) used = true; if (used) this.dev('pad'); if (ax[1]) fwd = -ax[1]; if (ax[0]) turn = -ax[0]; const cu = (v: number) => Math.sign(v) * v * v; lx += cu(ax[2] ?? 0) * 3.0 * dt * this.sens; ly += cu(ax[3] ?? 0) * 2.0 * dt * this.sens; if (ax[1] < -0.5) d.add('up'); if (ax[1] > 0.5) d.add('down'); if (ax[0] < -0.5) d.add('left'); if (ax[0] > 0.5) d.add('right'); }
    for (const a of d) if (!this.prev.has(a)) this.hit.add(a); const dir = (['up', 'down', 'left', 'right'] as Act[]).find(a => d.has(a)) ?? null; if (dir && dir === this.repDir) { this.rep += dt; if (this.rep > 0.42) { this.rep = 0.3; this.hit.add(dir); } } else { this.rep = 0; this.repDir = dir; }
    this.prev = d; this.down = d; this.fwd = fwd; this.turn = turn; this.lookX = lx; this.lookY = ly * (this.invert ? -1 : 1);
  }
}
