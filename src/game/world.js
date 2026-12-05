// The world of one chapter: layers, buildings, characters, collectibles, quests, camera and
// the full render pipeline (sky -> lit world -> glows -> paper grain).
import { clamp, lerp, rgba, mix, approach, TAU, rng, smooth } from '../core/util.js';
import { skyState, drawSky, drawSkyLights, drawHorizonGlow, cloudLayer } from '../render/sky.js';
import { Layer } from '../render/layers.js';
import { Building } from '../render/building.js';
import { Actor, Cat } from './actor.js';
import { LOOKS, POSES } from '../render/person.js';
import { makeCanvas, drawGlow, paperGrain, roundRect, glowSprite } from '../render/paint.js';
import { Weather, Sparks } from '../render/particles.js';
import { drawCat } from '../render/cat.js';

const DAY_START = 3.8, DAY_END = 22;

export class World {
  constructor(chapter, game) {
    this.game = game;
    this.audio = game.audio;
    this.ch = chapter;
    this.time = 4.0;
    this.t = 0;
    this.S = skyState(this.time, chapter.climate);
    this.back = [];
    this.front = [];
    this.buildings = [];
    this.byId = {};
    this.dates = [];
    this.npcs = [];
    this.quests = [];
    this.postcards = [];
    this.gates = [];
    this.markers = [];
    this.props = [];
    this.rows = [];
    this.timers = [];
    this.girl = new Actor(chapter.look || LOOKS.girl, 0, 1);
    this.cat = new Cat(-30, chapter.catLook || {});
    this.cam = { x: 0, zoom: 1, tzoom: 1, focus: null, pivotY: 0, shake: 0 };
    this.control = false;
    this.calm = 0;
    this.calmTarget = 0;
    this.weather = new Weather(chapter.weather || null, chapter.weatherDensity || 1);
    this.weatherAmt = 1;
    this.sparks = new Sparks();
    this.stats = { dates: 0, deeds: 0, postcards: 0, nightLights: 0, prayers: 0, taraweeh: 0, tahajjud: 0, golden: 0 };
    this.prayed = {};
    this.mat = null;
    this.timeTween = null;
    this.timeFlow = null;
    this.bounds = [0, 1000];
    this.levelEnd = 6000;
    this.bumpT = 0;
    this.bumpMsgT = 0;
    this.extraLights = [];
    this.moonBeam = 0;
    this.glowBoost = 0; // masjid lanterns (taraweeh)
    this.fadeBlack = 0;
    this.interactLabel = null;
    this.grain = paperGrain();
    this.wc = null;
    this.wc2 = null;
    chapter.build(this);
    this.girl.x = this.startX ?? 100;
    this.cat.x = this.girl.x - 30;
  }

  // ------------------------------------------------------------ building API (used by chapters)
  layer(def, front = false) {
    const l = new Layer(def);
    (front ? this.front : this.back).push(l);
    return l;
  }
  building(def) {
    const b = new Building(def);
    this.buildings.push(b);
    this.byId[def.id] = b;
    return b;
  }
  addDate(x, y = -14, golden = false) {
    const d = { x, y, taken: false, golden, ph: Math.random() * TAU, hidden: golden };
    this.dates.push(d);
    return d;
  }
  npc(id, look, x, facing = 1, o = {}) {
    const a = new Actor(look, x, facing);
    a.id = id;
    a.speed = o.speed || 45;
    a.bag = 0;
    Object.assign(a, o);
    this.npcs.push(a);
    this.byId[id] = a;
    return a;
  }
  strayCat(id, x, look) {
    const c = new Cat(x, look);
    c.mode = 'sit';
    c.id = id;
    c.isStray = true;
    this.npcs.push(c);
    this.byId[id] = c;
    return c;
  }
  quest(def) {
    this.quests.push({ state: 'idle', asked: false, ...def });
  }
  postcard(def) {
    this.postcards.push({ found: false, sniffed: false, ...def });
  }
  gate(x, msg) {
    const g = { x, open: false, msg };
    this.gates.push(g);
    return g;
  }

  // ------------------------------------------------------------ helpers
  hours() {
    return this.time;
  }
  dayProgress() {
    return clamp((this.time - DAY_START) / (DAY_END - DAY_START));
  }
  timeTo(target, dur) {
    this.timeFlow = null;
    this.timeTween = { from: this.time, to: target, t: 0, dur: Math.max(0.01, dur) };
  }
  flowTo(target, dur) {
    // gentle time flow during exploration, sped up when the player waits at a gate
    this.timeTween = null;
    this.timeFlow = { to: target, rate: Math.max(0.0001, (target - this.time) / dur) };
  }
  after(sec, fn) {
    this.timers.push({ t: sec, fn });
  }
  setRowsPose(name, dur = 0.5) {
    for (const r of this.rows) {
      this.after(r.lag, () => r.actor.setPose(name, dur));
    }
  }
  marker(x, y = -40, label = '') {
    const m = { x, y, label, a: 0 };
    this.markers = [m];
    return m;
  }
  clearMarkers() {
    this.markers = [];
  }
  get inside() {
    return this.girl.inside ? this.byId[this.girl.inside] : null;
  }
  calmMode(on) {
    this.calmTarget = on ? 1 : 0;
    this.audio.duck(on ? 0.3 : 1);
    this.game.ui.calm(on);
  }
  sparkleAt(x, y, color = '#ffe6a0', n = 14) {
    this.sparks.burst(x, y, n, color);
  }

  // ------------------------------------------------------------ update
  update(dt, input) {
    this.t += dt;
    // timers
    for (const tm of this.timers) {
      tm.t -= dt;
      if (tm.t <= 0 && !tm.done) {
        tm.done = true;
        tm.fn();
      }
    }
    this.timers = this.timers.filter((t) => !t.done);

    // time of day
    if (this.timeTween) {
      const tw = this.timeTween;
      tw.t += dt;
      this.time = lerp(tw.from, tw.to, smooth(clamp(tw.t / tw.dur)));
      if (tw.t >= tw.dur) this.timeTween = null;
    } else if (this.timeFlow) {
      const f = this.timeFlow;
      const boost = this.bumpT > 0 ? 7 : 1;
      this.time = Math.min(f.to, this.time + f.rate * boost * dt);
    }
    this.S = skyState(this.time, this.ch.climate);
    this.bumpT = Math.max(0, this.bumpT - dt);
    this.bumpMsgT = Math.max(0, this.bumpMsgT - dt);

    // player
    const g = this.girl;
    let dir = this.control ? input.dir : 0;
    let lo = this.bounds[0], hi = this.bounds[1];
    if (g.inside) {
      const b = this.byId[g.inside];
      lo = b.x + 14;
      hi = b.x + b.w - 14;
    } else {
      for (const gt of this.gates) if (!gt.open && g.x < gt.x && gt.x < hi) hi = gt.x;
    }
    if (this.control && dir > 0 && g.x >= hi - 1 && !g.inside) {
      this.bumpT = 0.4;
      const gt = this.gates.find((q) => !q.open && Math.abs(q.x - hi) < 2);
      if (gt && this.bumpMsgT <= 0) {
        g.say(typeof gt.msg === 'function' ? gt.msg(this) : gt.msg, 3.2);
        this.bumpMsgT = 6;
      }
    }
    g.update(dt, dir * g.speed, g.goal === null ? [lo, hi] : null, g.hold === 'groceries' ? 0.75 : 1);
    if (g.steps !== this._steps) {
      this._steps = g.steps;
      this.audio.step(g.inside ? (this.inside && this.inside.id === 'masjid' ? 'carpet' : 'wood') : this.ch.surface || 'stone');
    }

    // cat
    this.updateCatAI(dt);
    this.cat.update(dt, g);
    for (const n of this.npcs) n.update(dt, n.isStray ? null : 0);
    for (const r of this.rows) r.actor.update(dt, 0);
    for (const b of this.buildings) b.update(dt);

    // collectibles
    for (const d of this.dates) {
      if (d.taken || d.hidden) continue;
      if (Math.abs(g.x - d.x) < 16 && !g.inside) {
        d.taken = true;
        if (d.golden) {
          this.stats.golden++;
          this.audio.golden();
          this.sparkleAt(d.x, d.y, '#ffd860', 26);
          g.say(this.ch.goldenLine || 'A golden date... SubhanAllah!', 3);
        } else {
          this.stats.dates++;
          this.audio.collect();
          this.sparkleAt(d.x, d.y, '#ffe0a0', 10);
        }
        this.game.ui.hud(this);
      }
    }

    if (this.chUpdate) this.chUpdate(dt);
    this.updateQuests(dt);
    this.updateInteract(input);

    // calm (prayer) camera & atmosphere
    this.calm = approach(this.calm, this.calmTarget, 1.4, dt);
    const tz = this.cam.tzoom * (1 + this.calm * 0.14);
    this.cam.zoom = approach(this.cam.zoom, tz, 1.6, dt);
    this.markers.forEach((m) => (m.a = approach(m.a, 1, 2, dt)));
    this.sparks.update(dt);
    this.audio.update(dt, this.S, { inside: !!g.inside, near: this.nearSounds() });
  }

  nearSounds() {
    const out = {};
    for (const s of this.ch.sounds || []) {
      const d = Math.abs(this.girl.x - s.x);
      out[s.kind] = Math.max(out[s.kind] || 0, clamp(1 - d / (s.r || 300)));
    }
    return out;
  }

  updateCatAI(dt) {
    const c = this.cat;
    if (c.scripted) return;
    // postcard sniffing
    for (const p of this.postcards) {
      if (!p.found && !p.sniffed && Math.abs(this.girl.x - p.x) < 240 && !this.girl.inside && this.control) {
        p.sniffed = true;
        c.goTo(p.x - 6, 'sniff');
        c.faceTo = p.x + 10;
        this.audio.meow();
        this.after(1.2, () => this.girl.say(this.ch.catNoticeLine || 'What did you find?', 2.4));
      }
    }
    if (c.mode === 'sniff' && Math.random() < dt * 3) this.sparks.burst(c.x + 10 * c.facing, -6, 1, '#ffe6a0', { speed: 10, life: 1, r: 4 });
  }

  // ------------------------------------------------------------ quests
  updateQuests(dt) {
    const g = this.girl;
    for (const q of this.quests) {
      const npc = this.byId[q.npc];
      if (!npc) continue;
      if (q.state === 'idle' && !q.asked && Math.abs(g.x - npc.x) < 110 && this.control) {
        q.asked = true;
        if (npc.say) npc.say(q.ask, 3.6);
        else this.audio.meow();
      }
      if (q.type === 'carry' && q.state === 'active') {
        if (Math.abs(npc.x - q.deliverX) > 2 && npc.goal === null) npc.walkTo(q.deliverX + 20);
        if (Math.abs(g.x - q.deliverX) < 70 && Math.abs(npc.x - (q.deliverX + 20)) < 10) this.completeQuest(q);
      }
      if (q.type === 'find' && q.state === 'active' && !q.catSent) {
        q.catSent = true;
        this.cat.goTo(q.itemX - 8, 'sniff');
        this.cat.faceTo = q.itemX + 10;
        this.audio.meow();
      }
    }
  }

  completeQuest(q) {
    const npc = this.byId[q.npc];
    q.state = 'done';
    this.girl.hold = null;
    if (npc.say) npc.say(q.thanks, 3.6);
    if (q.after) q.after(this, npc);
    this.deed(npc.x, -60);
  }

  deed(x, y) {
    this.stats.deeds++;
    this.audio.deed();
    this.sparks.burst(x, y, 24, '#ffe8a8', { speed: 50, life: 1.4, r: 7 });
    this.game.ui.deedStar();
    this.game.ui.hud(this);
  }

  interactables() {
    const g = this.girl;
    const out = [];
    if (!this.control) return out;
    for (const q of this.quests) {
      const npc = this.byId[q.npc];
      if (!npc || q.state === 'done') continue;
      if (q.type === 'carry' && q.state === 'idle') out.push({ x: npc.x, label: q.label || 'Help', act: () => this.startCarry(q) });
      if (q.type === 'give' && q.state === 'idle') out.push({ x: npc.x, label: q.label || 'Share water', act: () => this.game.director.run(this.giveScene(q)) });
      if (q.type === 'find') {
        if (q.state === 'idle') out.push({ x: npc.x, label: q.label || 'Help look', act: () => { q.state = 'active'; npc.say(q.accept || 'Thank you!', 2.4); g.say(q.reply || "Don't worry, we'll find it!", 2.6); } });
        if (q.state === 'active') out.push({ x: q.itemX, label: 'Pick up', act: () => this.game.director.run(this.pickupScene(q)) });
        if (q.state === 'holding') out.push({ x: npc.x, label: 'Give back', act: () => this.completeQuest(q) });
      }
    }
    for (const p of this.postcards) if (!p.found && p.sniffed && this.cat.mode === 'sniff') out.push({ x: p.x, label: 'Look', act: () => this.game.director.run(this.postcardScene(p)) });
    for (const it of this.extraInteract || []) if (!it.enabled || it.enabled(this)) out.push(it);
    return out;
  }

  updateInteract(input) {
    const g = this.girl;
    let best = null, bd = 1e9;
    for (const it of this.interactables()) {
      const d = Math.abs(it.x - g.x);
      if (d < (it.range || 34) && d < bd) {
        best = it;
        bd = d;
      }
    }
    this.interactLabel = best;
    this.game.ui.interactHint(!!best, best?.label);
    if (best && input.take('act')) {
      this.audio.click();
      best.act();
    }
  }

  startCarry(q) {
    const npc = this.byId[q.npc];
    q.state = 'active';
    this.girl.hold = 'groceries';
    npc.hold = null;
    npc.say(q.accept || 'Bless you, my dear.', 2.6);
    npc.walkTo(q.deliverX + 20);
  }

  *giveScene(q) {
    const g = this.girl, stray = this.byId[q.npc];
    this.control = false;
    g.walkTo(stray.x - 26 * Math.sign(stray.x - g.x || 1));
    yield () => g.goal === null;
    g.facing = Math.sign(stray.x - g.x) || 1;
    g.setPose('crouch', 0.5);
    yield 0.5;
    this.props.push({ kind: 'bowl', x: g.x + g.facing * 14, fill: 1 });
    this.audio.water(1.2);
    yield 1;
    g.setPose('stand', 0.5);
    stray.goTo(g.x + g.facing * 20, 'sniff');
    stray.faceTo = g.x;
    yield 1.6;
    this.audio.purr(2.4);
    this.cat.goTo(stray.x - g.facing * 14, 'sit');
    this.cat.faceTo = stray.x;
    yield 1.6;
    stray.mode = 'sit';
    q.state = 'done';
    this.deed(stray.x, -30);
    if (q.thanks) g.say(q.thanks, 3);
    this.cat.faceTo = null;
    this.cat.follow();
    this.control = true;
  }

  *pickupScene(q) {
    const g = this.girl;
    this.control = false;
    g.walkTo(q.itemX - 10);
    yield () => g.goal === null;
    g.facing = 1;
    g.setPose('crouch', 0.4);
    yield 0.6;
    q.state = 'holding';
    g.hold = q.item || 'toy';
    this.sparkleAt(q.itemX, -8, '#fff0c0', 10);
    this.audio.collect();
    g.setPose('stand', 0.4);
    this.cat.follow();
    this.cat.faceTo = null;
    yield 0.4;
    g.say(q.found || 'Found it!', 2.2);
    this.control = true;
  }

  *postcardScene(p) {
    const g = this.girl;
    this.control = false;
    g.walkTo(p.x - 12);
    yield () => g.goal === null;
    g.facing = 1;
    g.setPose('crouch', 0.4);
    yield 0.6;
    p.found = true;
    this.stats.postcards++;
    this.audio.golden();
    this.sparkleAt(p.x, -10, '#ffe0a0', 18);
    g.setPose('stand', 0.4);
    this.cat.follow();
    this.cat.faceTo = null;
    this.game.ui.hud(this);
    yield this.game.ui.postcard(p.card);
    this.control = true;
  }

  // ------------------------------------------------------------ rendering
  computeView(W, H) {
    const landscape = W >= H;
    const minW = landscape ? 720 : 380;
    const s = Math.min(H / 540, W / minW);
    const vw = W / s, vh = H / s;
    const ground = landscape ? Math.min(vh - 105, Math.max(430, vh * 0.6)) : Math.min(vh - 150, vh * 0.64);
    return { s, w: vw, h: vh, ground, W, H };
  }

  updateCamera(dt, view) {
    const g = this.girl;
    const z = this.cam.zoom;
    const vw = view.w;
    let target;
    if (this.cam.focus != null) target = this.cam.focus - vw / 2;
    else target = g.x - vw * 0.42 + g.facing * 30;
    const lo = this.camMin ?? -200, hi = (this.camMax ?? this.levelEnd) - vw;
    target = clamp(target, lo, Math.max(lo, hi));
    if (this._camInit) this.cam.x = approach(this.cam.x, target, this.cam.focus != null ? 1.4 : 2.6, dt);
    else {
      this.cam.x = target;
      this._camInit = true;
    }
    this.cam.pivotX = (this.cam.focusPivot ?? g.x) - this.cam.x;
  }

  ensureCanvases(W, H) {
    if (!this.wc || this.wc.width !== W || this.wc.height !== H) {
      this.wc = makeCanvas(W, H);
      this.wc2 = makeCanvas(W, H);
      this.wctx = this.wc.getContext('2d');
      this.wctx2 = this.wc2.getContext('2d');
    }
  }

  // screen units <- world coords
  toScreen(wx, wy, view) {
    const z = this.cam.zoom;
    const px = this.cam.pivotX, py = view.ground - 40;
    return [(wx - this.cam.x - px) * z + px, (wy + view.ground - py) * z + py];
  }

  render(ctx, view, dt) {
    const { s, w: vw, h: vh, ground, W, H } = view;
    this.updateCamera(dt, view);
    const S = this.S;
    const q = Math.max(1, Math.min(2.25, Math.round(s * 4) / 4));
    for (const l of [...this.back, ...this.front]) l.setQuality(q);
    this.ensureCanvases(W, H);
    const wctx = this.wctx;
    const camX = this.cam.x;
    const z = this.cam.zoom;
    const px = this.cam.pivotX, py = ground - 40;

    // ---------- 1. sky on the main canvas
    ctx.setTransform(s, 0, 0, s, 0, 0);
    drawSky(ctx, view, S, { time: this.t, camX, clouds: 0 });
    drawSkyLights(ctx, view, S, { time: this.t, moonX: vw * 0.8, starBoost: this.ch.starBoost || 1 });
    drawHorizonGlow(ctx, view, S);

    // ---------- 2. world into offscreen (unlit)
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.globalCompositeOperation = 'source-over';
    wctx.clearRect(0, 0, W, H);
    wctx.setTransform(s, 0, 0, s, 0, 0);
    // clouds get lit with the world
    cloudLayer(wctx, view, this.t, camX, this.ch.clouds ?? 0.6);
    wctx.save();
    wctx.translate(px, py);
    wctx.scale(z, z);
    wctx.translate(-px, -py);
    const vwz = vw / z;
    const camZ = camX - (px / z - px) ; // left edge in world units when zoomed
    // prefetch budget
    let budget = 1;
    for (const l of this.back) {
      const lx0 = camZ * l.factor + (camX - camZ) * 0; // layer space
      budget = l.prepare(camZ * l.factor - 20, camZ * l.factor + vwz + 20, budget);
      wctx.save();
      wctx.translate(0, ground);
      l.draw(wctx, camZ, vwz);
      if (l.haze > 0) {
        // aerial perspective: haze toward the horizon color, only over painted pixels
        wctx.globalCompositeOperation = 'source-atop';
        const hg = wctx.createLinearGradient(0, -360, 0, 20);
        hg.addColorStop(0, rgba(S.haze, l.haze * 0.5));
        hg.addColorStop(1, rgba(S.haze, l.haze));
        wctx.fillStyle = hg;
        wctx.fillRect(-10, l.yMin, vwz + 20, l.yMax - l.yMin);
        wctx.globalCompositeOperation = 'source-over';
      }
      wctx.restore();
    }
    // ---------- world-space things
    wctx.save();
    wctx.translate(-camZ, ground);
    for (const b of this.buildings) if (b.right + b.pad > camZ - 50 && b.left - b.pad < camZ + vwz + 50) b.draw(wctx, q);
    if (this.drawExtras) this.drawExtras(wctx, 'back');
    this.drawProps(wctx);
    this.drawDates(wctx);
    // soft contact shadows
    wctx.fillStyle = 'rgba(40,30,50,0.16)';
    for (const a of [this.girl, this.cat, ...this.npcs]) {
      if (a.visible === false || (a.sil !== undefined)) continue;
      if (a.look && a.look.sil) continue;
      wctx.beginPath();
      wctx.ellipse(a.x, (a.y || 0) + 1, a instanceof Cat ? 10 : 15 * (a.look?.scale || 1), 2.6, 0, 0, TAU);
      wctx.fill();
    }
    // rows behind the girl
    for (const r of this.rows) if (r.depth > 0) r.actor.draw(wctx);
    for (const n of this.npcs) n.draw(wctx);
    this.drawMat(wctx);
    if (this.catFirst) {
      this.cat.draw(wctx);
      this.girl.draw(wctx);
    } else {
      this.girl.draw(wctx);
      this.cat.draw(wctx);
    }
    for (const r of this.rows) if (r.depth <= 0) r.actor.draw(wctx);
    if (this.drawExtras) this.drawExtras(wctx, 'front');
    wctx.restore();
    // ground below the street
    wctx.save();
    wctx.translate(0, ground);
    const gg = wctx.createLinearGradient(0, 40, 0, vh - ground + 200);
    gg.addColorStop(0, rgba(this.ch.groundColor || '#dfe3ea'));
    gg.addColorStop(1, rgba(this.ch.groundColor2 || '#c8cede'));
    wctx.fillStyle = gg;
    wctx.fillRect(-20, 56, vwz + 40, vh * 2);
    for (const l of this.front) {
      l.prepare(camZ * l.factor - 20, camZ * l.factor + vwz + 20, 1);
      wctx.globalAlpha = this.inside ? 0.55 : 1;
      l.draw(wctx, camZ, vwz);
      wctx.globalAlpha = 1;
    }
    wctx.restore();
    wctx.restore();

    // ---------- 3. light the world with the time-of-day tint (multiply), keep alpha
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    this.wctx2.globalCompositeOperation = 'copy';
    this.wctx2.drawImage(this.wc, 0, 0);
    wctx.globalCompositeOperation = 'multiply';
    // rooms of open buildings are lit by their own lamps instead of the sky
    const rooms = [];
    for (const b of this.buildings) {
      if (b.open < 0.01 || !b.room) continue;
      const [rx, ry, rw, rh] = b.room;
      const x0 = ((rx - camZ - px) * z + px) * s, x1 = ((rx + rw - camZ - px) * z + px) * s;
      const y0 = ((ry + ground - py) * z + py) * s, y1 = ((ry + rh + ground - py) * z + py) * s;
      if (x1 < 0 || x0 > W) continue;
      const lamp = typeof b.lamp === 'function' ? b.lamp(this) : b.lamp || '#f4d8b0';
      rooms.push([x0, y0, x1 - x0, y1 - y0, mix(S.tint, lamp, b.open * (b.lampAmt ? b.lampAmt(this) : 0.85))]);
    }
    wctx.fillStyle = rgba(S.tint);
    wctx.beginPath();
    wctx.rect(0, 0, W, H);
    for (const r of rooms) wctx.rect(r[0] + r[2], r[1], -r[2], r[3]);
    wctx.fill('evenodd');
    for (const r of rooms) {
      wctx.fillStyle = rgba(r[4]);
      wctx.fillRect(r[0], r[1], r[2], r[3]);
    }
    wctx.globalCompositeOperation = 'destination-in';
    wctx.drawImage(this.wc2, 0, 0);
    wctx.globalCompositeOperation = 'source-over';

    // ---------- 4. composite
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.wc, 0, 0);

    // ---------- 5. glows, interior warmth, particles (world units with zoom)
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(z, z);
    ctx.translate(-px, -py);
    this.drawLights(ctx, camZ, vwz, ground);
    ctx.save();
    ctx.translate(-camZ, ground);
    this.sparks.draw(ctx);
    this.drawMarkers(ctx);
    ctx.restore();
    ctx.restore();

    // weather (screen space)
    this.weather.draw(ctx, S, ground, this.weatherAmt * (this.inside ? 0.25 : 1));

    // bubbles & prompts (screen space, not darkened)
    this.drawBubbles(ctx, view);

    // ---------- 6. paper grain + vignette
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.45;
    if (!this.grainPattern) this.grainPattern = ctx.createPattern(this.grain, 'repeat');
    ctx.fillStyle = this.grainPattern;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(30,20,30,0)');
    vg.addColorStop(1, rgba('#1e1420', 0.32 + this.calm * 0.22));
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    if (this.fadeBlack > 0.001) {
      ctx.fillStyle = rgba('#0c0a14', this.fadeBlack);
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawLights(ctx, camZ, vwz, ground) {
    const S = this.S;
    const night = S.night;
    const dusk = clamp((night - 0.05) / 0.5);
    ctx.globalCompositeOperation = 'lighter';
    const t = this.t;
    const drawL = (L, lx, ly, mult) => {
      if (mult <= 0.003) return;
      if (L.kind === 'window') {
        if (L.rect) {
          ctx.fillStyle = rgba(L.color, 0.35 * mult);
          ctx.fillRect(L.rect[0] - (L.x - lx), L.rect[1] + ly - L.y, L.rect[2], L.rect[3]);
        }
        drawGlow(ctx, lx, ly, L.r, L.color, 0.35 * mult);
      } else if (L.kind === 'string') {
        const tw = 0.65 + 0.35 * Math.sin(t * 2 + L.phase);
        drawGlow(ctx, lx, ly, L.r, L.color, 0.75 * mult * tw);
      } else if (L.kind === 'lamp') {
        drawGlow(ctx, lx, ly, L.r, L.color, 0.5 * mult);
        drawGlow(ctx, lx, ly, L.r * 0.25, '#fff4e0', 0.7 * mult);
        if (L.pool) {
          ctx.save();
          ctx.translate(lx, ground);
          ctx.scale(1, 0.18);
          drawGlow(ctx, 0, 0, L.r * 1.1, L.color, 0.35 * mult);
          ctx.restore();
        }
      } else if (L.kind === 'finial' || L.kind === 'tiny') {
        drawGlow(ctx, lx, ly, L.r, L.color, 0.6 * mult);
      } else {
        drawGlow(ctx, lx, ly, L.r, L.color, 0.45 * mult);
      }
    };
    // parallax layer lights
    for (const l of [...this.back, ...this.front]) {
      const off = camZ * l.factor;
      const m = l.lightMult ?? 1;
      for (const L of l.lights) {
        const lx = L.x - off;
        if (lx < -L.r || lx > vwz + L.r) continue;
        const k = L.kind === 'string' ? clamp(dusk * 1.2) : dusk;
        drawL(L, lx, L.y + ground, k * m * (L.kind === 'window' ? 0.4 + 0.6 * ((Math.sin(L.x * 12.9) + 1) / 2 > 0.15 ? 1 : 0) : 1));
      }
    }
    // building lights
    for (const b of this.buildings) {
      if (b.right + 200 < camZ || b.left - 200 > camZ + vwz) continue;
      for (const L of b.lights) {
        const k = L.kind === 'string' ? clamp(dusk * 1.2) : dusk;
        drawL(L, L.x - camZ, L.y + ground, k * (L.kind === 'finial' ? 1 : 1 - b.open));
      }
      if (b.open > 0.01) {
        // warm interior: lift the darkness inside so rooms feel lamp-lit
        const lit = b.lit ?? 1;
        ctx.globalCompositeOperation = 'screen';
        if (b.room) {
          const [rx, ry, rw, rh] = b.room;
          const wg = ctx.createRadialGradient(rx + rw / 2 - camZ, ground + ry + rh * 0.45, 10, rx + rw / 2 - camZ, ground + ry + rh * 0.45, rw * 0.6);
          wg.addColorStop(0, rgba(this.ch.interiorWarm || '#ffb070', 0.2 * b.open * lit * (0.25 + night * 0.75)));
          wg.addColorStop(1, rgba(this.ch.interiorWarm || '#ffb070', 0.06 * b.open * lit * (0.25 + night * 0.75)));
          ctx.fillStyle = wg;
          ctx.fillRect(rx - camZ, ground + ry, rw, rh);
        }
        ctx.globalCompositeOperation = 'lighter';
        for (const L of b.interiorLights) {
          if (L.on && !(b.on || {})[L.on]) continue;
          let mult = b.open * (0.35 + night * 0.75) * (L.kind === 'lantern' ? 1 + this.glowBoost * 0.5 : L.kind === 'dome' ? 1 + this.glowBoost * 0.25 : 1);
          if (L.kind === 'lantern') mult *= 0.85 + 0.15 * Math.sin(t * 3 + L.x);
          drawGlow(ctx, L.x - camZ, L.y + ground, L.r * (1 + this.glowBoost * 0.3), L.color, 0.45 * mult);
          if (L.kind === 'lantern') drawGlow(ctx, L.x - camZ, L.y + ground, 9, '#fff6dc', 0.8 * mult);
        }
      }
    }
    // extra dynamic lights (moonbeam, lanterns in her window...)
    for (const L of this.extraLights) {
      const a = typeof L.a === 'function' ? L.a(this) : L.a ?? 1;
      if (a <= 0.003) continue;
      if (L.beam) {
        ctx.save();
        ctx.translate(-camZ, ground);
        const g = ctx.createLinearGradient(L.x0, L.y0, L.x1, 0);
        g.addColorStop(0, rgba(L.color, 0.1 * a));
        g.addColorStop(1, rgba(L.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(L.x0, L.y0);
        ctx.lineTo(L.x0 + L.w0, L.y0);
        ctx.lineTo(L.x1 + L.w1, 0);
        ctx.lineTo(L.x1, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else drawGlow(ctx, L.x - camZ, L.y + ground, L.r, L.color, a);
    }
    // dates glow softly
    for (const d of this.dates) {
      if (d.taken || d.hidden) continue;
      const lx = d.x - camZ;
      if (lx < -40 || lx > vwz + 40) continue;
      drawGlow(ctx, lx, d.y + ground + Math.sin(this.t * 2 + d.ph) * 2, d.golden ? 26 : 14, d.golden ? '#ffd860' : '#ffd8a0', d.golden ? 0.6 : 0.25 + night * 0.25);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawDates(ctx) {
    for (const d of this.dates) {
      if (d.taken || d.hidden) continue;
      const y = d.y + Math.sin(this.t * 2 + d.ph) * 2;
      ctx.save();
      ctx.translate(d.x, y);
      ctx.rotate(0.35 + Math.sin(this.t + d.ph) * 0.1);
      ctx.fillStyle = d.golden ? '#e8b030' : '#7a3a20';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2, 5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = d.golden ? 'rgba(255,240,180,0.8)' : 'rgba(255,220,180,0.45)';
      ctx.beginPath();
      ctx.ellipse(-1, -1.5, 1, 2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = d.golden ? '#b08020' : '#4a2a18';
      ctx.fillRect(-0.6, -6, 1.2, 2);
      ctx.restore();
    }
  }

  drawProps(ctx) {
    for (const p of this.props) {
      if (p.kind === 'bowl') {
        ctx.fillStyle = '#e9ddd0';
        ctx.beginPath();
        ctx.ellipse(p.x, -2, 6, 2.6, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(156,196,216,0.9)';
        ctx.fillRect(p.x - 4.5, -2.6, 9, 1.2);
      } else if (p.kind === 'item') {
        if (p.hideWhen && p.hideWhen(this)) continue;
        p.draw(ctx, this);
      }
    }
  }

  drawMat(ctx) {
    const m = this.mat;
    if (!m || m.unroll <= 0.01) return;
    const len = 38 * m.unroll;
    const x0 = m.facing > 0 ? m.x - 14 : m.x + 14 - len;
    ctx.fillStyle = m.color || '#8a3b3b';
    ctx.fillRect(x0, -2.2, len, 3);
    ctx.fillStyle = 'rgba(232,200,120,0.75)';
    ctx.fillRect(x0 + 2, -1.6, Math.max(0, len - 4), 0.8);
    if (m.unroll > 0.9) {
      // mihrab arch motif seen edge-on: a little raised fringe
      ctx.fillStyle = 'rgba(240,220,180,0.8)';
      for (let i = 0; i < 4; i++) ctx.fillRect(m.facing > 0 ? x0 + len + 0.5 : x0 - 1.5, -2 + i * 0.8, 1, 0.5);
    }
    if (m.unroll < 0.98) {
      // the roll
      ctx.fillStyle = m.color || '#8a3b3b';
      ctx.beginPath();
      ctx.arc(m.facing > 0 ? x0 + len : x0, -3.2, 3.4 * (1 - m.unroll) + 1, 0, TAU);
      ctx.fill();
    }
  }

  drawMarkers(ctx) {
    for (const m of this.markers) {
      const pulse = 0.6 + 0.4 * Math.sin(this.t * 2.4);
      // soft pillar of light
      const g = ctx.createLinearGradient(0, m.y - 90, 0, 0);
      g.addColorStop(0, 'rgba(255,230,170,0)');
      g.addColorStop(1, rgba('#ffe0a0', 0.18 * m.a * pulse));
      ctx.fillStyle = g;
      ctx.fillRect(m.x - 14, m.y - 90, 28, 90 - m.y);
      drawGlow(ctx, m.x, m.y - 30 + Math.sin(this.t * 2) * 3, 22, '#ffe6b0', 0.7 * m.a * pulse);
      ctx.save();
      ctx.translate(m.x, m.y - 30 + Math.sin(this.t * 2) * 3);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = rgba('#fff4d8', 0.9 * m.a);
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }

  drawBubbles(ctx, view) {
    const font = '"Cormorant Garamond", Georgia, serif';
    const all = [this.girl, ...this.npcs].filter((a) => a.bubble && a.visible !== false);
    for (const a of all) {
      const b = a.bubble;
      const fade = Math.min(1, b.t / 0.25, (b.dur - b.t) / 0.4);
      if (fade <= 0) continue;
      const head = a.headPos || [a.x, -70];
      const [sx, sy] = this.toScreen(head[0], head[1] - 22, view);
      ctx.font = `italic 600 15px ${font}`;
      const lines = wrap(ctx, b.text, 200);
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const bw = tw + 20, bh = lines.length * 17 + 10;
      const bx = clamp(sx - bw / 2, 8, view.w - bw - 8), by = sy - bh - (a === this.girl ? 4 : 0);
      ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(253,246,234,0.94)';
      roundRect(ctx, bx, by, bw, bh, 9);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(clamp(sx, bx + 12, bx + bw - 12) - 5, by + bh - 0.5);
      ctx.lineTo(clamp(sx, bx + 12, bx + bw - 12) + 1, by + bh + 7);
      ctx.lineTo(clamp(sx, bx + 12, bx + bw - 12) + 5, by + bh - 0.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,70,0.25)';
      ctx.lineWidth = 1;
      roundRect(ctx, bx, by, bw, bh, 9);
      ctx.stroke();
      ctx.fillStyle = '#4a3530';
      lines.forEach((l, i) => ctx.fillText(l, bx + 10, by + 19 + i * 17));
      ctx.globalAlpha = 1;
    }
    // interaction prompt
    const it = this.interactLabel;
    if (it && this.control) {
      const [sx, sy] = this.toScreen(it.x, it.y ?? 30, view);
      ctx.font = `600 14px ${font}`;
      const label = it.label;
      const w = ctx.measureText(label).width + 34;
      const bob = Math.sin(this.t * 3) * 2;
      ctx.fillStyle = 'rgba(40,30,40,0.55)';
      roundRect(ctx, sx - w / 2, sy - 12 + bob, w, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#ffe6b0';
      ctx.beginPath();
      ctx.arc(sx - w / 2 + 13, sy + bob, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3a2a2a';
      ctx.font = `700 9px ${font}`;
      ctx.fillText(this.game.touch ? '✋' : 'E', sx - w / 2 + (this.game.touch ? 8.5 : 10.5), sy + 3 + bob);
      ctx.font = `600 14px ${font}`;
      ctx.fillStyle = '#fff6e6';
      ctx.fillText(label, sx - w / 2 + 23, sy + 5 + bob);
    }
  }
}

function wrap(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

