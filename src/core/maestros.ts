import { LORDS, SHIPS, type MatId } from './config';
import { fmt, type Save } from './state';

/** Casas y rincones de la isla de los maestros. */
export type SpotId = 'carpintera' | 'escalda' | 'alquimista' | 'tabernera' | 'enterrador' | 'herrera' | 'cohetera' | 'buzo' | 'faro' | 'campana' | 'pozo';
export interface Need { text: string; now: number; goal: number; /** Se paga en oro al aprenderla. */ pay?: boolean }
export interface Resident {
  id: SpotId; name: string; trade: string; ship: string;
  /** Lo que dice antes de enseñarte la receta, al dártela y cuando ya la sabes. */
  before: string; give: string; after: string; need: (s: Save) => Need;
}
const lord = (id: MatId, goal: number) => (s: Save): Need => { const L = LORDS.find(l => l.id === id)!; return { text: `Hunde ${goal > 1 ? `${goal} veces ` : ''}a ${L.kind.name}`.replace('a El ', 'al ').replace('a La ', 'a la '), now: Math.min(goal, s.lords[id]), goal }; };
export const RESIDENTS: Resident[] = [
  { id: 'carpintera', name: 'Nerea', trade: 'Carpintera de ribera', ship: 'jabeque', before: 'Mis jabeques no son para quien se asusta al primer cañonazo. Demuestra que sabes pelear y hablamos.', give: 'Tienes las manos llenas de astillas: me vale. Toma las plantillas, y no me lo estrelles.', after: 'Quince remos por banda y tres latinas. Si te alcanza alguien, es que te has dormido.', need: s => ({ text: 'Hunde 25 barcos', now: Math.min(25, s.stats.sunk), goal: 25 }) },
  { id: 'escalda', name: 'Yrsa', trade: 'Escalda', ship: 'drakkar', before: 'Hay un cantar sobre un drakkar que partía montañas. Solo se lo canto a quien haya vencido al Jarl, y no por suerte.', give: 'Dos veces. Entonces no fue suerte. Escucha bien, que esto se canta una vez.', after: 'Dicen los viejos: primero mira la luz, después el bronce habla tres veces, y lo hondo te contesta.', need: lord('ambar', 2) },
  { id: 'alquimista', name: 'Teófilo', trade: 'Alquimista', ship: 'galeaza', before: 'La Salamandra me robó la fórmula del fuego que no se apaga. Húndela y te cuento cómo se cría en un brasero.', give: '¡Ardió! ¡Ja! Apunta: resina, nafta y mucho cuidado con las cejas.', after: 'Si la cubierta empieza a oler a azufre, va bien. Si huele a barba quemada, menos.', need: lord('fuego', 1) },
  { id: 'tabernera', name: 'Marisol', trade: 'Tabernera', ship: 'bergantin', before: 'Los planos del bergantín de la Viuda me los dejaron en prenda por una deuda. La deuda sigue ahí, cariño.', give: 'Un placer. Invita la casa. A una.', after: '¿El Buzo? Desde que volvió del fondo no abre a nadie. De noche se le oye contar golpes de campana.', need: s => ({ text: `Paga la deuda: ${fmt(2e6)}`, now: Math.min(2e6, s.gold), goal: 2e6, pay: true }) },
  { id: 'enterrador', name: 'Fray Anselmo', trade: 'Enterrador', ship: 'holandes', before: 'Hay un barco que no me deja cerrar el libro. Mándalo abajo, aunque sea un rato, y te enseño cómo lo armaron.', give: 'Lo he visto apagarse desde aquí arriba. Ten. No rezaba nadie que lo construyera.', after: 'La campana de la ermita es para los que no vuelven. Alguien baja a tocarla y luego se va hacia el pozo.', need: lord('alma', 1) },
  { id: 'herrera', name: 'Bruna', trade: 'Herrera', ship: 'monitor', before: 'Forjo corazas. La del Yunque no es mía y me fastidia. Tráeme la noticia de que se ha hundido.', give: 'Sabía que flotaba de milagro. Esta sí es buena: dos torres y nada que asome.', after: 'Al Buzo le hice yo el traje. Me pagó con una perla que no era de este mar.', need: lord('caldera', 1) },
  { id: 'cohetera', name: 'Lin', trade: 'Cohetera del observatorio', ship: 'lanzamisiles', before: 'Mis flechas buscan solas su blanco. Nadie me cree. Hunde a la Reina Negra y te creeré yo a ti.', give: 'La he visto caer por el catalejo. Llévate los planos: apuntan ellas.', after: 'Desde aquí se ve el faro barrer la casa cerrada. A veces, después, se enciende una luz dentro.', need: s => ({ text: 'Hunde a la Reina Negra', now: s.queen ? 1 : 0, goal: 1 }) },
  { id: 'buzo', name: 'El Buzo', trade: 'No dice su nombre', ship: 'submarino', before: 'Has llamado como se llama abajo. Pasa y no toques nada.', give: 'Yo ya no vuelvo a bajar. Baja tú. Se llama Nautilo y respira poco.', after: 'La perla la guarda el Ahogado, en los Sargazos. Dale recuerdos.', need: () => ({ text: 'Encuentra cómo se llama a su puerta', now: 1, goal: 1 }) },
];
/** Lo que pasa al tocar cada rincón. */
export const CORNERS: Record<'faro' | 'campana' | 'pozo', { name: string; line: string; sound: string }> = {
  faro: { name: 'Faro', line: 'La linterna gira y barre los tejados', sound: 'hierro' },
  campana: { name: 'Campana', line: 'El bronce suena y tarda en callarse', sound: 'campana' },
  pozo: { name: 'Pozo', line: 'El cubo baja. Abajo no hay fondo', sound: 'chapuzon' },
};
export const shipIndex = (id: string) => SHIPS.findIndex(x => x.id === id);
/** Cómo se llama a la puerta del Buzo. */
const CALL: SpotId[] = ['faro', 'campana', 'campana', 'campana', 'pozo'];
export const isOpen = (s: Save) => s.notes.includes('buzo');
/** Toca un rincón: devuelve cuántos pasos van bien. Un fallo empieza de nuevo sin avisar. */
export function knock(step: number, id: SpotId): number { return CALL[step] === id ? step + 1 : CALL[0] === id ? 1 : 0; }
export const answered = (step: number) => step >= CALL.length;

export type Lesson = 'cerrada' | 'sabida' | 'falta' | 'lista';
/** En qué punto está la receta de un vecino. */
export function lesson(s: Save, r: Resident): Lesson { if (r.id === 'buzo' && !isOpen(s)) return 'cerrada'; if (s.recipes.includes(shipIndex(r.ship))) return 'sabida'; const n = r.need(s); return n.now >= n.goal ? 'lista' : 'falta'; }
/** Aprende la receta; si se paga, se paga ahora. */
export function learn(s: Save, r: Resident): boolean { if (lesson(s, r) !== 'lista') return false; const n = r.need(s); if (n.pay) s.gold -= n.goal; s.recipes.push(shipIndex(r.ship)); return true; }
/** ¿Hay alguna receta esperando? */
export const waiting = (s: Save) => RESIDENTS.some(r => !r.need(s).pay && lesson(s, r) === 'lista');
