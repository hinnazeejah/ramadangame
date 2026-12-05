// Paints a small vintage postcard for each city, entirely in code.
import { rng, rgba, mix, shade, TAU } from '../core/util.js';
import { makeCanvas, paperGrain, cluster } from '../render/paint.js';
import { crescent } from '../render/sky.js';

export function paintPostcard(card) {
  const W = 600, H = 390;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const r = rng(card.seed || 7);
  // paper
  g.fillStyle = '#f3e8d2';
  g.fillRect(0, 0, W, H);
  // picture area
  const px = 22, py = 22, pw = W - 44, ph = H - 92;
  g.save();
  g.beginPath();
  g.rect(px, py, pw, ph);
  g.clip();
  const sky = g.createLinearGradient(0, py, 0, py + ph);
  (card.sky || ['#2c3566', '#8a7aa8', '#f2b48a']).forEach((col, i, a) => sky.addColorStop(i / (a.length - 1), col));
  g.fillStyle = sky;
  g.fillRect(px, py, pw, ph);
  if (card.moon !== false) crescent(g, px + pw * 0.78, py + 60, 18, 0.95);
  // stars
  for (let i = 0; i < 40; i++) {
    g.fillStyle = rgba('#fff4dc', r() * 0.7);
    g.fillRect(px + r() * pw, py + r() * ph * 0.45, 1.3, 1.3);
  }
  g.translate(0, py + ph);
  if (card.paint) card.paint(g, px, pw, ph, r);
  g.restore();
  // grain
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.25;
  g.fillStyle = g.createPattern(paperGrain(), 'repeat');
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  // border, title & stamp
  g.strokeStyle = rgba('#b89a6a', 0.7);
  g.lineWidth = 2;
  g.strokeRect(px - 6, py - 6, pw + 12, ph + 12);
  g.fillStyle = '#5a4034';
  g.font = 'italic 600 30px "Cormorant Garamond", Georgia, serif';
  g.fillText(card.greeting || `Greetings from ${card.city}`, 30, H - 26);
  g.save();
  g.translate(W - 86, H - 64);
  g.fillStyle = '#efe0c4';
  g.fillRect(0, 0, 58, 48);
  g.strokeStyle = '#b07a5a';
  g.setLineDash([3, 3]);
  g.strokeRect(2, 2, 54, 44);
  g.setLineDash([]);
  g.fillStyle = card.stamp || '#a85a4a';
  g.fillRect(8, 8, 42, 32);
  crescent(g, 30, 24, 9, 1, '#f3e2b0');
  g.restore();
  return c;
}
