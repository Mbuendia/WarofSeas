// Estado guardable y fórmulas de economía. Sin dibujado.
import { FACTIONS, LAST, NO_MODS, PLAYABLE, PORT_COST, QUEEN_SEA, SHIPS, ULTS, ULT_SHIP, UPGRADES, WEAPONS, ZONES, isPort, type FactionId, type Mods, type PortKind, type Upgrade, type UpgradeId } from './config';

/** Puerto fundado: oficio, sitio y rumbo del muelle. */
export interface PortSave { k: PortKind; x: number; z: number; yaw: number }
export interface Save {
  v: 2; faction: FactionId | null; gold: number; ship: number; weapon: number;
  up: Record<UpgradeId, number>; bestZone: number; legend: number; won: boolean; seenIntro: boolean;
  /** La Reina Negra ya está hundida, aunque todavía no se haya tomado la isla. */
  queen: boolean;
  /** Puertos fundados, en cuál estás (-1 = casa) y mapa descubierto. */
  ports: PortSave[]; port: number; seen: string;
  /** Mejor ritmo de oro por segundo de un viaje: las rutas comerciales pagan una parte. */
  rate: number;
  stats: { earned: number; sunk: number; trips: number; deaths: number; time: number };
  settings: { quality: number; volume: number; music: number; sens: number; invertY: boolean; /** Panel de daño por segundo desplegado. */ dps: boolean };
}
export function newSave(): Save {
  const up = Object.fromEntries(UPGRADES.map(u => [u.id, 0])) as Record<UpgradeId, number>;
  return {
    v: 2, faction: null, gold: 0, ship: 0, weapon: 0, up, bestZone: 0, legend: 0, won: false, seenIntro: false, queen: false, ports: [], port: -1, seen: '', rate: 0,
    stats: { earned: 0, sunk: 0, trips: 0, deaths: 0, time: 0 },
    settings: { quality: 2, volume: 0.7, music: 0.7, sens: 1, invertY: false, dps: true },
  };
}

export interface Stats {
  hp: number; speed: number; accel: number; turn: number; boost: number;
  dmg: number; reload: number; range: number; shotSpeed: number; spread: number; guns: number; crit: number;
  ram: number; regen: number; gold: number; loot: number; pickup: number; vision: number; burn: number;
  armor: number; onKill: number; critX: number; bonus: number; bounty: number; passive: number; ult: number; charge: number;
}

export function modsOf(s: Save): Mods {
  return { ...NO_MODS, ...(s.faction ? FACTIONS[s.faction].mods : {}) };
}

export function stats(s: Save): Stats {
  const m = modsOf(s), c = SHIPS[s.ship], w = WEAPONS[s.weapon], u = s.up;
  return {
    hp: c.hp * 1.13 ** u.casco * m.hp,
    speed: c.speed * (1 + 0.045 * u.velas + 0.02 * u.carena) * m.speed,
    accel: c.accel * (1 + 0.04 * u.virada),
    turn: c.turn * (1 + 0.07 * u.timon + 0.04 * u.virada) * m.turn,
    boost: 1 + 0.12 * u.remos,
    dmg: w.dmg * c.pow * 1.15 ** u.potencia * (1 + 0.03 * u.polvora) * m.dmg,
    reload: w.reload * 0.955 ** u.cadencia * m.reload,
    range: w.range * (1 + 0.05 * u.alcance) * m.range,
    shotSpeed: w.speed * Math.sqrt((1 + 0.05 * u.alcance) * m.range),
    spread: w.spread * 0.93 ** u.punteria,
    guns: s.weapon === 0 ? 0 : gunsOf(s),
    crit: 0.02 * u.punteria,
    ram: c.ram * 1.17 ** u.espolon * m.ram,
    regen: 0.0018 * u.carpintero * m.regen,
    gold: (1 + 0.1 * u.botin) * m.gold * 2 ** s.legend,
    loot: m.loot,
    pickup: 7 + 4 * u.garfios,
    vision: (220 + 70 * u.catalejo) * (1 + 0.12 * u.senales),
    burn: m.burn + 0.02 * u.brea,
    armor: 0.97 ** u.cuadernas,
    onKill: 0.015 * u.bombas,
    critX: 3 + 0.15 * u.mechas,
    bonus: 0.15 + 0.02 * u.fletes,
    bounty: 0.35 * (1 + 0.05 * u.seguros),
    passive: 0.015 * u.rutas * s.rate,
    ult: 1 + 0.08 * u.maestria,
    charge: 1 + 0.03 * u.maestria + 0.07 * u.coraje,
  };
}
/** Daño por segundo teórico con todas las piezas de una banda. */
export const dpsOf = (t: Stats) => (t.guns * t.dmg * (1 + (t.critX - 1) * t.crit)) / t.reload;
export const ultOf = (s: Save) => (s.faction && s.ship >= ULT_SHIP ? ULTS[s.faction] ?? null : null);
export const hasPerk = (s: Save, i: number) => { const u = ultOf(s); return !!u && s.up.maestria >= u.perks[i].lv; };
export const portCost = (s: Save) => nice(PORT_COST[Math.min(s.ports.length, PORT_COST.length - 1)] * modsOf(s).cost);
/** Funda un puerto; si ese oficio ya existía, lo traslada. */
export function buyPort(s: Save, p: PortSave): boolean { const c = portCost(s); if (s.gold < c) return false; s.gold -= c; const i = s.ports.findIndex(q => q.k === p.k); if (i >= 0) s.ports[i] = p; else s.ports.push(p); return true; }
export function gunsOf(s: Save): number {
  const c = SHIPS[s.ship];
  return Math.min(c.gunsMax, c.guns0 + s.up.piezas);
}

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
export function shipBlock(s: Save): Block {
  if (s.ship >= SHIPS.length - 1) return 'max';
  return s.gold >= shipCost(s, s.ship + 1) ? null : 'oro';
}
export function buyShip(s: Save): boolean {
  if (shipBlock(s)) return false;
  s.gold -= shipCost(s, s.ship + 1); s.ship++;
  return true;
}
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

const KEY = 'mareas-de-hierro/1';
/** Lee una partida guardada o una copia. Lo que falte o no tenga sentido se queda como en una partida nueva; null si no es una partida. */
export function parseSave(text: string | null): Save | null {
  try {
    const raw = JSON.parse(text ?? 'null');
    if (!raw || typeof raw !== 'object' || (raw.v !== 1 && raw.v !== 2)) return null;
    const b = newSave(), r = migrate(raw) as unknown as Partial<Save>;
    const num = (x: unknown, d: number, lo = 0, hi = Number.MAX_VALUE) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d), int = (x: unknown, d: number, lo: number, hi: number) => Math.round(num(x, d, lo, hi));
    const all = (d: Record<string, number>, x: unknown) => Object.fromEntries(Object.keys(d).map(k => [k, num((x as Record<string, unknown> | undefined)?.[k], d[k])]));
    const seen = new Set<string>(), ports = (Array.isArray(r.ports) ? r.ports : []).filter(p => p && isPort(p.k) && !seen.has(p.k) && [p.x, p.z, p.yaw].every(Number.isFinite) && seen.add(p.k)).map(({ k, x, z, yaw }) => ({ k, x, z, yaw })), s = r.settings;
    return {
      v: 2, faction: r.faction && PLAYABLE.includes(r.faction) ? r.faction : null, gold: num(r.gold, 0), ship: int(r.ship, 0, 0, SHIPS.length - 1), weapon: int(r.weapon, 0, 0, WEAPONS.length - 1),
      up: Object.fromEntries(UPGRADES.map(u => [u.id, int(r.up?.[u.id], 0, 0, topLevel(u))])) as Record<UpgradeId, number>, bestZone: int(r.bestZone, 0, 0, ZONES.length - 1), legend: int(r.legend, 0, 0, 500),
      won: r.won === true, seenIntro: r.seenIntro === true, queen: r.queen === true, ports, port: int(r.port, -1, -1, ports.length - 1), seen: typeof r.seen === 'string' ? r.seen : '', rate: num(r.rate, 0),
      stats: all(b.stats, r.stats) as Save['stats'],
      settings: { quality: int(s?.quality, b.settings.quality, 0, 2), volume: num(s?.volume, b.settings.volume, 0, 1), music: num(s?.music, b.settings.music, 0, 1), sens: num(s?.sens, 1, 0.2, 2), invertY: s?.invertY === true, dps: s?.dps !== false },
    };
  } catch { return null; }
}
export function load(): Save { try { return parseSave(localStorage.getItem(KEY)) ?? newSave(); } catch { return newSave(); } }
/** ¿Hay ya una partida en este navegador? */
export function stored(): boolean { try { return !!localStorage.getItem(KEY); } catch { return false; } }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* modo privado */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* nada */ } }
