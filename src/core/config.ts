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
  bizancio: { id: 'bizancio', name: 'Imperio bizantino', motto: 'El fuego que no se apaga', perks: ['Cada impacto quema: +35 % de daño en 4 s'], mods: { burn: 0.35 }, pattern: 'cruz', sail: '#5b2a63', accent: '#d9b04a', paint: '#4a2452' },
  aragon: { id: 'aragon', name: 'Corona de Aragón', motto: 'Casco de roble, brazos de hierro', perks: ['Casco +30 % y daño +8 %', 'Reparación el doble de rápida'], mods: { hp: 1.3, regen: 2, dmg: 1.08 }, pattern: 'barras', sail: '#d9ab3c', accent: '#a8231f', paint: '#8a5a1e' },
  almohade: { id: 'almohade', name: 'Califato almohade', motto: 'Llegar antes, irse con todo', perks: ['Velocidad y giro +18 %', 'Botín flotante +30 %'], mods: { speed: 1.18, turn: 1.18, loot: 1.3 }, pattern: 'estrella', sail: '#dfe3d6', accent: '#1f6b4a', paint: '#1d5140' },
  pirata: { id: 'pirata', name: 'Hermandad pirata', motto: '', perks: [], mods: {}, pattern: 'calavera', sail: '#26242a', accent: '#c9c2b2', paint: '#241f22' },
  mercante: { id: 'mercante', name: 'Mercaderes', motto: '', perks: [], mods: {}, pattern: 'lisa', sail: '#cbbd9e', accent: '#7d6a4a', paint: '#5c4a30' },
};
export const PLAYABLE: FactionId[] = ['noruega', 'genova', 'venecia', 'bizancio', 'aragon', 'almohade'];

/** Rango de un barco y de su receta, de más corriente a más raro. */
export type Rank = 'comun' | 'raro' | 'epico' | 'legendario' | 'mitico' | 'unico';
export const RANKS: Record<Rank, { name: string; color: string }> = {
  comun: { name: 'Común', color: '#b9c4be' }, raro: { name: 'Raro', color: '#5fb4e8' }, epico: { name: 'Épico', color: '#c08bf0' }, legendario: { name: 'Legendario', color: '#f0bd4d' }, mitico: { name: 'Mítico', color: '#ff6f61' }, unico: { name: 'Único', color: '#4fe3a4' },
};
/** Lo que sueltan los señores del mar y la Reina Negra, lo que se compra en las islas de comercio y lo que solo aparece persiguiendo a la Esmeralda Negra. */
export type MatId = 'ambar' | 'fuego' | 'plata' | 'alma' | 'caldera' | 'corona' | 'perla' | 'cedro' | 'azufre' | 'seda' | 'acero' | 'jiron' | 'doblon' | 'astilla';
export const MATS: { id: MatId; name: string; color: string; from: string }[] = [
  { id: 'ambar', name: 'Ámbar de tormenta', color: '#e9a23b', from: 'El Jarl de Ámbar, en la Ruta del Ámbar' },
  { id: 'fuego', name: 'Fuego eterno', color: '#ff6a2a', from: 'La Salamandra, en el Mar de las Galeras' },
  { id: 'plata', name: 'Plata de corso', color: '#cfd8de', from: 'La Viuda Roja, en el Golfo de los Galeones' },
  { id: 'alma', name: 'Farol de ánimas', color: '#6fe3b4', from: 'El Holandés Errante, en el Mar Maldito' },
  { id: 'caldera', name: 'Corazón de caldera', color: '#d9683c', from: 'El Yunque, en las Rutas del Carbón' },
  { id: 'corona', name: 'Esquirla de la corona negra', color: '#a89ad6', from: 'La Reina Negra' },
  { id: 'perla', name: 'Perla del abismo', color: '#9ad7ea', from: 'El Ahogado, en el Mar de los Sargazos' },
  { id: 'cedro', name: 'Tablones de cedro', color: '#c98a52', from: 'Se compran en la Isla del Cedro, al borde de la Ruta del Ámbar' },
  { id: 'azufre', name: 'Azufre', color: '#e8dc4a', from: 'Se compra en la Isla del Azufre, en las Aguas de la Pólvora' },
  { id: 'seda', name: 'Velas de seda', color: '#f0a8c4', from: 'Se compran en la Isla de la Seda, en el Golfo de los Galeones' },
  { id: 'acero', name: 'Planchas de acero', color: '#8fb4d0', from: 'Se compran en la Isla de la Fragua, en la Línea de Batalla' },
  { id: 'jiron', name: 'Jirón de vela negra', color: '#6fd6a8', from: 'Flota a la deriva en cualquier mar: busca una luz verde entre la bruma' },
  { id: 'doblon', name: 'Doblón sin rostro', color: '#c9d18a', from: 'Lo llevan los Desertores de la Esmeralda, que te siguen de mar en mar' },
  { id: 'astilla', name: 'Astilla de la quilla', color: '#2fb47c', from: 'En el fondo, por donde pasó la Esmeralda. Quédate dentro del círculo hasta que suba' },
];
/** Barco de receta: solo lo lleva el jugador. Sus números multiplican los del mejor barco de línea que tengas, así que no se queda viejo. */
export interface Special {
  /** Barco de línea que hace falta para armarlo y materiales de la receta. */
  need: number; mats: Partial<Record<MatId, number>>;
  hp: number; speed: number; turn: number; ram: number; dmg: number;
  gold?: number; loot?: number; burn?: number; regen?: number; /** Multiplica el daño que recibe. */ armor?: number; /** Parte de los disparos que lo atraviesan sin hacerle nada. */ ghost?: number;
  /** Lanzadores fijos. */ own?: 'misil' | 'torpedo' | 'arpon'; /** Puede sumergirse. */ dive?: boolean;
  /** No se compra: te lo entregan al reunir los materiales. El texto dice dónde. Hasta saber la receta no aparece en ninguna lista. */ gift?: string;
  /** Maldito: nada le hace daño ni lo frena, los barcos menores huyen de él y lleva dos definitivas propias. */ curse?: boolean; /** Metros por segundo que alcanza como poco. */ top?: number;
  trait: string;
}
export interface ShipClass {
  id: string; rank: Rank; special?: Special;
  name: string; era: string; blurb: string; cost: number;
  hp: number; speed: number; turn: number; accel: number; mass: number;
  guns0: number; gunsMax: number; /** Piezas de más por banda que se le pueden comprar aparte, solo a este casco. */ extra: number; ram: number;
  /** Calibre que aguanta el casco: multiplica el daño de cada pieza. */
  pow: number;
}
const LINEA: ShipClass[] = [
  { id: 'barca', rank: 'comun', name: 'Barca de remos', era: 'Siglo XII', blurb: 'Dos palas, un casco con goteras y muchas ganas.', cost: 0, hp: 40, speed: 6.2, turn: 0.95, accel: 1.5, mass: 1, guns0: 1, gunsMax: 1, extra: 0, ram: 5, pow: 1 },
  { id: 'falucho', rank: 'comun', name: 'Falucho', era: 'Siglo XII', blurb: 'Tu primera vela. Ya no llegas cansado a la pelea.', cost: 55, hp: 120, speed: 8.2, turn: 0.8, accel: 1.35, mass: 3, guns0: 1, gunsMax: 2, extra: 1, ram: 14, pow: 1 },
  { id: 'snekkja', rank: 'comun', name: 'Snekkja', era: 'Siglo XII', blurb: 'Casco nórdico tingladillo, remeros y vela cuadra.', cost: 145, hp: 330, speed: 10.2, turn: 0.68, accel: 1.25, mass: 9, guns0: 2, gunsMax: 4, extra: 2, ram: 42, pow: 1 },
  { id: 'knarr', rank: 'raro', name: 'Knarr', era: 'Siglo XII', blurb: 'El mercante de los nórdicos, armado: más manga, más bordo y sitio para catapultas.', cost: 1700, hp: 640, speed: 10.5, turn: 0.6, accel: 1.1, mass: 16, guns0: 2, gunsMax: 5, extra: 2, ram: 74, pow: 1 },
  { id: 'coca', rank: 'raro', name: 'Coca', era: 'Siglo XIII', blurb: 'Panzuda y alta, con castillos para tu artillería.', cost: 15000, hp: 1250, speed: 10.9, turn: 0.52, accel: 0.98, mass: 26, guns0: 3, gunsMax: 6, extra: 5, ram: 140, pow: 1 },
  { id: 'galera', rank: 'raro', name: 'Galera', era: 'Siglo XIV', blurb: 'Remos y velas latinas. El espolón vuelve a mandar.', cost: 140000, hp: 3400, speed: 13.2, turn: 0.5, accel: 1.1, mass: 46, guns0: 4, gunsMax: 7, extra: 7, ram: 480, pow: 1 },
  { id: 'carraca', rank: 'epico', name: 'Carraca', era: 'Siglo XV', blurb: 'Tres palos y las primeras bombardas de la mar.', cost: 750000, hp: 10000, speed: 13.4, turn: 0.42, accel: 0.8, mass: 95, guns0: 5, gunsMax: 9, extra: 9, ram: 1150, pow: 1 },
  { id: 'galeon', rank: 'epico', name: 'Galeón', era: 'Siglo XVI', blurb: 'Dos cubiertas de cañones y un castillo de popa dorado.', cost: 8500000, hp: 32000, speed: 14.6, turn: 0.38, accel: 0.75, mass: 170, guns0: 8, gunsMax: 16, extra: 14, ram: 3300, pow: 1 },
  { id: 'navio', rank: 'epico', name: 'Navío de tres puentes', era: 'Siglo XVIII', blurb: 'Tres cubiertas y más de cien bocas: la línea de batalla es tuya.', cost: 140000000, hp: 110000, speed: 15.4, turn: 0.36, accel: 0.75, mass: 340, guns0: 14, gunsMax: 26, extra: 20, ram: 11000, pow: 1 },
  { id: 'vapor', rank: 'legendario', name: 'Fragata de vapor', era: 'Siglo XIX', blurb: 'Ruedas de paletas y caldera. El viento ya no decide.', cost: 2200000000, hp: 340000, speed: 17, turn: 0.38, accel: 0.95, mass: 380, guns0: 14, gunsMax: 27, extra: 18, ram: 34000, pow: 1.35 },
  { id: 'blindada', rank: 'legendario', name: 'Fragata blindada', era: '1865', blurb: 'Planchas de hierro sobre el roble y una hélice bajo la popa.', cost: 22000000000, hp: 1.05e6, speed: 17.6, turn: 0.35, accel: 0.85, mass: 560, guns0: 14, gunsMax: 28, extra: 22, ram: 120000, pow: 1.8 },
  { id: 'acorazado', rank: 'legendario', name: 'Acorazado', era: '1910', blurb: 'Acero de proa a popa y torres que apuntan solas a cualquier banda.', cost: 660000000000, hp: 3.3e6, speed: 19, turn: 0.34, accel: 0.85, mass: 900, guns0: 10, gunsMax: 20, extra: 18, ram: 380000, pow: 3.4 },
  { id: 'leviatan', rank: 'mitico', name: 'Leviatán', era: 'Fuera de su tiempo', blurb: 'El mayor barco que nadie botará nunca. Los piratas aún no lo saben.', cost: 2700000000000, hp: 1.05e7, speed: 20.5, turn: 0.33, accel: 0.85, mass: 1400, guns0: 12, gunsMax: 24, extra: 24, ram: 1.3e6, pow: 4 },
];
/** Último barco de línea: los que se compran con oro. Detrás van los de receta. */
export const LAST = LINEA.length - 1;
const X = (id: string, rank: Rank, name: string, era: string, blurb: string, cost: number, guns0: number, gunsMax: number, extra: number, special: Special): ShipClass => { const b = LINEA[special.need]; return { id, rank, special, name, era, blurb, cost, hp: b.hp * special.hp, speed: b.speed * special.speed, turn: b.turn * special.turn, accel: b.accel, mass: b.mass, guns0, gunsMax, extra, ram: b.ram * special.ram, pow: b.pow * special.dmg }; };
/** Barcos de receta. Las partidas guardan su número: los nuevos, siempre al final. */
const RECETAS: ShipClass[] = [
  X('jabeque', 'raro', 'Jabeque', 'Siglo XV', 'Tres velas latinas y quince remos por banda. Nadie lo alcanza y nadie lo ve venir.', 32000, 3, 7, 6, { need: 4, mats: { ambar: 1, cedro: 2 }, hp: 0.95, speed: 1.28, turn: 1.4, ram: 1, dmg: 1.05, loot: 1.35, trait: 'Muy rápido y botín flotante +35 %' }),
  X('drakkar', 'raro', 'Drakkar del Ámbar', 'Saga antigua', 'La proa de un dios viejo. Lo que toca, lo parte.', 300000, 4, 4, 5, { need: 5, mats: { ambar: 2, cedro: 2 }, hp: 1.15, speed: 1.15, turn: 1.2, ram: 2.6, dmg: 0.95, regen: 0.002, trait: 'Embestida ×2,6 y madera que se cierra sola' }),
  X('galeaza', 'epico', 'Galeaza del Fuego', 'Siglo XVI', 'Una fortaleza a remo con braseros que no se apagan ni bajo el agua.', 1700000, 5, 7, 8, { need: 6, mats: { fuego: 2, azufre: 2 }, hp: 1.3, speed: 1.02, turn: 1, ram: 1.5, dmg: 1.1, burn: 0.6, trait: 'Cada impacto quema: +60 % de daño en 4 s' }),
  X('bergantin', 'epico', 'Bergantín de la Viuda', 'Siglo XVII', 'Barco de corso, de los que vuelven siempre con la bodega llena.', 19000000, 7, 9, 9, { need: 7, mats: { plata: 2, seda: 2 }, hp: 1.05, speed: 1.22, turn: 1.3, ram: 1, dmg: 1.15, gold: 1.35, loot: 1.3, trait: 'Oro +35 % y botín flotante +30 %' }),
  X('holandes', 'legendario', 'Holandés Errante', 'Fuera del tiempo', 'Lleva siglos hundido. A él no se lo han dicho.', 320000000, 14, 26, 20, { need: 8, mats: { alma: 3, seda: 1 }, hp: 1.2, speed: 1.12, turn: 1.15, ram: 1.2, dmg: 1.2, ghost: 0.3, regen: 0.003, trait: 'Tres de cada diez disparos lo atraviesan' }),
  X('monitor', 'legendario', 'Monitor', '1862', 'Casi no asoma del agua: una coraza, dos torres y mucho humo.', 45000000000, 4, 4, 6, { need: 10, mats: { caldera: 2, acero: 2 }, hp: 1.35, speed: 0.98, turn: 1.25, ram: 1.4, dmg: 1.25, armor: 0.6, trait: 'Recibe un 40 % menos de daño' }),
  X('lanzamisiles', 'legendario', 'Crucero lanzamisiles', 'De otro siglo', 'Los planos hablan de flechas que buscan solas su blanco. La herrera jura que funcionan.', 1300000000000, 4, 4, 6, { need: 11, mats: { caldera: 2, azufre: 3, corona: 1 }, hp: 1.05, speed: 1.18, turn: 1.15, ram: 0.8, dmg: 0.75, own: 'misil', trait: 'Ocho misiles que persiguen al enemigo, a cualquier banda' }),
  X('submarino', 'mitico', 'Nautilo', 'Nadie sabe cuándo', 'El único barco que se hunde cuando quiere.', 3300000000000, 1, 1, 0, { need: 11, mats: { perla: 2, acero: 2, corona: 1 }, hp: 0.9, speed: 1.15, turn: 1.35, ram: 1.6, dmg: 0.35, own: 'torpedo', dive: true, trait: 'Se sumerge: nadie te ve ni te da. Torpedos a proa' }),
  X('esmeralda', 'unico', 'Esmeralda Negra', 'Fuera del tiempo', 'Hizo un trato para no hundirse nunca. El mar todavía espera cobrarlo.', 0, 1, 1, 0, { need: 8, mats: { jiron: 4, doblon: 3, astilla: 2 }, hp: 1, speed: 1.5, turn: 1.5, ram: 2.4, dmg: 1, own: 'arpon', dive: true, curse: true, top: 30, gift: 'Te espera en la Isla de la Tortuga', trait: 'Indestructible y el más rápido. Se sumerge, espanta a los menores y tira arpones de ánimas' }),
];
export const SHIPS: ShipClass[] = [...LINEA, ...RECETAS];
/** Barco de línea al que equivale un casco: manda en todo lo que depende del tamaño. */
export const caste = (cls: number) => SHIPS[cls].special?.need ?? cls;
/** Andanada de los lanzadores fijos: `power` son segundos del daño del barco de línea que reparte cada salva. */
export const OWN = { misil: { name: 'Misiles', n: 8, reload: 10, power: 6, range: 1.7, speed: 62 }, torpedo: { name: 'Torpedos', n: 4, reload: 7, power: 7.5, range: 1.15, speed: 36 }, arpon: { name: 'Arpones de ánimas', n: 6, reload: 4.2, power: 7.5, range: 1.25, speed: 78 } } as const;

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

/** Tipos de pieza que se colocan a mano. Todas salen del arma comprada: suben con ella y solo cambian el reparto. */
export type PieceId = 'serie' | 'ballesta' | 'catapulta' | 'fuego' | 'falconete';
export interface PieceKind {
  id: PieceId; name: string; desc: string;
  /** Arma del arsenal con la que se desbloquea. */
  from: number;
  /** Multiplicadores sobre el arma comprada. */
  dmg: number; reload: number; range: number; spread: number;
  /** Radianes que cubre a cada lado de hacia donde mira. */
  arc: number;
  /** Tira por alto: ni los palos ni otras piezas le tapan el tiro. */
  lob?: boolean;
  /** Daño en llamas de más y metros a los que salpica la mitad del golpe. */
  burn?: number; splash?: number;
  /** Dibujo y proyectil propios; sin ellos, los del arma comprada. */
  look?: number; shot?: ShotKind; size?: number;
}
export const PIECES: PieceKind[] = [
  { id: 'serie', name: 'Pieza del arsenal', desc: 'El arma que tienes comprada. La única que cabe bajo cubierta.', from: 1, dmg: 1, reload: 1, range: 1, spread: 1, arc: 1.12 },
  { id: 'ballesta', name: 'Ballesta pesada', desc: 'Pega menos, pero llega más lejos, no se desvía y recarga en un suspiro.', from: 3, dmg: 0.55, reload: 0.6, range: 1.15, spread: 0.5, arc: 1.3, look: 3, shot: 'lanza', size: 1.1 },
  { id: 'catapulta', name: 'Catapulta', desc: 'Lenta y brutal. Tira por encima de todo y salpica a los barcos de al lado.', from: 4, dmg: 2.2, reload: 1.9, range: 0.9, spread: 1.3, arc: 0.6, lob: true, splash: 18, look: 4, shot: 'roca', size: 1.6 },
  { id: 'fuego', name: 'Fuego griego', desc: 'De cerca y por alto. Lo que toca se queda ardiendo.', from: 5, dmg: 0.6, reload: 1, range: 0.7, spread: 1.1, arc: 0.9, lob: true, burn: 0.9, look: 4, shot: 'fuego', size: 1.2 },
  { id: 'falconete', name: 'Pedrero', desc: 'Ligero y en horquilla: dispara a cualquier lado, con menos daño.', from: 6, dmg: 0.32, reload: 0.75, range: 0.8, spread: 1, arc: Math.PI, look: 5, shot: 'bala', size: 0.75 },
];
export const pieceOf = (id: PieceId) => PIECES.find(p => p.id === id)!;
/** Pieza colocada: metros desde el centro del barco (z hacia proa) y rumbo en pasos de 15 grados (0 proa, 6 la banda de x positiva).
 *  `d` es la cubierta: 0 al aire libre, 1 y 2 en las portas de abajo, donde x solo dice la banda. */
export interface Piece { k: PieceId; x: number; z: number; a: number; d: number }
export const STEP = Math.PI / 12;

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

export type UpgradeId = 'casco' | 'espolon' | 'carpintero' | 'piezas' | 'potencia' | 'cadencia' | 'alcance' | 'velas' | 'timon' | 'remos' | 'botin' | 'garfios' | 'punteria' | 'catalejo' | 'cartas' | 'bitacora' | 'artilleros' | 'maestria' | PortUpgradeId;
export type PortUpgradeId = 'cuadernas' | 'bombas' | 'carena' | 'polvora' | 'mechas' | 'brea' | 'fletes' | 'seguros' | 'rutas' | 'virada' | 'senales' | 'coraje';
export interface Upgrade {
  id: UpgradeId; station: Station; name: string; desc: string;
  base: number; growth: number; max: number; perTier?: number;
  /** Niveles de más que abre cada mar de los de más allá de la calavera. */
  deep?: number;
  /** Efecto legible en el nivel n. */
  fmt: (n: number) => string;
}
/** Parte de la cadencia que mantienen las piezas cuando nadie da la orden. */
export const autoRate = (n: number) => (n > 0 ? 0.4 + (0.6 * (n - 1)) / 9 : 0);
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
  { id: 'artilleros', station: 'arsenal', name: 'Fuego a discreción', desc: 'Las piezas disparan solas a lo que tengan a tiro.', base: 260, growth: 3.3, max: 10, fmt: n => n ? `solas al ${Math.round(autoRate(n) * 100)} % de su ritmo` : 'a mano' },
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
/** Las dos definitivas de la Esmeralda Negra. Sustituyen a la del bando mientras la llevas. */
export const MALDICIONES: { id: 'garganta' | 'fondo'; name: string; desc: string; dur: number }[] = [
  { id: 'garganta', name: 'La Garganta', desc: 'El mar se abre donde miras, arrastra a los barcos y se los traga.', dur: 9 },
  { id: 'fondo', name: 'Lo que duerme debajo', desc: 'Tentáculos del fondo agarran a los barcos que te rodean y los estrujan.', dur: 8 },
];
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

/** Señores del mar: uno por mar señalado. Salen cuando llevas `LORD_AFTER` hundidos allí en un viaje, y navegan en el barco cuya receta pide lo que sueltan. */
export interface Lord { id: MatId; sea: number; kind: EnemyKind; line: string }
export const LORD_AFTER = 4;
export const LORDS: Lord[] = ([
  ['ambar', 2, 'El Jarl de Ámbar', 14, 4, 0.3, 'noruega', 'embiste', 'Quiere tu proa para su salón'],
  ['fuego', 4, 'La Salamandra', 15, 6, 0.4, 'bizancio', 'andanada', 'El mar arde a su paso'],
  ['plata', 6, 'La Viuda Roja', 16, 9, 0.35, 'pirata', 'andanada', 'Cobra las deudas de su marido'],
  ['alma', 7, 'El Holandés Errante', 17, 16, 0.9, 'pirata', 'andanada', 'Nadie a bordo respira'],
  ['caldera', 9, 'El Yunque', 18, 4, 0.5, 'genova', 'andanada', 'Las balas rebotan en su coraza'],
  ['perla', 12, 'El Ahogado', 12, 20, 0.95, 'pirata', 'andanada', 'Ha subido del fondo a por ti'],
] as const).map(([id, sea, name, cls, guns, age, faction, behave, line]) => { const r = ZONES[sea].kinds[0][0]; return { id, sea, line, kind: { ...r, name, cls, guns, age, faction, behave, hp: r.hp * 8, dmg: (r.dmg * r.guns * 1.35) / guns, speed: r.speed * 1.12, range: r.range * 1.1, gold: r.gold * 0.45, scale: 1.08 } }; });
/** Vida de un señor según la potencia con la que llegas: unos tres cuartos de minuto de fuego. */
export const lordHp = (l: Lord, dps: number) => Math.min(l.kind.hp * 4, Math.max(l.kind.hp * 0.7, dps * 24));

/** Segundos de fuego certero que aguanta un barco medio frente a otro de su mar: el mando único de lo que duran las batallas entre barcos de la IA. */
export const CLASH = 30;
ZONES.forEach(z => { const K = z.kinds.map(q => q[0]), A = K.filter(k => k.weapon && k.behave !== 'huye'), avg = (L: number[]) => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length), hp = avg(K.map(k => k.hp)), dps = avg(A.map(k => (k.dmg * k.guns) / (WEAPONS[k.weapon].reload * 1.7))); A.forEach(k => (k.clash = hp / dps / CLASH)); });
/** Parte del botín flotante que deja un barco hundido por otro: el que llega primero se lo lleva. */
export const WRECK_LOOT = 0.5;
/** La Reina Negra y los señores del mar van solo contigo. */
export const isBoss = (k: EnemyKind) => k.name === BOSS.name || LORDS.some(l => l.kind.name === k.name);
/** ¿Ataca `a` a `b`? Pelean bandos distintos y también las bandas piratas entre sí. El que huye no ataca a nadie y con la Reina Negra no se mete ninguno. */
export const preys = (a: EnemyKind, b: EnemyKind) => a.behave !== 'huye' && !isBoss(a) && !isBoss(b) && (a.faction !== b.faction || (a.faction === 'pirata' && a.name !== b.name));

/** La isla de los piratas: rumbo fijo desde casa. */
export const PIRATE_ISLAND = { x: 4860, z: 9990, r: 210 };
/** La isla de los maestros: la única habitada que no es tuya. */
export const MASTERS_ISLAND = { x: -1130, z: 1190, r: 215 };
/** Isla de la Tortuga: refugio de piratas, a mar abierto. */
export const TORTUGA = { x: -3000, z: 2240, r: 190 };
/** Islas de comercio: se atraca al costado y se compra el material con oro. `cell` es la isla del archipiélago en la que están y x, z su centro. */
export interface Market { id: MatId; name: string; line: string; port: PortKind; cell: [number, number]; x: number; z: number; cost: number }
export const MARKETS: Market[] = [
  { id: 'cedro', name: 'Isla del Cedro', line: 'Huele a serrín desde media milla', port: 'dique', cell: [1, 0], x: 954.6, z: -240.1, cost: 3000 },
  { id: 'azufre', name: 'Isla del Azufre', line: 'Aquí nadie enciende la pipa', port: 'polvorin', cell: [2, 3], x: 2150.6, z: 2853.5, cost: 120000 },
  { id: 'seda', name: 'Isla de la Seda', line: 'Telas que pesan menos que el viento', port: 'lonja', cell: [0, 4], x: -74.2, z: 4044.9, cost: 1500000 },
  { id: 'acero', name: 'Isla de la Fragua', line: 'Los hornos no se apagan ni de noche', port: 'pilotos', cell: [1, 7], x: 1114.8, z: 6617.5, cost: 3e9 },
];
export const DOCK = { x: 0, z: 42, r: 34 };

/** Metros por segundo a nudos. */
export const knots = (v: number) => v * 1.94384;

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
