import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { panelShift } from '../src/render/view';

const forma = (c: PerspectiveCamera, w: number, h: number) => { const o = new Vector3(0, 0, -10).project(c), x = new Vector3(1, 0, -10).project(c), y = new Vector3(0, 1, -10).project(c); return ((x.x - o.x) * w) / ((y.y - o.y) * h); };
it.each([[1440, 810], [1920, 886], [900, 1200]])('un cuadrado se ve cuadrado con y sin panel a %ix%i', (w, h) => {
  const c = new PerspectiveCamera(50, w / h, 0.1, 100); for (const k of [0, 0.33, 0.24, 0.1, 0]) { panelShift(c, w, h, k); c.updateProjectionMatrix(); expect(forma(c, w, h)).toBeCloseTo(1, 5); expect(c.aspect).toBeCloseTo(w / h, 5); }
});
