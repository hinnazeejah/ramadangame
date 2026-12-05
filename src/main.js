import './style.css';
import { Input } from './core/input.js';
import { audio } from './core/audio.js';
import { loadSave, writeSave, totals } from './core/save.js';
import { UI } from './ui/ui.js';
import { StartScreen } from './ui/start.js';
import { Director } from './game/director.js';
import { World } from './game/world.js';
import { dayScript } from './game/day.js';
import { CHAPTERS } from './chapters/index.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.audio = audio;
    this.input = new Input();
    this.save = loadSave();
    this.settings = { pace: 'gentle', ...this.save.settings };
    this.touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.ui = new UI(this);
    this.director = new Director();
    this.world = null;
    this.paused = false;
    this.pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    this.frameTimes = [];
    this.timeScale = 1;
    this.applySettings();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.world && !this.paused) this.pause();
      if (this.audio.ctx) document.hidden ? this.audio.ctx.suspend() : this.audio.ctx.resume();
    });
    this.input.onKey((k) => {
      if ((k === 'escape' || k === 'p') && this.world) this.paused ? this.resume() : this.pause();
    });
    const params = new URLSearchParams(location.search);
    this.debug = params.has('debug');
    if (this.debug) window.game = this;
    this.start = new StartScreen(this, () => this.begin());
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
    if (params.has('chapter')) this.begin(+params.get('chapter') - 1);
  }

  applySettings() {
    const s = this.settings;
    this.audio.enabled = s.sound;
    this.audio.mode = s.mode;
    this.audio.volume = s.volume;
    this.audio.setEnabled(s.sound);
    this.audio.setVolume(s.volume);
    if (this.audio.ctx) this.audio.setMode(s.mode);
    this.save.settings = { ...s };
    writeSave(this.save);
  }

  begin(index) {
    this.audio.init();
    if (this.start) {
      this.start.hide();
      this.start = null;
    }
    // first unfinished, unlocked chapter
    if (index === undefined) {
      index = 0;
      for (let i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].build && i + 1 <= this.save.unlocked && !this.save.completed[CHAPTERS[i].id]) { index = i; break; }
    }
    this.startChapter(index);
  }

  startChapter(i) {
    const ch = CHAPTERS[i];
    if (!ch || !ch.build) return;
    this.ui.closeMenus();
    this.chapterIndex = i;
    this.paused = false;
    this.director.clear();
    // Night Lights carried in from the other days (for the lanterns in her window)
    const t = totals(this.save);
    this.carriedLights = t.nightLights - (this.save.completed[ch.id]?.nightLights || 0);
    this.world = new World(ch, this);
    this.audio.setCity(ch.ambience || { wind: 0.12, crowd: 0.03, birds: 0.25, crickets: 0.15 });
    this.ui.setChapter(ch);
    this.ui.showGameUI(true);
    this.ui.hud(this.world);
    this.director.run(dayScript(this.world, this));
  }

  completeChapter(world) {
    const ch = world.ch;
    const rec = { ...world.stats };
    const prev = this.save.completed[ch.id];
    // keep the warmest record for each day
    if (!prev || rec.nightLights + rec.deeds + rec.dates >= prev.nightLights + prev.deeds + prev.dates) this.save.completed[ch.id] = rec;
    this.save.unlocked = Math.max(this.save.unlocked, this.chapterIndex + 2);
    writeSave(this.save);
    const next = CHAPTERS[this.chapterIndex + 1];
    if (next && next.build) this.startChapter(this.chapterIndex + 1);
    else {
      const o = this.ui.modal(`<div class="panel"><div class="small" style="letter-spacing:.35em;text-transform:uppercase;font-size:13px;color:#9a7a5a">To be continued</div><h2>${next ? `${next.night} · ${next.city}` : 'Eid Mubarak'}</h2><p>${next ? 'The next night is still being painted. Thank you for spending this day with her.' : ''}</p><div class="btnrow"><button class="btn primary" data-a="again">Play this day again</button><button class="btn" data-a="chapters">Chapters</button></div></div>`, 'reflection');
      o.querySelector('[data-a=again]').onclick = () => {
        o.close();
        this.startChapter(this.chapterIndex);
      };
      o.querySelector('[data-a=chapters]').onclick = () => {
        o.close();
        this.ui.chapterMenu();
      };
    }
  }

  // debug helper: advance the simulation quickly without rendering
  simulate(seconds, dt = 1 / 30) {
    for (let t = 0; t < seconds; t += dt) {
      this.director.update(dt);
      this.world.update(dt, this.input);
      this.input.pressed.delete('act');
    }
  }

  pause() {
    if (!this.world || this.paused) return;
    this.paused = true;
    this.pauseMenu = this.ui.pauseMenu();
  }
  resume() {
    this.paused = false;
    this.ui.closeMenus();
    this.input.clear();
    this.last = performance.now();
  }

  resize() {
    const dpr = this.pixelRatio;
    const W = Math.max(1, Math.floor(innerWidth * dpr));
    const H = Math.max(1, Math.floor(innerHeight * dpr));
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
  }

  // drop the render resolution if the device is struggling (keeps 60fps on mid-range phones)
  adapt(dt) {
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 90) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes = [];
    if (avg > 1 / 45 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
      this.resize();
    } else if (avg < 1 / 58 && this.pixelRatio < Math.min(2, window.devicePixelRatio || 1)) {
      this.pixelRatio = Math.min(Math.min(2, window.devicePixelRatio || 1), this.pixelRatio + 0.25);
      this.resize();
    }
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    let dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.world) return;
    this.adapt(dt);
    const view = this.world.computeView(this.canvas.width, this.canvas.height);
    if (!this.paused) {
      const steps = this.timeScale;
      for (let i = 0; i < steps; i++) {
        this.director.update(dt);
        this.world.update(dt, this.input);
      }
      if (!this.world.weather.w) this.world.weather.resize(view.w, view.h);
      if (this.world.weather.w !== view.w) this.world.weather.resize(view.w, view.h);
      const camDX = this.world.cam.x - (this._lastCam ?? this.world.cam.x);
      this._lastCam = this.world.cam.x;
      this.world.weather.update(dt, camDX, 1 - this.world.calm * 0.6);
    }
    this.world.render(this.ctx, view, this.paused ? 0 : dt);
    this.ui.tick(this.world);
    this.input.pressed.delete('act');
  }
}

window.addEventListener('DOMContentLoaded', () => new Game());
