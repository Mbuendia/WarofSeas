// Datos del juego. Sin dependencias de dibujado: esto se porta tal cual a Unity.

export type FactionId = 'noruega' | 'genova' | 'venecia' | 'bizancio' | 'aragon' | 'almohade' | 'pirata' | 'mercante';

export interface Mods {
  gold: number; cost: number; dmg: number; reload: number; range: number; hp: number;
  regen: number; speed: number; turn: number; ram: number; burn: number; loot: number;
}
export const NO_MODS: Mods = { gold: 1, cost: 1, dmg: 1, reload: 1, range: 1, hp: 1, regen: 1, speed: 1, turn: 1, ram: 1, burn: 0, loot: 1 };

export interface Faction {
  id: FactionId; name: string; motto: string; perks: string[]; mods: Partial<Mods>;
  pattern: 'rayas' | 'cruz' | 'leon' | 'barras' | 'estrella' | 'calavera' | 'lisa';
  sail: string; accent: string; paint: string;
}

export const FACTIONS: Record<FactionId, Faction> = {
  noruega: { id: 'noruega', name: 'Reino de Noruega', motto: 'La proa es el arma', perks: ['Embestida +60 %', 'Velocidad +10 %'], mods: { ram: 1.6, speed: 1.1 }, pattern: 'rayas', sail: '#d9cdb4', accent: '#9c2a22', paint: '#7a2a20' },
  genova: { id: 'genova', name: 'República de Génova', motto: 'Ballesteros de primera', perks: ['Alcance +25 %', 'Recarga 12 % más rápida'], mods: { range: 1.25, reload: 0.88 }, pattern: 'cruz', sail: '#e4ddcb', accent: '#b3251f', paint: '#8d2a22' },
  venecia: { id: 'venecia', name: 'República de Venecia', motto: 'El Arsenal no duerme', perks: ['Todo cuesta un 15 % menos', 'Oro +8 %'], mods: { cost: 0.85, gold: 1.08 }, pattern: 'leon', sail: '#9a2a2e', accent: '#d8a93a', paint: '#6e1f25' },
  bizancio: { id: 'bizancio', name: 'Imperio bizantino', motto: 'El fuego que no se apaga', perks: ['Cada impacto quema: +35 % de daño en 4 s'], mods: { burn: 0.35 }, pattern: 'cruz', sail: '#5b2a63', accent: '#d9b04a', paint: '#4a2452' },
  aragon: { id: 'aragon', name: 'Corona de Aragón', motto: 'Casco de roble, brazos de hierro', perks: ['Casco +30 % y daño +8 %', 'Reparación el doble de rápida'], mods: { hp: 1.3, regen: 2, dmg: 1.08 }, pattern: 'barras', sail: '#d9ab3c', accent: '#a8231f', paint: '#8a5a1e' },
  almohade: { id: 'almohade', name: 'Califato almohade', motto: 'Llegar antes, irse con todo', perks: ['Velocidad y giro +18 %', 'Botín flotante +30 %'], mods: { speed: 1.18, turn: 1.18, loot: 1.3 }, pattern: 'estrella', sail: '#dfe3d6', accent: '#1f6b4a', paint: '#1d5140' },
  pirata: { id: 'pirata', name: 'Hermandad pirata', motto: '', perks: [], mods: {}, pattern: 'calavera', sail: '#26242a', accent: '#c9c2b2', paint: '#241f22' },
  mercante: { id: 'mercante', name: 'Mercaderes', motto: '', perks: [], mods: {}, pattern: 'lisa', sail: '#cbbd9e', accent: '#7d6a4a', paint: '#5c4a30' },
};
export const PLAYABLE: FactionId[] = ['noruega', 'genova', 'venecia', 'bizancio', 'aragon', 'almohade'];

export interface ShipClass {
  name: string; era: string; blurb: string; cost: number;
  hp: number; speed: number; turn: number; accel: number; mass: number;
  guns0: number; gunsMax: number; ram: number;
  /** Calibre que aguanta el casco: multiplica el daño de cada pieza. */
  pow: number;
}
export const SHIPS: ShipClass[] = [
  { name: 'Barca de remos', era: 'Siglo XII', blurb: 'Dos palas, un casco con goteras y muchas ganas.', cost: 0, hp: 40, speed: 6.2, turn: 0.95, accel: 1.5, mass: 1, guns0: 1, gunsMax: 1, ram: 5, pow: 1 },
  { name: 'Falucho', era: 'Siglo XII', blurb: 'Tu primera vela. Ya no llegas cansado a la pelea.', cost: 55, hp: 120, speed: 8.2, turn: 0.8, accel: 1.35, mass: 3, guns0: 1, gunsMax: 2, ram: 14, pow: 1 },
  { name: 'Snekkja', era: 'Siglo XII', blurb: 'Casco nórdico tingladillo, remeros y vela cuadra.', cost: 145, hp: 330, speed: 10.2, turn: 0.68, accel: 1.25, mass: 9, guns0: 2, gunsMax: 4, ram: 42, pow: 1 },
  { name: 'Knarr', era: 'Siglo XII', blurb: 'El mercante de los nórdicos, armado: más manga, más bordo y sitio para catapultas.', cost: 1700, hp: 640, speed: 10.5, turn: 0.6, accel: 1.1, mass: 16, guns0: 2, gunsMax: 5, ram: 74, pow: 1 },
  { name: 'Coca', era: 'Siglo XIII', blurb: 'Panzuda y alta, con castillos para tu artillería.', cost: 15000, hp: 1250, speed: 10.9, turn: 0.52, accel: 0.98, mass: 26, guns0: 3, gunsMax: 6, ram: 140, pow: 1 },
  { name: 'Galera', era: 'Siglo XIV', blurb: 'Remos y velas latinas. El espolón vuelve a mandar.', cost: 140000, hp: 3400, speed: 13.2, turn: 0.5, accel: 1.1, mass: 46, guns0: 4, gunsMax: 7, ram: 480, pow: 1 },
  { name: 'Carraca', era: 'Siglo XV', blurb: 'Tres palos y las primeras bombardas de la mar.', cost: 750000, hp: 10000, speed: 13.4, turn: 0.42, accel: 0.8, mass: 95, guns0: 5, gunsMax: 9, ram: 1150, pow: 1 },
  { name: 'Galeón', era: 'Siglo XVI', blurb: 'Dos cubiertas de cañones y un castillo de popa dorado.', cost: 8500000, hp: 32000, speed: 14.6, turn: 0.38, accel: 0.75, mass: 170, guns0: 8, gunsMax: 16, ram: 3300, pow: 1 },
  { name: 'Navío de tres puentes', era: 'Siglo XVIII', blurb: 'Tres cubiertas y más de cien bocas: la línea de batalla es tuya.', cost: 140000000, hp: 110000, speed: 15.4, turn: 0.36, accel: 0.75, mass: 340, guns0: 14, gunsMax: 26, ram: 11000, pow: 1 },
  { name: 'Fragata de vapor', era: 'Siglo XIX', blurb: 'Ruedas de paletas y caldera. El viento ya no decide.', cost: 2200000000, hp: 340000, speed: 17, turn: 0.38, accel: 0.95, mass: 380, guns0: 14, gunsMax: 27, ram: 34000, pow: 1.35 },
  { name: 'Fragata blindada', era: '1865', blurb: 'Planchas de hierro sobre el roble y una hélice bajo la popa.', cost: 22000000000, hp: 1.05e6, speed: 17.6, turn: 0.35, accel: 0.85, mass: 560, guns0: 14, gunsMax: 28, ram: 120000, pow: 1.8 },
  { name: 'Acorazado', era: '1910', blurb: 'Acero de proa a popa y torres que apuntan solas a cualquier banda.', cost: 660000000000, hp: 3.3e6, speed: 19, turn: 0.34, accel: 0.85, mass: 900, guns0: 10, gunsMax: 20, ram: 380000, pow: 3.4 },
  { name: 'Leviatán', era: 'Fuera de su tiempo', blurb: 'El mayor barco que nadie botará nunca. Los piratas aún no lo saben.', cost: 2700000000000, hp: 1.05e7, speed: 20.5, turn: 0.33, accel: 0.85, mass: 1400, guns0: 12, gunsMax: 24, ram: 1.3e6, pow: 4 },
];
export const LAST = SHIPS.length - 1;

export type ShotKind = 'piedra' | 'virote' | 'lanza' | 'roca' | 'fuego' | 'bala' | 'granada';
export interface Weapon {
  name: string; desc: string; cost: number; minShip: number;
  dmg: number; reload: number; range: number; speed: number;
  shot: ShotKind; spread: number;
  /** Cómo se dibuja: 1 piedras, 2 ballesta, 3 balista, 4 catapulta, 5 bombarda, 6 bronce, 7 hierro largo, 8 obús, 9 estriado, 10 y 11 acero. */
  look: number; size: number;
}
export const WEAPONS: Weapon[] = [
  { name: 'Sin armas', desc: 'Solo tienes la proa: embiste.', cost: 0, minShip: 0, dmg: 0, reload: 1, range: 0, speed: 0, shot: 'piedra', spread: 0, look: 0, size: 1 },
  { name: 'Piedras', desc: 'Un cesto de cantos y buen brazo.', cost: 25, minShip: 0, dmg: 4, reload: 1.5, range: 42, speed: 24, shot: 'piedra', spread: 0.03, look: 1, size: 0.9 },
  { name: 'Ballestas', desc: 'Virotes de hierro a través de la borda.', cost: 140, minShip: 1, dmg: 9, reload: 1.7, range: 66, speed: 44, shot: 'virote', spread: 0.018, look: 2, size: 1 },
  { name: 'Balistas', desc: 'Lanzas del grosor de un brazo.', cost: 430, minShip: 2, dmg: 24, reload: 2.3, range: 86, speed: 50, shot: 'lanza', spread: 0.016, look: 3, size: 1.1 },
  { name: 'Catapultas', desc: 'Pedruscos que caen a plomo sobre la cubierta.', cost: 3800, minShip: 3, dmg: 48, reload: 2.6, range: 92, speed: 42, shot: 'roca', spread: 0.024, look: 4, size: 1.6 },
  { name: 'Fuego griego', desc: 'Vasijas que arden incluso sobre el agua.', cost: 52000, minShip: 4, dmg: 88, reload: 2.8, range: 98, speed: 40, shot: 'fuego', spread: 0.022, look: 4, size: 1.2 },
  { name: 'Falconetes', desc: 'La primera pólvora: piezas ligeras en horquilla.', cost: 380000, minShip: 5, dmg: 165, reload: 2.9, range: 112, speed: 58, shot: 'bala', spread: 0.02, look: 5, size: 0.75 },
  { name: 'Bombardas', desc: 'Hierro forjado a duelas. El mar entero lo oye.', cost: 1900000, minShip: 6, dmg: 330, reload: 3.1, range: 126, speed: 64, shot: 'bala', spread: 0.018, look: 5, size: 1 },
  { name: 'Cañones de bronce', desc: 'Fundidos de una pieza: más lejos y más recto.', cost: 19000000, minShip: 7, dmg: 720, reload: 3.0, range: 150, speed: 78, shot: 'bala', spread: 0.014, look: 6, size: 1.05 },
  { name: 'Cañones de a 36', desc: 'Treinta y seis libras de hierro por andanada y pieza.', cost: 300000000, minShip: 8, dmg: 1750, reload: 2.8, range: 180, speed: 94, shot: 'bala', spread: 0.011, look: 7, size: 1.2 },
  { name: 'Obuses Paixhans', desc: 'La bala ya no atraviesa: revienta dentro.', cost: 4800000000, minShip: 9, dmg: 3900, reload: 2.8, range: 200, speed: 104, shot: 'granada', spread: 0.011, look: 8, size: 1.3 },
  { name: 'Cañones estriados', desc: 'Ánima rayada: el proyectil gira y no se desvía.', cost: 48000000000, minShip: 10, dmg: 8600, reload: 2.7, range: 225, speed: 122, shot: 'granada', spread: 0.008, look: 9, size: 1.4 },
  { name: 'Artillería de 305 mm', desc: 'Torres dobles. Cada salva levanta una torre de agua.', cost: 1500000000000, minShip: 11, dmg: 19000, reload: 2.7, range: 250, speed: 138, shot: 'granada', spread: 0.007, look: 10, size: 1.8 },
  { name: 'Artillería de 460 mm', desc: 'Torres triples. No hay coraza que valga.', cost: 6000000000000, minShip: 12, dmg: 42000, reload: 2.6, range: 275, speed: 150, shot: 'granada', spread: 0.006, look: 11, size: 2.2 },
];

/** Oficio de cada puerto que funda el jugador: abre un taller propio que solo existe allí. */
export type PortKind = 'dique' | 'polvorin' | 'lonja' | 'pilotos';
export type Station = 'astillero' | 'arsenal' | 'veleria' | 'taberna' | 'cartografo' | PortKind;
export interface PortType { id: PortKind; name: string; line: string; gives: string }
export const PORTS: PortType[] = [
  { id: 'dique', name: 'Dique seco', line: 'Casco, bombas y carena', gives: 'Recibes menos daño, reparas al hundir y corres más' },
  { id: 'polvorin', name: 'Polvorín real', line: 'Pólvora fina y mechas', gives: 'Más daño, críticos más duros e impactos que queman' },
  { id: 'lonja', name: 'Lonja', line: 'Fletes, seguros y rutas', gives: 'Más prima por viaje, más recompensa y oro aunque no pelees' },
  { id: 'pilotos', name: 'Escuela de pilotos', line: 'Maniobra, señales y coraje', gives: 'Viras y aceleras antes, ves más lejos y cargas antes la definitiva' },
];
/** Lo que cuesta fundar el primer puerto, el segundo, el tercero y el cuarto. */
export const PORT_COST = [3000, 140000, 9000000, 9e8];
export const STATIONS: { id: Station; name: string; line: string }[] = [
  { id: 'astillero', name: 'Astillero', line: 'Barcos nuevos, casco y espolón' },
  { id: 'arsenal', name: 'Arsenal', line: 'Armas, piezas y pólvora' },
  { id: 'veleria', name: 'Velería', line: 'Velas, timón y remos' },
  { id: 'taberna', name: 'Taberna', line: 'Tripulación y botín' },
  { id: 'cartografo', name: 'Cartógrafo', line: 'Mapas y catalejo' },
];
export const isPort = (s: Station): s is PortKind => PORTS.some(p => p.id === s);

export type UpgradeId = 'casco' | 'espolon' | 'carpintero' | 'piezas' | 'potencia' | 'cadencia' | 'alcance' | 'velas' | 'timon' | 'remos' | 'botin' | 'garfios' | 'punteria' | 'catalejo' | 'cartas' | 'bitacora' | 'maestria' | PortUpgradeId;
export type PortUpgradeId = 'cuadernas' | 'bombas' | 'carena' | 'polvora' | 'mechas' | 'brea' | 'fletes' | 'seguros' | 'rutas' | 'virada' | 'senales' | 'coraje';
export interface Upgrade {
  id: UpgradeId; station: Station; name: string; desc: string;
  base: number; growth: number; max: number; perTier?: number;
  /** Niveles de más que abre cada mar de los de más allá de la calavera. */
  deep?: number;
  /** Efecto legible en el nivel n. */
  fmt: (n: number) => string;
}
const pct = (x: number) => `${x >= 0 ? '+' : ''}${Math.round(x * 100)} %`;
export const UPGRADES: Upgrade[] = [
  { id: 'casco', station: 'astillero', name: 'Forro del casco', desc: 'Tablas dobles y flejes de hierro.', base: 12, growth: 1.6, max: 52, perTier: 4, deep: 6, fmt: n => pct(1.13 ** n - 1) + ' vida' },
  { id: 'espolon', station: 'astillero', name: 'Espolón', desc: 'Más hierro en la proa, más daño al embestir.', base: 9, growth: 1.6, max: 52, perTier: 4, deep: 6, fmt: n => pct(1.17 ** n - 1) + ' embestida' },
  { id: 'carpintero', station: 'astillero', name: 'Carpinteros', desc: 'Tapan vías de agua mientras navegas.', base: 30, growth: 1.75, max: 20, perTier: 2, fmt: n => `${(0.18 * n).toFixed(1).replace('.', ',')} % vida/s` },
  { id: 'piezas', station: 'arsenal', name: 'Piezas por banda', desc: 'Cada nivel monta un arma más a cada lado.', base: 90, growth: 2.35, max: 16, fmt: n => `+${n} por banda` },
  { id: 'potencia', station: 'arsenal', name: 'Potencia', desc: 'Más daño por disparo. Más daño, más oro.', base: 16, growth: 1.6, max: 52, perTier: 4, deep: 6, fmt: n => pct(1.15 ** n - 1) + ' daño' },
  { id: 'cadencia', station: 'arsenal', name: 'Cadencia', desc: 'Dotaciones que recargan sin mirar.', base: 24, growth: 2.05, max: 20, perTier: 2, fmt: n => pct(1 / 0.955 ** n - 1) + ' ritmo' },
  { id: 'alcance', station: 'arsenal', name: 'Alcance', desc: 'Pega antes de que te peguen.', base: 35, growth: 2.4, max: 13, perTier: 1, fmt: n => pct(0.05 * n) + ' alcance' },
  { id: 'velas', station: 'veleria', name: 'Paño de las velas', desc: 'Lona más tupida y mejor cosida.', base: 20, growth: 2.4, max: 14, perTier: 2, fmt: n => pct(0.045 * n) + ' velocidad' },
  { id: 'timon', station: 'veleria', name: 'Timón', desc: 'Vira antes y cierra más el giro.', base: 18, growth: 2.05, max: 12, perTier: 2, fmt: n => pct(0.07 * n) + ' giro' },
  { id: 'remos', station: 'veleria', name: 'Boga de combate', desc: 'El impulso dura más y empuja más.', base: 24, growth: 2.05, max: 12, perTier: 2, fmt: n => pct(0.12 * n) + ' impulso' },
  { id: 'botin', station: 'taberna', name: 'Reparto del botín', desc: 'Más oro por cada punto de daño.', base: 40, growth: 1.95, max: 30, perTier: 3, deep: 2, fmt: n => pct(0.1 * n) + ' oro' },
  { id: 'garfios', station: 'taberna', name: 'Garfios', desc: 'Recoge barriles y cofres desde más lejos.', base: 22, growth: 2.2, max: 10, perTier: 2, fmt: n => `+${n * 4} m` },
  { id: 'punteria', station: 'taberna', name: 'Puntería', desc: 'Menos dispersión y golpes críticos (x3).', base: 45, growth: 2, max: 15, perTier: 2, fmt: n => `${n * 2} % crítico` },
  { id: 'catalejo', station: 'cartografo', name: 'Catalejo', desc: 'Marca barcos escondidos en la niebla.', base: 30, growth: 2.3, max: 8, perTier: 2, fmt: n => `${220 + n * 70} m` },
  { id: 'cartas', station: 'cartografo', name: 'Cartas náuticas', desc: 'Zarpa directamente desde mares más lejanos. Siempre hay a la venta uno más de los que conoces.', base: 40, growth: 6, max: 17, fmt: n => n === 0 ? 'solo la bahía' : `hasta ${ZONES[Math.min(n, ZONES.length - 1)].name}` },
  { id: 'bitacora', station: 'arsenal', name: 'Cuaderno del artillero', desc: 'Apunta el daño por segundo y te lo enseña en un gráfico mientras peleas.', base: 80, growth: 28, max: 3, fmt: n => ['sin cuaderno', 'gráfico de daño por segundo', 'separado por armas', 'con el daño que recibes'][Math.min(n, 3)] },
  { id: 'maestria', station: 'taberna', name: 'Maestría', desc: 'La definitiva pega más y se carga antes. A ciertos niveles gana ventajas.', base: 70, growth: 2.35, max: 24, perTier: 2, fmt: n => pct(0.08 * n) + ' potencia' },
  { id: 'cuadernas', station: 'dique', name: 'Cuadernas dobles', desc: 'El casco encaja mejor cada golpe.', base: 900, growth: 3.1, max: 16, fmt: n => `−${Math.round((1 - 0.97 ** n) * 100)} % daño recibido` },
  { id: 'bombas', station: 'dique', name: 'Bombas de achique', desc: 'Cada barco que hundes te da un respiro.', base: 1200, growth: 4.6, max: 10, fmt: n => `${(1.5 * n).toFixed(1).replace('.', ',')} % vida por hundido` },
  { id: 'carena', station: 'dique', name: 'Carena limpia', desc: 'Sin algas ni broma el casco vuela.', base: 700, growth: 3.4, max: 14, fmt: n => pct(0.02 * n) + ' velocidad' },
  { id: 'polvora', station: 'polvorin', name: 'Pólvora graneada', desc: 'Grano fino y seco: cada tiro llega con más fuerza.', base: 1100, growth: 2.5, max: 20, fmt: n => pct(0.03 * n) + ' daño' },
  { id: 'mechas', station: 'polvorin', name: 'Mechas lentas', desc: 'Los golpes críticos rompen más.', base: 1500, growth: 4.2, max: 10, fmt: n => `crítico x${(3 + 0.15 * n).toFixed(1).replace('.', ',')}` },
  { id: 'brea', station: 'polvorin', name: 'Brea y azufre', desc: 'Lo que tocas se queda ardiendo cuatro segundos.', base: 1300, growth: 3.8, max: 12, fmt: n => pct(0.02 * n) + ' de daño en llamas' },
  { id: 'fletes', station: 'lonja', name: 'Fletes', desc: 'Más prima cada vez que atracas navegando.', base: 800, growth: 3.4, max: 14, fmt: n => `prima del ${15 + 2 * n} %` },
  { id: 'seguros', station: 'lonja', name: 'Letras de corso', desc: 'La recompensa por hundir un barco sube.', base: 1000, growth: 2.9, max: 16, fmt: n => pct(0.05 * n) + ' recompensa' },
  { id: 'rutas', station: 'lonja', name: 'Rutas comerciales', desc: 'Tus mercantes traen oro cada segundo, estés donde estés.', base: 1600, growth: 3.1, max: 16, fmt: n => `${(1.5 * n).toFixed(1).replace('.', ',')} % de tu mejor ritmo` },
  { id: 'virada', station: 'pilotos', name: 'Virada por avante', desc: 'La dotación maniobra como un solo hombre.', base: 700, growth: 3.2, max: 14, fmt: n => pct(0.04 * n) + ' giro y arranque' },
  { id: 'senales', station: 'pilotos', name: 'Señales de humo', desc: 'Descubres más mapa a tu paso y ves barcos más lejos.', base: 600, growth: 3.6, max: 10, fmt: n => pct(0.12 * n) + ' de vista' },
  { id: 'coraje', station: 'pilotos', name: 'Coraje', desc: 'La definitiva se carga antes.', base: 1200, growth: 3.5, max: 12, fmt: n => pct(0.07 * n) + ' carga' },
];

/** Habilidad definitiva de cada bando y las ventajas que gana con la maestría. */
export interface Ult { name: string; desc: string; dur: number; perks: { lv: number; name: string; desc: string }[] }
export const ULTS: Partial<Record<FactionId, Ult>> = {
  noruega: { name: 'Furia del norte', desc: 'La boga se desata: el doble de velocidad, embestidas brutales y la proa no sufre.', dur: 6.5, perks: [{ lv: 3, name: 'Proa de hielo', desc: 'Lo que embistes queda aturdido el triple' }, { lv: 7, name: 'Sed de guerra', desc: 'Cada barco hundido alarga la furia 2 s' }, { lv: 12, name: 'Trueno de Thor', desc: 'Cada embestida golpea a todo lo que haya a 45 m' }] },
  genova: { name: 'Lluvia de virotes', desc: 'El cielo se cierra sobre la zona a la que apuntas.', dur: 5, perks: [{ lv: 3, name: 'Cielo negro', desc: 'La zona crece un 50 %' }, { lv: 7, name: 'Virotes de fuego', desc: 'Lo que alcanza se queda ardiendo' }, { lv: 12, name: 'Segunda tanda', desc: 'Dura el doble' }] },
  venecia: { name: 'El Arsenal entero', desc: 'Dos barcos de la Serenísima acuden a pelear a tu lado.', dur: 24, perks: [{ lv: 3, name: 'Paga doble', desc: 'Oro +50 % mientras están contigo' }, { lv: 7, name: 'Tercera quilla', desc: 'Acude un barco más' }, { lv: 12, name: 'Galeazas', desc: 'Pegan un 60 % más y se quedan más tiempo' }] },
  bizancio: { name: 'Mar en llamas', desc: 'Un anillo de fuego griego arde sobre el agua a tu alrededor.', dur: 7, perks: [{ lv: 3, name: 'Nafta espesa', desc: 'El anillo llega un 35 % más lejos' }, { lv: 7, name: 'No se apaga', desc: 'Lo quemado sigue ardiendo 6 s más' }, { lv: 12, name: 'Fénix', desc: 'Reparas un 4 % de vida por segundo dentro del fuego' }] },
  aragon: { name: 'Desperta ferro', desc: 'Recibes un 75 % menos de daño y recargas el doble de rápido.', dur: 8, perks: [{ lv: 3, name: 'Almogávares', desc: 'Al gritar reparas un 25 % de vida' }, { lv: 7, name: 'Hierro contra hierro', desc: 'Devuelves la mitad del daño parado' }, { lv: 12, name: '¡A la carga!', desc: 'La embestida pega el triple' }] },
  almohade: { name: 'Tromba del Estrecho', desc: 'Una tromba marina avanza hacia donde miras, arrastra barcos y los destroza.', dur: 10, perks: [{ lv: 3, name: 'Viento a favor', desc: 'Corres un 50 % más mientras sopla' }, { lv: 7, name: 'Lo que el mar devuelve', desc: 'Lo hundido suelta el doble de botín' }, { lv: 12, name: 'Dos trombas', desc: 'Nace una segunda que cruza a la primera' }] },
};
/** La definitiva llega con la primera vela. */
export const ULT_SHIP = 1;

/** Paño, piezas y casco cambian el barco a la vista en estos niveles. */
export const armorLook = (lv: number) => (lv >= 14 ? 3 : lv >= 7 ? 2 : lv >= 2 ? 1 : 0);
export const ramLook = (lv: number) => (lv >= 12 ? 3 : lv >= 5 ? 2 : lv >= 1 ? 1 : 0);
export const sailLook = (lv: number) => (lv >= 7 ? 2 : lv >= 3 ? 1 : 0);

export interface EnemyKind {
  name: string; cls: number; weapon: number; guns: number; age: number; faction: FactionId;
  hp: number; dmg: number; speed: number; range: number; behave: 'huye' | 'andanada' | 'embiste'; gold: number; scale?: number;
  /** Multiplica su daño contra otros barcos de la IA. */
  clash?: number;
}
/** Oro por punto de daño: el mando único para acelerar o frenar toda la partida. */
export const GOLD_RATE = 2;
/** Pegada de los enemigos: el mando único de la dificultad. */
export const ENEMY_DMG = 1.6;
const E = (name: string, cls: number, weapon: number, guns: number, age: number, faction: FactionId, hp: number, dmg: number, speed: number, range: number, behave: EnemyKind['behave'], gold = 1): EnemyKind =>
  ({ name, cls, weapon, guns, age, faction, hp, dmg: dmg * ENEMY_DMG, speed, range, behave, gold: gold * GOLD_RATE });

export interface Zone { name: string; from: number; sea: number; fog: number; kinds: [EnemyKind, number][]; count: number; /** Nubes (0 a 1) y color de la bruma, si no son los normales. */ cover?: number; tint?: [number, number, number] }
export const ZONES: Zone[] = [
  { name: 'Bahía de Origen', from: 0, sea: 0.42, fog: 1.0, count: 7, kinds: [
    [E('Barca vieja', 0, 0, 0, 0.95, 'mercante', 14, 1, 2.6, 0, 'huye', 1.4), 5],
    [E('Barca de contrabando', 0, 1, 1, 0.5, 'pirata', 22, 1.6, 3.4, 26, 'andanada', 1.35), 3],
    [E('Falucho de pesca', 1, 0, 0, 0.8, 'mercante', 48, 1, 4.2, 0, 'huye', 1.5), 2]] },
  { name: 'Costa de los Faluchos', from: 430, sea: 0.55, fog: 1.0, count: 7, kinds: [
    [E('Falucho corsario', 1, 1, 1, 0.6, 'pirata', 75, 3.6, 5.2, 34, 'andanada'), 5],
    [E('Falucho de sal', 1, 0, 0, 0.75, 'mercante', 95, 1, 5, 0, 'huye', 1.4), 3],
    [E('Snekkja desvencijada', 2, 1, 2, 0.95, 'noruega', 210, 5, 5.8, 34, 'embiste', 1.1), 2]] },
  { name: 'Ruta del Ámbar', from: 900, sea: 0.72, fog: 0.95, count: 7, kinds: [
    [E('Snekkja de saqueo', 2, 2, 2, 0.45, 'noruega', 420, 8, 7.6, 50, 'embiste'), 4],
    [E('Falucho ballestero', 1, 2, 2, 0.25, 'genova', 260, 7, 7, 52, 'andanada'), 3],
    [E('Knarr de ámbar', 3, 0, 0, 0.7, 'mercante', 800, 1, 5.4, 0, 'huye', 1.5), 2]] },
  { name: 'Estrecho de las Cocas', from: 1450, sea: 0.85, fog: 0.9, count: 7, kinds: [
    [E('Coca armada', 4, 3, 2, 0.5, 'genova', 1900, 24, 7, 70, 'andanada'), 4],
    [E('Knarr de guerra', 3, 3, 3, 0.3, 'noruega', 1250, 17, 8.6, 66, 'embiste', 1.05), 4],
    [E('Galera reformada', 5, 2, 5, 0.9, 'venecia', 3300, 16, 8.4, 58, 'embiste', 1.15), 2]] },
  { name: 'Mar de las Galeras', from: 2100, sea: 1.0, fog: 0.9, count: 7, kinds: [
    [E('Galera de guerra', 5, 4, 5, 0.4, 'venecia', 8200, 46, 9.8, 78, 'embiste'), 4],
    [E('Dromón de fuego', 5, 5, 4, 0.3, 'bizancio', 9000, 78, 9.4, 82, 'andanada', 1.1), 3],
    [E('Coca real', 4, 5, 4, 0.1, 'aragon', 7600, 62, 8, 80, 'andanada'), 2]] },
  { name: 'Aguas de la Pólvora', from: 2850, sea: 1.2, fog: 0.95, count: 7, kinds: [
    [E('Carraca de bombardas', 6, 7, 5, 0.5, 'aragon', 36000, 185, 9.6, 98, 'andanada'), 5],
    [E('Galera dorada', 5, 6, 7, 0.05, 'venecia', 29000, 130, 11.6, 84, 'embiste', 1.1), 3],
    [E('Carraca de las especias', 6, 0, 0, 0.6, 'mercante', 42000, 1, 9, 0, 'huye', 1.6), 2]] },
  { name: 'Golfo de los Galeones', from: 3700, sea: 1.35, fog: 1.0, count: 7, kinds: [
    [E('Galeón corsario', 7, 7, 10, 0.55, 'pirata', 150000, 300, 10.8, 104, 'andanada'), 5],
    [E('Carraca almirante', 6, 8, 8, 0.05, 'almohade', 120000, 390, 11, 118, 'andanada', 1.05), 3],
    [E('Galeón del tesoro', 7, 7, 4, 0.2, 'aragon', 210000, 240, 9.4, 100, 'huye', 1.7), 2]] },
  { name: 'Mar Maldito', from: 4700, sea: 1.55, fog: 1.12, count: 7, kinds: [
    [E('Galeón maldito', 7, 8, 14, 0.85, 'pirata', 4.2e6, 1500, 12, 124, 'andanada'), 5],
    [E('Navío negro', 8, 8, 18, 0.7, 'pirata', 7e6, 1700, 11.4, 126, 'andanada', 1.2), 2]] },
  { name: 'Línea de Batalla', from: 5800, sea: 1.45, fog: 1.0, count: 7, kinds: [
    [E('Navío de línea', 8, 9, 18, 0.3, 'aragon', 3.6e7, 5600, 12.4, 140, 'andanada'), 5],
    [E('Vapor de corso', 9, 9, 12, 0.6, 'pirata', 3e7, 7600, 14.5, 136, 'andanada', 1.1), 3],
    [E('Navío de Indias', 8, 0, 0, 0.5, 'mercante', 5e7, 1, 11, 0, 'huye', 1.6), 2]] },
  { name: 'Rutas del Carbón', from: 7000, sea: 1.4, fog: 1.05, count: 7, kinds: [
    [E('Fragata de vapor', 9, 10, 16, 0.35, 'genova', 2.4e8, 30000, 14.6, 154, 'andanada'), 5],
    [E('Ariete blindado', 10, 9, 10, 0.55, 'pirata', 2.8e8, 34000, 16, 130, 'embiste', 1.15), 3],
    [E('Vapor carbonero', 9, 0, 0, 0.8, 'mercante', 3.2e8, 1, 12.4, 0, 'huye', 1.6), 2]] },
  { name: 'Mar de Hierro', from: 8300, sea: 1.5, fog: 1.05, count: 7, kinds: [
    [E('Blindado corsario', 10, 11, 18, 0.4, 'pirata', 1.3e9, 130000, 15.4, 170, 'andanada'), 5],
    [E('Crucero negro', 11, 11, 14, 0.7, 'pirata', 1.8e9, 160000, 16.4, 176, 'andanada', 1.1), 3]] },
  { name: 'Aguas de la Reina', from: 9700, sea: 1.6, fog: 1.12, count: 7, kinds: [
    [E('Acorazado pirata', 11, 12, 20, 0.5, 'pirata', 7e9, 620000, 16.6, 190, 'andanada'), 6],
    [E('Blindado maldito', 10, 12, 22, 0.85, 'pirata', 6e9, 560000, 17, 184, 'embiste', 1.1), 2]] },
  // Más allá de la calavera: se abren al hundir a la Reina Negra. Cada uno da oro para los niveles que abre.
  { name: 'Mar de los Sargazos', from: 12400, sea: 0.6, fog: 1.3, cover: 0.42, tint: [0.88, 1.06, 0.76], count: 7, kinds: [
    [E('Acorazado varado', 11, 12, 20, 0.95, 'pirata', 3.6e11, 5.4e6, 16.4, 195, 'andanada', 0.45), 5],
    [E('Ariete de las algas', 10, 12, 20, 0.9, 'venecia', 3.2e11, 4.9e6, 18, 180, 'embiste', 0.49), 3],
    [E('Vapor perdido', 9, 0, 0, 0.95, 'mercante', 4.1e11, 1, 14, 0, 'huye', 0.72), 2]] },
  { name: 'Aguas de Ceniza', from: 13900, sea: 1.2, fog: 1.25, cover: 0.66, tint: [1.16, 0.82, 0.64], count: 7, kinds: [
    [E('Acorazado de ceniza', 11, 12, 20, 0.6, 'bizancio', 8.2e11, 1.1e7, 17, 200, 'andanada', 2.5), 5],
    [E('Ariete de brasas', 10, 12, 22, 0.7, 'pirata', 7.4e11, 9.1e6, 18.6, 184, 'embiste', 2.7), 3],
    [E('Carbonero de ceniza', 10, 0, 0, 0.85, 'mercante', 9.4e11, 1, 14.6, 0, 'huye', 4), 2]] },
  { name: 'Mar de la Escarcha', from: 15500, sea: 0.95, fog: 1.1, cover: 0.34, tint: [0.92, 1.04, 1.2], count: 7, kinds: [
    [E('Acorazado del norte', 11, 13, 18, 0.35, 'noruega', 1.9e12, 2.5e7, 17.6, 215, 'andanada', 14), 5],
    [E('Rompehielos', 10, 12, 22, 0.45, 'genova', 1.7e12, 1.9e7, 19.4, 186, 'embiste', 15), 4],
    [E('Ballenero blindado', 10, 0, 0, 0.6, 'mercante', 2.2e12, 1, 15.2, 0, 'huye', 23), 2]] },
  { name: 'Las Cien Tormentas', from: 17200, sea: 1.6, fog: 1.2, cover: 0.9, tint: [0.6, 0.68, 0.82], count: 7, kinds: [
    [E('Crucero de la tormenta', 11, 13, 20, 0.3, 'almohade', 4.3e12, 4.7e7, 19, 220, 'andanada', 79), 5],
    [E('Leviatán corsario', 12, 12, 20, 0.6, 'pirata', 5.3e12, 4.9e7, 17.4, 215, 'andanada', 89), 2],
    [E('Ariete del trueno', 10, 13, 20, 0.35, 'aragon', 3.8e12, 4.2e7, 20, 190, 'embiste', 85), 2]] },
  { name: 'Fosa sin Fondo', from: 19000, sea: 1.5, fog: 1.2, cover: 0.6, tint: [0.5, 0.84, 0.86], count: 7, kinds: [
    [E('Leviatán hundido', 12, 13, 20, 0.95, 'pirata', 9.7e12, 9.5e7, 18, 230, 'andanada', 440), 4],
    [E('Acorazado ciego', 11, 13, 20, 0.85, 'genova', 9.7e12, 9.5e7, 19, 236, 'andanada', 440), 4],
    [E('Transporte sin nombre', 11, 0, 0, 0.95, 'mercante', 1.1e13, 1, 16, 0, 'huye', 710), 2]] },
  { name: 'Fin del Mundo', from: 20900, sea: 1.35, fog: 0.85, cover: 0.3, tint: [1.12, 0.84, 1.14], count: 7, kinds: [
    [E('Leviatán del fin', 12, 13, 24, 0.15, 'aragon', 2.2e13, 1.6e8, 19, 245, 'andanada', 2500), 5],
    [E('Leviatán espolón', 12, 13, 20, 0.2, 'noruega', 2e13, 1.8e8, 21, 210, 'embiste', 2700), 3],
    [E('Galeón del último rey', 7, 0, 0, 0.02, 'aragon', 2.6e13, 1, 17, 0, 'huye', 4000), 1]] },
];
/** El mar que guarda la Reina Negra: hasta hundirla no se pasa de aquí. */
export const QUEEN_SEA = 11;
/** Peligro de cada mar: multiplica el daño de sus barcos. La bahía de casa perdona; fuera, no. */
const DANGER = [1, 1.8, 2.6, 3.4, 4.2, 5, 5.6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6];
/** Aguante de los mares intermedios: que un combate dure varias andanadas y no una. */
const TOUGH = [1, 1, 1.2, 1.6, 1.8, 2, 2.6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
ZONES.forEach((z, i) => z.kinds.forEach(([k]) => { k.dmg *= DANGER[i]; k.hp = Math.round(k.hp * TOUGH[i]); }));
/** Vida de la Reina Negra según la potencia con la que llegas: el duelo dura cerca de un minuto. */
export const bossHp = (dps: number) => Math.min(BOSS.hp * 5, Math.max(BOSS.hp, dps * 34));
export const BOSS: EnemyKind = { ...E('La Reina Negra', 12, 13, 26, 0.3, 'pirata', 6e11, 8000000, 17.5, 270, 'andanada', 2), scale: 1.1 };

/** Segundos de fuego certero que aguanta un barco medio frente a otro de su mar: el mando único de lo que duran las batallas entre barcos de la IA. */
export const CLASH = 30;
ZONES.forEach(z => { const K = z.kinds.map(q => q[0]), A = K.filter(k => k.weapon && k.behave !== 'huye'), avg = (L: number[]) => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length), hp = avg(K.map(k => k.hp)), dps = avg(A.map(k => (k.dmg * k.guns) / (WEAPONS[k.weapon].reload * 1.7))); A.forEach(k => (k.clash = hp / dps / CLASH)); });
/** Parte del botín flotante que deja un barco hundido por otro: el que llega primero se lo lleva. */
export const WRECK_LOOT = 0.5;
/** ¿Ataca `a` a `b`? Pelean bandos distintos y también las bandas piratas entre sí. El que huye no ataca a nadie y con la Reina Negra no se mete ninguno. */
export const preys = (a: EnemyKind, b: EnemyKind) => a.behave !== 'huye' && a.name !== BOSS.name && b.name !== BOSS.name && (a.faction !== b.faction || (a.faction === 'pirata' && a.name !== b.name));

/** La isla de los piratas: rumbo fijo desde casa. */
export const PIRATE_ISLAND = { x: 4860, z: 9990, r: 210 };
export const DOCK = { x: 0, z: 42, r: 34 };

export function zoneAt(x: number, z: number): number {
  const d = Math.hypot(x, z);
  let i = 0;
  while (i < ZONES.length - 1 && d >= ZONES[i + 1].from) i++;
  return i;
}
/** Más allá del último mar los enemigos siguen creciendo sin límite. */
export function depthScale(x: number, z: number): number {
  const d = Math.hypot(x, z);
  return d < 22800 ? 1 : 1.6 ** ((d - 22800) / 600);
}
