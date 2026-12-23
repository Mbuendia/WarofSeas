/** Marca de la Isla de la Tortuga: calavera con pañuelo sobre dos tibias cruzadas, en un disco verde. Las de los jefes son una calavera suelta. */
export function tibias(g: CanvasRenderingContext2D, x: number, y: number, r: number, al = 1) {
  g.save(); g.globalAlpha *= al; g.translate(x, y); g.scale(r / 16, r / 16); g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fillStyle = '#0d3a2d'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#63d9a6'; g.stroke();
  g.strokeStyle = g.fillStyle = '#f0e6cd'; g.lineWidth = 2.9; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-9.6 * s, -7.4); g.lineTo(9.6 * s, 9.2); g.stroke(); for (const [a, b] of [[-10.6, -6.2], [-8.6, -9], [10.6, 8], [8.6, 10.8]]) { g.beginPath(); g.arc(a * s, b, 1.9, 0, 7); g.fill(); } }
  g.strokeStyle = '#0d3a2d'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -1.4, 7, 6.6, 0, 0, 7); g.stroke(); g.fill(); g.fillRect(-3.7, 3, 7.4, 5); g.strokeRect(-3.7, 4.6, 7.4, 3.6); g.fillRect(-3.7, 3, 7.4, 4.6);
  g.fillStyle = '#c23a22'; g.beginPath(); g.moveTo(-7.1, -2.8); g.quadraticCurveTo(-6.6, -8.6, 0, -8.6); g.quadraticCurveTo(6.6, -8.6, 7.1, -2.8); g.quadraticCurveTo(0, -5.6, -7.1, -2.8); g.fill();
  g.fillStyle = '#0d3a2d'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(2.8 * s, -0.4, 2, 1.8, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 1.6); g.lineTo(-1, 3.4); g.lineTo(1, 3.4); g.fill(); for (const q of [-1.6, 0.9]) g.fillRect(q, 5.2, 0.8, 2.6); g.restore();
}
