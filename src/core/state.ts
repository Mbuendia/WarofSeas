// Estado guardable y fórmulas de economía. Sin dibujado.
import { FACTIONS, LAST, MARKETS, MATS, OWN, NO_MODS, PIECES, PLAYABLE, PORT_COST, QUEEN_SEA, SHIPS, ULTS, ULT_SHIP, UPGRADES, WEAPONS, ZONES, autoRate, caste, isPort, type FactionId, type Market, type MatId, type Mods, type Piece, type PieceKind, type PortKind, type ShipClass, type Upgrade, type UpgradeId } from './config';

import { anchors, newSeed, seedOf } from './islas';
import { EMERALD, freshOmen, parseOmen, type Omen } from './esmeralda';

/** Puerto fundado: oficio, sitio y rumbo del muelle. */
export interface PortSave { k: PortKind; x: number; z: number; yaw: number }
export interface Save {
  v: 2; faction: FactionId | null; gold: number; ship: number; weapon: number;
  up: Record<UpgradeId, number>; bestZone: number; legend: number; won: boolean; seenIntro: boolean;
  /** La Reina Negra ya está hundida, aunque todavía no se haya tomado la isla. */
  queen: boolean;
  /** Puertos fundados, en cuál estás (-1 = casa) y mapa descubierto. */
  ports: PortSave[]; port: number; seen: string;
  /** Semilla de la que salen las islas de esta partida, y celdas que conservan la isla de antes de que cada partida tuviera las suyas. */
  world: number; kept: string[];
  /** Barcos de línea comprados (`ship` es el mayor de ellos), hasta cuál se ha descubierto en el astillero y barco que quieres conseguir (-1 = ninguno). */
  line: number[]; known: number; goal: number;
  /** Casco que llevas puesto (-1 = tu mejor barco de línea), los de receta que has armado y las recetas que sabes. */
  hull: number; fleet: number[]; recipes: number[];
  /** Materiales de los señores del mar, cuántas veces has hundido a cada uno y lo que ha pasado en la isla de los maestros. */
  mats: Record<MatId, number>; lords: Record<MatId, number>; notes: string[];
  /** Lo que se sabe de la Esmeralda Negra: cuándo vuelve, dónde ha salido y dónde quedan astillas suyas. */ omen: Omen;
  /** Mejor ritmo de oro por segundo de un viaje: las rutas comerciales pagan una parte. */
  rate: number;
  /** Armas colocadas a mano en cada barco, por su índice en SHIPS. Si falta uno, lleva la colocación de siempre. */
  rig: Record<number, Piece[]>;
  /** Parejas de piezas compradas de más para cada casco, por su índice en SHIPS. */
  extra: Record<number, number>;
  stats: { earned: number; sunk: number; trips: number; deaths: number; time: number };
  settings: { quality: number; volume: number; music: number; /** Canciones cantadas; si no, solo las melodías. */ voces: boolean; sens: number; invertY: boolean; /** Panel de daño por segundo desplegado. */ dps: boolean; /** Las piezas disparan solas, si se ha comprado la mejora. */ auto: boolean };
}
const none = () => Object.fromEntries(MATS.map(m => [m.id, 0])) as Record<MatId, number>;
export function newSave(): Save {
  const up = Object.fromEntries(UPGRADES.map(u => [u.id, 0])) as Record<UpgradeId, number>;
  return {
    v: 2, faction: null, gold: 0, ship: 0, weapon: 0, up, bestZone: 0, legend: 0, won: false, seenIntro: false, queen: false, ports: [], port: -1, seen: '', world: newSeed(), kept: [], rate: 0, line: [0], known: 1, goal: -1, hull: -1, fleet: [], recipes: [], mats: none(), lords: none(), notes: [], omen: freshOmen(), rig: {}, extra: {},
    stats: { earned: 0, sunk: 0, trips: 0, deaths: 0, time: 0 },
    settings: { quality: 2, volume: 0.7, music: 0.7, voces: true, sens: 1, invertY: false, dps: true, auto: true },
  };
}

export interface Stats {
  hp: number; speed: number; accel: number; turn: number; boost: number;
  dmg: number; reload: number; range: number; shotSpeed: number; spread: number; guns: number; crit: number;
  ram: number; regen: number; gold: number; loot: number; pickup: number; vision: number; burn: number;
  armor: number; onKill: number; critX: number; bonus: number; bounty: number; passive: number; ult: number; charge: number; ghost: number;
  /** Parte de la cadencia a la que disparan solas; 0 = solo a mano. */ auto: number;
}

export function modsOf(s: Save): Mods {
  return { ...NO_MODS, ...(s.faction ? FACTIONS[s.faction].mods : {}) };
}

/** Casco que llevas puesto: tu mejor barco de línea, otro anterior o uno de receta. */
export const hullOf = (s: Save) => (s.hull >= 0 ? s.hull : s.ship);
/** ¿Tienes ese barco? */
export const owns = (s: Save, i: number) => (i > LAST ? s.fleet.includes(i) : i === s.ship || s.line.includes(i));
/** ¿Se enseña en el astillero? Los de línea, al llegar al anterior o al reunir su precio; los de receta, al aprenderla. Los demás llevan una bandera. */
export const revealed = (s: Save, i: number) => (i > LAST ? s.recipes.includes(i) : i <= Math.max(s.ship + 1, s.known) || owns(s, i) || s.gold >= shipCost(s, i));
/** Apunta los barcos descubiertos, para que no se vuelvan a tapar al gastar el oro. */
export function notice(s: Save) { for (let i = LAST; i > s.known; i--) if (revealed(s, i)) { s.known = i; return; } }
/** Arma que monta el casco puesto: un barco de línea anterior lleva la mejor que aguanta. */
export function weaponOf(s: Save): number { const c = hullOf(s); let w = s.weapon; if (c <= LAST) while (WEAPONS[w].minShip > c) w--; return w; }
/** Números del casco puesto. Un barco de línea lleva los suyos. Uno de receta multiplica los de tu barco de línea y reparte su pegada entre las piezas que lleva. */
export function shipNow(s: Save): ShipClass {
  const c = SHIPS[hullOf(s)], x = c.special, b = SHIPS[s.ship]; if (!x) return c;
  return { ...c, hp: b.hp * x.hp, speed: b.speed * x.speed, turn: b.turn * x.turn, accel: b.accel * 1.1, ram: b.ram * x.ram, pow: (b.pow * x.dmg * lineGuns(s)) / baseGuns(s) };
}
export function stats(s: Save): Stats {
  const m = modsOf(s), c = shipNow(s), x = c.special, w = WEAPONS[weaponOf(s)], u = s.up;
  return {
    hp: c.hp * 1.13 ** u.casco * m.hp,
    speed: Math.max(x?.top ?? 0, c.speed * (1 + 0.045 * u.velas + 0.02 * u.carena) * m.speed),
    accel: c.accel * (1 + 0.04 * u.virada),
    turn: c.turn * (1 + 0.07 * u.timon + 0.04 * u.virada) * m.turn,
    boost: 1 + 0.12 * u.remos,
    dmg: w.dmg * c.pow * 1.15 ** u.potencia * (1 + 0.03 * u.polvora) * m.dmg,
    reload: w.reload * 0.955 ** u.cadencia * m.reload,
    range: w.range * (1 + 0.05 * u.alcance) * m.range,
    shotSpeed: w.speed * Math.sqrt((1 + 0.05 * u.alcance) * m.range),
    spread: w.spread * 0.93 ** u.punteria,
    guns: weaponOf(s) === 0 ? 0 : gunsOf(s),
    crit: 0.02 * u.punteria,
    ram: c.ram * 1.17 ** u.espolon * m.ram,
    regen: (0.0018 * u.carpintero + (x?.regen ?? 0)) * m.regen,
    gold: (1 + 0.1 * u.botin) * m.gold * 2 ** s.legend * (x?.gold ?? 1),
    loot: m.loot * (x?.loot ?? 1),
    pickup: 7 + 4 * u.garfios,
    vision: (220 + 70 * u.catalejo) * (1 + 0.12 * u.senales),
    burn: m.burn + 0.02 * u.brea + (x?.burn ?? 0),
    armor: 0.97 ** u.cuadernas * (x?.armor ?? 1),
    onKill: 0.015 * u.bombas,
    critX: 3 + 0.15 * u.mechas,
    bonus: 0.15 + 0.02 * u.fletes,
    bounty: 0.35 * (1 + 0.05 * u.seguros),
    passive: 0.015 * u.rutas * s.rate,
    ult: 1 + 0.08 * u.maestria,
    charge: 1 + 0.03 * u.maestria + 0.07 * u.coraje,
    ghost: x?.ghost ?? 0,
    auto: autoRate(u.artilleros),
  };
}
/** Daño por segundo teórico con todas las piezas de una banda. */
export const dpsOf = (t: Stats) => (t.guns * t.dmg * (1 + (t.critX - 1) * t.crit)) / t.reload;
/** Lo que hace un tipo de pieza con las mejoras puestas. */
export interface Gun { dmg: number; reload: number; range: number; speed: number; spread: number }
export function gunStats(t: Stats, k: PieceKind): Gun {
  const range = t.range * k.range;
  return { dmg: t.dmg * k.dmg, reload: t.reload * k.reload, range, speed: k.lob ? Math.sqrt(9.81 * range * 1.6) : t.shotSpeed * Math.sqrt(k.range), spread: t.spread * k.spread };
}
/** Daño de cada misil o torpedo; 0 si el casco no lleva lanzadores. */
export function ownDmg(s: Save, t: Stats): number { const x = SHIPS[hullOf(s)].special; if (!x?.own || !weaponOf(s)) return 0; const o = OWN[x.own]; return ((((dpsOf(t) * baseGuns(s)) / gunsOf(s)) / x.dmg) * o.power) / o.n; }
/** Daño por segundo con los lanzadores incluidos. */
export function powerOf(s: Save, t: Stats): number { const x = SHIPS[hullOf(s)].special; return (x?.curse ? 0 : dpsOf(t)) + (x?.own ? (ownDmg(s, t) * OWN[x.own].n) / OWN[x.own].reload : 0); }
export const ultOf = (s: Save) => (s.faction && s.ship >= ULT_SHIP ? ULTS[s.faction] ?? null : null);
export const hasPerk = (s: Save, i: number) => { const u = ultOf(s); return !!u && s.up.maestria >= u.perks[i].lv; };
export const portCost = (s: Save) => nice(PORT_COST[Math.min(s.ports.length, PORT_COST.length - 1)] * modsOf(s).cost);
/** Funda un puerto; si ese oficio ya existía, lo traslada. */
export function buyPort(s: Save, p: PortSave): boolean { const c = portCost(s); if (s.gold < c) return false; s.gold -= c; const i = s.ports.findIndex(q => q.k === p.k); if (i >= 0) s.ports[i] = p; else s.ports.push(p); return true; }
const gunsIn = (s: Save, i: number) => Math.min(SHIPS[i].gunsMax, SHIPS[i].guns0 + s.up.piezas);
/** Piezas por banda del casco puesto sin contar las compradas de más. */
const baseGuns = (s: Save) => gunsIn(s, hullOf(s));
export const extraOf = (s: Save) => s.extra[hullOf(s)] ?? 0;
export const gunsOf = (s: Save) => baseGuns(s) + extraOf(s);
/** Piezas por banda que llevaría el barco de línea. */
const lineGuns = (s: Save) => gunsIn(s, s.ship);

/** Último mar al que se puede ir: los de más allá de la calavera se abren al hundir a la Reina Negra. */
export const farthest = (s: Save) => (s.queen || s.won ? ZONES.length - 1 : QUEEN_SEA);
/** Tope absoluto de una mejora, con todos los mares abiertos. */
export const topLevel = (u: Upgrade) => u.max + (u.deep ?? 0) * (ZONES.length - 1 - QUEEN_SEA);
/** Tope de nivel actual: crece con el barco, para que cada casco nuevo abra mejoras. */
export function levelCap(s: Save, u: Upgrade): number {
  if (u.id === 'piezas') return Math.max(s.up.piezas, SHIPS[s.ship].gunsMax - SHIPS[s.ship].guns0);
  if (u.id === 'cartas') return Math.min(farthest(s), s.bestZone + 1);
  const n = u.perTier ? Math.min(u.max, u.perTier * (s.ship + 1)) : u.max;
  return s.ship === LAST ? n + (u.deep ?? 0) * Math.max(0, s.bestZone - QUEEN_SEA) : n;
}
export function upgradeCost(s: Save, u: Upgrade): number {
  return nice(u.base * u.growth ** s.up[u.id] * modsOf(s).cost);
}
export const shipCost = (s: Save, i: number) => nice(SHIPS[i].cost * modsOf(s).cost);
export const weaponCost = (s: Save, i: number) => nice(WEAPONS[i].cost * modsOf(s).cost);

function nice(x: number): number {
  if (x < 100) return Math.round(x);
  const p = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Math.round(x / p) * p;
}

/** Una pieza más por banda, solo para el casco puesto: vale según el siguiente barco de línea y lo que suma a la andanada. */
export function extraCost(s: Save): number { const h = hullOf(s), i = caste(h), next = i < LAST ? SHIPS[i + 1].cost : SHIPS[LAST].cost * 4; return nice(((next * 1.5) / SHIPS[h].gunsMax) * 1.35 ** extraOf(s) * modsOf(s).cost); }
export function extraBlock(s: Save): Block { return extraOf(s) >= SHIPS[hullOf(s)].extra ? 'max' : weaponOf(s) === 0 ? 'sinarma' : s.gold >= extraCost(s) ? null : 'oro'; }
export function buyExtra(s: Save): boolean { if (extraBlock(s)) return false; s.gold -= extraCost(s); s.extra[hullOf(s)] = extraOf(s) + 1; return true; }

export type Block = 'oro' | 'tope' | 'barco' | 'zona' | 'reina' | 'max' | 'sinarma' | 'puerto' | null;
export function upgradeBlock(s: Save, u: Upgrade): Block {
  const lv = s.up[u.id];
  if (lv >= topLevel(u)) return 'max';
  if (isPort(u.station) && !s.ports.some(p => p.k === u.station)) return 'puerto';
  if (u.id === 'maestria' && s.ship < ULT_SHIP) return 'barco';
  if (u.station === 'arsenal' && s.weapon === 0) return 'sinarma';
  if (lv >= levelCap(s, u)) return u.id !== 'cartas' && (!u.deep || s.ship < LAST) ? 'tope' : s.bestZone >= farthest(s) ? 'reina' : 'zona';
  return s.gold >= upgradeCost(s, u) ? null : 'oro';
}
export function buyUpgrade(s: Save, id: UpgradeId): boolean {
  const u = UPGRADES.find(x => x.id === id)!;
  if (upgradeBlock(s, u)) return false;
  s.gold -= upgradeCost(s, u); s.up[id]++;
  return true;
}
export function shipBlock(s: Save, i = s.ship + 1): Block {
  if (i > LAST || owns(s, i)) return 'max';
  return s.gold >= shipCost(s, i) ? null : 'oro';
}
/** Compra un barco de línea, el siguiente o cualquier otro, y se queda puesto. */
export function buyShip(s: Save, i = s.ship + 1): boolean {
  if (shipBlock(s, i)) return false;
  s.gold -= shipCost(s, i); s.line = [...new Set([...s.line, s.ship, i])].sort((a, b) => a - b); if (i > s.ship) { s.ship = i; s.hull = -1; } else s.hull = i; s.known = Math.max(s.known, i); if (s.goal === i) s.goal = -1;
  return true;
}
/** Qué falta para armar un barco de receta. */
export type RecipeBlock = 'tengo' | 'receta' | 'barco' | 'material' | 'oro' | 'regalo' | null;
export function recipeBlock(s: Save, i: number): RecipeBlock {
  const x = SHIPS[i]?.special; if (!x || !s.recipes.includes(i)) return 'receta';
  if (s.fleet.includes(i)) return 'tengo';
  if (!x.gift && s.ship < x.need) return 'barco';
  if (MATS.some(m => s.mats[m.id] < (x.mats[m.id] ?? 0))) return 'material';
  if (x.gift) return 'regalo';
  return s.gold >= shipCost(s, i) ? null : 'oro';
}
/** Arma un barco de receta y se queda puesto. */
export function buyRecipe(s: Save, i: number): boolean {
  if (recipeBlock(s, i)) return false; const x = SHIPS[i].special!;
  s.gold -= shipCost(s, i); for (const m of MATS) s.mats[m.id] -= x.mats[m.id] ?? 0; s.fleet.push(i); s.hull = i; if (s.goal === i) s.goal = -1;
  return true;
}
/** Cambia de casco entre los que ya tienes. */
export function pickHull(s: Save, i: number): boolean { if (i === hullOf(s) || !owns(s, i)) return false; s.hull = i === s.ship ? -1 : i; return true; }
export const matCost = (s: Save, m: Market) => nice(m.cost * modsOf(s).cost);
/** Compra una unidad en una isla de comercio. */
export function buyMat(s: Save, id: MatId): boolean { const m = MARKETS.find(q => q.id === id); if (!m || s.gold < matCost(s, m) || s.mats[id] >= 999) return false; s.gold -= matCost(s, m); s.mats[id]++; return true; }
export function weaponBlock(s: Save): Block {
  if (s.weapon >= WEAPONS.length - 1) return 'max';
  if (WEAPONS[s.weapon + 1].minShip > s.ship) return 'barco';
  return s.gold >= weaponCost(s, s.weapon + 1) ? null : 'oro';
}
export function buyWeapon(s: Save): boolean {
  if (weaponBlock(s)) return false;
  s.gold -= weaponCost(s, s.weapon + 1); s.weapon++;
  return true;
}
/** Partidas de la primera versión: el Knarr y dos armas nuevas entraron en medio de la lista. */
export function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  if (raw.v !== 1) return raw; const ship = Number(raw.ship ?? 0), weapon = Number(raw.weapon ?? 0);
  return { ...raw, v: 2, ship: ship >= 3 ? ship + 1 : ship, weapon: [0, 1, 2, 3, 5, 7, 8, 9][weapon] ?? 0, won: false };
}
/** Tras ganar: vuelta a la barca, con oro doblado para siempre por cada leyenda. */
export function prestige(s: Save): Save {
  const n = newSave();
  // Las recetas aprendidas no se olvidan, y lo que no se gastó sigue en el arcón.
  n.known = s.known; n.goal = s.goal > LAST ? s.goal : -1; n.recipes = s.recipes; n.mats = s.mats; n.lords = s.lords; n.notes = s.notes; n.omen = s.omen; n.fleet = s.fleet.filter(i => i === EMERALD); // un barco indestructible no se queda atrás
 
  n.world = s.world; n.kept = s.kept; // la carta sigue valiendo
  n.legend = s.legend + 1; n.settings = s.settings; n.stats = s.stats; n.seenIntro = true;
  return n;
}

const SUF = ['', ' mil', ' M', ' mil M', ' B', ' mil B', ' T'];
export function fmt(n: number): string {
  if (n < 0) return '-' + fmt(-n);
  if (n < 10000) return n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : Math.floor(n).toLocaleString('es-ES');
  let i = 0;
  while (n >= 999.5 && i < SUF.length - 1) { n /= 1000; i++; } // 999,9 mil redondea a 1,0 M, no a «1000 mil»
  return (n < 99.95 ? n.toFixed(1) : n.toFixed(0)).replace('.', ',') + SUF[i];
}

/** Solo comprueba la forma: si una pieza ya no cabe, la quita quien conoce el casco. */
function parseRig(x: unknown): Record<number, Piece[]> {
  const out: Record<number, Piece[]> = {}; if (!x || typeof x !== 'object') return out;
  for (let i = 0; i < SHIPS.length; i++) { const L = (x as Record<number, unknown>)[i]; if (!Array.isArray(L)) continue; out[i] = (L as Partial<Piece>[]).filter(p => p && PIECES.some(k => k.id === p.k) && [p.x, p.z, p.a, p.d].every(Number.isFinite)).slice(0, 126).map(p => ({ k: p.k!, x: p.x!, z: p.z!, a: ((Math.round(p.a!) % 24) + 24) % 24, d: Math.min(2, Math.max(0, Math.round(p.d!))) })); }
  return out;
}
const ABIERTO = 'mareas-de-hierro/abierto';
/** Modo de pruebas, abierto con una combinación secreta (ui/llave.ts): se juega con otra partida y la de verdad ni se abre para escribir. Dura hasta salir o cerrar la pestaña. */
export const PRUEBAS = (() => { try { return sessionStorage.getItem(ABIERTO) === '1'; } catch { return false; } })();
/** Entra o sale del modo de pruebas; vale al recargar. Devuelve si se ha podido apuntar. */
export function abrePruebas(si: boolean): boolean { try { if (si) sessionStorage.setItem(ABIERTO, '1'); else sessionStorage.removeItem(ABIERTO); return true; } catch { return false; } }
const REAL = 'mareas-de-hierro/1', KEY = PRUEBAS ? 'mareas-de-hierro/pruebas' : REAL;
/** Lee una partida guardada o una copia. Lo que falte o no tenga sentido se queda como en una partida nueva; null si no es una partida. */
export function parseSave(text: string | null): Save | null {
  try {
    const raw = JSON.parse(text ?? 'null');
    if (!raw || typeof raw !== 'object' || (raw.v !== 1 && raw.v !== 2)) return null;
    const b = newSave(), r = migrate(raw) as unknown as Partial<Save>;
    const num = (x: unknown, d: number, lo = 0, hi = Number.MAX_VALUE) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d), int = (x: unknown, d: number, lo: number, hi: number) => Math.round(num(x, d, lo, hi));
    const all = (d: Record<string, number>, x: unknown) => Object.fromEntries(Object.keys(d).map(k => [k, num((x as Record<string, unknown> | undefined)?.[k], d[k])]));
    const seen = new Set<string>(), ports = (Array.isArray(r.ports) ? r.ports : []).filter(p => p && isPort(p.k) && !seen.has(p.k) && [p.x, p.z, p.yaw].every(Number.isFinite) && seen.add(p.k)).map(({ k, x, z, yaw }) => ({ k, x, z, yaw })), s = r.settings;
    const queen = r.queen === true, set = (x: unknown, ok: (q: unknown) => boolean) => [...new Set(Array.isArray(x) ? x.filter(ok) : [])], isX = (q: unknown) => Number.isInteger(q) && (q as number) > LAST && (q as number) < SHIPS.length;
    const recipes = set(r.recipes, isX) as number[], fleet = (set(r.fleet, isX) as number[]).filter(i => recipes.includes(i)), whole = (x: Record<string, number>) => Object.fromEntries(Object.entries(x).map(([k, n]) => [k, Math.min(999, Math.floor(Math.max(0, n)))])) as Record<MatId, number>;
    const ship = int(r.ship, 0, 0, LAST), line = Array.isArray(r.line) ? (set(r.line, q => Number.isInteger(q) && (q as number) >= 0 && (q as number) <= LAST) as number[]) : Array.from({ length: ship + 1 }, (_, i) => i); // antes se compraban en orden
    // Quien ya la hundió antes de que hubiera materiales no se queda sin las suyas.
    const mats = whole(all(r.mats ? none() : { ...none(), corona: queen ? 2 : 0 }, r.mats));
    // Una partida sin semilla es de cuando el mar era igual para todos: estrena islas, menos aquellas en las que ya tiene puerto.
    const fresh = !(Number.isInteger(r.world) && r.world! > 0 && r.world! < 2 ** 31), world = fresh ? seedOf(text!) : r.world!, kept = fresh ? anchors(ports) : (set(r.kept, q => typeof q === 'string' && /^-?\d{1,3},-?\d{1,3}$/.test(q)) as string[]).slice(0, 8), omen = parseOmen(r.omen); if (fresh) omen.spots = []; // las astillas vuelven a salir donde haya agua
    return {
      v: 2, faction: r.faction && PLAYABLE.includes(r.faction) ? r.faction : null, gold: num(r.gold, 0), ship, weapon: int(r.weapon, 0, 0, WEAPONS.length - 1),
      up: Object.fromEntries(UPGRADES.map(u => [u.id, int(r.up?.[u.id], 0, 0, topLevel(u))])) as Record<UpgradeId, number>, bestZone: int(r.bestZone, 0, 0, ZONES.length - 1), legend: int(r.legend, 0, 0, 500),
      won: r.won === true, seenIntro: r.seenIntro === true, queen, ports, port: int(r.port, -1, -1, ports.length - 1), seen: typeof r.seen === 'string' ? r.seen : '', world, kept, rate: num(r.rate, 0),
      line, known: int(r.known, Math.min(LAST, ship + 1), 0, LAST), goal: int(r.goal, -1, -1, SHIPS.length - 1), hull: fleet.includes(r.hull as number) || (r.hull !== ship && line.includes(r.hull as number)) ? (r.hull as number) : -1, fleet, recipes, mats, lords: whole(all(none(), r.lords)), notes: set(r.notes, q => typeof q === 'string' && q.length < 40).slice(0, 60) as string[],
      rig: parseRig(r.rig), omen, extra: Object.fromEntries(SHIPS.map((c, i) => [i, int((r.extra as Record<number, unknown> | undefined)?.[i], 0, 0, c.extra)]).filter(([, n]) => n)),
      stats: all(b.stats, r.stats) as Save['stats'],
      settings: { quality: int(s?.quality, b.settings.quality, 0, 2), volume: num(s?.volume, b.settings.volume, 0, 1), music: num(s?.music, b.settings.music, 0, 1), voces: s?.voces !== false, sens: num(s?.sens, 1, 0.2, 2), invertY: s?.invertY === true, dps: s?.dps !== false, auto: s?.auto !== false },
    };
  } catch { return null; }
}
function read(k: string): Save { try { return parseSave(localStorage.getItem(k)) ?? newSave(); } catch { return newSave(); } }
export const load = () => read(KEY);
/** La partida de verdad, para copiar sus ajustes al modo de pruebas. */
export const loadReal = () => read(REAL);
/** ¿Hay ya una partida en este navegador? */
export function stored(): boolean { try { return !!localStorage.getItem(KEY); } catch { return false; } }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* modo privado */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* nada */ } }
