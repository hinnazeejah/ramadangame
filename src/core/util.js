// Small math / color / random helpers shared everywhere.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const TAU = Math.PI * 2;

// Deterministic PRNG (mulberry32) so painted layers are identical every time.
export function rng(seed = 1) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + r() * (b - a);
  r.int = (a, b) => Math.floor(a + r() * (b - a + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  return r;
}

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Colors are handled as [r,g,b] arrays (0..255)
export function hex(h) {
  if (Array.isArray(h)) return h;
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  a = hex(a);
  b = hex(b);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
export function rgba(c, a = 1) {
  c = hex(c);
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}
export function shade(c, f) {
  // f > 0 lighten toward white, f < 0 darken toward a warm dark
  c = hex(c);
  return f >= 0 ? mix(c, [255, 250, 240], f) : mix(c, [40, 26, 30], -f);
}
export function jitterColor(c, r, amt = 10) {
  c = hex(c);
  const d = (r() - 0.5) * 2 * amt;
  return [clamp(c[0] + d + (r() - 0.5) * amt, 0, 255), clamp(c[1] + d + (r() - 0.5) * amt, 0, 255), clamp(c[2] + d + (r() - 0.5) * amt, 0, 255)];
}

// keyframe interpolation over a sorted [[t, value], ...] list; value may be number or color array
export function keyframes(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    if (t <= list[i][0]) {
      const [t0, v0] = list[i - 1];
      const [t1, v1] = list[i];
      const k = smooth((t - t0) / (t1 - t0));
      if (Array.isArray(v0)) return mix(v0, v1, k);
      return lerp(v0, v1, k);
    }
  }
  return list[list.length - 1][1];
}

export function roman(n) {
  const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out;
}

export const approach = (v, target, rate, dt) => v + (target - v) * (1 - Math.exp(-rate * dt));
