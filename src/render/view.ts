import type { PerspectiveCamera } from 'three';
/** En vertical el campo de visión se abre para que quepa el barco a lo ancho. Recibe y devuelve grados. */
export function tallFov(fov: number, aspect: number) {
  if (aspect >= 1) return fov; return (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(aspect, 0.4) ** -0.6) * 360) / Math.PI;
}
/** Desplaza la imagen para dejar sitio al panel (k = fracción del ancho que tapa a la derecha; ky = fracción del alto que tapa abajo). setViewOffset también cambia cam.aspect, así que
 *  hay que darle el tamaño real: con otra proporción la escena sale achatada y se queda así al quitar el desplazamiento. */
export function panelShift(cam: PerspectiveCamera, w: number, h: number, k: number, ky = 0) {
  if (k > 0.002 || ky > 0.002) cam.setViewOffset(w, h, k * w * 0.5, ky * h * 0.5, w, h); else { cam.aspect = w / h; cam.clearViewOffset(); }
}
