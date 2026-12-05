// Time-of-day sky. Hours are floats (4.0 = 4am ... 22.0 = 10pm).
// The world is lit by a global 'multiply' tint; the sky gradient is pre-divided by that
// tint so that after the multiply it lands on the intended colors.
import { keyframes, hex, rgba, clamp, rng, mix, smooth, TAU } from '../core/util.js';
import { makeCanvas, cluster, drawGlow } from './paint.js';

const K = (h, top, mid, hor, tint, night, haze) => [h, { top: hex(top), mid: hex(mid), hor: hex(hor), tint: hex(tint), night, haze: hex(haze) }];

const BASE = [
  K(3.5, '#0a1230', '#162050', '#2e3767', '#55609c', 1, '#2a3366'),
  K(5.0, '#141d48', '#2c3a72', '#6a6290', '#6c6fa6', 0.92, '#4a4c7a'),
  K(5.8, '#28356a', '#6b6c9c', '#d49aa0', '#9a8eb0', 0.6, '#9c8aa6'),
  K(6.6, '#5a77aa', '#bea6b8', '#f7c69c', '#e0c0b0', 0.2, '#e0c2b4'),
  K(8.0, '#7aa0c8', '#b7cbd8', '#f1e3cc', '#f6ecdc', 0, '#dfe0dc'),
  K(12.0, '#6f9ccb', '#a8c8df', '#e9eee4', '#fffaf0', 0, '#dfe8ea'),
  K(15.2, '#789cc4', '#b8c6cc', '#f0dcb2', '#fff0d6', 0, '#ecdcc0'),
  K(17.2, '#8590b8', '#ddb79a', '#f6c47e', '#ffd8a8', 0.04, '#f0c896'),
  K(18.3, '#545a96', '#c48a8e', '#f29a6c', '#e39b8c', 0.3, '#d8968c'),
  K(19.1, '#232c5e', '#4c4a80', '#9a6c8c', '#857aa8', 0.72, '#5c5684'),
  K(20.2, '#0b1230', '#16204a', '#2c3566', '#55609c', 1, '#2a3366'),
  K(23.0, '#090f2a', '#141c44', '#28305e', '#525c98', 1, '#283062'),
];

// chapter "climate" can shift colors (e.g. snowy Dearborn is cooler, Marrakech warmer)
export function skyState(h, mod) {
  // interpolate manually because values are objects
  let a = BASE[0], b = BASE[BASE.length - 1], k = 0;
  if (h <= BASE[0][0]) b = a;
  else if (h >= b[0]) a = b;
  else {
    for (let i = 1; i < BASE.length; i++) {
      if (h <= BASE[i][0]) {
        a = BASE[i - 1];
        b = BASE[i];
        k = smooth((h - a[0]) / (b[0] - a[0]));
        break;
      }
    }
  }
  const A = a[1], B = b[1];
  const s = {
    top: mix(A.top, B.top, k),
    mid: mix(A.mid, B.mid, k),
    hor: mix(A.hor, B.hor, k),
    tint: mix(A.tint, B.tint, k),
    haze: mix(A.haze, B.haze, k),
    night: A.night + (B.night - A.night) * k,
  };
  if (mod) {
    if (mod.cool) {
      s.tint = mix(s.tint, [s.tint[0] * 0.93, s.tint[1] * 0.97, Math.min(255, s.tint[2] * 1.04)], mod.cool);
      s.hor = mix(s.hor, mix(s.hor, '#dfe6f0', 0.5), mod.cool * (1 - s.night));
      s.haze = mix(s.haze, '#e4e8f0', mod.cool * 0.5 * (1 - s.night));
    }
    if (mod.warm) {
      s.tint = mix(s.tint, mix(s.tint, '#ffd6a0', 0.4), mod.warm);
      s.hor = mix(s.hor, '#f7d29a', mod.warm * 0.4 * (1 - s.night));
      s.haze = mix(s.haze, '#efd2a4', mod.warm * 0.4 * (1 - s.night));
    }
    if (mod.overcast) {
      const g = (c, t) => mix(c, [(c[0] + c[1] + c[2]) / 3 + 10, (c[0] + c[1] + c[2]) / 3 + 12, (c[0] + c[1] + c[2]) / 3 + 18], t);
      s.top = g(s.top, mod.overcast);
      s.mid = g(s.mid, mod.overcast);
      s.hor = g(s.hor, mod.overcast * 0.6);
    }
  }
  s.day = 1 - s.night;
  // sun: rises ~6.3, sets ~18.5
  const sunT = (h - 6.2) / (18.6 - 6.2);
  s.sunT = sunT;
  s.sunUp = clamp(Math.sin(clamp(sunT, 0, 1) * Math.PI) * 4, 0, 1) * (sunT > 0 && sunT < 1 ? 1 : 0);
  s.stars = clamp((s.night - 0.45) / 0.5, 0, 1);
  s.hour = h;
  return s;
}

const div = (c, t) => [clamp((c[0] / Math.max(t[0], 1)) * 255, 0, 255), clamp((c[1] / Math.max(t[1], 1)) * 255, 0, 255), clamp((c[2] / Math.max(t[2], 1)) * 255, 0, 255)];
export const preDivide = div;

let starCanvas = null;
let starSeed = 0;
function stars(w, h) {
  if (starCanvas && starCanvas.width === Math.ceil(w) && starCanvas.height === Math.ceil(h)) return starCanvas;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const r = rng(77 + starSeed);
  const n = Math.floor((w * h) / 1400);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h * 0.85;
    const s = r() < 0.06 ? 1.6 : 0.5 + r() * 0.8;
    const a = (0.35 + r() * 0.65) * (1 - y / (h * 0.95));
    g.fillStyle = rgba(r() < 0.3 ? '#ffe9c4' : '#e8ecff', a);
    g.beginPath();
    g.arc(x, y, s, 0, TAU);
    g.fill();
    if (s > 1.2) {
      g.fillStyle = rgba('#fff4dc', a * 0.15);
      g.beginPath();
      g.arc(x, y, s * 3.5, 0, TAU);
      g.fill();
    }
  }
  starCanvas = c;
  return c;
}

let cloudSprites = null;
function clouds() {
  if (cloudSprites) return cloudSprites;
  cloudSprites = [];
  for (let i = 0; i < 6; i++) {
    const r = rng(300 + i);
    const w = 260 + r() * 220, h = 70 + r() * 40;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    cluster(g, r, w / 2, h * 0.62, w * 0.78, h * 0.55, '#fbf4ec', { count: 26, alpha: 0.2, light: 0.1, dark: 0.12, size: 0.5 });
    cluster(g, r, w / 2, h * 0.75, w * 0.85, h * 0.25, '#e6dcdc', { count: 12, alpha: 0.12, light: 0, dark: 0.1, size: 0.6 });
    cloudSprites.push(c);
  }
  return cloudSprites;
}

// draw the sky in screen units; view = {w, h, ground} where ground is the horizon y on screen
export function drawSky(ctx, view, S, opts = {}) {
  const { w, h } = view;
  const horizon = view.ground - 40;
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  g.addColorStop(0, rgba(S.top));
  g.addColorStop(Math.max(0.05, 1 - 260 / (horizon + 40)) * 0.6, rgba(mix(S.top, S.mid, 0.5)));
  g.addColorStop(Math.max(0.1, 1 - 200 / (horizon + 40)), rgba(S.mid));
  g.addColorStop(1, rgba(S.hor));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (opts.clouds) cloudLayer(ctx, view, opts.time || 0, opts.camX || 0, opts.clouds);
}

export function cloudLayer(ctx, view, t, camX, amount) {
  const { w } = view;
  const horizon = view.ground - 40;
  const cs = clouds();
  if (amount <= 0) return;
  for (let i = 0; i < 7; i++) {
    const spr = cs[i % cs.length];
    const span = w + spr.width * 1.6;
    const x = ((((i * 397 + t * (2 + i * 0.6) - camX * 0.04) % span) + span) % span) - spr.width * 0.8;
    const y = horizon - 230 + ((i * 53) % 150) - (i % 3) * 20;
    ctx.globalAlpha = amount * (0.55 + (i % 3) * 0.15);
    ctx.drawImage(spr, x, y, spr.width * (0.8 + (i % 2) * 0.3), spr.height * (0.8 + (i % 2) * 0.3));
  }
  ctx.globalAlpha = 1;
}

// lights that should not be darkened by the night tint: stars, moon, sun bloom
export function drawSkyLights(ctx, view, S, opts = {}) {
  const { w } = view;
  const horizon = view.ground - 40;
  const top = Math.min(0, view.ground - 520);
  if (S.stars > 0.01) {
    const sc = stars(w, horizon);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = S.stars * (opts.starBoost || 1);
    ctx.drawImage(sc, 0, 0);
    // a few twinklers
    const t = opts.time || 0;
    const r = rng(9);
    for (let i = 0; i < 14; i++) {
      const x = r() * w, y = r() * horizon * 0.7;
      const a = (0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i)) * S.stars;
      drawGlow(ctx, x, y, 6, '#fff2d8', a * 0.6);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  // crescent moon
  const moonA = clamp((S.night - 0.3) / 0.5, 0, 1) * (opts.moon ?? 1);
  if (moonA > 0.01) {
    const mx = opts.moonX ?? w * 0.78;
    const my = (opts.moonY ?? Math.max(top + 110, horizon - 300));
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, mx, my, 120, '#cdd6ff', 0.22 * moonA);
    drawGlow(ctx, mx, my, 40, '#fff6dc', 0.35 * moonA);
    ctx.globalCompositeOperation = 'source-over';
    crescent(ctx, mx, my, 17, moonA);
  }
  // sun bloom
  if (S.sunUp > 0.01) {
    const sx = w * (0.08 + S.sunT * 0.84);
    const arc = Math.sin(clamp(S.sunT, 0, 1) * Math.PI);
    const sy = horizon - 30 - arc * Math.min(330, horizon - 60);
    const warm = 1 - arc;
    const col = mix('#fff6e0', '#ffb070', warm);
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, sx, sy, 260 + warm * 120, col, (0.16 + warm * 0.18) * S.sunUp);
    drawGlow(ctx, sx, sy, 60, col, 0.32 * S.sunUp);
    drawGlow(ctx, sx, sy, 16, '#fffaf0', 0.55 * S.sunUp);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// a true crescent: the part of a circle not covered by a second, offset circle
export function crescentPath(ctx, x, y, R, dx = 0.42, dy = -0.2, k = 0.86) {
  const ox = dx * R, oy = dy * R, r2 = R * k;
  const d = Math.hypot(ox, oy);
  const a = (R * R - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, R * R - a * a));
  const ux = ox / d, uy = oy / d;
  const bx = ux * a, by = uy * a;
  const p1 = [bx - uy * h, by + ux * h], p2 = [bx + uy * h, by - ux * h];
  const t1 = Math.atan2(p1[1], p1[0]), t2 = Math.atan2(p2[1], p2[0]);
  const f1 = Math.atan2(p1[1] - oy, p1[0] - ox), f2 = Math.atan2(p2[1] - oy, p2[0] - ox);
  ctx.beginPath();
  // outer arc around the side facing away from the cutting circle
  ctx.arc(x, y, R, t1, t2, false);
  // inner arc back through the cutting circle's near side
  ctx.arc(x + ox, y + oy, r2, f2, f1, true);
  ctx.closePath();
}

export function crescent(ctx, x, y, r, a = 1, color = '#fff3d6') {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = color;
  crescentPath(ctx, x, y, r);
  ctx.fill();
  ctx.restore();
}

// horizon bloom drawn after the multiply (warm low light at dawn & sunset)
export function drawHorizonGlow(ctx, view, S) {
  const warmth = clamp(1 - Math.abs(S.hour - 6.4) / 1.2, 0, 1) + clamp(1 - Math.abs(S.hour - 18.2) / 1.3, 0, 1);
  if (warmth < 0.01) return;
  const y = view.ground - 40;
  const g = ctx.createLinearGradient(0, y - 220, 0, y + 30);
  g.addColorStop(0, 'rgba(255,170,120,0)');
  g.addColorStop(0.75, rgba(mix('#ffb27a', '#ff9a8a', S.hour > 12 ? 0.3 : 0.6), 0.22 * warmth));
  g.addColorStop(1, 'rgba(255,190,140,0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = g;
  ctx.fillRect(0, y - 220, view.w, 250);
  ctx.globalCompositeOperation = 'source-over';
}
