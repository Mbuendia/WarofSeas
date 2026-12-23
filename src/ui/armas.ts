// Editor del armamento: el barco visto desde arriba y cada pieza, una ficha que se arrastra y se gira.
import * as THREE from 'three';
import { PIECES, SHIPS, STEP, WEAPONS, pieceOf, type Piece, type PieceId } from '../core/config';
import { dpsOf, fmt, gunsOf, hullOf, weaponOf } from '../core/state';
import type { Game } from '../game/game';
import { clamp } from '../render/shared';
import { dims } from '../ships/build';
import { WHY, arcOf, broadside, capacity, chase, check, deckOf, fill, mirror, power, rail, rigOf, same, seat, surface, type Fit } from '../ships/rig';

const ORO = '240,189,77', VIT = '242,233,211', BER = '224,73,44', MAR = '108,192,207', cm = (x: number) => Math.round(x * 100) / 100, v = new THREE.Vector3(), inv = new THREE.Matrix4(), ray = new THREE.Ray(), plane = new THREE.Plane(), UP = new THREE.Vector3(0, 1, 0);
const RUMBOS: [string, number][] = [['Proa', 0], ['Babor', 6], ['Popa', 12], ['Estribor', 18]];
interface Drag { id: number; mode: 'mueve' | 'gira' | 'mapa'; x: number; y: number; moved: boolean; ghost: Piece | null; why: Fit; from: Piece | null; twin: Piece | null; touch: boolean; spots: { x: number; z: number; d: number }[] }
export class Armas {
  private L: Piece[] = []; private cls = 0; private guns = 0; private sel = -1; private kind: PieceId = 'serie'; private sym = true; private past: Piece[][] = []; private drag: Drag | null = null; private fingers = new Map<number, [number, number]>(); private pinch = 0; private g2: CanvasRenderingContext2D; private w = 1; private h = 1; private t = 0; private later = 0;
  constructor(private el: HTMLElement, private g: Game, private toast: (s: string, k?: string) => void) {
    el.innerHTML = `<canvas id="acan" aria-label="Cubierta del barco"></canvas><header class="at"><h2>Armamento</h2><p id="acu"></p></header><button class="sello listo" data-do="cerrar" data-nav>Hecho</button><footer class="ab"><canvas id="arosa" width="236" height="236" role="img"></canvas><div class="ap"><div class="ak" id="akind"></div><div class="aa" id="aact"></div></div></footer>`;
    const c = el.querySelector<HTMLCanvasElement>('#acan')!; this.g2 = c.getContext('2d')!;
    el.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (b) this.act(b.dataset.a!, b.dataset.v ?? ''); });
    c.addEventListener('pointerdown', e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch { /* ya no está */ } this.fingers.set(e.pointerId, [e.clientX, e.clientY]); if (this.fingers.size === 2) { this.drag = null; this.pinch = this.gap(); return; } if (this.fingers.size === 1) this.press(e); });
    c.addEventListener('pointermove', e => { const f = this.fingers.get(e.pointerId); if (!f) { c.style.cursor = this.hitHandle(e.clientX, e.clientY) || this.pick(e.clientX, e.clientY, 18) >= 0 ? 'grab' : ''; return; } const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; const E = this.g.edit; if (!E) return; if (this.fingers.size === 2) { const a = this.gap(); E.zoom = clamp((E.zoom * a) / Math.max(20, this.pinch), 1, 5); this.pinch = a; this.pan(dx / 2, dy / 2); } else if (this.drag?.id === e.pointerId) this.move(e, dx, dy); });
    const up = (e: PointerEvent, ok: boolean) => { this.fingers.delete(e.pointerId); if (this.drag?.id === e.pointerId) { if (ok) this.drop(e); this.drag = null; } }; c.addEventListener('pointerup', e => up(e, true)); c.addEventListener('pointercancel', e => up(e, false));
    c.addEventListener('wheel', e => { const E = this.g.edit; if (E) E.zoom = clamp(E.zoom * 1.12 ** -Math.sign(e.deltaY), 1, 5); }, { passive: true });
    addEventListener('keydown', e => { if (this.g.edit && this.key(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); addEventListener('resize', () => this.g.edit && this.resize());
  }
  /** ¿Hay algo que colocar en este barco? */
  static can(g: Game) { const s = g.save; return s.weapon > 0 && capacity(hullOf(s), gunsOf(s)) > 0; }
  open() { const g = this.g, s = g.save; this.cls = hullOf(s); this.guns = gunsOf(s); this.L = rigOf(this.cls, this.guns, weaponOf(s), s.rig[this.cls]).map(p => ({ ...p })); this.sel = -1; this.past = []; this.kind = 'serie'; this.drag = null; this.fingers.clear(); g.editRig({ x: 0, z: 0, zoom: 1, free: 0.6, up: 0 }); this.draw(); this.resize(); }
  close() { this.flush(); this.drag = null; this.g2.clearRect(0, 0, this.w, this.h); this.g.editRig(null); }
  resize() { const c = this.g2.canvas, k = Math.min(devicePixelRatio, 2); this.w = innerWidth; this.h = innerHeight; c.width = this.w * k; c.height = this.h * k; this.g2.setTransform(k, 0, 0, k, 0, 0); const E = this.g.edit, b = this.el.querySelector<HTMLElement>('.ab')!.offsetHeight, a = this.el.querySelector<HTMLElement>('.at')!.offsetHeight + 14; if (E) { E.free = clamp((this.h - a - b) / this.h, 0.25, 0.95); E.up = (b - a) / this.h; } }

  // ---------- cuentas de pantalla ----------
  private get view() { return this.g.player.view; }
  private pr(x: number, y: number, z: number): [number, number] { v.set(x, y, z).applyMatrix4(this.view.root.matrixWorld).project(this.g.cam); return [(v.x * 0.5 + 0.5) * this.w, (0.5 - v.y * 0.5) * this.h]; }
  /** Punto de la cubierta bajo el dedo. */
  private un(px: number, py: number): { x: number; z: number } { const c = deckOf(dims(this.cls)); ray.origin.setFromMatrixPosition(this.g.cam.matrixWorld); ray.direction.set((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.g.cam).sub(ray.origin).normalize(); ray.applyMatrix4(inv.copy(this.view.root.matrixWorld).invert()); let y = c.d.F, r = { x: 0, z: 0 }; for (let i = 0; i < 4; i++) { plane.set(UP, -y); if (!ray.intersectPlane(plane, v)) break; r = { x: v.x, z: v.z }; if (Math.abs(r.z) > c.d.L / 2) break; y = surface(c, r.z); } return r; }
  /** Dónde se dibuja una pieza: las de las portas, en fila por fuera de la borda. */
  private spot(p: Piece): [number, number, number] { const c = deckOf(dims(this.cls)), y = surface(c, clamp(p.z, -c.d.L / 2, c.d.L / 2)) + 0.3; return p.d ? [Math.sign(p.x) * (rail(c, p.z) + c.edge + this.row(p.d)), y, p.z] : [p.x, y, p.z]; }
  private row(d: number) { return 0.9 + (d - 1) * 1.9; }
  private yaw(p: Piece) { return seat(dims(this.cls), deckOf(dims(this.cls)).h, p).yaw; }
  private gap() { const [a, b] = [...this.fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  private pan(dx: number, dy: number) { const E = this.g.edit!, [ax, ay] = this.pr(0, 2, 0), [bx] = this.pr(0, 2, 1), [, cy] = this.pr(1, 2, 0), d = dims(this.cls); E.z = clamp(E.z - dx / Math.max(1, bx - ax), -d.L / 2, d.L / 2); E.x = clamp(E.x + dy / Math.max(1, ay - cy), -d.B / 2, d.B / 2); }
  private pick(x: number, y: number, r: number) { let b = -1, m = r; this.L.forEach((p, i) => { const [a, c] = this.pr(...this.spot(p)), D = Math.hypot(a - x, c - y) - (i === this.sel ? 6 : 0); if (D < m) { m = D; b = i; } }); return b; }
  private handle(p: Piece): [number, number] { const [x, y, z] = this.spot(p), a = this.yaw(p), o = this.pr(x, y, z), q = this.pr(x + Math.sin(a), y, z + Math.cos(a)), n = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, r = 54; return [o[0] + ((q[0] - o[0]) / n) * r, o[1] + ((q[1] - o[1]) / n) * r]; }
  private hitHandle(x: number, y: number) { const p = this.L[this.sel]; if (!p || p.d) return false; const [a, b] = this.handle(p); return Math.hypot(a - x, b - y) < 22; }

  // ---------- arrastrar ----------
  private twinOf(p: Piece | undefined) { if (!p || !this.sym) return -1; const m = mirror(p); return this.L.findIndex(q => q !== p && same(q, m)); }
  private press(e: PointerEvent) {
    const touch = e.pointerType !== 'mouse', D: Drag = { id: e.pointerId, mode: 'mapa', x: e.clientX, y: e.clientY, moved: false, ghost: null, why: '', from: null, twin: null, touch, spots: [] }; this.drag = D; if (this.hitHandle(e.clientX, e.clientY)) { D.mode = 'gira'; D.from = this.L[this.sel]; }
    else { const i = this.pick(e.clientX, e.clientY, touch ? (this.hold ? 21 : 30) : 20); if (i >= 0) { if (i !== this.sel) { this.sel = i; this.kind = this.L[i].k; this.g.audio.play('mover'); this.draw(); } D.mode = 'mueve'; D.from = this.L[i]; } } if (D.from) { const t = this.twinOf(D.from); D.twin = t >= 0 ? this.L[t] : null; }
  }
  private rest(D: Drag) { return this.L.filter(q => q !== D.from && q !== D.twin); }
  /** Lo que impide poner esa pieza (y su gemela) ahí. */
  private why(p: Piece, twin: boolean, others: Piece[]): Fit { if (!twin) return check(this.cls, p, others); const m = mirror(p); return check(this.cls, p, [...others, m]) || check(this.cls, m, [...others, p]); }
  /** El sitio válido más cercano a donde señala el dedo. */
  private near(p: Piece, twin: boolean, others: Piece[], r = 1.3): { p: Piece; why: Fit } { const w = this.why(p, twin, others); if (!w) return { p, why: '' }; let b: Piece | null = null, m = r; for (let x = -r; x <= r; x += 0.2) for (let z = -r; z <= r; z += 0.2) { const D = Math.hypot(x, z); if (D >= m || (p.d && x)) continue; const q = { ...p, x: cm(p.x + x), z: cm(p.z + z) }; if (!this.why(q, twin, others)) { m = D; b = q; } } return b ? { p: b, why: '' } : { p, why: w }; }
  private at(px: number, py: number, k: PieceId, a: number): Piece { const c = deckOf(dims(this.cls)), q = this.un(px, py), z = cm(clamp(q.z, -c.d.L / 2, c.d.L / 2)), out = Math.abs(q.x) - (rail(c, z) + c.edge); const d = k !== 'serie' || out < 0.35 ? 0 : Math.min(c.ports, out > (this.row(1) + this.row(2)) / 2 ? 2 : 1); return { k, x: d ? Math.sign(q.x) : cm(q.x), z, a: d ? (q.x > 0 ? 6 : 18) : a, d }; }
  private move(e: PointerEvent, dx: number, dy: number) {
    const D = this.drag!; if (!D.moved) { if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < (D.touch ? 9 : 5)) return; D.moved = true; if (D.mode === 'mueve') D.spots = this.free(D.from!, !!D.twin, this.rest(D)); } if (D.mode === 'mapa') { this.pan(dx, dy); return; }
    const p = D.from!; if (D.mode === 'gira') { const [ox, oy] = this.pr(...this.spot(p)), base = this.pr(p.x, 2, p.z), f = this.pr(p.x, 2, p.z + 1), s = this.pr(p.x + 1, 2, p.z), ux = [f[0] - base[0], f[1] - base[1]], uy = [s[0] - base[0], s[1] - base[1]], X = e.clientX - ox, Y = e.clientY - oy, det = ux[0] * uy[1] - ux[1] * uy[0] || 1, z = (X * uy[1] - Y * uy[0]) / det, x = (ux[0] * Y - ux[1] * X) / det; const a = (Math.round(Math.atan2(x, z) / STEP) + 24) % 24; if (a === (D.ghost ?? p).a) return; const n = this.near({ ...p, a }, !!D.twin, this.rest(D), 2.6); D.ghost = n.p; D.why = n.why; return; }
    // El dedo tapa la pieza: en táctil se lleva un poco por encima.
    const q = this.at(e.clientX, e.clientY - (D.touch ? 34 : 0), p.k, p.d ? (p.x > 0 ? 6 : 18) : p.a), r = this.near(q, !!D.twin, this.rest(D)); D.ghost = r.p; D.why = r.why;
  }
  private free(p: Piece, twin: boolean, others: Piece[]) { const c = deckOf(dims(this.cls)), L: Drag['spots'] = [], st = c.d.L > 60 ? 1.5 : c.d.L > 30 ? 1 : 0.6; for (let z = -c.d.L / 2; z < c.d.L / 2; z += st) { for (let x = 0; x < c.d.B / 2; x += st) for (const s of x ? [1, -1] : [1]) if (!this.why({ ...p, d: 0, a: p.a, x: cm(x * s), z: cm(z) }, twin, others)) L.push({ x: cm(x * s), z: cm(z), d: 0 }); if (p.k === 'serie') for (let d = 1; d <= c.ports; d++) for (const s of [1, -1]) if (!this.why({ ...p, d, a: s > 0 ? 6 : 18, x: s, z }, twin, others)) L.push({ x: s, z, d }); } return L; }
  private drop(e: PointerEvent) {
    const D = this.drag!; if (D.ghost && D.from) { if (D.why) { this.toast(WHY[D.why], 'aviso'); this.g.audio.play('no'); } else this.put(D.from, D.twin, D.ghost); return; } if (D.moved || D.mode !== 'mapa') return;
    const n = this.hold; if (this.pick(e.clientX, e.clientY, 20) < 0 && n > 0) { const a = this.at(e.clientX, e.clientY, this.kind, 0), c = deckOf(dims(this.cls)); if (Math.abs(a.z) >= c.d.L / 2 || (!a.d && Math.abs(a.x) > rail(c, a.z) + c.edge + 0.4)) { this.pickOff(); return; } if (!a.d) a.a = Math.abs(a.x) < rail(c, a.z) * 0.5 ? 0 : a.x > 0 ? 6 : 18; const two = this.sym && n > 1, r = this.near(a, two, this.L), s = r.why && two ? this.near(a, false, this.L) : r; if (s.why) { this.toast(WHY[s.why], 'aviso'); this.g.audio.play('no'); return; } this.save(); this.L.push(s.p); if (two && !r.why) this.L.push(mirror(s.p)); this.sel = this.L.indexOf(s.p); this.done(); return; } this.pickOff();
  }
  private pickOff() { if (this.sel >= 0) { this.sel = -1; this.draw(); } }

  // ---------- cambios ----------
  private get hold() { return capacity(this.cls, this.guns) - this.L.length; }
  private save() { this.past.push(this.L.map(p => ({ ...p }))); if (this.past.length > 60) this.past.shift(); }
  /** Sustituye una pieza, y la gemela del otro costado si va en pareja. */
  private put(p: Piece, twin: Piece | null, n: Piece) { this.save(); const i = this.L.indexOf(p), j = twin ? this.L.indexOf(twin) : -1; this.L[i] = n; if (j >= 0) this.L[j] = mirror(n); this.sel = i; this.done(); }
  private change(f: (p: Piece) => Piece | null) { const p = this.L[this.sel]; if (!p) return; const t = this.twinOf(p), tw = t >= 0 ? this.L[t] : null, n = f(p); if (!n) return; const w = this.why(n, !!tw, this.L.filter(q => q !== p && q !== tw)); if (w) { this.toast(WHY[w], 'aviso'); this.g.audio.play('no'); } else this.put(p, tw, n); }
  private done() { this.g.audio.play('madera', null, 0.5, 1.3); const s = this.g.save, D = broadside(this.cls, this.guns); if (this.L.length === D.length && D.every(p => this.L.some(q => same(p, q)))) delete s.rig[this.cls]; else s.rig[this.cls] = this.L.map(p => ({ ...p })); this.draw(); clearTimeout(this.later); this.later = window.setTimeout(() => this.flush(), 260); }
  private flush() { if (!this.later) return; clearTimeout(this.later); this.later = 0; this.g.rearm(); }
  private act(a: string, x: string) {
    const p = this.L[this.sel]; switch (a) {
      case 'tipo': { const k = pieceOf(x as PieceId); if (k.from > weaponOf(this.g.save)) { this.toast(`Llega con ${WEAPONS[k.from].name.toLowerCase()}`, 'aviso'); return; } this.kind = k.id; if (p && p.k !== k.id) this.change(q => (q.d && k.id !== 'serie' ? (this.toast(WHY.bajo, 'aviso'), null) : { ...q, k: k.id })); this.draw(); break; }
      case 'gira': if (p && !p.d) { const t = this.twinOf(p), tw = t >= 0 ? this.L[t] : null, o = this.L.filter(q => q !== p && q !== tw); for (let i = 1; i < 24; i++) { const n = { ...p, a: (p.a + i * +x + 24) % 24 }; if (!this.why(n, !!tw, o)) { this.put(p, tw, n); break; } } } break;
      case 'mira': { if (!p || p.d) break; const t = this.twinOf(p), tw = t >= 0 ? this.L[t] : null, o = this.L.filter(q => q !== p && q !== tw), n = { ...p, a: +x }; if (!this.why(n, !!tw, o)) { this.put(p, tw, n); break; } /* desde ahí no puede: se va al sitio más cercano que sirva */ const f = this.free(n, !!tw, o).filter(q => !q.d).sort((u, w) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(w.x - p.x, w.z - p.z))[0]; if (!f) { this.toast('Desde ningún sitio libre puede tirar hacia ahí', 'aviso'); this.g.audio.play('no'); break; } this.put(p, tw, { ...n, x: cm(f.x), z: cm(f.z) }); this.toast('La he movido a donde tiene el tiro libre'); break; }
      case 'lado': { if (!p) break; const [dx, dz] = x.split(',').map(Number), t = this.twinOf(p), tw = t >= 0 ? this.L[t] : null, o = this.L.filter(q => q !== p && q !== tw); for (let i = 1; i < 60; i++) { const n = { ...p, x: p.d ? p.x : cm(p.x + dx * 0.25 * i), z: cm(p.z + dz * 0.25 * i) }; if (p.d && dx) break; if (!this.why(n, !!tw, o)) { this.put(p, tw, n); break; } } break; }
      case 'quita': if (p) { this.save(); const t = this.twinOf(p), tw = t >= 0 ? this.L[t] : null; this.L = this.L.filter(q => q !== p && q !== tw); this.sel = -1; this.done(); } break;
      case 'pon': this.add(); break; case 'otra': if (this.L.length) { this.sel = (this.sel + +x + this.L.length) % this.L.length; this.kind = this.L[this.sel].k; this.draw(); } break;
      case 'par': this.sym = !this.sym; this.draw(); break; case 'atras': { const l = this.past.pop(); if (l) { this.L = l; this.sel = -1; this.done(); } break; }
      case 'serie': case 'caza': this.save(); this.L = (a === 'serie' ? broadside : chase)(this.cls, this.guns).map(q => ({ ...q })); this.sel = -1; this.done(); break;
    }
  }
  /** Saca de la bodega la siguiente pieza y la deja en el primer hueco. */
  private add() { const n = this.hold; if (n <= 0) return; const F = fill(this.cls, this.guns, this.L).slice(this.L.length, this.L.length + (this.sym && n > 1 ? 2 : 1)); if (!F.length) { this.toast('No queda sitio: mueve otra antes', 'aviso'); return; } this.save(); const k = this.kind, M = F.map(p => ({ ...p, k })), all = [...this.L, ...M]; this.L.push(...(M.every(p => !check(this.cls, p, all.filter(q => q !== p))) ? M : F)); this.sel = this.L.length - F.length; this.done(); }
  private key(e: KeyboardEvent): boolean {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { this.act('atras', ''); return true; } if (e.ctrlKey || e.metaKey || e.altKey) return false; const on = this.sel >= 0; switch (e.code) {
      case 'ArrowRight': case 'KeyD': if (on) this.act('lado', '0,1'); return true; case 'ArrowLeft': case 'KeyA': if (on) this.act('lado', '0,-1'); return true; case 'ArrowUp': case 'KeyW': if (on) this.act('lado', '1,0'); return true; case 'ArrowDown': case 'KeyS': if (on) this.act('lado', '-1,0'); return true;
      case 'KeyQ': this.act('gira', '1'); return true; case 'KeyE': this.act('gira', '-1'); return true; case 'Tab': this.act('otra', e.shiftKey ? '-1' : '1'); return true; case 'Delete': case 'Backspace': this.act('quita', ''); return true; }
    return false;
  }

  // ---------- dibujo ----------
  private draw() {
    const s = this.g.save, n = this.hold, p = this.L[this.sel], K = pieceOf(p?.k ?? this.kind), touch = this.g.input.device === 'touch', b = (a: string, x: string, t: string, on = false, off = false, label = '') => `<button data-a="${a}" data-v="${x}" data-nav class="${on ? 'sel' : ''}" ${off ? 'disabled' : ''} ${label ? `aria-label="${label}" title="${label}"` : ''}>${t}</button>`, foc = (document.activeElement as HTMLElement)?.dataset, was = foc?.a ? [foc.a, foc.v] : null;
    this.el.querySelector('#acu')!.textContent = `${SHIPS[this.cls].name}. ${this.L.length} colocadas${this.view.b.turrets.length ? ', torres aparte' : ''}${n > 0 ? ` y ${n} en la bodega${touch ? ': toca la cubierta para ponerlas' : ''}` : ''}${n > 0 ? '.' : `. ${p ? 'Arrástrala, o tira de la flecha para girarla.' : touch ? 'Toca una pieza para moverla.' : 'Pincha una pieza para moverla.'}`}`;
    this.el.querySelector('#akind')!.innerHTML = PIECES.map(k => { const lock = k.from > weaponOf(s); return `<button data-a="tipo" data-v="${k.id}" data-nav class="${k.id === K.id ? 'sel' : ''} ${lock ? 'no' : ''}"><i class="k-${k.id}"></i><b>${k.id === 'serie' ? `Arsenal: ${WEAPONS[weaponOf(s)].name.toLowerCase()}` : k.name}</b></button>`; }).join('') + `<p>${K.id === 'serie' && p?.d ? 'Bajo cubierta dispara siempre a su costado.' : K.desc}</p>`;
    this.el.querySelector('#aact')!.innerHTML = (p ? `${b('gira', '1', '⟲', false, !!p.d, 'Girar a babor')}${b('gira', '-1', '⟳', false, !!p.d, 'Girar a estribor')}${RUMBOS.map(([t, a]) => b('mira', String(a), t, !p.d && p.a === a, !!p.d)).join('')}<span class="fl">${b('lado', '0,-1', '←', false, false, 'Hacia popa')}${b('lado', '1,0', '↑', false, !!p.d, 'Hacia babor')}${b('lado', '-1,0', '↓', false, !!p.d, 'Hacia estribor')}${b('lado', '0,1', '→', false, false, 'Hacia proa')}</span>${b('quita', '', 'A la bodega')}` : `${b('pon', '', 'Sacar de la bodega', false, n <= 0)}${b('serie', '', 'De serie')}${b('caza', '', 'Todo a proa')}<span class="fl">${b('otra', '1', 'Elegir pieza')}</span>`) + `<em></em>${b('par', '', 'En pareja', this.sym)}${b('atras', '', 'Deshacer', false, !this.past.length)}`;
    if (was) [...this.el.querySelectorAll<HTMLElement>('[data-a]')].find(x => x.dataset.a === was[0] && x.dataset.v === was[1])?.focus({ preventScroll: true }); this.rose(); if (this.g.edit) this.resize();
  }
  /** Rosa del daño: cuánto pega el barco hacia cada rumbo. */
  private rose() {
    const c = this.el.querySelector<HTMLCanvasElement>('#arosa')!, g = c.getContext('2d')!, S = 236, m = S / 2, one = dpsOf(this.g.st) / Math.max(1, this.guns), P = Array.from({ length: 48 }, (_, i) => power(this.cls, this.guns, this.L, (i * Math.PI) / 24) * one), D = broadside(this.cls, this.guns), ref = Math.max(...P, power(this.cls, this.guns, D, Math.PI / 2) * one), R = 66; g.clearRect(0, 0, S, S);
    // La proa, a la derecha, como el barco en pantalla: el ángulo crece hacia babor, que queda arriba.
    const at = (i: number, r: number): [number, number] => { const a = (i * Math.PI) / 24; return [m + Math.cos(a) * r, m - Math.sin(a) * r]; }; g.strokeStyle = `rgba(${VIT},.2)`; g.lineWidth = 2; for (const r of [R / 2, R]) { g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); }
    g.beginPath(); P.forEach((x, i) => g.lineTo(...at(i, 4 + (x / ref) * (R - 4)))); g.closePath(); g.fillStyle = `rgba(${ORO},.45)`; g.fill(); g.strokeStyle = `rgb(${ORO})`; g.lineWidth = 3; g.stroke(); g.fillStyle = `rgb(${VIT})`; g.beginPath(); g.ellipse(m, m, 17, 5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(m + 24, m); g.lineTo(m + 12, m - 5); g.lineTo(m + 12, m + 5); g.fill();
    g.font = '600 25px Grenze, serif'; g.textBaseline = 'middle'; for (const [i, x, y] of [[0, S - 4, m], [12, m, 16], [24, 4, m], [36, m, S - 16]] as const) { g.textAlign = i === 0 ? 'right' : i === 24 ? 'left' : 'center'; g.lineWidth = 7; g.strokeStyle = 'rgba(8,22,29,.9)'; g.strokeText(fmt(P[i]), x, y); g.fillText(fmt(P[i]), x, y); } c.setAttribute('aria-label', `Daño por segundo: a proa ${fmt(P[0])}, a babor ${fmt(P[12])}, a popa ${fmt(P[24])}, a estribor ${fmt(P[36])}`);
  }
  frame(dt: number) {
    this.t += dt; const g = this.g2, D = this.drag, d = dims(this.cls); g.clearRect(0, 0, this.w, this.h); const poly = (L: [number, number][]) => { g.beginPath(); L.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); };
    if (D?.mode === 'mueve' && D.ghost) for (const s of D.spots) { const [x, y] = this.pr(...this.spot({ k: 'serie', a: 0, ...s })); g.fillStyle = `rgba(${MAR},.75)`; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
    const fan = (p: Piece, col: string, al: number) => { const [x, y, z] = this.spot(p), a = this.yaw(p), A = arcOf(d, p), R = Math.max(5, d.L * 0.17), n = Math.max(6, Math.round(A * 10)), L: [number, number][] = [this.pr(x, y, z)]; for (let i = -n; i <= n; i++) { const b = a + (A * i) / n; L.push(this.pr(x + Math.sin(b) * R, y, z + Math.cos(b) * R)); } poly(L); g.fillStyle = `rgba(${col},${al})`; g.fill(); g.strokeStyle = `rgba(${col},${al * 2.6})`; g.lineWidth = 1.5; g.stroke(); };
    const token = (p: Piece, col: string, big: boolean, al = 1) => { const [x, y, z] = this.spot(p), a = this.yaw(p), o = this.pr(x, y, z), q = this.pr(x + Math.sin(a), y, z + Math.cos(a)), n = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, ux = (q[0] - o[0]) / n, uy = (q[1] - o[1]) / n, r = big ? 13 : clamp(n * 0.42, 6, 11), l = r + (big ? 12 : 7); g.globalAlpha = al; g.lineCap = 'round'; for (const [w, c] of [[5, 'rgba(8,22,29,.75)'], [2.6, `rgb(${col})`]] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(o[0] + ux * r, o[1] + uy * r); g.lineTo(o[0] + ux * l, o[1] + uy * l); g.stroke(); g.beginPath(); if (p.d) g.rect(o[0] - r * 0.8, o[1] - r * 0.8, r * 1.6, r * 1.6); else g.arc(o[0], o[1], r, 0, 7); if (w === 5) { g.fillStyle = 'rgba(8,22,29,.45)'; g.fill(); } g.stroke(); } if (p.k !== 'serie') { g.fillStyle = `rgb(${col})`; g.font = `700 ${Math.round(r * 1.35)}px Grenze, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pieceOf(p.k).name[0], o[0], o[1] + 1); } g.globalAlpha = 1; };
    const gone = D?.ghost ? [D.from, D.twin] : [], S = this.L[this.sel], tw = this.twinOf(S); if (S && !D?.ghost) fan(S, ORO, 0.16); this.L.forEach((p, i) => { if (!gone.includes(p)) token(p, i === this.sel || i === tw ? ORO : VIT, i === this.sel, i === this.sel || i === tw || !S ? 1 : 0.7); });
    if (D?.ghost) { const c = D.why ? BER : ORO; if (D.twin) token(mirror(D.ghost), c, false); fan(D.ghost, c, 0.2); token(D.ghost, c, true); if (D.why) { const [x, y] = this.pr(...this.spot(D.ghost)); g.font = '600 18px Grenze, serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineWidth = 5; g.strokeStyle = 'rgba(8,22,29,.9)'; g.strokeText(WHY[D.why], x, y - 30); g.fillStyle = `rgb(${VIT})`; g.fillText(WHY[D.why], x, y - 30); } }
    const H = D?.ghost ?? S; if (H && !H.d && (!D || D.mode === 'gira')) { const [x, y] = this.handle(H); g.fillStyle = `rgb(${D?.why ? BER : ORO})`; g.strokeStyle = 'rgba(8,22,29,.85)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); g.fill(); const o = this.pr(...this.spot(H)), a = Math.atan2(y - o[1], x - o[0]); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#2c1c02'; g.beginPath(); g.moveTo(6, 0); g.lineTo(-3, -5); g.lineTo(-3, 5); g.fill(); g.restore(); }
    const [px, py] = this.pr(0, d.F, d.L / 2 + d.L * 0.05); g.font = '600 17px Grenze, serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = `rgba(${VIT},.8)`; if (px < this.w - 40) g.fillText('Proa', px, py);
  }
}
