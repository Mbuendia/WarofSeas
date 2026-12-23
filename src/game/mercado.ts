import { MARKETS, MATS, type Market } from '../core/config';
import { missing } from '../core/guia';
import { buyMat } from '../core/state';
import { Outpost, findSite } from '../world/outpost';
import type { Game } from './game';
import type { Vessel } from './vessel';

const q = { x: 0, z: 0 };
/** Islas de comercio: un muelle con mercaderes donde se compran materiales sin pelear con nadie. */
export class Mercado {
  /** Muelles levantados, en el orden de MARKETS. */
  posts: { m: Market; o: Outpost }[] = []; /** Muelle al que puedes arrimarte ahora. */ at: Market | null = null; private told = new Set<string>();
  constructor(private g: Game) {}
  get outs() { return this.posts.map(p => p.o); }
  /** Levanta los muelles. En una isla donde ya fundaste un puerto, el mercado se pone en otra orilla. */
  load() {
    const g = this.g, near = (s: { x: number; z: number }) => Math.min(1e9, ...g.save.ports.map(p => Math.hypot(p.x - s.x, p.z - s.z)));
    this.posts = MARKETS.map((m, i) => {
      const c = g.arch.cell(...m.cell)!, a0 = Math.atan2(-c.x, -c.z), L = [0, Math.PI, Math.PI / 2, -Math.PI / 2].map(a => findSite(g.arch, c, c.x + Math.sin(a0 + a) * c.r * 2, c.z + Math.cos(a0 + a) * c.r * 2)), s = L.find(x => near(x) > 130) ?? L.sort((x, y) => near(y) - near(x))[0], old = this.posts[i];
      if (old && Math.hypot(old.o.p.x - s.x, old.o.p.z - s.z) < 1) return old; old?.o.dispose();
      const o = new Outpost({ k: m.port, ...s }, c, g.arch, 'mercante', 76, 1); o.root.visible = false; g.scene.add(o.root); o.root.updateMatrixWorld(true); return { m, o };
    });
  }
  look(p: Vessel) { this.at = null; if (this.g.lastCombat < 3) return; for (const { m, o } of this.posts) { this.g.ports.berth(o, q); const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); if (d < 46 + p.L * 0.55) { this.at = m; return; } if (d < 560 && !this.told.has(m.id)) { this.told.add(m.id); const w = missing(this.g.save).some(x => x.id === m.id); this.g.ui.toast(`${m.name}: aquí se ${/s( |$)/.test(MATS.find(x => x.id === m.id)!.name) ? 'venden' : 'vende'} ${MATS.find(x => x.id === m.id)!.name.toLowerCase()}${w ? ', justo lo que buscas' : ''}`); } } }
  buy(n: number): boolean { const g = this.g, m = this.at; let k = 0; while (m && k < n && buyMat(g.save, m.id)) k++; g.audio.play(k ? 'comprar' : 'no'); if (k) { g.persist(); g.ui.gold(); } return k > 0; }
}
