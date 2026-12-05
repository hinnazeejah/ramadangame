// Lightweight particle systems: weather (screen space) and sparkles / motes (world space).
import { rgba, TAU, clamp, mix } from '../core/util.js';
import { drawGlow } from './paint.js';

export class Weather {
  constructor(kind, density = 1) {
    this.kind = kind; // 'snow' | 'rain' | 'dust' | 'fireflies' | 'motes' | null
    this.density = density;
    this.p = [];
    this.w = 0;
    this.h = 0;
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    const n = Math.floor(((w * h) / 9000) * this.density * (this.kind === 'rain' ? 1.6 : this.kind === 'fireflies' ? 0.25 : this.kind === 'dust' ? 0.35 : 1));
    while (this.p.length < n) this.p.push(this.spawn(true));
    this.p.length = n;
  }
  spawn(anywhere) {
    const z = 0.4 + Math.random() * 0.9;
    return { x: Math.random() * this.w, y: anywhere ? Math.random() * this.h : -10, z, ph: Math.random() * TAU, s: Math.random() };
  }
  update(dt, camDX, slow = 1, wind = 0) {
    for (const q of this.p) {
      if (this.kind === 'snow') {
        q.y += (14 + q.z * 22) * dt * slow;
        q.x += (Math.sin(q.ph + q.y * 0.02) * 8 + wind * 10) * dt * slow - camDX * q.z;
      } else if (this.kind === 'rain') {
        q.y += (380 + q.z * 260) * dt;
        q.x += -40 * dt - camDX * q.z;
      } else {
        q.ph += dt * (0.5 + q.s);
        q.x += Math.cos(q.ph * 0.7) * 6 * dt * slow - camDX * q.z;
        q.y += Math.sin(q.ph) * 5 * dt * slow - (this.kind === 'motes' ? 8 * dt * slow : 0);
      }
      if (q.y > this.h + 10) Object.assign(q, this.spawn(false));
      if (q.y < -20 && this.kind === 'motes') { q.y = this.h + 10; q.x = Math.random() * this.w; }
      if (q.x < -20) q.x += this.w + 40;
      if (q.x > this.w + 20) q.x -= this.w + 40;
    }
  }
  draw(ctx, S, groundY, amount = 1) {
    if (!this.kind || amount <= 0) return;
    const night = S.night;
    if (this.kind === 'snow') {
      const col = mix('#ffffff', '#c8d0ec', night * 0.6);
      ctx.fillStyle = rgba(col, 0.85 * amount);
      for (const q of this.p) {
        const r = 0.6 + q.z * 1.5;
        ctx.globalAlpha = (0.35 + q.z * 0.5) * amount;
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (this.kind === 'rain') {
      ctx.strokeStyle = rgba(mix('#dce6f0', '#8090b8', night), 0.35 * amount);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const q of this.p) {
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(q.x - 3 * q.z, q.y + 12 * q.z);
      }
      ctx.stroke();
    } else if (this.kind === 'fireflies' || this.kind === 'motes') {
      ctx.globalCompositeOperation = 'lighter';
      const vis = this.kind === 'fireflies' ? clamp(night * 1.4 - 0.3) : 1;
      for (const q of this.p) {
        if (this.kind === 'fireflies' && q.y < groundY - 220) continue;
        const a = (0.4 + 0.6 * Math.sin(q.ph * 2.3)) * vis * amount;
        drawGlow(ctx, q.x, q.y, 6 + q.z * 5, this.kind === 'motes' ? '#fff0c0' : '#e8ff9a', a * 0.8);
      }
      ctx.globalCompositeOperation = 'source-over';
    } else if (this.kind === 'dust') {
      ctx.globalCompositeOperation = 'lighter';
      const a = S.day * 0.5 * amount;
      for (const q of this.p) drawGlow(ctx, q.x, q.y, 2 + q.z * 2, '#fff4d8', a * (0.4 + 0.6 * Math.sin(q.ph)));
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

// world-space sparkles, rising lights, water drops
export class Sparks {
  constructor() {
    this.p = [];
  }
  burst(x, y, n = 12, color = '#ffe6a0', o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const sp = (o.speed || 40) * (0.4 + Math.random());
      this.p.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.lift || 20), life: 0, max: (o.life || 0.9) * (0.6 + Math.random() * 0.6), r: o.r || 6, color, grav: o.grav ?? 30, kind: o.kind || 'glow' });
    }
  }
  rise(x, y, w, n, color = '#fff0c0', o = {}) {
    for (let i = 0; i < n; i++) this.p.push({ x: x + (Math.random() - 0.5) * w, y: y + Math.random() * 10, vx: (Math.random() - 0.5) * 6, vy: -(o.speed || 18) * (0.5 + Math.random()), life: 0, max: (o.life || 3) * (0.6 + Math.random() * 0.8), r: o.r || 5, color, grav: 0, kind: 'glow', wob: Math.random() * TAU });
  }
  drops(x, y, n = 3) {
    for (let i = 0; i < n; i++) this.p.push({ x: x + (Math.random() - 0.5) * 4, y, vx: (Math.random() - 0.5) * 12, vy: 10 + Math.random() * 20, life: 0, max: 0.5, r: 1, color: '#bfe0f0', grav: 220, kind: 'drop' });
  }
  update(dt) {
    for (const q of this.p) {
      q.life += dt;
      q.vy += q.grav * dt;
      if (q.wob !== undefined) q.x += Math.sin(q.life * 2 + q.wob) * 6 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    this.p = this.p.filter((q) => q.life < q.max);
  }
  draw(ctx) {
    ctx.globalCompositeOperation = 'lighter';
    for (const q of this.p) {
      const t = q.life / q.max;
      const a = Math.sin(t * Math.PI);
      if (q.kind === 'drop') {
        ctx.fillStyle = rgba(q.color, 0.8 * (1 - t));
        ctx.fillRect(q.x, q.y, 1.2, 2);
      } else drawGlow(ctx, q.x, q.y, q.r * (0.6 + a * 0.6), q.color, a * 0.9);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
