import type * as THREE from 'three';
import { capitan } from './capitan';
import type { Figura } from './escultura';
import { vencejo } from './vencejo';

/** Los personajes esculpidos del juego. */
const FIGURAS = { capitan, vencejo } satisfies Record<string, (q?: number) => Figura>;
export type Quien = keyof typeof FIGURAS;
/** Cuánto se afloja la malla de lejos. */
const BASTA = 2.6;
/** Las dos mallas de un personaje: la de cerca y la de lejos. */
export const esculpe = (q: Quien): THREE.BufferGeometry[] => [1, BASTA].map(b => FIGURAS[q](b).geometria());
