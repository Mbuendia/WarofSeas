import * as THREE from 'three';
import { CELL, MOLDES, Mundo, coastOf, planH, sitesOf, type Cell, type Clima, type Plan, type Punto } from '../core/islas';
import { fbm, hsh, ridge } from '../core/ruido';
import { clamp, smooth } from '../render/shared';
import { C, PB, TR } from '../ships/pieces';
import { heightMesh, house, plant, rockPile, scatter, staticMesh, terrainMaterial, tower, type Suelo } from './terrain';

export { CELL, type Cell } from '../core/islas';

/** Suelo, bosque y árboles de cada clima (0 pino, 1 ciprés, 2 palmera, 3 mata). `arb` es cuántos por hectárea de isla. */
const CLIMA: Record<Clima, Suelo & { arb: number; k: number[] }> = {
  templado: { roca: [0.84, 0.82, 0.8], hierba: [1, 1, 1], arena: [1, 1, 1], nieve: 1e5, arb: 72, k: [0, 0, 0, 1, 3, 3] },
  tropical: { roca: [0.92, 0.88, 0.86], hierba: [0.85, 1.3, 0.8], arena: [1.3, 1.34, 1.5], nieve: 1e5, arb: 80, k: [2, 2, 2, 3, 3] },
  arido: { roca: [1.3, 0.93, 0.66], hierba: [2.0, 1.35, 1.25], arena: [1.2, 1.05, 0.9], nieve: 1e5, arb: 26, k: [3, 3, 3, 1, 2] },
  volcanico: { roca: [0.3, 0.285, 0.31], hierba: [0.62, 0.5, 0.8], arena: [0.26, 0.25, 0.29], nieve: 1e5, arb: 14, k: [3, 3, 0] },
  nevado: { roca: [0.62, 0.68, 0.8], hierba: [0.9, 0.85, 1.1], arena: [0.9, 1, 1.2], nieve: 7, arb: 48, k: [0, 0, 1] },
};
/** Isla puesta en la escena. `cerca`: ya tiene el suelo fino y las construcciones. */
export interface Isle extends Cell { group: THREE.Group; land: THREE.Mesh | null; cerca: boolean }
/** Desde qué distancia se afina el suelo, celdas a la vista en cada dirección y milisegundos por fotograma para levantar islas. */
const FINO = 1500, VISTA = 4, MS = 2.5;

type Molde = { g: THREE.Group; f: (x: number, z: number) => number };
export class Archipelago {
  root = new THREE.Group(); isles = new Map<string, Isle | null>(); private mundo = new Mundo(1); private tpl: (Molde | undefined)[] = []; private tm: Partial<Record<Clima | 'molde', THREE.Material>> = {}; private kit: THREE.Mesh[] | null = null;
  private job: { key: string; it: Generator<void> } | null = null; private coasts = new Map<string, Punto[][]>(); private mid = '';
  /** Pasa al mar de otra partida y quita de la escena el anterior. */
  sail(seed: number, kept: string[]) { this.job = null; for (const v of this.isles.values()) if (v) this.drop(v); this.isles.clear(); this.coasts.clear(); this.mid = ''; this.mundo = new Mundo(seed, kept); }
  /** Isla que toca en la celda (a, b), o nada. */
  cell(a: number, b: number): Cell | null { return this.mundo.cell(a, b); }
  /** Altura del terreno de una isla en un punto del mundo. */
  height(c: Cell, x: number, z: number) { if (c.plan) return planH(c.plan, x - c.x, z - c.z); const m = c.molde!, dx = (x - c.x) / m.s, dz = (z - c.z) / m.s, q = Math.cos(m.yaw), w = Math.sin(m.yaw); return this.molde(m.k).f(q * dx - w * dz, w * dx + q * dz) * m.sy; }
  /** Costa para el mapa, en coordenadas del mundo: una línea cerrada por trozo de tierra. Con `cached` no calcula nada y devuelve null si aún no la sabe. */
  coast(c: Cell, cached = false): Punto[][] | null {
    const k = c.a + ',' + c.b, o = this.coasts.get(k); if (o || cached) return o ?? null; let L: Punto[][];
    if (c.plan) L = coastOf(c.plan).map(P => P.map(([x, z]) => [c.x + x, c.z + z] as Punto));
    else L = [Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, s = Math.sin(a), q = Math.cos(a); let r = c.r * 1.25; while (r > 6 && this.height(c, c.x + s * r, c.z + q * r) < 0.6) r -= 3; return [c.x + s * r, c.z + q * r] as Punto; })];
    this.coasts.set(k, L); return L;
  }

  // ---------- los ocho moldes de siempre ----------
  private molde(k: number): Molde {
    const old = this.tpl[k]; if (old) return old; const [R, H] = MOLDES[k], sd = k * 31.7 + 3, rocky = k % 3 === 2, g = new THREE.Group();
    const f = (x: number, z: number) => { const a = Math.atan2(z, x), rr = Math.hypot(x, z) / (R * (0.72 + 0.5 * fbm(Math.cos(a) * 1.4 + sd, Math.sin(a) * 1.4 + sd, 3))); const m = 1 - smooth(0.25, 1, rr), base = (ridge(x / R * 1.5 + sd, z / R * 1.5) - 0.25) * 1.5; let y = m * (0.22 + base * (rocky ? 1.05 : 0.8)) * H; if (rocky) y = Math.max(y, 0) ** 0.94 * (1 + 0.15 * Math.sin(y * 0.6)); const shore = smooth(1.12, 0.86, rr) * (rocky ? 7 : 3.4); return y + shore - 14 * smooth(0.92, 1.28, rr) + (fbm(x * 0.09, z * 0.09 + sd, 3) - 0.45) * 2.4 * m - 0.6; };
    const m = new THREE.Mesh(heightMesh(R * 2.7, 104, f), (this.tm.molde ??= terrainMaterial(true))); m.receiveShadow = true; m.castShadow = false; g.add(m); plant(g, scatter(f, R, rocky ? 90 : 260, k + 5, k % 2 ? [0, 0, 1, 3] : [2, 2, 3, 0]), true);
    const b = new PB(); let any = false; let bx = 0, bz = 0, by = -99; for (let i = 0; i < 400; i++) { const x = (hsh(i, k) - 0.5) * R * 1.3, z = (hsh(i, k + 50) - 0.5) * R * 1.3, y = f(x, z); if (y > by) { by = y; bx = x; bz = z; } }
    if (k === 1 || k === 5) { tower(b, bx, by - 0.6, bz, 3.2, 13, true); any = true; } if (k === 3) { tower(b, bx, by - 1, bz, 4, 10, false); any = true; }
    if (k === 0 || k === 4 || k === 6) { let n = 0; for (let i = 0; i < 300 && n < 9; i++) { const x = (hsh(i, k + 90) - 0.5) * R * 1.5, z = (hsh(i, k + 140) - 0.5) * R * 1.5, y = f(x, z); if (y < 3.2 || y > 11) continue; if (Math.hypot(f(x + 4, z) - y, f(x, z + 4) - y) > 1.7) continue; house(b, x, y, z, hsh(i, 2) * 6.28, 6, 7, 3.6 + (n % 2) * 1.6); n++; any = true; } }
    if (any) g.add(staticMesh(b, true)); return (this.tpl[k] = { g, f });
  }

  // ---------- las generadas ----------
  /** Construcciones y rocas que comparten todas las islas: cuatro casas, faro, torre, ruina y tres montones de rocas. */
  private pieces(): THREE.Mesh[] {
    if (this.kit) return this.kit; const mk = (f: (b: PB) => void) => { const b = new PB(); f(b); return staticMesh(b, true); };
    const ruina = (b: PB) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, h = 1.6 + b.r() * 3.4; b.at(TR(Math.sin(a) * 6.5, 0, Math.cos(a) * 6.5, a + (b.r() - 0.5) * 0.3), () => b.piece('roca', 0, C.piedra, () => { b.beam([0, -3, 0], [(b.r() - 0.5) * 0.7, h, (b.r() - 0.5) * 0.6], 1.3, 0.8, [0, 0, 1]); if (i % 3 === 0) b.box([1.6, 0.1, 1.4], [2.4, 0.8, 1]); })); } b.piece('roca', 0, C.piedra, () => { for (const s of [-1, 1]) b.beam([s * 1.5, -3, 0], [s * 1.5, 5.2, 0], 1.1, 1, [0, 0, 1]); b.box([0, 5.6, 0], [4.8, 0.9, 1.2]); }); };
    const K = [mk(b => house(b, 0, 0, 0, 0, 6, 7, 3.6)), mk(b => house(b, 0, 0, 0, 0, 6, 7.5, 5.2, { roof: C.paja })), mk(b => house(b, 0, 0, 0, 0, 7, 9, 5)), mk(b => house(b, 0, 0, 0, 0, 5.4, 6.4, 3.4, { stone: true, roof: C.paja })), mk(b => tower(b, 0, 0, 0, 3.2, 13, true)), mk(b => tower(b, 0, 0, 0, 4, 10, false)), mk(ruina), ...[5, 7, 9].map((n, i) => mk(b => { b.r = () => hsh(b.verts, i + 3); rockPile(b, 0, 0, 0, n, 3.2 + i * 1.3); }))];
    for (const m of K) { m.material = K[0].material; m.customDepthMaterial = K[0].customDepthMaterial; } return (this.kit = K);
  }
  /** Suelo de `n` cuadros por lado, a trozos para no parar el juego. */
  private *ground(p: Plan, n: number): Generator<void, THREE.BufferGeometry> { const w = p.R * 2.3, st = w / n, Y = new Float32Array((n + 1) ** 2); for (let j = 0, k = 0; j <= n; j++) { for (let i = 0; i <= n; i++) Y[k++] = planH(p, i * st - w / 2, j * st - w / 2); yield; } let k = 0; const g = heightMesh(w, n, () => Y[k++]); yield; return g; }
  private *far(key: string, c: Cell): Generator<void> {
    const group = new THREE.Group(); group.position.set(c.x, 0, c.z); let land: THREE.Mesh | null = null;
    if (c.plan) {
      const p = c.plan, S = CLIMA[p.clima], geo = yield* this.ground(p, 40); land = new THREE.Mesh(geo, (this.tm[p.clima] ??= terrainMaterial(true, S))); land.receiveShadow = true; group.add(land);
      const T = sitesOf(p); yield; const n = Math.round(Math.min(300, (S.arb * p.R * p.R) / 1e4 * (p.forma === 'farallones' ? 0.6 : 1.4))), clear = [...T.casas.map(o => [o.x, o.z]), ...(T.torre ? [T.torre] : [])]; plant(group, scatter((x, z) => planH(p, x, z), p.R, n, p.sd, S.k, (x, z, y) => (p.forma !== 'volcan' || y < p.H * 0.42) && clear.every(q => Math.hypot(q[0] - x, q[1] - z) > 7)), true); yield;
    } else { const m = c.molde!, g = this.molde(m.k).g.clone(); for (const o of g.children) group.add(o.clone()); group.rotation.y = m.yaw; group.scale.set(m.s, m.sy, m.s); }
    group.updateMatrixWorld(true); this.root.add(group); this.isles.set(key, { ...c, group, land, cerca: !c.plan });
  }
  /** Al acercarse: suelo fino, casas, torre y rocas. */
  private *near_(v: Isle): Generator<void> {
    const p = v.plan!, T = sitesOf(p), K = this.pieces(), geo = yield* this.ground(p, Math.round(clamp((p.R * 2.3) / 3.4, 64, 128))), H = (x: number, z: number) => planH(p, x, z); v.land!.geometry.dispose(); v.land!.geometry = geo;
    const put = (i: number, x: number, y: number, z: number, yaw: number, s = 1) => { const m = K[i].clone(); m.customDepthMaterial = K[i].customDepthMaterial; m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(s); v.group.add(m); };
    T.casas.forEach((o, i) => put((i + p.sd) % 4, o.x, H(o.x, o.z), o.z, o.yaw)); if (T.torre) { const [x, z] = T.torre; put(p.torre === 'faro' ? 4 : p.torre === 'torre' ? 5 : 6, x, H(x, z) - 0.6, z, hsh(p.sd, 4) * 6.283); } T.rocas.forEach(([x, z], i) => put(7 + (i + p.sd) % 3, x, -1.4, z, hsh(p.sd, i) * 6.283, 0.8 + hsh(p.sd, i + 9) * 0.7));
    v.group.updateMatrixWorld(true); v.cerca = true;
  }
  private drop(v: Isle) { v.group.removeFromParent(); v.land?.geometry.dispose(); for (const o of v.group.children) if (o instanceof THREE.InstancedMesh) o.dispose(); }

  /** Lo siguiente que hay que levantar, empezando por lo más cercano. */
  private next(x: number, z: number): typeof this.job {
    const cx = Math.round(x / CELL), cz = Math.round(z / CELL); let best: Cell | null = null, d = 1e9, up: Isle | null = null;
    for (let i = -VISTA; i <= VISTA; i++) for (let j = -VISTA; j <= VISTA; j++) { const a = cx + i, b = cz + j, key = a + ',' + b, v = this.isles.get(key); if (v === null || v?.cerca) continue; const c = v ?? this.cell(a, b); if (!c) { this.isles.set(key, null); continue; } const e = Math.hypot(c.x - x, c.z - z) + (v ? 600 : 0); if (v && e > FINO + 600) continue; if (e < d) { d = e; best = c; up = v ?? null; } }
    return best && { key: best.a + ',' + best.b, it: up ? this.near_(up) : this.far(best.a + ',' + best.b, best) };
  }
  private work(x: number, z: number, ms: number) { const t = performance.now(); do { this.job ??= this.next(x, z); if (!this.job) return; if (this.job.it.next().done) this.job = null; } while (performance.now() - t < ms); }
  /** Trae las islas de alrededor. El mundo no se acaba. */
  update(x: number, z: number, ms = MS) {
    const cx = Math.round(x / CELL), cz = Math.round(z / CELL), mid = cx + ',' + cz; if (mid !== this.mid) for (const [k, v] of this.isles) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - cx) <= VISTA && Math.abs(b - cz) <= VISTA) continue; if (this.job?.key === k) this.job = null; if (v) this.drop(v); this.isles.delete(k); }
    this.mid = mid; this.work(x, z, ms);
    // Lejos, entre la bruma, basta con parte del bosque.
    for (const v of this.isles.values()) if (v) { const f = clamp(1.25 - Math.hypot(v.x - x, v.z - z) / 1300, 0.22, 1); for (const o of v.group.children) if (o instanceof THREE.InstancedMesh) o.count = Math.ceil(o.instanceMatrix.count * f); }
  }
  /** Levanta de una vez todo lo que se ve desde un punto: al cargar o con la pantalla en negro. */
  fill(x: number, z: number) { this.update(x, z, 1e9); }
  near(x: number, z: number, out: Isle[]) { out.length = 0; for (const v of this.isles.values()) if (v && Math.hypot(v.x - x, v.z - z) < v.r + 90) out.push(v); return out; }
}
