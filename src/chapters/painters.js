// Reusable procedural "paintings" for scenery. Each builder returns an item for a Layer:
// { x, w, draw(ctx) } plus optional lights [{x, y, r, color, kind}].
// Everything is drawn around ground y = 0 (negative is up).
import { rng, rgba, shade, mix, hex, TAU, lerp } from '../core/util.js';
import { crescentPath } from '../render/sky.js';
import { wash, rectPts, cluster, speckle, wobble, smoothPath, polyPath, stroke, ellipsePts, roundRect } from '../render/paint.js';

export const WARM_WINDOW = '#ffcf8a';

// ------------------------------------------------------------ helpers
export function windowRect(ctx, r, x, y, w, h, o = {}) {
  const frame = o.frame || '#efe6d8';
  const inside = o.inside || '#5a4038';
  wash(ctx, r, rectPts(x - 2, y - 2, w + 4, h + 4), frame, { layers: 2, amp: 0.6, edge: 0.2, smoothEdges: false, base: 0.9 });
  ctx.fillStyle = rgba(inside);
  ctx.fillRect(x, y, w, h);
  // warm pane hint (glow is added live at night)
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba(o.pane || '#8a6a58', 0.9));
  g.addColorStop(1, rgba(shade(o.pane || '#8a6a58', -0.25), 0.9));
  ctx.fillStyle = g;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = rgba(frame, 0.95);
  ctx.fillRect(x + w / 2 - 0.8, y, 1.6, h);
  if (h > 14) ctx.fillRect(x, y + h / 2 - 0.8, w, 1.6);
  if (o.curtain) {
    ctx.fillStyle = rgba(o.curtain, 0.8);
    ctx.fillRect(x + 1, y + 1, w * 0.18, h - 2);
    ctx.fillRect(x + w - 1 - w * 0.18, y + 1, w * 0.18, h - 2);
  }
  if (o.crescent) {
    ctx.fillStyle = rgba('#ffe3a0', 0.9);
    crescentPath(ctx, x + w * 0.5, y + h * 0.4, 3.2);
    ctx.fill();
  }
}

function snowCap(ctx, r, pts, thick = 4) {
  // pts: top edge polyline; adds a soft white cap with drips
  const top = pts.map((p) => [p[0], p[1] - 1]);
  const bottom = pts.slice().reverse().map((p, i) => [p[0], p[1] + thick * (0.6 + r() * 0.7)]);
  wash(ctx, r, top.concat(bottom), '#f4f2f4', { layers: 2, amp: 1, alpha: 0.5, edge: 0.12, base: 0.9 });
}

export function stringLights(lights, pts, r, colors = ['#ffd38a', '#ffb3a0', '#fff0c4', '#c8e6b0'], spacing = 9) {
  // catenary between consecutive points; returns drawing fn for the wire
  const bulbs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.floor(len / spacing));
    const sag = len * 0.08;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = lerp(x0, x1, t), y = lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag;
      bulbs.push([x, y]);
      if (k < n || i === pts.length - 2) lights.push({ x, y: y + 2, r: 7, color: colors[(bulbs.length + i) % colors.length], kind: 'string', phase: r() * TAU });
    }
  }
  return (ctx) => {
    ctx.strokeStyle = rgba('#3a3030', 0.6);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    bulbs.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    bulbs.forEach(([x, y], i) => {
      ctx.fillStyle = rgba(colors[i % colors.length], 0.95);
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 1.3, 1.8, 0, 0, TAU);
      ctx.fill();
    });
  };
}

// ------------------------------------------------------------ houses
const SIDING = ['#a9b7a0', '#d8c9ac', '#9fb0bd', '#b98d7d', '#c9b49a', '#8fa4a0', '#d4bfa8'];
export function house(x, seed, o = {}) {
  const r0 = rng(seed);
  const w = o.w || r0.range(150, 200);
  const h = o.h || r0.range(100, 130);
  const roofH = o.roofH || r0.range(50, 70);
  const col = o.color || r0.pick(SIDING);
  const roof = o.roof || r0.pick(['#5d5a66', '#6e5650', '#56606a']);
  const lights = [];
  const x0 = x - w / 2, base = o.base ?? -4;
  const doorX = x0 + w * (o.doorAt ?? r0.range(0.2, 0.75));
  const windows = [];
  const nW = Math.max(2, Math.floor(w / 55));
  for (let i = 0; i < nW; i++) {
    const wx = x0 + 14 + (i * (w - 28)) / nW + ((w - 28) / nW - 24) / 2;
    if (Math.abs(wx + 12 - doorX) < 26) continue;
    windows.push([wx, base - h + 30, 24, 30]);
  }
  const atticWin = r0.chance(0.7);
  // window glows
  const litChance = o.lit ?? 0.8;
  for (const [wx, wy, ww, wh] of windows) if (r0() < litChance) lights.push({ x: wx + ww / 2, y: wy + wh / 2, r: 30, color: WARM_WINDOW, kind: 'window', rect: [wx, wy, ww, wh] });
  if (atticWin) lights.push({ x: x, y: base - h - roofH * 0.35, r: 18, color: WARM_WINDOW, kind: 'window', rect: [x - 7, base - h - roofH * 0.35 - 7, 14, 14] });
  // porch light
  lights.push({ x: doorX + 16, y: base - 50, r: 22, color: '#ffd9a0', kind: 'lamp' });
  const eave = [[x0 - 6, base - h], [x, base - h - roofH], [x0 + w + 6, base - h]];
  let wire = null;
  if (o.stringLights !== false && r0.chance(o.stringChance ?? 0.85)) {
    wire = stringLights(lights, [[x0 - 4, base - h + 3], [x - w * 0.25, base - h - roofH * 0.5 + 4], [x, base - h - roofH + 6], [x + w * 0.25, base - h - roofH * 0.5 + 4], [x0 + w + 4, base - h + 3]], r0);
  }
  const draw = (ctx) => {
    const r = rng(seed);
    // chimney
    if (r.chance(0.6)) {
      const cx = x + w * r.range(-0.3, 0.3);
      wash(ctx, r, rectPts(cx - 7, base - h - roofH - 8, 14, roofH * 0.8), '#8a6458', { layers: 2, amp: 0.7, smoothEdges: false });
      snowCap(ctx, r, [[cx - 8, base - h - roofH - 8], [cx + 8, base - h - roofH - 8]], 4);
    }
    // walls
    wash(ctx, r, rectPts(x0, base - h, w, h), col, { layers: 3, amp: 1.2, smoothEdges: false, base: 0.95, edge: 0.25 });
    // siding lines
    ctx.strokeStyle = rgba(shade(col, -0.3), 0.18);
    ctx.lineWidth = 0.7;
    for (let yy = base - h + 6; yy < base; yy += 6) {
      ctx.beginPath();
      ctx.moveTo(x0 + 1, yy + r() * 0.6);
      ctx.lineTo(x0 + w - 1, yy + r() * 0.6);
      ctx.stroke();
    }
    // shading under eaves
    const g = ctx.createLinearGradient(0, base - h, 0, base - h + 22);
    g.addColorStop(0, rgba(shade(col, -0.45), 0.4));
    g.addColorStop(1, rgba(shade(col, -0.45), 0));
    ctx.fillStyle = g;
    ctx.fillRect(x0, base - h, w, 22);
    // gable
    wash(ctx, r, [[x0 + 2, base - h], [x, base - h - roofH + 6], [x0 + w - 2, base - h]], shade(col, 0.06), { layers: 2, amp: 1, smoothEdges: false });
    if (atticWin) {
      ctx.fillStyle = rgba('#f2ebe0');
      ctx.beginPath();
      ctx.arc(x, base - h - roofH * 0.35, 8.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#6a5050');
      ctx.beginPath();
      ctx.arc(x, base - h - roofH * 0.35, 6.5, 0, TAU);
      ctx.fill();
    }
    // roof
    wash(ctx, r, [[x0 - 8, base - h + 2], [x, base - h - roofH - 2], [x0 + w + 8, base - h + 2], [x0 + w + 2, base - h + 6], [x, base - h - roofH + 6], [x0 - 2, base - h + 6]], roof, { layers: 3, amp: 0.9, smoothEdges: false, edge: 0.3 });
    snowCap(ctx, r, [[x0 - 8, base - h + 1], [x, base - h - roofH - 3], [x0 + w + 8, base - h + 1]], 5);
    // windows
    for (const [wx, wy, ww, wh] of windows) windowRect(ctx, r, wx, wy, ww, wh, { curtain: r.chance(0.5) ? '#e7d2b4' : null, crescent: r.chance(0.35) });
    // door + porch
    wash(ctx, r, rectPts(doorX - 2, base - 50, 26, 50), '#efe6d8', { layers: 1, smoothEdges: false, amp: 0.5 });
    wash(ctx, r, rectPts(doorX, base - 47, 22, 47), o.door || r.pick(['#7a4a3e', '#4e5e6a', '#6a7a5a', '#8a5a4a']), { layers: 2, smoothEdges: false, amp: 0.5, edge: 0.3 });
    ctx.fillStyle = rgba('#e8c070');
    ctx.beginPath();
    ctx.arc(doorX + 17, base - 24, 1.4, 0, TAU);
    ctx.fill();
    // wreath-ish ramadan star on door
    if (r.chance(0.5)) {
      ctx.fillStyle = rgba('#e8c070', 0.85);
      star(ctx, doorX + 11, base - 36, 4, 2, 8);
    }
    // porch roof
    wash(ctx, r, rectPts(doorX - 10, base - 58, 46, 6), shade(roof, 0.1), { layers: 2, smoothEdges: false, amp: 0.5 });
    snowCap(ctx, r, [[doorX - 11, base - 58], [doorX + 37, base - 58]], 3);
    ctx.fillStyle = rgba('#ece4d8');
    ctx.fillRect(doorX - 8, base - 52, 2.5, 52);
    ctx.fillRect(doorX + 31, base - 52, 2.5, 52);
    // porch lamp
    ctx.fillStyle = rgba('#3a3232');
    ctx.fillRect(doorX + 14, base - 54, 4, 6);
    ctx.fillStyle = rgba('#ffe0a8');
    ctx.fillRect(doorX + 14.6, base - 52, 2.8, 3);
    // steps
    wash(ctx, r, rectPts(doorX - 6, base - 4, 34, 5), '#c8bcb0', { layers: 1, smoothEdges: false, amp: 0.4 });
    // foundation snow
    wash(ctx, r, [[x0 - 6, base + 2], [x0 - 2, base - 6], [x0 + w * 0.4, base - 8 + r() * 3], [x0 + w + 2, base - 5], [x0 + w + 8, base + 2]], '#eef0f4', { layers: 2, amp: 1.5, base: 0.9 });
    if (wire) wire(ctx);
  };
  return { x, w: w + 30, draw, lights, doorX: doorX + 11 };
}

export function star(ctx, x, y, R, rr, n = 8) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU - Math.PI / 2;
    const rad = i % 2 ? rr : R;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

// ------------------------------------------------------------ trees & nature
export function bareTree(x, seed, o = {}) {
  const h = o.h || 140;
  const col = o.color || '#5a4a48';
  const snow = o.snow ?? true;
  const draw = (ctx) => {
    const r = rng(seed);
    const branches = [];
    const grow = (x0, y0, ang, len, wdt, depth) => {
      const x1 = x0 + Math.sin(ang) * len, y1 = y0 - Math.cos(ang) * len;
      branches.push([x0, y0, x1, y1, wdt]);
      if (depth <= 0 || len < 6) return;
      const n = depth > 3 ? 2 : r.int(2, 3);
      for (let i = 0; i < n; i++) grow(x1, y1, ang + r.range(-0.7, 0.7), len * r.range(0.62, 0.8), wdt * 0.66, depth - 1);
    };
    grow(x, 0, r.range(-0.08, 0.08), h * 0.34, o.trunk || 9, 5);
    ctx.lineCap = 'round';
    for (const [a, b, c, d, w] of branches) {
      ctx.strokeStyle = rgba(col, 0.92);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.quadraticCurveTo((a + c) / 2 + r.range(-2, 2), (b + d) / 2, c, d);
      ctx.stroke();
      if (snow && w > 1.2 && r.chance(0.6)) {
        ctx.strokeStyle = rgba('#f3f1f4', 0.85);
        ctx.lineWidth = Math.max(0.8, w * 0.4);
        ctx.beginPath();
        ctx.moveTo(lerp(a, c, 0.2), lerp(b, d, 0.2) - w * 0.4);
        ctx.lineTo(lerp(a, c, 0.75), lerp(b, d, 0.75) - w * 0.4);
        ctx.stroke();
      }
    }
    if (o.leaves) {
      for (const [, , c, d, w] of branches) if (w < 2 && r.chance(0.5)) cluster(ctx, r, c, d, 22, 16, o.leaves, { count: 4, alpha: 0.5 });
    }
  };
  return { x, w: h * 0.9, draw };
}

export function pine(x, seed, o = {}) {
  const h = o.h || 120;
  const col = o.color || '#3f5a52';
  const draw = (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = rgba('#4a3a34');
    ctx.fillRect(x - 3, -14, 6, 16);
    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const ty = -10 - t * h * 0.82;
      const tw = (1 - t) * h * 0.36 + 8;
      const pts = [[x - tw, ty], [x, ty - h * 0.3], [x + tw, ty]];
      wash(ctx, r, pts, mix(col, shade(col, -0.2), t), { layers: 2, amp: 1.5, smoothEdges: false, edge: 0.2 });
      if (o.snow !== false) snowCap(ctx, r, [[x - tw + 4, ty - 3], [x - tw * 0.4, ty - h * 0.14], [x, ty - h * 0.28], [x + tw * 0.4, ty - h * 0.14], [x + tw - 4, ty - 3]], 3);
    }
  };
  return { x, w: h * 0.8, draw };
}

export function snowbank(x, seed, w = 120, h = 18, color = '#eef0f5') {
  const draw = (ctx) => {
    const r = rng(seed);
    const pts = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([x - w / 2 + t * w, -Math.sin(t * Math.PI) * h * (0.7 + r() * 0.4)]);
    }
    pts.push([x + w / 2, 8], [x - w / 2, 8]);
    wash(ctx, r, pts, color, { layers: 3, amp: 1.5, alpha: 0.4, edge: 0.15, base: 0.95 });
    // blue shadow underside
    ctx.fillStyle = rgba('#b8c4dc', 0.35);
    ctx.beginPath();
    ctx.ellipse(x, 4, w * 0.45, 4, 0, 0, TAU);
    ctx.fill();
  };
  return { x, w, draw };
}

export function bush(x, seed, w = 50, h = 30, color = '#56705a', snow = true) {
  const draw = (ctx) => {
    const r = rng(seed);
    cluster(ctx, r, x, -h / 2, w, h, color, { count: 12, alpha: 0.6 });
    if (snow) cluster(ctx, r, x, -h * 0.85, w * 0.8, h * 0.35, '#f2f2f6', { count: 7, alpha: 0.65, dark: 0.05, light: 0 });
  };
  return { x, w, draw };
}

// ------------------------------------------------------------ street furniture
export function lampPost(x, seed, o = {}) {
  const h = o.h || 110;
  const lights = [{ x, y: -h + 6, r: 70, color: '#ffd9a0', kind: 'lamp', pool: true }];
  const draw = (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = rgba('#3a3a40');
    ctx.fillRect(x - 2, -h, 4, h);
    ctx.fillRect(x - 5, -6, 10, 6);
    // lantern head
    wash(ctx, r, [[x - 7, -h + 2], [x + 7, -h + 2], [x + 5, -h + 14], [x - 5, -h + 14]], '#3a3a40', { layers: 1, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#ffe6b0');
    ctx.fillRect(x - 4, -h + 4, 8, 8);
    ctx.fillStyle = rgba('#3a3a40');
    ctx.beginPath();
    ctx.moveTo(x - 9, -h + 2);
    ctx.lineTo(x, -h - 6);
    ctx.lineTo(x + 9, -h + 2);
    ctx.fill();
    snowCap(ctx, r, [[x - 8, -h + 1], [x, -h - 6], [x + 8, -h + 1]], 2);
    if (o.banner) {
      // crescent banner
      ctx.fillStyle = rgba(o.banner);
      ctx.fillRect(x + 2, -h + 22, 14, 26);
      ctx.fillStyle = rgba('#f3e2b0');
      crescentPath(ctx, x + 9, -h + 33, 4);
      ctx.fill();
    }
  };
  return { x, w: 30, draw, lights };
}

export function fence(x0, x1, seed, color = '#e8e2d8', h = 22) {
  const draw = (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = rgba(color, 0.95);
    for (let x = x0; x < x1; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, -h + 3);
      ctx.lineTo(x + 2.5, -h);
      ctx.lineTo(x + 5, -h + 3);
      ctx.lineTo(x + 5, 0);
      ctx.fill();
    }
    ctx.fillRect(x0, -h * 0.75, x1 - x0, 3);
    ctx.fillRect(x0, -h * 0.3, x1 - x0, 3);
    ctx.fillStyle = rgba('#f4f4f8', 0.9);
    for (let x = x0; x < x1; x += 9) ctx.fillRect(x - 0.5, -h - 1.5 + r() * 0.5, 6, 2.2);
  };
  return { x: (x0 + x1) / 2, w: x1 - x0, draw };
}

export function car(x, seed, color = '#8a9aa8', facing = 1) {
  const draw = (ctx) => {
    const r = rng(seed);
    const w = 92;
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(facing, 1);
    wash(ctx, r, [[-w / 2, -8], [-w / 2 + 2, -24], [-22, -27], [-12, -42], [22, -42], [32, -27], [w / 2, -24], [w / 2, -8]], color, { layers: 3, amp: 0.8, edge: 0.3 });
    ctx.fillStyle = rgba('#3a4858', 0.85);
    ctx.beginPath();
    ctx.moveTo(-9, -39);
    ctx.lineTo(4, -39);
    ctx.lineTo(4, -28);
    ctx.lineTo(-17, -28);
    ctx.closePath();
    ctx.moveTo(8, -39);
    ctx.lineTo(20, -39);
    ctx.lineTo(28, -28);
    ctx.lineTo(8, -28);
    ctx.closePath();
    ctx.fill();
    snowCap(ctx, r, [[-12, -43], [22, -43]], 5);
    snowCap(ctx, r, [[32, -27], [w / 2, -25]], 3);
    for (const wx of [-28, 28]) {
      ctx.fillStyle = rgba('#2a2a30');
      ctx.beginPath();
      ctx.arc(wx, -8, 9, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#8a8a90');
      ctx.beginPath();
      ctx.arc(wx, -8, 4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };
  return { x, w: 100, draw, lights: [{ x: x + facing * 44, y: -18, r: 8, color: '#ffe0b0', kind: 'tiny' }] };
}

export function bench(x, seed, color = '#7a5a44', snow = true) {
  const draw = (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = rgba('#3a3434');
    ctx.fillRect(x - 24, -14, 3, 14);
    ctx.fillRect(x + 21, -14, 3, 14);
    wash(ctx, r, rectPts(x - 28, -16, 56, 4), color, { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(x - 28, -30, 56, 4), color, { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(x - 28, -23, 56, 4), color, { layers: 1, smoothEdges: false, amp: 0.3 });
    if (snow) snowCap(ctx, r, [[x - 29, -17], [x + 29, -17]], 3);
  };
  return { x, w: 60, draw };
}

export function mailbox(x, seed) {
  const draw = (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = rgba('#4a3a30');
    ctx.fillRect(x - 1.5, -26, 3, 26);
    wash(ctx, r, [[x - 8, -26], [x - 8, -34], [x - 4, -38], [x + 6, -38], [x + 9, -34], [x + 9, -26]], '#4a5f7a', { layers: 1, amp: 0.4 });
    snowCap(ctx, r, [[x - 8, -36], [x, -39], [x + 9, -36]], 2.5);
  };
  return { x, w: 20, draw };
}

// ------------------------------------------------------------ distant layers
export function rooftopRow(x0, x1, seed, color, o = {}) {
  const draw = (ctx) => {
    const r = rng(seed);
    let x = x0;
    const base = o.base ?? 0;
    while (x < x1) {
      const w = r.range(o.minW || 50, o.maxW || 110);
      const h = r.range(o.minH || 40, o.maxH || 90);
      const roofH = r.range(15, 35);
      const c = mix(color, shade(color, r.range(-0.15, 0.12)), 0.8);
      const pts = o.flat
        ? rectPts(x, base - h, w, h + 10)
        : [[x, base + 10], [x, base - h], [x + w / 2, base - h - roofH], [x + w, base - h], [x + w, base + 10]];
      wash(ctx, r, pts, c, { layers: 2, amp: 1, smoothEdges: false, edge: 0.1, alpha: 0.25 });
      if (o.snow) {
        const s = o.flat ? [[x, base - h], [x + w, base - h]] : [[x, base - h], [x + w / 2, base - h - roofH], [x + w, base - h]];
        snowCap(ctx, r, s, 3);
      }
      // windows
      if (o.windows) {
        ctx.fillStyle = rgba(shade(c, -0.35), 0.6);
        for (let wy = base - h + 12; wy < base - 10; wy += 16) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (r.chance(0.55)) ctx.fillRect(wx, wy, 6, 8);
      }
      x += w + r.range(-10, 14);
    }
  };
  return { x: (x0 + x1) / 2, w: x1 - x0, draw };
}

export function treeLine(x0, x1, seed, color, h = 60, o = {}) {
  const draw = (ctx) => {
    const r = rng(seed);
    for (let x = x0; x < x1; x += r.range(14, 30)) {
      const th = h * r.range(0.6, 1.2);
      if (o.bare) {
        ctx.strokeStyle = rgba(color, 0.7);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, 4);
        ctx.lineTo(x, -th);
        for (let k = 0; k < 6; k++) {
          const yy = -th * r.range(0.3, 0.95);
          ctx.moveTo(x, yy);
          ctx.lineTo(x + r.range(-14, 14), yy - r.range(6, 16));
        }
        ctx.stroke();
        ctx.fillStyle = rgba(color, 0.18);
        ctx.beginPath();
        ctx.ellipse(x, -th * 0.6, th * 0.35, th * 0.45, 0, 0, TAU);
        ctx.fill();
      } else {
        cluster(ctx, r, x, -th / 2, th * 0.7, th, color, { count: 6, alpha: 0.45 });
      }
    }
  };
  return { x: (x0 + x1) / 2, w: x1 - x0, draw };
}

// A mosque seen from afar: big dome, two minarets, crescent finials. Respectfully calm & distant.
export function distantMosque(x, seed, o = {}) {
  const s = o.scale || 1;
  const col = o.color || '#d9d2c6';
  const domeCol = o.dome || '#7f9fa6';
  const lights = [];
  const domeY = -70 * s;
  lights.push({ x, y: domeY - 64 * s, r: 10 * s, color: '#ffe8b0', kind: 'finial' });
  for (const mx of [-62, 62]) lights.push({ x: x + mx * s, y: -150 * s, r: 8 * s, color: '#ffe0a0', kind: 'finial' });
  const draw = (ctx) => {
    const r = rng(seed);
    // minarets
    for (const mx of [-62, 62]) {
      const X = x + mx * s;
      wash(ctx, r, rectPts(X - 6 * s, -140 * s, 12 * s, 140 * s), shade(col, -0.04), { layers: 2, amp: 0.5, smoothEdges: false, alpha: 0.3 });
      wash(ctx, r, rectPts(X - 9 * s, -110 * s, 18 * s, 5 * s), shade(col, -0.12), { layers: 1, amp: 0.3, smoothEdges: false });
      wash(ctx, r, [[X - 6 * s, -140 * s], [X, -160 * s], [X + 6 * s, -140 * s]], domeCol, { layers: 2, amp: 0.4, smoothEdges: false });
      crescentShape(ctx, X, -166 * s, 2.6 * s, '#e8c878');
    }
    // body
    wash(ctx, r, rectPts(x - 55 * s, -64 * s, 110 * s, 66 * s), col, { layers: 2, amp: 0.8, smoothEdges: false, alpha: 0.3 });
    // arches
    ctx.fillStyle = rgba(shade(col, -0.3), 0.5);
    for (let i = -2; i <= 2; i++) {
      const ax = x + i * 20 * s;
      ctx.beginPath();
      ctx.moveTo(ax - 6 * s, -4 * s);
      ctx.lineTo(ax - 6 * s, -30 * s);
      ctx.quadraticCurveTo(ax, -42 * s, ax + 6 * s, -30 * s);
      ctx.lineTo(ax + 6 * s, -4 * s);
      ctx.fill();
    }
    // drum + dome
    wash(ctx, r, rectPts(x - 30 * s, -78 * s, 60 * s, 16 * s), shade(col, 0.05), { layers: 1, amp: 0.5, smoothEdges: false });
    const dome = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI + (i / 16) * Math.PI;
      dome.push([x + Math.cos(a) * 34 * s, -78 * s + Math.sin(a) * 40 * s * (1 + 0.15 * Math.sin((i / 16) * Math.PI))]);
    }
    wash(ctx, r, dome, domeCol, { layers: 3, amp: 0.7, alpha: 0.35, edge: 0.25 });
    ctx.fillStyle = rgba('#fff', 0.15);
    ctx.beginPath();
    ctx.ellipse(x - 12 * s, -100 * s, 8 * s, 14 * s, -0.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba('#e8c878');
    ctx.fillRect(x - 0.8 * s, -128 * s, 1.6 * s, 10 * s);
    crescentShape(ctx, x, -132 * s, 3.4 * s, '#e8c878');
    if (o.snow) {
      snowCap(ctx, rng(seed + 1), [[x - 56 * s, -64 * s], [x + 56 * s, -64 * s]], 3);
    }
  };
  return { x, w: 160 * s, draw, lights };
}

export function crescentShape(ctx, x, y, R, color) {
  ctx.fillStyle = rgba(color);
  crescentPath(ctx, x, y, R);
  ctx.fill();
}

export function wires(x0, x1, seed, poles = 220) {
  const draw = (ctx) => {
    const r = rng(seed);
    for (let x = x0; x < x1; x += poles) {
      ctx.fillStyle = rgba('#4a3e3a', 0.85);
      ctx.fillRect(x - 2, -146, 4, 148);
      ctx.fillRect(x - 12, -148, 24, 3);
      ctx.strokeStyle = rgba('#3a3232', 0.5);
      ctx.lineWidth = 0.6;
      for (const dy of [-147, -141]) {
        ctx.beginPath();
        ctx.moveTo(x, dy);
        ctx.quadraticCurveTo(x + poles / 2, dy + 14, x + poles, dy);
        ctx.stroke();
      }
    }
  };
  return { x: (x0 + x1) / 2, w: x1 - x0 + 40, draw };
}

export { roundRect, wash, rectPts, cluster, speckle, snowCap, smoothPath, wobble, polyPath, stroke, ellipsePts };
