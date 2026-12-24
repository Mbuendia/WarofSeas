import { Llave, tecla, tercio } from '../core/llave';

const TECLAS = new Llave(10, '853564c5890f33d7cf5d69f712fc2a8b6ce8d6b851ef56ca6d7fbeba0293cefc'), TOQUES = new Llave(9, '892724280ea074b70e030116093371cc5eb0df5dc572f15fec62a115c4eaed15');
/** Escucha la combinación de teclas, o la de toques en el móvil, mientras `lista` diga que sí. */
export function escucha(lista: () => boolean, abre: () => void) {
  let ya = false; const prueba = async (k: Llave, g: string, t: number) => { if (g && !ya && (await k.gesto(g, t / 1000)) && !ya) { ya = true; abre(); } };
  addEventListener('keydown', e => { if (!e.repeat && lista()) void prueba(TECLAS, tecla(e), e.timeStamp); });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && lista() && !(e.target as Element).closest?.('button')) void prueba(TOQUES, tercio(e.clientX, e.clientY, innerWidth, innerHeight), e.timeStamp); });
}
