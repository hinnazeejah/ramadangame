// Start screen: the title painted over a moonlit crescent sky.
import { rng, rgba, TAU, mix } from '../core/util.js';
import { makeCanvas, drawGlow, paperGrain, cluster, wash } from '../render/paint.js';
import { crescent } from '../render/sky.js';
import { drawPerson, POSES, LOOKS } from '../render/person.js';
import { drawCat } from '../render/cat.js';
import { distantMosque, rooftopRow } from '../chapters/painters.js';

export class StartScreen {
  constructor(game, onBegin) {
    this.game = game;
    const el = document.createElement('div');
    el.id = 'start';
    const save = game.save;
    const hasProgress = Object.keys(save.completed).length > 0;
    el.innerHTML = `<canvas></canvas><div class="inner"><h1>Ramadan Nights</h1><div class="tag">one day at a time, around the world</div>
      <div class="tap">Tap to begin</div>
      <div class="menu">${hasProgress ? '<button class="btn" data-a="chapters">Chapters</button>' : ''}<button class="btn" data-a="settings">Settings</button></div></div>`;
    document.body.appendChild(el);
    this.el = el;
    this.canvas = el.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.t = 0;
    this.bg = null;
    el.addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a;
      game.audio.init();
      if (a === 'settings') return game.ui.settingsMenu();
      if (a === 'chapters') return game.ui.chapterMenu();
      onBegin();
    });
    this.running = true;
    const loop = (ts) => {
      if (!this.running) return;
      this.draw(ts / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  hide() {
    this.el.classList.add('hidden');
    setTimeout(() => {
      this.running = false;
      this.el.remove();
    }, 1300);
  }

  paintBg(W, H, s) {
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.scale(s, s);
    const w = W / s, h = H / s;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a1030');
    sky.addColorStop(0.55, '#1f2858');
    sky.addColorStop(0.85, '#4a4878');
    sky.addColorStop(1, '#7a6488');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let i = 0; i < (w * h) / 900; i++) {
      g.fillStyle = rgba(r() < 0.3 ? '#ffe9c4' : '#e8ecff', r() * 0.8 * (1 - (r() * 0.5)));
      const sz = r() < 0.05 ? 1.6 : 0.8;
      g.beginPath();
      g.arc(r() * w, r() * h * 0.75, sz, 0, TAU);
      g.fill();
    }
    // soft clouds
    for (let i = 0; i < 5; i++) cluster(g, r, r() * w, h * (0.45 + r() * 0.2), 260, 40, '#8a86b0', { count: 10, alpha: 0.08 });
    // distant city with domes
    g.save();
    g.translate(0, h * 0.86);
    const row = rooftopRow(-20, w + 40, 9, '#2a2a4c', { minH: 20, maxH: 60, flat: true });
    row.draw(g);
    distantMosque(w * 0.3, 2, { scale: 1.1, color: '#2e2e52', dome: '#323660' }).draw(g);
    distantMosque(w * 0.78, 4, { scale: 0.7, color: '#2a2a4c', dome: '#30345c' }).draw(g);
    g.restore();
    // hill
    g.fillStyle = '#1a1c38';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, h * 0.9);
    g.quadraticCurveTo(w * 0.5, h * 0.8, w, h * 0.92);
    g.lineTo(w, h);
    g.fill();
    // grain
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.5;
    g.fillStyle = g.createPattern(paperGrain(), 'repeat');
    g.fillRect(0, 0, W, H);
    return c;
  }

  draw(t) {
    const c = this.canvas;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.floor(innerWidth * dpr), H = Math.floor(innerHeight * dpr);
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
      this.bg = null;
    }
    const s = Math.min(W / 700, H / 500);
    if (!this.bg) this.bg = this.paintBg(W, H, s);
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.bg, 0, 0);
    g.scale(s, s);
    const w = W / s, h = H / s;
    // crescent moon with bloom
    const mx = w * 0.74, my = h * 0.2;
    g.globalCompositeOperation = 'lighter';
    drawGlow(g, mx, my, 190, '#9aa8ff', 0.18);
    drawGlow(g, mx, my, 70, '#fff0c8', 0.35);
    g.globalCompositeOperation = 'source-over';
    crescent(g, mx, my, 34, 1, '#fff3d6');
    // twinkles
    const r = rng(5);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) drawGlow(g, r() * w, r() * h * 0.6, 7, '#fff2d8', (0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i)) * 0.5);
    g.globalCompositeOperation = 'source-over';
    // girl and cat on the hill, looking at the moon
    const hx = w * 0.62, hy = h * 0.865;
    drawPerson(g, hx, hy, { ...POSES.sitRest, head: -14 + Math.sin(t * 0.8) * 2 }, { ...LOOKS.girl, sil: '#14142a' }, 1, { scale: 1.3 });
    drawCat(g, hx + 26, hy + 1, { sit: 1, flick: Math.sin(t * 2) > 0.8 ? 1 : 0 }, 1, t, { sil: '#14142a', scale: 1.2 });
    // string of lanterns across the top
    for (let i = 0; i < 9; i++) {
      const lx = w * (0.05 + i * 0.112), ly = 16 + Math.sin((i / 8) * Math.PI) * 26;
      g.globalCompositeOperation = 'lighter';
      drawGlow(g, lx, ly + 10, 26, '#ffcf80', 0.45 + 0.1 * Math.sin(t * 2 + i));
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = 'rgba(30,20,20,0.6)';
      g.beginPath();
      g.moveTo(lx, ly - 6);
      g.lineTo(lx, ly + 3);
      g.stroke();
      g.fillStyle = '#c9973a';
      g.beginPath();
      g.moveTo(lx - 4, ly + 6);
      g.lineTo(lx, ly + 2);
      g.lineTo(lx + 4, ly + 6);
      g.lineTo(lx + 5, ly + 14);
      g.lineTo(lx, ly + 18);
      g.lineTo(lx - 5, ly + 14);
      g.fill();
      g.fillStyle = '#ffe8b0';
      g.fillRect(lx - 2.5, ly + 7, 5, 6);
    }
    g.strokeStyle = 'rgba(30,20,20,0.5)';
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const x = (w * i) / 40, y = 10 + Math.sin(((x - w * 0.05) / (w * 0.9)) * Math.PI) * 26;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
}
