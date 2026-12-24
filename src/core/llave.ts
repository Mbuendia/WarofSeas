// Combinación secreta que abre el modo de pruebas desde la portada. Aquí solo está su huella: la combinación no se escribe en el código.
/** Segundos que se puede tardar entre un gesto y el siguiente. */
const PAUSA = 3;
/** Junta los últimos gestos y avisa cuando los que acaban de hacerse son la combinación. */
export class Llave {
  private L: string[] = []; private t = -1e9;
  /** `n` gestos cuya huella es `hash`. */
  constructor(private n: number, private hash: string) {}
  /** Un gesto más, en el segundo `t`. */
  async gesto(g: string, t: number): Promise<boolean> { if (t - this.t > PAUSA) this.L = []; this.t = t; this.L.push(g); if (this.L.length > this.n) this.L.shift(); return this.L.length === this.n && (await huella(this.L)) === this.hash; }
}
/** Huella de una lista de gestos; vacía si el navegador no sabe calcularla. */
export async function huella(L: string[]): Promise<string> { if (!globalThis.crypto?.subtle) return ''; const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mareas:' + L.join(' '))); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
/** Nombre de una tecla, con Mayús delante si está apretada. Las modificadoras solas no cuentan. */
export const tecla = (e: { code: string; shiftKey: boolean }) => (/^(Shift|Control|Alt|Meta|CapsLock)/.test(e.code) ? '' : (e.shiftKey ? 'S+' : '') + e.code);
/** Tercio de la pantalla que se toca (0, 1 o 2), solo en la mitad de arriba. */
export const tercio = (x: number, y: number, w: number, h: number) => (y > h / 2 ? '' : 'T' + Math.min(2, Math.floor((x / w) * 3)));
