import './ui/style.css';
import fondo from './ui/carga/fondo.webp';
import agua1 from './ui/carga/agua1.webp';
import agua2 from './ui/carga/agua2.webp';
import pirata from './ui/carga/pirata.webp';
import navio from './ui/carga/navio.webp';
import { Game } from './game/game';
import { Ui } from './ui/ui';
import { Bot, coldShaders, shot } from './dev';

const dev = new URLSearchParams(location.search).has('dev');
if (dev && location.search.includes('frio')) coldShaders();
// Sin zoom de página: el iPhone no hace caso al viewport, así que el pellizco se corta aquí. Galería y taller leen los dedos por su cuenta y siguen acercando.
for (const k of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(k, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
const carga = document.createElement('div'); carga.id = 'carga';
carga.innerHTML = `<div class="lamina">${[[fondo, 'fondo'], [fondo, 'nubes'], [agua1, 'agua'], [agua2, 'agua b'], [pirata, 'pirata'], [navio, 'navio']].map(([src, k]) => `<img src="${src}" class="${k}" alt="">`).join('')}<i class="sol"></i><i class="lumbre"></i>${[[15, 62, 3, 27], [18, 61, 9, 34], [21, 63, 5, 24], [23, 62, 12, 37], [26, 63, 7, 30], [28, 62, 14, 26], [20, 60, 11, 41]].map(([x, y, dx, dy], i) => `<i class="pavesa" style="left:${x}%;top:${y}%;--x:${dx}vh;--y:-${dy}vh;animation-delay:${-i * 1.37}s"></i>`).join('')}</div><h1>Mareas<br>de Hierro</h1><div class="avance"><p>Llenando el mar</p><i><b></b></i></div>`; document.body.append(carga);
const paint = () => new Promise<void>(ok => { const id = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(id); setTimeout(ok, 0); }); });
async function main() {
  await paint(); await Promise.race([document.fonts.load("600 40px 'Grenze Gotisch Variable'"), new Promise(o => setTimeout(o, 1500))]);
  if (!document.createElement('canvas').getContext('webgl2')) { carga.querySelector('p')!.textContent = 'Este navegador no tiene WebGL2. Prueba con Chrome, Edge o Firefox al día.'; return; }
  const g = new Game(document.getElementById('c') as HTMLCanvasElement), ui = new Ui(g), bar = carga.querySelector('b')!, txt = carga.querySelector('p')!; let i = 0; for (const s of g.boot()) { txt.textContent = s; bar.style.width = `${(++i / 7) * 100}%`; await paint(); await Promise.race([g.compiled, new Promise(o => setTimeout(o, 15000))]); } g.ready();
  const dbg = { g, ui, pause: false, run(n: number, dt = 1 / 60, each?: () => void) { for (let k = 0; k < n; k++) { each?.(); g.update(dt); ui.frame(dt); } g.render(); return g.r.info.render.triangles; } }; (window as unknown as { G: typeof dbg }).G = dbg;
  const size = () => { g.resize(); ui.hud.resize(); }; size(); addEventListener('resize', size); g.setMode('titulo');
  // Para desarrollar: ?dev da oro con la tecla O, el piloto automático (G.bot) y capturas (shot).
  if (dev) { void import('./devtools').then(m => m.tools()); (dbg as unknown as { bot: Bot }).bot = new Bot(g); (window as unknown as { shot: (n: string) => Promise<string> }).shot = n => shot(g, n); }
  if (dev) addEventListener('keydown', e => { if (e.code === 'KeyO') { g.save.gold = g.save.gold * 10 + 1000; ui.gold(true); if (g.mode === 'puerto') ui.drawDock(); } });
  let last = performance.now(), slow = 0, warm = 0; g.r.setAnimationLoop(now => { const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)), raw = now - last; last = now; if (dbg.pause) return; g.fps += (1000 / Math.max(1, raw) - g.fps) * 0.05; g.frame(dt); ui.frame(dt);
    // Si el equipo no llega, baja un punto los gráficos él solo.
    warm += dt; if (warm > 8 && document.visibilityState === 'visible' && raw < 250) { slow = raw > 27 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 5 && g.save.settings.quality > 0) { slow = 0; warm = 0; g.save.settings.quality--; g.applySettings(); ui.toast('He bajado los gráficos para que vaya fluido'); } } });
  performance.mark('listo'); setTimeout(() => { carga.classList.add('fin'); setTimeout(() => carga.remove(), 1000); }, 150);
}
const errs: string[] = []; if (dev) { (window as unknown as { errs: string[] }).errs = errs; const o = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 900)); o(...a); }; addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push(String(e.reason))); }
void main();
