// Gouache / watercolor painting helpers. Used mostly while pre-rendering layer tiles,
// so they can afford several translucent passes per shape.
import { rgba, hex, mix, shade, TAU, clamp } from '../core/util.js';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// subdivide a closed polygon and push vertices around for a hand-painted edge
export function wobble(pts, r, amp = 2, seg = 14) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / seg));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([a[0] + (b[0] - a[0]) * t + (r() - 0.5) * amp * 2, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * amp * 2]);
    }
  }
  return out;
}

export function polyPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

// smooth closed curve through points (quadratic midpoints)
export function smoothPath(ctx, pts) {
  const n = pts.length;
  ctx.beginPath();
  const m0 = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  ctx.closePath();
}

// Layered translucent washes: the core "watercolor" look.
export function wash(ctx, r, pts, color, o = {}) {
  const { layers = 4, amp = 2.2, alpha = 0.32, seg = 12, edge = 0.18, smoothEdges = true, base = 0.75 } = o;
  const c = hex(color);
  // solid-ish base so shapes read clearly
  if (base > 0) {
    ctx.fillStyle = rgba(c, base);
    const p = wobble(pts, r, amp * 0.5, seg);
    smoothEdges ? smoothPath(ctx, p) : polyPath(ctx, p);
    ctx.fill();
  }
  for (let i = 0; i < layers; i++) {
    const p = wobble(pts, r, amp, seg);
    const col = mix(c, i % 2 ? shade(c, 0.12) : shade(c, -0.1), r() * 0.6);
    ctx.fillStyle = rgba(col, alpha);
    smoothEdges ? smoothPath(ctx, p) : polyPath(ctx, p);
    ctx.fill();
  }
  if (edge > 0) {
    // darker pigment pooling at the edge
    const p = wobble(pts, r, amp * 0.6, seg);
    ctx.strokeStyle = rgba(shade(c, -0.35), edge);
    ctx.lineWidth = 1.1;
    smoothEdges ? smoothPath(ctx, p) : polyPath(ctx, p);
    ctx.stroke();
  }
}

export function rectPts(x, y, w, h) {
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
}

export function ellipsePts(cx, cy, rx, ry, n = 18, rot = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return out;
}

// soft blob made of overlapping circles: foliage, snow banks, clouds, bushes
export function cluster(ctx, r, cx, cy, w, h, color, o = {}) {
  const { count = 14, alpha = 0.55, light = 0.18, dark = 0.2, size = 0.32 } = o;
  const c = hex(color);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const x = cx + (r() - 0.5) * w;
    const yy = cy + (r() - 0.5) * h * 0.8 + (1 - t) * h * 0.1;
    const rad = Math.min(w, h) * (size + r() * 0.25);
    const col = t > 0.6 ? shade(c, light * r()) : shade(c, -dark * r());
    ctx.fillStyle = rgba(col, alpha);
    ctx.beginPath();
    const pts = ellipsePts(x, yy, rad * (0.9 + r() * 0.3), rad * (0.75 + r() * 0.2), 12);
    smoothPath(ctx, wobble(pts, r, rad * 0.07, 6));
    ctx.fill();
  }
}

export function speckle(ctx, r, x, y, w, h, color, count = 40, size = 1.2, alpha = 0.25) {
  ctx.fillStyle = rgba(color, alpha);
  for (let i = 0; i < count; i++) {
    const s = size * (0.4 + r());
    ctx.fillRect(x + r() * w, y + r() * h, s, s);
  }
}

// vertical gradient fill of polygon (used for walls lit from the sky)
export function gradFill(ctx, pts, y0, y1, c0, c1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgba(c0));
  g.addColorStop(1, rgba(c1));
  ctx.fillStyle = g;
  polyPath(ctx, pts);
  ctx.fill();
}

// soft brush stroke line
export function stroke(ctx, r, pts, color, width = 2, alpha = 0.8) {
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + (r() - 0.5), pts[0][1] + (r() - 0.5));
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + (r() - 0.5) * 0.8, pts[i][1] + (r() - 0.5) * 0.8);
  ctx.stroke();
}

// ---------- cached sprites -------------

const glowCache = new Map();
// radial glow sprite (draw with 'lighter' for bloom)
export function glowSprite(color, size = 128, falloff = 2.2) {
  const key = String(color) + size + falloff;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const col = hex(color);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    grd.addColorStop(t, rgba(col, Math.pow(1 - t, falloff)));
  }
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  glowCache.set(key, c);
  return c;
}

export function drawGlow(ctx, x, y, radius, color, alpha = 1) {
  if (alpha <= 0.003) return;
  const s = glowSprite(color);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(s, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

let grain = null;
// paper grain texture: fibrous noise + a few blotches, tiled over the frame
export function paperGrain() {
  if (grain) return grain;
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const img = g.createImageData(S, S);
  // value noise with a couple of octaves for a fibrous feel
  const rnd = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const vn = (x, y, f) => {
    const xf = x / f, yf = y / f;
    const xi = Math.floor(xf), yi = Math.floor(yf);
    const tx = xf - xi, ty = yf - yi;
    const w = S / f;
    const a = rnd(xi % w, yi % w), b = rnd((xi + 1) % w, yi % w), cc = rnd(xi % w, (yi + 1) % w), d = rnd((xi + 1) % w, (yi + 1) % w);
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy;
  };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const v = vn(x, y, 32) * 0.45 + vn(x, y, 8) * 0.3 + rnd(x, y) * 0.25;
      const i = (y * S + x) * 4;
      const val = 128 + (v - 0.5) * 120;
      img.data[i] = val;
      img.data[i + 1] = val * 0.98;
      img.data[i + 2] = val * 0.94;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  grain = c;
  return c;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// convex hull (monotone chain) — used for the soft "padded hull" body shapes
export function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  up.pop();
  lo.pop();
  return lo.concat(up);
}

// fill a rounded padded hull around points (each point [x,y,radius])
export function capsuleHull(ctx, pts, color) {
  ctx.fillStyle = color;
  // ring of samples around every point -> hull -> smooth
  const samples = [];
  for (const [x, y, rad] of pts) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      samples.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad]);
    }
  }
  const h = hull(samples);
  smoothPath(ctx, h);
  ctx.fill();
}
