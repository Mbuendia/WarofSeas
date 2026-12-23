import * as THREE from 'three';
import { MATS, SHIPS, ZONES, zoneAt, type EnemyKind } from '../core/config';
import { APART, EMERALD, HAUL, RING, SURVIVE, appeared, crowned, endured, hunting, isNew, lacks, tickOmen, type Pt } from '../core/esmeralda';
import { powerOf } from '../core/state';
import { clamp, damp, lerp, smooth, wrapPi } from '../render/shared';
import { waterH } from '../render/water';
import { bridge } from '../ships/build';
import { ready, warm } from '../ships/forge';
import { C, PB, TR } from '../ships/pieces';
import { torches } from '../ships/raros';
import { staticMesh } from '../world/terrain';
import { P } from './fx';
import type { Game } from './game';
import type { Vessel } from './vessel';

const R = Math.random, v = new THREE.Vector3(), w = new THREE.Vector3();
/** Lo que grita el marinero miedica, en voz alta y en letra. */
const CRIES = ['«¡Que no, que no, que ese barco no tiene a nadie vivo!»', '«¡Yo me apunté de cocinero!»', '«¡Capitán, dé la vuelta, se lo pido por mi madre!»', '«¡Me ha mirado! ¡El de las algas me ha mirado!»', '«¿Alguien sabe rezar? ¡Yo solo sé canciones de taberna!»', '«¡No me quedan pantalones limpios!»', '«¡Escondedme en un barril, en el que sea!»', '«¡Mamaaá!»', '«¡Huele a muerto! ¡Y no soy yo!»', '«¡Se ha hundido! ¿Se ha hundido? ¡Decidme que se ha hundido!»'];
const NAME = 'Esmeralda Negra', SHADE = 'La sombra de la Esmeralda', DESERTER = 'Desertor de la Esmeralda';
/** Metros a los que asoma, segundos de presagio antes de verla y profundidad a la que se esconde. */
const FAR = 330, OMEN = 6;
/** Segundos de más que se queda la cámara con el capitán, y lo que dura toda la escena. La música `acecho` está medida sobre OMEN y ESCENA: si cambian, hay que rehacerla. */
const RETRATO = 4, ESCENA = 11.2 + RETRATO;
/** Focos del retrato: color, fuerza y sitio respecto al capitán. */
const RETRATISTA: [string, number, number, number, number][] = [['#fff0de', 34, -2.6, 3.9, 3.5], ['#46ffb4', 55, 2.7, 3.2, -2.3], ['#a8ccff', 75, -2.6, 4.2, -2.6], ['#a9cbe0', 20, 2.6, 1.6, 3]];
/** Lo que se oye en la escena además de la música: segundo, sonido, fuerza y tono. */
const RUIDOS: [number, string, number, number][] = [[2.6, 'gemido', 1.6, 0.8], [3.9, 'grito', 0.95, 1.05], [5.1, 'llamarada', 0.9, 0.8], [6, 'crujido', 1.5, 0.6], [7.5, 'crujido', 1.2, 0.75]];
type Phase = 'nada' | 'presagio' | 'acecho' | 'ida';
interface Bot { m: THREE.Mesh; x: number; z: number; t: number }

/** La Esmeralda Negra en la mar: cómo aparece, cómo te acecha y los restos que va dejando por el mundo. */
export class Aparicion {
  phase: Phase = 'nada'; v: Vessel | null = null; root = new THREE.Group(); /** Segundos que faltan para que se rinda. */ left = 0; /** Texto y avance que se ven en la mira. */ gauge: { a: string; b: string; k: number } | null = null; /** Círculo de una astilla cercana. */ ring: { x: number; z: number; r: number } | null = null;
  /** Otra escena pide que caiga la noche. */ call = false; private t = 0; private torch = 0; private cry = 0; private volley = 0; private plunge = 0; private under = 0; private side = 1; private bearing = 0; private flot: Bot | null = null; private flotT = 25; private desT = 40; private haul = 0; private told = 0; private at: Pt = [0, 0]; private mistA = 0; private raft: THREE.BufferGeometry | null = null; private last = -1; private foco = 0;
  constructor(private g: Game) {}
  /** Está ocurriendo: el mar se vacía y no sale nadie más. */
  get on() { return this.phase === 'presagio' || this.phase === 'acecho'; }
  /** Objetos suyos que la brújula puede señalar. */
  get marks(): { x: number; z: number }[] { return this.flot ? [this.flot] : []; }

  // ---------- aparición ----------
  private kind(): EnemyKind { const g = this.g, z = ZONES[g.zone].kinds[0][0]; return { name: crowned(g.save) ? SHADE : NAME, cls: EMERALD, weapon: 0, guns: 0, age: 0.95, faction: 'pirata', hp: Math.max(z.hp * 14, powerOf(g.save, g.st) * 45), dmg: 0, speed: Math.max(11, g.st.speed * 1.3), range: 175, behave: 'andanada', gold: 0.12 }; }
  /** Rumbo y sitio nuevos para asomar, o null si aquí no cabe. */
  private place(): Pt | null { const g = this.g, p = g.player.pos; for (let i = 0; i < 24; i++) { const a = g.player.body.yaw + (R() - 0.5) * (0.6 + i * 0.25), x = p.x + Math.sin(a) * FAR, z = p.z + Math.cos(a) * FAR; if (isNew(g.save, x, z) && !g.blocked(x, z, 70) && !g.blocked((x + p.x) / 2, (z + p.z) / 2, 50)) return [x, z]; } return null; }
  /** Empieza el presagio. Devuelve falso si ahora no puede ser. */
  begin(): boolean {
    const g = this.g; if (this.phase !== 'nada' || g.mode !== 'mar' || g.boss || !g.player.alive) return false; const sp = g.enemySpec(this.kind()); if ([ready(sp), g.modelo('capitan'), g.audio.pide('acecho')].includes(false)) { void warm(sp); return false; } const at = this.place(); if (!at) return false;
    this.at = at; this.phase = 'presagio'; this.t = 0; this.cry = 4.5; this.torch = 0; const p = g.player.pos; g.sky.omenAz = Math.atan2(at[0] - p.x, at[1] - p.z); g.ui.zone('Se apaga el sol', 'Las gaviotas se han ido'); g.audio.banda('acecho'); g.audio.play('campana', null, 0.5, 0.5); g.audio.play('viento', null, 1, 0.6); this.flee(); return true;
  }
  private flee() { const g = this.g; for (const e of g.enemies) if (e !== this.v && e.alive) { e.ai.foe = null; e.ai.mode = 'huida'; } }
  private rise() {
    const g = this.g, p = g.player, k = this.kind(), e = g.spawn(true, k, w.set(this.at[0], 0, this.at[1]).clone()); if (!e) { this.end(); return; } appeared(g.save, ...this.at); g.persist(); this.v = g.boss = e; e.hp = e.hpMax = k.hp; const a = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); e.body.place(e.pos.x, e.pos.z, a - 0.5); e.deep = 46; this.under = 1; this.plunge = -1; this.left = SURVIVE; this.phase = 'acecho'; this.t = 0; this.volley = 13 + RETRATO; this.side = R() < 0.5 ? 1 : -1; this.bearing = 0;
    g.audio.banda('acecho', OMEN); if (g.sim) return; const far = p.L * 0.9 + 14, y0 = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z), B = bridge(EMERALD), da = p.body.yaw - y0, ancho = 5 + (p.L * Math.abs(Math.sin(da))) / 2 + p.B * 1.1 * Math.abs(Math.cos(da)); // `ancho`: lo que se aparta la cámara para que tus velas no tapen el horizonte
    // de la luna al horizonte, a lo largo de las antorchas y al fin su capitán
    const cap = e.view.capitan!; let oye = 0, posa = false; cap.alCerrar = () => { if (this.foco > 0) g.audio.play('pinza', null, 0.55); };
    g.play({ dur: ESCENA, cam: (t, P0, T0) => {
      for (; t >= RUIDOS[oye]?.[0]; oye++) g.audio.play(RUIDOS[oye][1], null, RUIDOS[oye][2], RUIDOS[oye][3]);
      if (t < 5) { const q = smooth(1, 3.5, t), el = lerp(0.78, 0.035, q), s = Math.sin(y0), c = Math.cos(y0); P0.set(p.pos.x - s * far + c * ancho, 5 + p.d.F + p.L * 0.12, p.pos.z - c * far - s * ancho); T0.set(P0.x + s * 100 * Math.cos(el), P0.y + Math.sin(el) * 100, P0.z + c * 100 * Math.cos(el)); return lerp(56, 26, smooth(2.6, 5, t)); }
      if (t < 8.4) { const q = (t - 5) / 3.4; e.world(v.set(27, 13 - q * 2, lerp(44, 4, q)), P0); e.world(v.set(2, 11, lerp(20, -16, q)), T0); P0.y = Math.max(P0.y, 3); return 48; }
      // sube desde la pinza, que se cierra con el segundo golpe de la música, hasta la cara y se le acerca
      const s = t - 8.4, q = smooth(0.2, 6.2, s), a = lerp(0.8, 0.14, q), D = lerp(5.6, 3, q); if (!posa) { posa = true; cap.chasca(1.4); } this.foco = smooth(0, 0.6, s); cap.furia = smooth(0.3, 1.6, s) * (1 - smooth(4, 6, s)); e.world(v.set(B[0] + Math.sin(a) * D, B[1] + lerp(2.5, 2.9, q), B[2] + Math.cos(a) * D), P0); e.world(v.set(B[0] + lerp(0.25, 0, q), B[1] + lerp(1.75, 2.8, smooth(0.6, 4.6, s)), B[2]), T0); return lerp(42, 34, q);
    }, end: () => { g.audio.banda('acecho', OMEN + ESCENA); this.foco = 0; cap.furia = 0; g.ui.zone(k.name, crowned(g.save) ? 'Davy Jonás quiere su barco de vuelta' : 'Davy Jonás no hace prisioneros. Aguanta hasta que se canse'); g.yaw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); } });
  }
  /** Se acaba el encuentro sin premio: volverá otro día y en otro sitio. */
  fail(why: 'muerte' | 'puerto') { if (!this.on) return; if (why === 'puerto') this.g.ui.toast('La Esmeralda Negra se hunde en la bruma. Volverá'); this.end(); }
  private end() { const g = this.g; g.audio.calla(); if (this.v) { if (g.boss === this.v) g.boss = null; if (this.v.alive) this.v.dispose(); this.v = null; } g.esp.arpones.clear(); this.phase = 'nada'; this.gauge = null; this.foco = 0; g.cine = null; }
  /** Has aguantado, o la has mandado al fondo. */
  private reward(slain: boolean) {
    const g = this.g, e = this.v!, p = g.player, own = crowned(g.save); this.phase = 'ida'; this.t = 0; this.gauge = null; g.boss = null; g.esp.arpones.clear(); g.audio.calla(4); g.audio.play('campana'); g.audio.play('listo'); if (!slain) { g.audio.play('gemido', e.pos, 1.4); this.plunge = 1; }
    if (endured(g.save, this.wrecks())) { g.persist(); g.ui.zone(`Receta: ${NAME}`, slain ? 'Al hundirse suelta un pergamino empapado' : '«Nadie aguanta tanto.» Davy Jonás te tira un pergamino'); if (slain) { g.gain('jiron', 1, e.pos); g.gain('doblon', 1, e.pos); } this.told = 7; this.flotT = 14; this.desT = 45; }
    else { g.award(Math.max(4000, g.save.rate * (own ? 150 : 60)) * (slain ? 3 : 1), v.copy(p.pos).setY(p.pos.y + p.d.F + 6)); g.ui.zone(slain ? 'La sombra se deshace' : 'La sombra se retira', slain ? 'Davy Jonás paga al vencedor' : 'Davy Jonás paga lo que apostó'); g.persist(); }
  }
  /** La has hundido tú. */
  slain(e: Vessel) { if (e === this.v && this.phase === 'acecho') { this.reward(true); return true; } if (e.kind!.name === DESERTER) { if (lacks(this.g.save, 'doblon')) this.g.gain('doblon', 1, e.pos); this.desT = 50 + R() * 40; this.g.persist(); return true; } return false; }
  /** Dónde quedan las astillas: donde salió y un poco más allá, siempre en aguas a las que ya llegas. */
  private wrecks(): Pt[] { const g = this.g, L: Pt[] = [this.at]; for (let i = 0; i < 60 && L.length < 2; i++) { const a = R() * 6.283, d = APART + R() * 500, x = this.at[0] + Math.sin(a) * d, z = this.at[1] + Math.cos(a) * d; if (!g.blocked(x, z, RING + 20) && zoneAt(x, z) <= g.save.bestZone && Math.hypot(x, z) > 500) L.push([x, z]); } return L; }

  // ---------- cada paso ----------
  step(dt: number) {
    const g = this.g, s = g.save, p = g.player, sea = g.mode === 'mar' && p.alive, want = this.on || this.call ? 1 : 0; if (g.sky.omen !== want) { g.sky.omen = want > g.sky.omen ? Math.min(1, g.sky.omen + dt / (this.call ? 2.6 : 7)) : Math.max(0, g.sky.omen - dt / (g.mode === 'mar' ? 9 : 2)); }
    if (g.cursed && g.mode === 'mar') this.shroud(p, dt, g.sky.night, 0.55);
    if (this.on && !sea) this.fail(g.mode === 'muerte' ? 'muerte' : 'puerto'); this.t += dt;
    if (this.phase === 'nada') { if (sea && !g.boss && g.trip.t > 40 && g.lastCombat > 2.5 && !g.canDock && !g.canLand && Math.hypot(p.pos.x, p.pos.z) > 420 && tickOmen(s, dt, R)) this.begin(); }
    else if (this.phase === 'presagio') { this.flee(); if (this.t > OMEN) this.rise(); }
    else if (this.phase === 'acecho') this.stalk(dt);
    else if (this.phase === 'ida') { const e = this.v; if (e) { if (e.alive) { this.under = damp(this.under, 1, 1, dt); e.deep = this.under * 64; this.shroud(e, dt, 1 - this.under, 1); } if (this.t > 7) { if (e.alive) e.dispose(); this.v = null; } } if (this.t > 7) this.phase = 'nada'; }
    if (this.told > 0 && (this.told -= dt) <= 0) g.ui.zone('Tres restos, tres mares', 'Mira la receta para saber dónde buscarlos'); this.relics(dt, sea);
  }
  private stalk(dt: number) {
    const g = this.g, e = this.v!, p = g.player; if (!e || e.dead) { this.end(); return; } if (this.t > 1.5) this.torch = Math.min(1, this.torch + dt / 4); this.shroud(e, dt, this.torch * (1 - this.under), 1.25); this.flee(); if (g.cine) return;
    this.left -= dt; const s = Math.max(0, Math.ceil(this.left)); this.gauge = { a: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, b: 'Aguanta', k: 1 - this.left / SURVIVE };
    if ((this.cry -= dt) <= 0) { this.cry = 13 + R() * 9; let i = Math.floor(R() * CRIES.length); if (i === this.last) i = (i + 1) % CRIES.length; this.last = i; g.audio.play('grito', p.pos, 0.8, 0.85 + R() * 0.4); g.ui.toast(CRIES[i]); }
    if (this.left <= 0) this.reward(false);
  }
  /** Piloto de la Esmeralda: te ronda, te ensarta y se esconde bajo el agua para salir por otro lado. */
  think(e: Vessel, dt: number) {
    const g = this.g, p = g.player, b = e.body, dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, D = Math.hypot(dx, dz) || 1, to = Math.atan2(dx, dz); let want = to, thr = 1; if (this.phase === 'ida') { b.thrust = 0; e.furl = 0.2; return; }
    if (this.plunge > 0) { this.plunge -= dt; if (this.plunge <= 0) this.surface(e); } else if (this.plunge < -0.5 && this.t > 24 && this.left > 12 && (this.bearing += dt) > 21) { this.bearing = 0; this.plunge = 5.5; g.audio.play('hundir', e.pos, 1, 0.8); g.audio.play('gemido', e.pos, 1); }
    const sunk = this.plunge > 0, was = this.under; this.under = damp(this.under, sunk ? 1 : 0, sunk ? 1.3 : 1.1, dt); if (this.under < 0.004) this.under = 0; e.deep = this.under * 58; if (this.under > 0.03 && this.under < 0.9 && Math.abs(this.under - was) > 1e-4) this.boil(e);
    const near = 95 + e.L * 0.3; if (D < near * 1.5) { const er = clamp((D - near) / near, -1, 1); if (Math.abs(wrapPi(b.yaw - to)) < 0.25) this.side = this.side || 1; want = to + this.side * (Math.PI / 2 - er * 1.1); thr = 0.75; }
    const look = 40 + e.L + b.speed * 4, ax = e.pos.x + Math.sin(b.yaw) * look, az = e.pos.z + Math.cos(b.yaw) * look; for (const i of g.arch.near(ax, az, [])) if (Math.hypot(i.x - ax, i.z - az) < i.r + e.B + 20) { const t = Math.atan2(e.pos.x - i.x, e.pos.z - i.z); want = t + Math.sign(wrapPi(b.yaw - t) || 1) * 1.2; break; }
    e.steer = damp(e.steer, clamp(wrapPi(want - b.yaw) * 1.8, -1, 1), 3, dt); const k = e.kind!; b.vmax = g.cine ? 5 : k.speed * (D > 260 ? 1.5 : 1) * thr; b.thrust = thr; b.turn = 0.62; b.accel = 5; e.furl = sunk ? 0.2 : 1; for (const q of b.pts) q.flood = 0;
    if ((this.volley -= dt) <= 0 && !g.cine && this.under < 0.15 && D < 190 && this.t > 13 + RETRATO) { this.volley = 5.2 + R() * 1.6; g.esp.arpones.throw({ from: e, to: [p], dmg: (p.hpMax * (0.0135 + g.st.regen)) / Math.sqrt(g.st.armor || 1), mine: false, n: 6, speed: 58, range: 200, miss: 3 + D * 0.05 + p.body.speed * 1.4 }); }
  }
  private surface(e: Vessel) { const g = this.g, p = g.player; for (let i = 0; i < 16; i++) { const a = p.body.yaw + (R() < 0.5 ? 1 : -1) * (0.7 + R() * 0.9 + i * 0.1), d = 105 + R() * 35, x = p.pos.x + Math.sin(a) * d, z = p.pos.z + Math.cos(a) * d; if (g.blocked(x, z, 45)) continue; e.body.place(x, z, p.body.yaw + (R() - 0.5)); break; } this.plunge = -1; this.volley = Math.max(this.volley, 2.4); g.audio.play('chapuzon', e.pos, 1.6, 0.5); g.audio.play('gemido', e.pos, 1.2, 1.2); g.shake(0.25); }
  /** El mar hierve donde sube o baja. */
  boil(e: Vessel) { const g = this.g; for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * e.d.B * 1.3, z = (R() - 0.5) * e.d.L * 0.95; e.world(v.set(x, 0, z), v); v.y = waterH(v.x, v.z, 0) + 0.3; g.fx.add(P.bruma, v, (R() - 0.5) * 5, 3 + R() * 7, (R() - 0.5) * 5, 1.4 + R(), 1.4, 6, 0.7, 0.95, 0.88, 0.5); g.water.stamp(v.x, v.z, 2.4, (R() - 0.5) * 0.05, 0.3); } if (R() < 0.25) g.fx.splash(g.water, v.x, v.z, 2.4); }
  /** La bruma que la envuelve siempre y sus antorchas, encendidas de popa a proa. `torch` y `dens` van de 0 a 1. */
  shroud(e: Vessel, dt: number, torch: number, dens: number) {
    const g = this.g; if (g.sim || e.dead) return; const c = g.cam.position, D = e.pos.distanceTo(c), h = e.view.b.hull, mine = e === g.player; if (D > 720) return; const u = clamp(1 - e.deep / 30), lum = 0.35 + 0.65 * (1 - g.sky.night * 0.55);
    this.mistA += dt * 24 * dens * [0.5, 0.8, 1][g.save.settings.quality] * (0.35 + 0.65 * u); while (this.mistA > 1) { this.mistA--; const a = R() * 6.283, q = 0.75 + R() * 0.75, y = h.d.L * 0.5; e.world(v.set(Math.sin(a) * (h.d.B * 0.6 + 7) * q, 0, Math.cos(a) * y * q * 0.95), v); v.y = waterH(v.x, v.z, 0) + 0.8 + R() ** 2 * (mine ? 5 : 13); if (mine && v.distanceTo(c) < 24) continue; g.fx.add(P.bruma, v, e.body.vel.x * 0.35 + (R() - 0.5) * 1.6, 0.12 + R() * 0.35, e.body.vel.z * 0.35 + (R() - 0.5) * 1.6, 5 + R() * 3, 6, 15 + R() * 9, 0.5 * lum, 0.72 * lum, 0.66 * lum, mine ? 0.13 : 0.27); }
    if (torch < 0.02 || u < 0.5) return; const T = this.points(e), n = Math.ceil(T.length * torch); for (let i = 0; i < n; i++) if (R() < dt * 34) { const t = T[T.length - 1 - i]; e.world(v.set(t[0], t[1], t[2]), v); const s = 0.75 + R() * 0.5, X = e.body.vel.x, Z = e.body.vel.z; v.x += (R() - 0.5) * 0.35; v.z += (R() - 0.5) * 0.35; g.fx.add(P.fuego, v, X + (R() - 0.5) * 0.5, 1.6 + R() * 1.8, Z + (R() - 0.5) * 0.5, 0.4 + R() * 0.35, 0.8 * s, 0.25 * s, 1.15, 1, 0.9, 0.9); if (R() < 0.12) g.fx.add(P.humo, v, X * 0.7, 2.2, Z * 0.7, 1.8, 0.5, 2, 0.1, 0.1, 0.1, 0.4); if (R() < 0.1) g.fx.add(P.chispa, v, (R() - 0.5) * 2, 2 + R() * 3, (R() - 0.5) * 2, 0.9, 0.09, 0.03, 1, 0.6, 0.2, 1); }
  }
  private pts: ReturnType<typeof torches> | null = null;
  private points(e: Vessel) { return (this.pts ??= torches(e.view.b.hull)); }
  /** Presta las luces del puerto a las antorchas que se ven más cerca. Su número no puede cambiar. */
  lights(L: THREE.PointLight[], c: THREE.Vector3, t: number): boolean {
    const g = this.g, e = this.v && this.phase !== 'nada' ? this.v : g.cursed && g.sky.night > 0.25 ? g.player : null; if (!e || e.dead || e.deep > 10 || e.pos.distanceTo(c) > 420) return false; const k = e === g.player ? g.sky.night : this.torch * (1 - this.under), F = this.points(e).map(p => e.world(v.set(p[0], p[1] + 0.8, p[2]), new THREE.Vector3())).sort((a, b) => a.distanceToSquared(c) - b.distanceToSquared(c)); L.forEach((l, i) => { l.position.copy(F[i * 2] ?? F[0]); l.intensity = 95 * k * (0.85 + 0.15 * Math.sin(t * 13 + i * 2.4) * Math.sin(t * 7.1 + i)); }); return true;
  }

  /** Luz de retrato para su capitán: farol cálido delante, resplandor verde y luna a la espalda. Usa las luces del puerto, que recuperan su color en cada fotograma. */
  posa(L: THREE.PointLight[]) {
    const e = this.v; if (!e || !this.g.cine || this.foco < 0.01) return; const B = bridge(EMERALD);
    RETRATISTA.forEach(([c, i, x, y, z], k) => { L[k].color.set(c); L[k].intensity = i * this.foco; e.world(v.set(B[0] + x, B[1] + y, B[2] + z), L[k].position); });
  }

  // ---------- restos ----------
  private relics(dt: number, sea: boolean) {
    const g = this.g, s = g.save, p = g.player; this.ring = null; if (!sea || !hunting(s)) { this.drop(); if (!this.on) this.gauge = null; return; }
    // jirones: un pecio con un farol verde, a la deriva
    if (this.flot) this.stepFlot(dt); else if (lacks(s, 'jiron') && !g.boss && (this.flotT -= dt) <= 0) { this.flotT = 6; const a = p.body.yaw + (R() - 0.5) * 1.8, d = 190 + R() * 120, x = p.pos.x + Math.sin(a) * d, z = p.pos.z + Math.cos(a) * d; if (!g.blocked(x, z, 25)) { this.raft ??= raft(); const m = new THREE.Mesh(this.raft, raftMat()); m.castShadow = true; m.frustumCulled = false; this.root.add(m); this.flot = { m, x, z, t: 0 }; g.ui.toast('Una luz verde flota entre la bruma'); g.audio.play('campana', v.set(x, 2, z), 1.6, 0.55); } }
    // desertores: de uno en uno
    if (lacks(s, 'doblon') && !g.boss && !g.enemies.some(e => e.alive && e.kind!.name === DESERTER) && (this.desT -= dt) <= 0) { this.desT = 8; this.deserter(); }
    for (const e of g.enemies) if (e.alive && e.kind!.name === DESERTER && !g.sim && e.pos.distanceTo(p.pos) < 420) { if (R() < dt * 9) { e.world(v.set((R() - 0.5) * 9, 0, (R() - 0.5) * e.d.L), v); v.y = waterH(v.x, v.z, 0) + 1 + R() * 4; g.fx.add(P.bruma, v, (R() - 0.5) * 2, 0.4, (R() - 0.5) * 2, 4, 4, 11, 0.4, 0.62, 0.55, 0.18); } }
    // astillas: quedarse dentro del círculo
    let best: Pt | null = null, bd = 520; for (const q of s.omen.spots) { const d = Math.hypot(q[0] - p.pos.x, q[1] - p.pos.z); if (d < bd) { bd = d; best = q; } } while (s.omen.spots.length < lacks(s, 'astilla')) { this.at = [p.pos.x, p.pos.z]; const W = this.wrecks(); if (W.length < 2) break; s.omen.spots.push([Math.round(W[1][0]), Math.round(W[1][1])]); }
    if (!best) { this.haul = 0; this.gauge = null; return; } const [x, z] = best; this.ring = { x, z, r: RING }; if (R() < dt * 40 && !g.sim) { const a = R() * 6.283, r = Math.sqrt(R()) * RING * 0.7, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; g.fx.add(P.chispa, v.set(X, waterH(X, Z, 0) + 0.2, Z), 0, 2.5 + R() * 5, 0, 1.6 + R(), 0.5, 0.08, 0.2, 1, 0.55, 0.9); }
    const inside = bd < RING; this.haul = clamp(this.haul + (inside ? dt / HAUL : -dt / 6)); this.gauge = this.haul > 0 ? { a: `${Math.round(this.haul * 100)} %`, b: inside ? 'La astilla sube. No salgas del círculo' : 'Vuelve al círculo', k: this.haul } : null;
    if (this.haul >= 1) { this.haul = 0; this.gauge = null; s.omen.spots = s.omen.spots.filter(q => q !== best); g.gain('astilla', 1, v.set(x, waterH(x, z, 0), z).clone()); g.fx.splash(g.water, x, z, 4); g.audio.play('chapuzon', v, 1.2, 0.7); this.after(); }
  }
  private stepFlot(dt: number) {
    const g = this.g, f = this.flot!, p = g.player, y = waterH(f.x, f.z, 0), d = Math.hypot(f.x - p.pos.x, f.z - p.pos.z); f.t += dt; f.m.position.set(f.x, y - 0.1, f.z); f.m.rotation.set(Math.sin(f.t * 0.9) * 0.08, f.t * 0.05, Math.sin(f.t * 0.7 + 1) * 0.1);
    if (!g.sim) { if (R() < dt * 5) g.fx.add(P.bruma, v.set(f.x + (R() - 0.5) * 16, y + 1 + R() * 3, f.z + (R() - 0.5) * 16), (R() - 0.5), 0.2, (R() - 0.5), 5, 4, 12, 0.4, 0.62, 0.56, 0.17); if (R() < dt * 30) g.fx.add(P.estrella, v.set(f.x, y + 4.6, f.z), (R() - 0.5) * 0.6, 1 + R() * 9, (R() - 0.5) * 0.6, 0.9 + R() * 0.8, 2.6, 0.3, 0.12, 0.8, 0.42, 0.55); }
    if (d < p.L * 0.5 + 13 && !g.esp.under) { g.gain('jiron', 1, v.set(f.x, y, f.z).clone()); this.drop(); this.flotT = 35 + R() * 35; this.after(); } else if (d > 620 || f.t > 240) { this.drop(); this.flotT = 15; }
  }
  private drop() { if (this.flot) { this.flot.m.removeFromParent(); this.flot = null; } }
  private deserter() {
    const g = this.g, p = g.player, z = ZONES[g.zone].kinds[0][0], cls = SHIPS.findIndex(x => x.id === 'bergantin'), k: EnemyKind = { ...z, name: DESERTER, cls, guns: 7, weapon: Math.max(5, z.weapon), age: 0.95, faction: 'pirata', behave: 'andanada', hp: Math.max(z.hp * 1.6, powerOf(g.save, g.st) * 9), dmg: (z.dmg * Math.max(1, z.guns)) / 7, speed: Math.max(7, z.speed), gold: z.gold * 0.8 }, sp = g.enemySpec(k); if (!ready(sp)) { void warm(sp); return; }
    for (let i = 0; i < 14; i++) { const a = p.body.yaw + (R() - 0.5) * (1.4 + i * 0.3), d = 230 + R() * 60, x = p.pos.x + Math.sin(a) * d, zz = p.pos.z + Math.cos(a) * d; if (g.blocked(x, zz, 35)) continue; const e = g.spawn(true, k, v.set(x, 0, zz).clone()); if (!e) return; e.hp = e.hpMax = k.hp; e.ai.mode = 'combate'; e.view.u.uGlow.value.set(0.1, 0.9, 0.45, 0.28); g.ui.toast(`${DESERTER} a la vista: lleva un doblón sin rostro`); g.audio.play('gemido', e.pos, 1.2, 1.4); return; }
  }
  /** Tras cada hallazgo: guardar y, si era el último, decir adónde ir. */
  private after() { const g = this.g; g.persist(); if (MATS.every(m => !lacks(g.save, m.id))) this.g.ui.zone('Lo tienes todo', 'Alguien paga bien por eso en la Isla de la Tortuga'); }
  reset() { this.end(); this.drop(); this.v = null; this.told = 0; this.haul = 0; this.flotT = 25; this.desT = 40; this.g.sky.omen = 0; }
}
let mat: THREE.Material | null = null, geo: THREE.Mesh | null = null;
/** Un trozo de cofa con la vela negra enganchada y un farol verde. */
function raft() {
  const b = new PB(); b.piece('tabla', 0, { c: '#2a2421' }, () => { for (let i = 0; i < 6; i++) b.beam([-1.6 + i * 0.62, 0.15 + (i % 2) * 0.05, -2.2 + (i % 3) * 0.4], [-1.5 + i * 0.6, 0.2, 2.1 - (i % 2) * 0.5], 0.5, 0.12, [0, 1, 0]); b.beam([-2, 0.02, -1.1], [2, 0.02, -1], 0.24, 0.2); b.beam([-2, 0.02, 1.1], [2, 0.02, 1.2], 0.24, 0.2); b.tube([[0, 0, 0], [0.25, 3, 0.2], [0.6, 5.6, 0.4]], t => 0.2 - t * 0.07, 8); b.beam([-1.5, 4.5, 0.5], [2.4, 4.1, 0.2], 0.12, 0.12); });
  b.piece('jiron', 0, { c: '#1b1f20', l: C.lona.l }, () => { for (const o of [0, 0.03]) b.grid(8, 8, (x, y) => [-1.3 + x * 3.4, 4.4 - x * 0.35 - y * (2.4 + Math.sin(x * 9) * 0.5), 0.45 + Math.sin(y * 3 + x * 4) * 0.35 + o], (x, y) => [x * 2, y * 2], () => [0, 0, o ? 1 : -1]); });
  b.at(TR(0.62, 5, 0.75), () => b.piece('farol', 0, C.hierro, () => { b.lathe([0, 0.1, 0], [[0.26, 0], [0.3, 0.08], [0.22, 0.1]], 8); b.lathe([0, 0.75, 0], [[0.3, 0], [0.12, 0.25], [0, 0.32]], 8); b.use({ c: '#5fffb4', l: 7, e: 1 }); b.ball([0, 0.45, 0], [0.22, 0.32, 0.22], 9); })); geo = staticMesh(b, false); mat = geo.material as THREE.Material; return geo.geometry;
}
const raftMat = () => mat!;
