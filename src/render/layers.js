// Parallax layers pre-painted into cached tiles. Painting watercolor is slow, so every
// layer is rendered once per tile and then blitted each frame.
import { makeCanvas } from './paint.js';

export const TILE = 512;

export class Layer {
  // def: { factor, yMin, yMax, haze, items: [{x, w, draw(ctx)}], lights: [{x,y,r,color,flicker}], paintBg?(ctx,x0,x1) }
  constructor(def) {
    Object.assign(this, { factor: 1, yMin: -400, yMax: 40, haze: 0, items: [], lights: [] }, def);
    this.tiles = new Map();
    this.q = 1;
    this.items.sort((a, b) => (a.z || 0) - (b.z || 0));
  }

  setQuality(q) {
    if (Math.abs(q - this.q) > 0.01) {
      this.q = q;
      this.tiles.clear();
    }
  }

  renderTile(i) {
    const q = this.q;
    const h = this.yMax - this.yMin;
    const c = makeCanvas(TILE * q + 2, h * q);
    const ctx = c.getContext('2d');
    ctx.setTransform(q, 0, 0, q, -i * TILE * q, -this.yMin * q);
    const x0 = i * TILE, x1 = (i + 1) * TILE;
    if (this.paintBg) this.paintBg(ctx, x0, x1);
    for (const it of this.items) {
      if (it.x + (it.w || 0) / 2 + (it.pad ?? 40) < x0 || it.x - (it.w || 0) / 2 - (it.pad ?? 40) > x1) continue;
      ctx.save();
      it.draw(ctx);
      ctx.restore();
    }
    this.tiles.set(i, c);
    return c;
  }

  // ensure tiles for the visible range; prefetch at most `budget` extra tiles
  prepare(lx0, lx1, budget = 1) {
    const a = Math.floor(lx0 / TILE), b = Math.floor(lx1 / TILE);
    for (let i = a; i <= b; i++) if (!this.tiles.has(i)) this.renderTile(i);
    // prefetch neighbours
    for (const i of [b + 1, a - 1, b + 2]) {
      if (budget <= 0) break;
      if (!this.tiles.has(i)) {
        this.renderTile(i);
        budget--;
      }
    }
    // evict far tiles
    for (const k of this.tiles.keys()) if (k < a - 3 || k > b + 4) this.tiles.delete(k);
    return budget;
  }

  // draw with ctx already in "screen units" with origin at ground line, x = 0 at left edge of view
  draw(ctx, camX, viewW) {
    const lx0 = camX * this.factor;
    const a = Math.floor(lx0 / TILE), b = Math.floor((lx0 + viewW) / TILE);
    const h = this.yMax - this.yMin;
    for (let i = a; i <= b; i++) {
      const t = this.tiles.get(i) || this.renderTile(i);
      ctx.drawImage(t, i * TILE - lx0, this.yMin, TILE + 2 / this.q, h);
    }
  }
}
