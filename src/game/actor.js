// Animated characters: pose blending, walking, idle breathing and blinking.
import { POSES, lerpPose, walkPose, drawPerson } from '../render/person.js';
import { drawCat } from '../render/cat.js';
import { approach, clamp, easeInOut, rng } from '../core/util.js';

export class Actor {
  constructor(look, x = 0, facing = 1) {
    this.look = look;
    this.x = x;
    this.y = 0;
    this.facing = facing;
    this.speed = 78;
    this.vx = 0;
    this.walkAmt = 0;
    this.phase = 0;
    this.from = POSES.stand;
    this.to = POSES.stand;
    this.blend = 1;
    this.blendDur = 0.4;
    this.goal = null;
    this.hold = null;
    this.bag = 1;
    this.socks = 0;
    this.blinkT = 2 + Math.random() * 3;
    this.blink = false;
    this.t = Math.random() * 10;
    this.visible = true;
    this.alpha = 1;
    this.scale = 1;
    this.bubble = null; // {text, t, dur}
    this.idle = true;
    this.steps = 0;
  }

  get pose() {
    return this.blend >= 1 ? this.to : lerpPose(this.from, this.to, easeInOut(clamp(this.blend)));
  }

  setPose(p, dur = 0.45) {
    const target = typeof p === 'string' ? POSES[p] : p;
    if (target === this.to && this.blend >= 1) return;
    this.from = this.pose;
    this.to = target;
    this.blend = dur <= 0 ? 1 : 0;
    this.blendDur = Math.max(0.0001, dur);
  }

  say(text, dur = 3.2) {
    this.bubble = { text, t: 0, dur };
  }

  walkTo(x) {
    this.goal = x;
  }

  // vx: desired velocity from input (only used when not scripted)
  update(dt, vxInput = 0, bounds = null, speedMul = 1) {
    this.t += dt;
    if (this.blend < 1) this.blend = Math.min(1, this.blend + dt / this.blendDur);
    let vx = vxInput;
    if (this.goal !== null) {
      const d = this.goal - this.x;
      if (Math.abs(d) < 1.5) {
        this.x = this.goal;
        this.goal = null;
        vx = 0;
      } else vx = Math.sign(d) * Math.min(this.speed, Math.abs(d) * 6);
    }
    vx *= speedMul;
    this.vx = approach(this.vx, vx, 10, dt);
    if (Math.abs(this.vx) < 0.5 && vx === 0) this.vx = 0;
    this.x += this.vx * dt;
    if (bounds) {
      if (this.x < bounds[0]) { this.x = bounds[0]; this.vx = Math.max(0, this.vx); }
      if (this.x > bounds[1]) { this.x = bounds[1]; this.vx = Math.min(0, this.vx); }
    }
    if (Math.abs(this.vx) > 3) this.facing = Math.sign(this.vx);
    const moving = Math.min(1, Math.abs(this.vx) / this.speed);
    this.walkAmt = approach(this.walkAmt, moving, 12, dt);
    const prevPhase = this.phase;
    this.phase += dt * Math.abs(this.vx) * 0.105;
    // footstep events at each half cycle
    if (Math.floor(prevPhase / Math.PI) !== Math.floor(this.phase / Math.PI) && this.walkAmt > 0.3) this.steps++;
    // blink
    this.blinkT -= dt;
    if (this.blinkT < 0) {
      this.blink = true;
      if (this.blinkT < -0.12) {
        this.blink = false;
        this.blinkT = 2.5 + Math.random() * 3.5;
      }
    }
    if (this.bubble) {
      this.bubble.t += dt;
      if (this.bubble.t > this.bubble.dur) this.bubble = null;
    }
  }

  get moving() {
    return this.goal !== null || Math.abs(this.vx) > 3;
  }

  displayPose() {
    let p = this.pose;
    if (this.walkAmt > 0.02 && this.blend >= 1 && (this.to === POSES.stand || this.to === POSES.carry)) {
      p = walkPose(this.phase, this.walkAmt, this.to);
    } else if (this.idle && this.blend >= 1) {
      // gentle breathing
      const b = Math.sin(this.t * 1.7) * 0.5;
      p = { ...p, hipY: p.hipY + b * 0.25, head: p.head + b * 0.8 };
    }
    if (this.blink) p = { ...p, blink: true };
    return p;
  }

  draw(ctx) {
    if (!this.visible || this.alpha <= 0.01) return;
    ctx.globalAlpha = this.alpha;
    const r = drawPerson(ctx, this.x, this.y, this.displayPose(), this.look, this.facing, { hold: this.hold, bag: this.bag, socks: this.socks, scale: this.scale });
    ctx.globalAlpha = 1;
    this.handPos = r.hand;
    this.headPos = r.head;
  }
}

// ------------------------------------------------------------------- cat
export class Cat {
  constructor(x = 0, look = {}) {
    this.x = x;
    this.y = 0;
    this.facing = 1;
    this.vx = 0;
    this.phase = 0;
    this.st = { sit: 1, walk: 0, curl: 0, stretch: 0, sniff: 0, flick: 0, blink: false };
    this.mode = 'follow'; // follow | goto | sit | curl | hold
    this.target = null;
    this.after = 'sit';
    this.t = 0;
    this.still = 0;
    this.r = rng(42);
    this.aheadT = 10 + this.r() * 8;
    this.aheadFor = 0;
    this.flickT = 2;
    this.look = look;
    this.lookAt = null;
    this.blinkT = 3;
    this.visible = true;
    this.purr = 0;
  }

  goTo(x, after = 'sit', faceTo = null) {
    this.mode = 'goto';
    this.target = x;
    this.after = after;
    this.faceTo = faceTo;
  }
  follow() {
    this.mode = 'follow';
  }

  update(dt, girl) {
    this.t += dt;
    const st = this.st;
    let desired = null;
    let speed = 80;
    if (this.mode === 'follow') {
      // sometimes trot ahead and wait, then follow again
      if (girl.moving) {
        this.aheadT -= dt;
        if (this.aheadT < 0 && this.aheadFor <= 0) {
          this.aheadFor = 3.5;
          this.aheadT = 12 + this.r() * 12;
        }
      }
      if (this.aheadFor > 0) {
        this.aheadFor -= dt;
        desired = girl.x + girl.facing * 80;
        speed = 125;
      } else {
        desired = girl.x - girl.facing * 24;
        const far = Math.abs(desired - this.x);
        speed = far > 70 ? 130 : 82;
        if (!girl.moving && Math.abs(girl.x - this.x) < 45 && Math.abs(girl.x - this.x) > 12) desired = this.x; // close enough, settle
      }
    } else if (this.mode === 'goto') {
      desired = this.target;
      speed = 115;
    } else desired = this.x;

    const d = desired - this.x;
    let vx = 0;
    if (Math.abs(d) > (this.mode === 'goto' ? 1.5 : 6)) vx = Math.sign(d) * Math.min(speed, Math.abs(d) * 4 + 20);
    else if (this.mode === 'goto') {
      this.x = this.target;
      this.mode = this.after;
    }
    this.vx = approach(this.vx, vx, 8, dt);
    if (Math.abs(this.vx) < 1 && vx === 0) this.vx = 0;
    this.x += this.vx * dt;
    const moving = Math.abs(this.vx) > 4;
    if (moving) {
      this.facing = Math.sign(this.vx);
      this.still = 0;
    } else {
      this.still += dt;
      if (this.faceTo != null && this.mode !== 'goto') this.facing = Math.sign(this.faceTo - this.x) || this.facing;
      else if (this.lookAt != null) this.facing = Math.sign(this.lookAt - this.x) || this.facing;
      else if (this.mode === 'follow' && girl) this.facing = Math.sign(girl.x - this.x) || this.facing;
    }
    this.phase += dt * Math.abs(this.vx) * 0.22;

    const wantCurl = this.mode === 'curl';
    const wantSniff = this.mode === 'sniff';
    const wantSit = !moving && !wantCurl && !wantSniff && this.still > 0.5;
    st.walk = approach(st.walk, moving ? 1 : 0, 10, dt);
    st.sit = approach(st.sit, wantSit ? 1 : 0, 6, dt);
    st.curl = wantCurl ? 1 : 0;
    st.sniff = approach(st.sniff, wantSniff ? 0.8 + Math.sin(this.t * 6) * 0.2 : 0, 6, dt);
    // stretch when getting up after a long sit
    if (this.stretchT > 0) {
      this.stretchT -= dt;
      st.stretch = Math.sin(clamp(1 - this.stretchT / 1.6) * Math.PI);
      st.sit = 0;
    } else st.stretch = 0;
    // tail flicks while sitting
    this.flickT -= dt;
    if (this.flickT < 0) {
      st.flick = 1;
      if (this.flickT < -0.25) {
        st.flick = 0;
        this.flickT = 1.5 + this.r() * 3;
      }
    }
    this.blinkT -= dt;
    st.blink = this.blinkT < 0;
    if (this.blinkT < -0.15) this.blinkT = 2 + this.r() * 4;
  }

  stretch() {
    this.stretchT = 1.6;
  }

  draw(ctx) {
    if (!this.visible) return;
    this.st.phase = this.phase;
    drawCat(ctx, this.x, this.y, this.st, this.facing, this.t, this.look);
  }
}
