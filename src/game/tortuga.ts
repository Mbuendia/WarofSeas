import * as THREE from 'three';
import { MATS, SHIPS, TORTUGA } from '../core/config';
import { EMERALD, claim, crowned, hunting, lacks, redeemable } from '../core/esmeralda';
import { lerp, smooth, wrapPi } from '../render/shared';
import { warm } from '../ships/forge';
import { Personaje } from '../ships/personaje';
import type { V3 } from '../ships/pieces';
import type { Pueblo } from '../world/cayona';
import { JACK, aguaY, buildTortuga, tortugaH, type TortugaIsle } from '../world/tortuga';
import { P } from './fx';
import type { Game } from './game';
import { Vessel } from './vessel';

const R = Math.random, v = new THREE.Vector3();
/** Por dónde sale del fondo, en ejes de la isla, y con qué giro. */
const RISE: V3 = [-52, 0, 196], TURN = 1.95, /** Lo que dura la escena; la música `entrega` está medida sobre ella. */ DUR = 17.5;
/** Focos para la cara de Jack cuando se hace de noche: color, fuerza y sitio respecto a él. */
const RETRATISTA: [string, number, number, number, number][] = [['#ffdcb4', 16, -1.8, 2.7, 2.2], ['#a8ccff', 34, 1.5, 2.5, -1.7]];
/** La Isla de la Tortuga: desembarcar, hablar con Jack Vencejo y la entrega de la Esmeralda Negra. */
export class Tortuga {
  isle!: TortugaIsle; /** Jack Vencejo en persona; se esculpe cuando te acercas. */ jack: Personaje | null = null; private smokeT = 0; private bullaT = 2; private visto = false; private obra: Generator<void, Pueblo> | null = null; private faros: THREE.Vector3[] = []; private prende: (THREE.Vector3 | undefined)[] = []; private told = false; private ship: Vessel | null = null; private t = 0; private said = 0; private pending = false;
  constructor(private g: Game) {}
  build() { this.isle = buildTortuga(); this.g.scene.add(this.isle.root); }
  dist(x: number, z: number) { return Math.hypot(x - TORTUGA.x, z - TORTUGA.z); }
  height(x: number, z: number) { const l = this.isle.toLocal(v.set(x, 0, z)); return tortugaH(l.x, l.z); }
  /** ¿Está ya en tu carta? */
  get known() { return hunting(this.g.save) || crowned(this.g.save); }
  near(p: Vessel) { return this.g.lastCombat > 3 && Math.hypot(p.pos.x - this.isle.dock.x, p.pos.z - this.isle.dock.z) < 52 + p.L * 0.5; }
  private berth(p: Vessel) { return this.isle.toWorld([4.4 + p.B / 2, 0, 104 + p.L * 0.42]); }
  land() { const g = this.g; if (g.busy) return; g.audio.play('campana'); g.fade(() => { const p = g.player, c = this.berth(p), y = this.isle.yaw; p.body.place(c.x, c.z, y); p.body.vel.set(0, 0, 0); g.ult.clear(); g.mal.clear(); g.esp.reset(); g.persist(); g.setMode('tortuga'); g.jump(); if (redeemable(g.save)) g.audio.pide('entrega'); this.paseo(); }); }
  /** La primera vez que desembarcas, una vuelta por el puerto antes de hablar con Jack. Cualquier botón la salta. */
  private paseo() {
    if (this.visto) return; this.visto = true; this.levanta(true); const g = this.g, l = (a: V3, b: V3, q: number): V3 => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)]; g.ui.zone('Isla de la Tortuga', 'Puerto libre. Aquí nadie pregunta de quién era el barco');
    g.play({ dur: 11, cam: (t, P0, T0) => {
      if (t < 4.6) { const q = smooth(-1.5, 5.5, t); this.at(l([66, 13, 196], [34, 19, 150], q), P0); this.at(l([4, 24, 40], [0, 18, 46], q), T0); return 46; }
      if (t < 8) { const q = (t - 4.6) / 3.4; this.at(l([-37, 6.6, 86], [-9, 5.6, 84], q), P0); this.at(l([-33, 5.6, 72], [-12, 6.4, 66], q), T0); return 50; }
      const q = smooth(7, 12, t); this.at(l([-4, 12.4, 72], [2, 27, 62], q), P0); this.at(l([0, 15, 40], [0, 44, -14], q), T0); return 52;
    }, end: () => g.jump() });
  }
  leave() { const g = this.g; if (g.busy || this.pending) return; g.audio.play('campana'); g.fade(() => { const p = g.player; p.body.vel.set(Math.sin(p.body.yaw) * 3, 0, Math.cos(p.body.yaw) * 3); g.yaw = p.body.yaw; g.pitch = 0.15; g.setMode('mar'); g.jump(); }); }
  /** Lo que te dice Jack según lo que sepas. */
  get talk(): { line: string; ask: boolean; deal: boolean } {
    const s = this.g.save; if (crowned(s)) return { line: '«Mírala, si hasta parece contenta. Trátala bien, que tiene memoria. Y hambre.»', ask: false, deal: false };
    if (redeemable(s)) return { line: '«Vela, doblones y quilla. Tres veces lo intenté yo y tres veces volví a nado. Échalo todo al agua y apártate del borde.»', ask: true, deal: true };
    if (hunting(s)) return { line: '«Capitán Jack Vencejo. Lo de capitán es importante, no te lo saltes. Ese barco era mío hasta que Davy Jonás me lo ganó a los dados. Con sus dados. Tráeme lo que pide el pergamino y te lo saco del fondo.»', ask: true, deal: false };
    if (s.omen.seen.length) return { line: '«Tú has visto algo ahí fuera. Se te nota en las manos. La próxima vez no corras tanto: lo que no te mata acaba por cansarse, y cuando se cansa suelta cosas.»', ask: false, deal: false };
    return { line: '«Capitán Jack Vencejo, para servirte si pagas tú. ¿Buscas algo? No, todavía no. Cuando se te apague el sol a mediodía, te acordarás de mí.»', ask: false, deal: false };
  }
  /** Echas los materiales al agua: ella sube del fondo y es tuya. */
  deal(): boolean {
    const g = this.g; if (g.mode !== 'tortuga' || g.busy || this.pending || !claim(g.save)) { g.audio.play('no'); return false; } this.pending = true; g.persist(); g.audio.play('chapuzon', null, 0.9, 1.3); g.refresh(); const spec = g.specOf(g.save), go = () => { this.pending = false; this.show(); }; Promise.all([warm(spec), g.audio.espera('entrega')]).then(go, go); return true;
  }
  private at(p: V3, o = new THREE.Vector3()) { return o.copy(this.isle.toWorld(p)); }
  private show() {
    const g = this.g, I = this.isle, c = this.at(RISE), yaw = I.yaw + TURN, e = (this.ship = new Vessel(g.specOf(g.save), g.scene, g.st.hp, null)); e.body.place(c.x, c.z, yaw); e.deep = 58; e.furl = e.view.furl = 0.25; this.t = 0; this.said = 0;
    const cam0 = this.at([RISE[0] + 72, 0, RISE[2] - 42]); g.sky.omenAz = Math.atan2(c.x - cam0.x, c.z - cam0.z) + 0.2; g.sky.omenEl = 0.4; g.esme.call = true; for (const o of g.enemies) if (o.alive) o.dispose(); g.audio.play('campana', null, 0.6, 0.5); g.audio.play('viento', null, 1, 0.6); g.jump(); g.audio.banda('entrega');
    g.play({ dur: DUR, cam: (t, P0, T0) => {
      const l = (a: V3, b: V3, q: number): V3 => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)];
      if (t < 3.4) { const q = smooth(0, 3.4, t); this.at(l([JACK[0] + 1.5, 3.55, JACK[2] + 2.9], [JACK[0] + 0.95, 3.5, JACK[2] + 1.9], q), P0); this.at([JACK[0] + 0.02, 3.42, JACK[2]], T0); return 40; }
      // por encima del hombro de Jack: desde el muelle tu barco nunca se mete en medio, por grande que sea
      if (t < 9.4) { const q = (t - 3.4) / 6; this.at(l([JACK[0] + 0.85, 3.5, JACK[2] - 3.9], [JACK[0] + 0.6, 3.65, JACK[2] - 3.2], q), P0); this.at([RISE[0], lerp(5, 17, smooth(0.15, 0.9, q)), RISE[2]], T0); return 52; }
      if (t < 12.6) { const q = (t - 9.4) / 3.2; e.world(v.set(17 - q * 3, 9 + q * 3, lerp(52, 24, q)), P0); e.world(v.set(0, 8 + q * 3, lerp(34, 2, q)), T0); return 46; }
      const q = smooth(12.6, DUR, t); e.world(v.set(lerp(50, 66, q), lerp(6, 11, q), lerp(50, 62, q)), P0); e.world(v.set(0, 20, 0), T0); P0.y = Math.max(P0.y, 3); g.sky.omenAz = Math.atan2(T0.x - P0.x, T0.z - P0.z) - 0.33; return 50;
    }, end: () => this.board() });
  }
  /** Te subes: el barco de la escena se cambia por el tuyo, en el mismo sitio y ya en la mar. */
  private board() { const g = this.g, e = this.ship!; if (this.t < DUR - 0.5) g.audio.calla(1.5); g.esme.call = false; g.sky.omenEl = 0.92; const c = this.at(RISE), y = this.isle.yaw + TURN * 0.62; e.dispose(); this.ship = null; g.crown(); const p = g.player; p.body.place(c.x, c.z, y); p.body.vel.set(Math.sin(y) * 4, 0, Math.cos(y) * 4); p.furl = p.view.furl = 1; g.yaw = y; g.pitch = 0.14; g.setMode('mar'); g.ui.zone(SHIPS[EMERALD].name, 'Rango Único. Ahora la que da miedo eres tú'); g.persist(); g.jump(); }
  /** El barco se queda al costado del muelle; si la escena está en marcha, la Esmeralda sube del fondo. */
  step(dt: number) {
    const g = this.g, p = g.player, c = this.berth(p), b = p.body, y = this.isle.yaw, dx = c.x + Math.sin(y) * b.com.z - b.pos.x, dz = c.z + Math.cos(y) * b.com.z - b.pos.z, m = Math.min(1, 9 / (Math.hypot(dx, dz) + 0.01)); b.vel.x += (dx * m * 0.55 - b.vel.x * 1.15) * dt; b.vel.z += (dz * m * 0.55 - b.vel.z * 1.15) * dt; b.w.y += (-wrapPi(b.yaw - y) * 0.6 - b.w.y * 1.4) * dt; b.thrust = 0; p.steer = p.row = 0; p.furl = 0.12;
    const e = this.ship; if (!e) return; this.t += dt; const t = this.t, w = this.at(RISE), up = smooth(4.2, 9, t), was = e.deep; e.deep = 58 * (1 - up); e.body.vel.x = (w.x - e.body.pos.x) * 0.5; e.body.vel.z = (w.z - e.body.pos.z) * 0.5; e.body.w.y = 0; e.furl = lerp(0.25, 0.9, smooth(9, 12, t)); e.update(dt, g.env, () => {});
    if (t > 3.2 && t < 9.6) { if (was > 1) g.esme.boil(e); g.shake(0.012); } g.esme.shroud(e, dt, smooth(8.6, 11, t), 1.1);
    for (const [k, at, f] of [[1, 1.1, () => { const q = this.at([JACK[0] - 1, 0, 147]); g.fx.splash(g.water, q.x, q.z, 1.6); g.audio.play('chapuzon', q, 1); }], [2, 3.5, () => g.audio.play('gemido', w, 1.8, 0.8)], [3, 5.4, () => { g.audio.play('hundir', w, 1.2, 0.7); g.audio.play('crujido', w, 1.2, 0.6); }], [4, 8.8, () => { g.audio.play('chapuzon', w, 1.8, 0.5); g.audio.play('cadena', w, 1.4); }], [5, 12.8, () => { g.ui.zone(SHIPS[EMERALD].name, '«Te presento a la Esmeralda. No le des la espalda»'); g.audio.play('campana'); g.audio.play('cuerno', w, 1, 0.7); }]] as [number, number, () => void][]) if (this.said < k && t >= at) { this.said = k; f(); }
  }
  cam(P0: THREE.Vector3, T0: THREE.Vector3) { const t = this.g.t; this.at([JACK[0] + 0.85 + Math.sin(t * 0.13) * 0.18, 3.52 + Math.sin(t * 0.17) * 0.05, JACK[2] + 2.75], P0); this.at([JACK[0] + 0.05, 3.2, JACK[2]], T0); }
  walls(w: Vessel, push: (nx: number, nz: number, d: number) => void) { const I = this.isle, y = w.body.yaw, r = w.B / 2, o = v.clone(); for (const k of [-0.44, 0, 0.44]) { const l = I.toLocal(o.set(w.pos.x + Math.sin(y) * w.L * k, 0, w.pos.z + Math.cos(y) * w.L * k)); for (const [x0, x1, z1] of [[-4.6, 2.6, 141], [-31, 2.6, 106], [2.6, 46, 102]]) { const a = l.x - (x0 - r), b = x1 + r - l.x, c = z1 + 0.5 - l.z; if (a <= 0 || b <= 0 || c <= 0 || l.z < 60) continue; const m = Math.min(a, b, c), n = o.set(m === a ? -1 : m === b ? 1 : 0, 0, m === c ? 1 : 0).transformDirection(I.root.matrixWorld); push(n.x, n.z, m); break; } } }
  /** Levanta el pueblo de golpe o, si no hay prisa, un trozo por fotograma. */
  private levanta(prisa = false) { if (this.isle.pueblo) return; this.obra ??= this.isle.levanta(); do { if (this.obra.next().done) break; } while (prisa); }
  /** Luces y fuegos en ejes del mundo; se rehacen si el pueblo ha crecido. */
  private get luces() { const F = this.isle.fires; if (this.faros.length !== F.length) this.faros = F.map(f => this.isle.toWorld(f)); return this.faros; }
  /** Lo que se oye al acercarse: jarana en la taberna, animales, martillos y algún tiro al aire. */
  private bulla(dt: number, D: number) {
    const g = this.g, p = this.isle.pueblo; if (!p || D > 240 || this.ship || g.sim || (this.bullaT -= dt) > 0) return; this.bullaT = 0.5 + R() * 1.5; const k = R(), at = (q: V3, d = 8) => this.isle.toWorld([q[0] + (R() - 0.5) * d, q[1], q[2] + (R() - 0.5) * d]);
    if (k < 0.3) g.audio.play('jarana', at(p.taberna), 0.9, 0.85 + R() * 0.4); else if (k < 0.52) g.audio.play('brindis', at(p.taberna), 0.8, 0.9 + R() * 0.3); else if (k < 0.64) g.audio.play('martillo', at([-46, 4, 88]), 0.7); else if (k < 0.74) g.audio.play('gallina', at(p.corral, 30), 0.6, 0.9 + R() * 0.3); else if (k < 0.82) g.audio.play('cerdo', at(p.corral), 0.7, 0.85 + R() * 0.3); else if (k < 0.87 && g.sky.night < 0.4) g.audio.play('gallo', at(p.corral), 0.5); else if (k < 0.9) { const q = at([-8, 5.4, 74], 20); g.audio.play('canon', q, 0.35, 2.2); g.fx.flame(q, 0.5); for (let i = 0; i < 6; i++) g.fx.add(P.humo, q, (R() - 0.5) * 0.6, 1 + R(), (R() - 0.5) * 0.6, 1.6, 0.2, 1.2, 0.8, 0.8, 0.8, 0.4); }
  }
  ambience(dt: number, c: THREE.Vector3, lights: THREE.PointLight[], lum: number): boolean {
    const I = this.isle, D = this.dist(c.x, c.z), g = this.g; I.root.visible = D < 2300; if (D < 1500) this.levanta(g.mode === 'tortuga'); if (D < 1100 && !this.jack && !g.sim && g.modelo('vencejo')) { const j = (this.jack = new Personaje('vencejo', JACK)); j.root.rotation.y = 0.15; I.root.add(j.root); } this.jack?.update(dt, this.ship && this.t > 3.4 ? this.ship.pos : c); if (D < 2300) I.pueblo?.paso(dt, g.t, D, g.save.settings.quality); if (D > 420) return false; if ((this.smokeT -= dt) <= 0) { this.smokeT = 0.4; for (const s of I.smokes) if (R() < 0.3) { const q = I.toWorld(s); g.fx.chimney([q.x, q.y, q.z]); } }
    const W = this.luces, F = W.map(f => [f.distanceToSquared(c), f] as const).sort((a, b) => a[0] - b[0]); if (!g.sim && I.llamas.length) { for (let i = 0; i < 2; i++) { const [f, s] = I.llamas[Math.floor(R() * I.llamas.length)]; g.fx.flame(I.toWorld(f), s); if (R() < 0.3) g.fx.add(P.chispa, I.toWorld(f), (R() - 0.5) * 2, 2 + R() * 2, (R() - 0.5) * 2, 0.9, 0.07, 0.02, 1, 0.6, 0.2, 0.8); }
      // espuma al pie de los saltos de agua y, de noche, luciérnagas en la ladera
      if (I.pueblo) { const z = [21.2, 41.8, 59.2][Math.floor(R() * 3)]; g.fx.add(P.bruma, I.toWorld([(R() - 0.5) * 5, aguaY(z) + 0.4, z + R()]), (R() - 0.5) * 0.7, 0.5 + R() * 0.7, (R() - 0.5) * 0.7, 1.8, 0.4, 1.7, 0.85, 0.93, 0.95, 0.2); if (g.sky.night > 0.5 && R() < 0.35) { const x = (R() - 0.5) * 120, q = 20 + R() * 62; g.fx.add(P.chispa, I.toWorld([x, tortugaH(x, q) + 0.8 + R() * 3, q]), (R() - 0.5) * 0.5, 0.1, (R() - 0.5) * 0.5, 3.5, 0.05, 0.05, 0.75, 1, 0.35, 0.9); } } }
    this.bulla(dt, D); { // cada luz se queda en su farol; cuando otro le gana el sitio, se apaga poco a poco antes de mudarse
      const libres = lights.slice(0, lights.length - (g.mode === 'tortuga' && (!this.ship || this.t < 3.4) ? RETRATISTA.length : 0)), cerca = F.slice(0, libres.length).map(f => f[1]), k = 1 - Math.exp(-dt * 7); this.prende.length = libres.length; libres.forEach((l, i) => { const f = this.prende[i], queda = !!f && cerca.includes(f), brillo = lum * 1.7; if (!queda && (!f || l.intensity < brillo * 0.06 || g.cam.position.distanceToSquared(l.position) > 4e4)) { this.prende[i] = cerca.find(q => !this.prende.includes(q)); l.intensity = 0; } const n = this.prende[i]; if (n) { l.position.copy(n); l.intensity += ((cerca.includes(n) ? brillo : 0) - l.intensity) * k; } }); }
    if (g.mode === 'tortuga' && (!this.ship || this.t < 3.4)) RETRATISTA.forEach(([color, i, x, y, z], k) => { const l = lights[lights.length - 1 - k]; l.color.set(color); l.intensity = i * g.sky.night; this.at([JACK[0] + x, JACK[1] + y, JACK[2] + z], l.position); }); return true;
  }
  hail(p: Vessel) { if (this.told || this.dist(p.pos.x, p.pos.z) > 640) return; this.told = true; this.g.ui.toast(redeemable(this.g.save) ? 'La Isla de la Tortuga: Jack Vencejo te espera en el muelle' : 'Esa isla tiene forma de tortuga'); }
  /** Materiales que pide, con lo que llevas. */
  get bill() { const s = this.g.save, need = SHIPS[EMERALD].special!.mats; return MATS.filter(m => need[m.id]).map(m => ({ m, have: Math.min(s.mats[m.id], need[m.id]!), need: need[m.id]!, ok: !lacks(s, m.id) })); }
}
