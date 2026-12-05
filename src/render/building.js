// "Dollhouse" buildings: the facade fades away to reveal a painted interior when the girl
// steps inside (home, bakery corner, community room, masjid).
import { makeCanvas } from './paint.js';
import { approach } from '../core/util.js';

export class Building {
  constructor(def) {
    Object.assign(this, { pad: 30, top: -320, bottom: 40, lights: [], interiorLights: [], open: 0, target: 0, spots: {} }, def);
    this.q = 0;
    this.sprites = null;
  }

  get left() {
    return this.x;
  }
  get right() {
    return this.x + this.w;
  }

  render(q) {
    if (this.sprites && this.q === q) return;
    this.q = q;
    const x0 = this.x - this.pad, w = this.w + this.pad * 2, h = this.bottom - this.top;
    const mk = (fn) => {
      if (!fn) return null;
      const c = makeCanvas(w * q, h * q);
      const g = c.getContext('2d');
      g.setTransform(q, 0, 0, q, -x0 * q, -this.top * q);
      fn(g);
      return c;
    };
    this.sprites = { facade: mk(this.facade), interior: mk(this.interior) };
  }

  update(dt) {
    this.open = approach(this.open, this.target, 3.2, dt);
    if (Math.abs(this.open - this.target) < 0.002) this.open = this.target;
  }

  draw(ctx, q) {
    this.render(q);
    const x0 = this.x - this.pad, w = this.w + this.pad * 2, h = this.bottom - this.top;
    if (this.open > 0.001 && this.sprites.interior) ctx.drawImage(this.sprites.interior, x0, this.top, w, h);
    if (this.open < 0.999 && this.sprites.facade) {
      ctx.globalAlpha = 1 - this.open;
      ctx.drawImage(this.sprites.facade, x0, this.top, w, h);
      ctx.globalAlpha = 1;
    }
  }
}
