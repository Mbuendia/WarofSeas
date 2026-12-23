import type { PerspectiveCamera } from 'three';
/** Desplaza la imagen para dejar sitio al panel (k = fracción del ancho). setViewOffset también cambia cam.aspect, así que
 *  hay que darle el tamaño real: con otra proporción la escena sale achatada y se queda así al quitar el desplazamiento. */
export function panelShift(cam: PerspectiveCamera, w: number, h: number, k: number) {
  if (k > 0.002) cam.setViewOffset(w, h, k * w * 0.5, 0, w, h); else { cam.aspect = w / h; cam.clearViewOffset(); }
}
