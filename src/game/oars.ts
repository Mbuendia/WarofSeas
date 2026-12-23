import * as THREE from 'three';
import { clamp, lerp } from '../render/shared';
import { waterH } from '../render/water';
import type { Env, Vessel } from './vessel';
import { P } from './fx';

const R = Math.random, rn = (k = 1) => (R() - 0.5) * 2 * k, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3(), q = new THREE.Vector3();
interface Oar { x: number; y: number; z: number; in: boolean; wet: number; air: number; ok: boolean }
interface Rig { oars: Oar[]; bow: number; ruedas: number[] }
const RIG = new WeakMap<Vessel, Rig>();
/** Cuánto detalle merece un barco según lo lejos que esté de la cámara. */
const detail = (v: Vessel, env: Env) => { const d = v.pos.distanceTo(env.eye); return d < 46 ? 1 : d < 85 ? 0.45 : d < 130 ? 0.12 : 0; };

/** Agua de los remos: corona al entrar la pala, montón y remolinos en la pasada, latigazo al salir y goteo en el aire. */
export function rowWater(v: Vessel, env: Env, dt: number) {
  const view = v.view, B = view.b, N = B.locks.length; if (!N || dt <= 0) return; const lod = detail(v, env), hero = v.kind === null; let rig = RIG.get(v); if (!rig) RIG.set(v, (rig = { oars: B.locks.map(() => ({ x: 0, y: 0, z: 0, in: false, wet: 0, air: 0, ok: false })), bow: 0, ruedas: [0, 0] }));
  view.fitOars(v.body, v.scale, dt); if (lod === 0) { rig.oars.forEach(r => (r.ok = false)); return; }
  const A = view.u.uRowA.value, out = B.oarLen - B.oarIn, bl = B.oarLen * 0.24 * v.scale, s = clamp(B.oarLen / 4.2, 0.7, 1.7) * v.scale, few = Math.min(1, Math.sqrt(5 / N)) * lod, fo = N > 4 ? 0.42 : 1, w = env.water, fx = env.fx, sn = Math.sin(v.body.yaw), cs = Math.cos(v.body.yaw); let heard = false;
  for (let i = 0; i < N; i++) {
    const l = B.locks[i], sd = Math.sign(l[0]), am = sd > 0 ? A.x : A.y, r = rig.oars[i]; v.world(view.oarPoint(i, out, a), a); v.world(view.oarPoint(i, out - B.oarLen * 0.13, b), b);
    const vx = r.ok ? (a.x - r.x) / dt : 0, vy = r.ok ? (a.y - r.y) / dt : 0, vz = r.ok ? (a.z - r.z) / dt : 0; r.x = a.x; r.y = a.y; r.z = a.z; if (!r.ok || am < 0.12) { r.ok = true; r.in = false; continue; }
    const h = waterH(b.x, b.z, 0), dep = h - a.y, was = r.in; r.in = dep > (was ? 0.0 : 0.05 * s); o.set(a.x - b.x, 0, a.z - b.z).normalize(); n.set(sn, 0, cs); // o: hacia fuera; n: hacia proa
    const back = clamp(Math.hypot(vx, vz) * 0.28, 0.3, 1.5), yaw = Math.atan2(o.x, o.z), F = 0.55 + 0.45 * am;
    if (r.in && !was) { // ataque: la pala rompe la superficie
      const p = q.set(b.x, h + 0.02, b.z), k = s * F; w.fine(b.x, b.z, bl * 0.24, -0.2 * k, fo, yaw, bl * 0.52); w.stamp(b.x, b.z, 0.35 * s, -0.012 * k, 0.05 * fo, yaw, bl * 0.6);
      for (let j = (40 + 30 * k) * few; j > R(); j--) { const e = R() < 0.5 ? 1 : -1, t = rn(0.55) * bl, g = R(); fx.drop(c.set(p.x + o.x * t, p.y, p.z + o.z * t), n.x * e * (0.5 + 1.7 * g) * k + o.x * (0.3 + rn(0.8)) + vx * 0.12, (1.1 + 2.5 * (1 - g) * R()) * Math.sqrt(k), n.z * e * (0.5 + 1.7 * g) * k + o.z * (0.3 + rn(0.8)) + vz * 0.12, (0.006 + 0.011 * R() ** 3) * s, h, R() < 0.5 ? 0.5 * s : 0); }
      for (let j = 7 * few; j > R(); j--) { const e = R() < 0.5 ? 1 : -1, t = rn(0.4) * bl; fx.sheet(c.set(p.x + o.x * t + n.x * e * 0.08, p.y + 0.02, p.z + o.z * t + n.z * e * 0.08), n.x * e * 0.8 * k + o.x * 0.4, (1.0 + R() * 0.9) * Math.sqrt(k), n.z * e * 0.8 * k + o.z * 0.4, 0.36 + R() * 0.2, 0.1 * s, (0.3 + R() * 0.24) * s, h); }
      if (R() < few) fx.add(P.bruma, p, vx * 0.1, 0.5, vz * 0.1, 0.55, 0.14 * s, 0.55 * s, 0.94, 0.97, 1, 0.24);
      if (hero && !heard) { heard = true; env.sound('remo', p, 0.32 + 0.2 * s, 1.35 - s * 0.24 + rn(0.06)); }
    }
    if (r.in) { // pasada: montón de agua por delante de la pala, hueco por detrás y borbotones en el canto
      const m = Math.hypot(vx, vz) || 1, dx = vx / m, dz = vz / m, k = back * F * s; w.fine(b.x + dx * bl * 0.2, b.z + dz * bl * 0.2, bl * 0.17, 0.02 * k, 0.02, yaw, bl * 0.46); w.fine(b.x - dx * bl * 0.2, b.z - dz * bl * 0.2, bl * 0.2, -0.026 * k, 0.08 * k * fo, yaw, bl * 0.46);
      if (R() < 0.4) w.fine(a.x - dx * 0.1 + rn(0.1), a.z - dz * 0.1 + rn(0.1), 0.07 * s, 0.012, 0.35);
      if (R() < 0.3 * few * k) fx.drop(c.set(a.x - o.x * R() * bl * 0.7, h + 0.02, a.z - o.z * R() * bl * 0.7), dx * 0.8 + rn(0.5), 0.6 + R() * 1.1, dz * 0.8 + rn(0.5), (0.006 + 0.006 * R()) * s, h, 0.35 * s);
      r.wet = 1; r.air = 0;
    } else if (was) { // salida: dos remolinos gemelos en el agua y el latigazo de la pala
      const k = back * F * s, g = (2.2 + 2.4 * back) * sd; w.swirl(b.x + o.x * bl * 0.36, b.z + o.z * bl * 0.36, -g, bl * 0.34); w.swirl(b.x - o.x * bl * 0.36, b.z - o.z * bl * 0.36, g, bl * 0.34); w.fine(b.x, b.z, bl * 0.3, 0.09 * k, 0.9 * fo, yaw, bl * 0.6); w.stamp(b.x, b.z, 0.4 * s, 0.008 * k, 0.06 * fo, yaw, bl * 0.6);
      for (let j = (40 + 26 * k) * few; j > R(); j--) { const t = R(); c.lerpVectors(a, b, t * 1.7); c.y = Math.max(c.y, h) + 0.02; const u = 0.25 + 0.6 * R(); fx.drop(c, vx * u + rn(0.5), 0.5 + R() * 1.7 * Math.sqrt(k) + Math.max(0, vy) * 0.42, vz * u + rn(0.5), (0.006 + 0.011 * R() ** 3) * s, h, R() < 0.6 ? 0.55 * s : 0); }
      for (let j = 7 * few; j > R(); j--) { c.lerpVectors(a, b, R() * 1.5); c.y = Math.max(c.y, h) + 0.03; fx.sheet(c, vx * 0.42, 0.75 + R() * 0.8 + Math.max(0, vy) * 0.4, vz * 0.42, 0.34 + R() * 0.2, 0.12 * s, (0.3 + R() * 0.22) * s, h); }
      r.wet = 1; r.air = 0;
    } else { // en el aire: escurre y deja un rastro de anillos
      r.air += dt; r.wet *= Math.exp(-1.9 * dt); const rate = 46 * r.wet * few * s * dt; for (let j = rate; j > R(); j--) { c.lerpVectors(a, b, R() ** 1.6 * 1.6); c.y -= 0.03 * s; fx.drop(c, vx * 0.85 + rn(0.12), Math.min(vy, 0.4) - 0.1, vz * 0.85 + rn(0.12), (0.006 + 0.005 * R()) * s, h, 0.42 * s); }
    }
  }
}

/** Ruedas de palas: cada paleta golpea, levanta una cortina y deja un surco batido. */
export function wheelWater(v: Vessel, env: Env, dt: number) {
  const lod = detail(v, env), dr = v.view.drive; if (lod === 0 || Math.abs(dr) < 0.5) return; let rig = RIG.get(v); if (!rig) RIG.set(v, (rig = { oars: [], bow: 0, ruedas: [0, 0] })); const k = clamp(Math.abs(dr) / 4), y = v.body.yaw, sn = Math.sin(y), cs = Math.cos(y), W = v.view.b.wheel, w = env.water, fx = env.fx; if (!W) return;
  [-1, 1].forEach((sd, i) => { rig!.ruedas[i] += Math.abs(dr) * dt * W.n / 6.283; const f = Math.sign(dr); v.world(a.set(sd * W.x, 0, W.z - f * W.r * 0.8), a); const h = waterH(a.x, a.z, 0); if (R() < 0.5) { const t = rn(0.9) * W.w; w.fine(a.x + cs * t, a.z - sn * t, 0.4, rn(0.02) * k, 0.16 * k, y, 0.7); }
    if (R() < 0.5) w.stamp(a.x - sn * f * (0.5 + R() * 2.5), a.z - cs * f * (0.5 + R() * 2.5), W.w * 0.8, rn(0.007) * k, 0.055 * k, y, 1.6);
    while (rig!.ruedas[i] > 1) { rig!.ruedas[i]--; for (let j = 7 * lod * k; j > R(); j--) { const t = rn(0.8) * W.w; fx.drop(b.set(a.x + cs * t, h + 0.1, a.z - sn * t), -sn * f * (2 + R() * 4.5) * k + rn(0.7), 1.6 + R() * 3.6 * k, -cs * f * (2 + R() * 4.5) * k + rn(0.7), 0.03 + 0.06 * R() * R(), h, 0.9); }
      for (let j = 2.4 * lod * k; j > R(); j--) { const t = rn(0.6) * W.w; fx.sheet(b.set(a.x + cs * t, h + 0.15, a.z - sn * t), -sn * f * (1.6 + R() * 2.4) * k, 1.8 + R() * 1.8 * k, -cs * f * (1.6 + R() * 2.4) * k, 0.5 + R() * 0.3, 0.5, 1.5 + R(), h); } if (R() < 0.5 * lod) fx.add(P.bruma, b, -sn * f * 2 * k, 1, -cs * f * 2 * k, 1.1, 0.7, 2.6, 0.94, 0.97, 1, 0.2); } });
}

/** Bigote de proa: el agua que abre la roda, en láminas y gotas a las dos bandas. */
export function bowWater(v: Vessel, env: Env, dt: number) {
  const sp = Math.abs(v.body.speed), lod = detail(v, env); if (lod === 0 || sp < 2.2) return; const d = v.d, L = v.L, k = clamp((sp - 2) / 11), y = v.body.yaw, sn = Math.sin(y), cs = Math.cos(y), f = Math.sign(v.body.speed), size = clamp(0.3 + v.B * 0.11, 0.4, 2.4), w = env.water, fx = env.fx;
  for (const sd of [-1, 1]) { const z = L * lerp(0.36, 0.45, R()) * f, hb = v.view.b.hull.half(v.view.b.hull.tz(z / v.scale)) * v.scale * 0.72; a.set((sd * (hb + 0.08)) / v.scale, 0, z / v.scale); v.world(a, a); const h = waterH(a.x, a.z, 0), ox = sd * cs, oz = -sd * sn; w.fine(a.x, a.z, 0.12 + size * 0.1, 0.012 * k, 0.09 * k, y, 0.3 + size * 0.3);
    { const z2 = L * rn(0.42), hx = v.view.b.hull.half(v.view.b.hull.tz(z2 / v.scale)); v.world(b.set(sd * (hx * 0.96 + 0.1), 0, z2 / v.scale), b); w.fine(b.x, b.z, 0.1 + 0.14 * R(), rn(0.01) * k, 0.14 * k, y, 0.3 + R() * 0.5); }
    if (R() < k * 26 * dt * lod) fx.sheet(b.set(a.x + ox * 0.1, h + 0.05, a.z + oz * 0.1), ox * (0.8 + 1.8 * k) * size ** 0.5 + v.body.vel.x * 0.55, (0.8 + 1.5 * k) * size ** 0.5, oz * (0.8 + 1.8 * k) * size ** 0.5 + v.body.vel.z * 0.55, 0.4 + 0.2 * R(), 0.22 * size, (0.7 + 0.5 * R()) * size, h);
    for (let j = k * 70 * dt * lod * Math.min(2, size); j > R(); j--) fx.drop(b.set(a.x + ox * 0.1, h + 0.06, a.z + oz * 0.1), ox * (0.5 + R() * 2.6 * k) * size ** 0.5 + v.body.vel.x * 0.6, (0.5 + R() * 2.6 * k) * size ** 0.5, oz * (0.5 + R() * 2.6 * k) * size ** 0.5 + v.body.vel.z * 0.6, (0.014 + 0.03 * R() * R()) * (0.6 + size * 0.5), h, 0.5); } void d;
}
