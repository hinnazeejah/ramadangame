// DOM user interface: HUD, prompts, title cards, menus. The world itself is drawn on canvas.
import { roman, clamp } from '../core/util.js';
import { CHAPTERS } from '../chapters/index.js';
import { totals } from '../core/save.js';
import { paintPostcard } from './postcard.js';

export const ICON = {
  date: `<svg viewBox="0 0 20 20"><ellipse cx="10" cy="11" rx="5" ry="7.5" transform="rotate(25 10 11)" fill="#8a4426"/><ellipse cx="8.4" cy="8.6" rx="1.4" ry="3" transform="rotate(25 8.4 8.6)" fill="#e8a070" opacity=".55"/><rect x="9" y="2" width="2" height="3" rx="1" fill="#5a3a20" transform="rotate(25 10 3)"/></svg>`,
  star: `<svg viewBox="0 0 20 20"><path d="M10 1.8l2.3 5.3 5.7.5-4.3 3.8 1.3 5.6L10 14l-5 3 1.3-5.6L2 7.6l5.7-.5z" fill="#f6d98a" stroke="#fff3d0" stroke-width=".6"/></svg>`,
  postcard: `<svg viewBox="0 0 20 20"><rect x="2" y="4.5" width="16" height="11" rx="1.5" fill="#efe3cc" stroke="#b89a6a" stroke-width=".8"/><rect x="12.5" y="6.5" width="3.5" height="4" fill="#c98a6a"/><path d="M4 8h6M4 10.5h6M4 13h4" stroke="#9a8060" stroke-width=".8"/></svg>`,
  light: `<svg viewBox="0 0 20 20"><defs><radialGradient id="nlg"><stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="#ffd780" stop-opacity=".8"/><stop offset="1" stop-color="#ffb850" stop-opacity="0"/></radialGradient></defs><circle cx="10" cy="10" r="9" fill="url(#nlg)"/><path d="M12.6 6.2a4.6 4.6 0 1 0 1.4 7.2 3.7 3.7 0 1 1-1.4-7.2z" fill="#fff8e6"/></svg>`,
  lantern: `<svg viewBox="0 0 20 26"><path d="M10 0v4" stroke="#e8c47a" stroke-width="1"/><path d="M6 6l4-3 4 3 1.5 10L10 21 4.5 16z" fill="#c9973a"/><rect x="7.3" y="7" width="5.4" height="8.5" rx="1" fill="#fff0c0"/><path d="M8 21h4l-2 4z" fill="#c9973a"/></svg>`,
  pause: `<svg viewBox="0 0 20 20"><rect x="5" y="4" width="3.4" height="12" rx="1.2" fill="currentColor"/><rect x="11.6" y="4" width="3.4" height="12" rx="1.2" fill="currentColor"/></svg>`,
  left: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  right: `<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  hand: `<svg viewBox="0 0 24 24"><path d="M8 12V6.5a1.5 1.5 0 013 0V11m0-5.5V4.5a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v6.5m-9-1L6.6 9.6A1.5 1.5 0 004.5 11.7l3.6 5.2A6 6 0 0013 20h1a5 5 0 005-5v-2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  moon: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ffe9b0" opacity=".12"/><path d="M24 8a12 12 0 1 0 5 21.5A10 10 0 1 1 24 8z" fill="#ffefc4"/></svg>`,
  orn: `<svg viewBox="0 0 160 18"><path d="M0 9h64M96 9h64" stroke="#e8c47a" stroke-width=".8"/><path d="M80 2l3 7-3 7-3-7z" fill="#e8c47a"/><circle cx="70" cy="9" r="1.6" fill="#e8c47a"/><circle cx="90" cy="9" r="1.6" fill="#e8c47a"/></svg>`,
};

const PRAYERS = [['Fajr', 5.45], ['Dhuhr', 12.6], ['Asr', 15.9], ['Maghrib', 18.35], ['Isha', 20.1]];

export class UI {
  constructor(game) {
    this.game = game;
    const root = document.createElement('div');
    root.className = 'ui';
    root.innerHTML = `
      <div id="hud" class="hidden fade">
        <div class="hud-left">
          <div class="chapter-label" id="chlabel"></div>
          <div class="daybar" id="daybar"><div class="line"></div><div class="fill" id="dayfill"></div><div class="lantern" id="daylantern">${ICON.lantern}</div></div>
          <div class="counters">
            <div title="Dates for iftar">${ICON.date}<span id="c-dates">0</span></div>
            <div title="Good deeds">${ICON.star}<span id="c-deeds">0</span></div>
            <div title="Postcards">${ICON.postcard}<span id="c-post">0</span></div>
            <div title="Night Lights">${ICON.light}<span id="c-light">0</span></div>
          </div>
        </div>
        <div class="hud-right"><button class="iconbtn" id="pausebtn" aria-label="Pause">${ICON.pause}</button></div>
      </div>
      <div id="touch" class="hidden">
        <div class="pad"><button class="tbtn" id="t-left" aria-label="Walk left">${ICON.left}</button><button class="tbtn" id="t-right" aria-label="Walk right">${ICON.right}</button></div>
        <div class="pad"><button class="tbtn act" id="t-act" aria-label="Interact">${ICON.hand}</button></div>
      </div>
      <div id="caption" class="hidden fade"></div>
      <div id="banner" class="hidden fade"><div class="t">It is time for</div><div class="n"></div></div>
      <div id="prayercap" class="hidden fade"><div class="n"></div><div class="dots"></div></div>
      <div id="compass" class="hidden fade"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="rgba(20,16,30,.45)" stroke="rgba(255,236,200,.6)" stroke-width="1"/><text x="32" y="12" text-anchor="middle" font-size="8" fill="#fff2d6" font-family="serif">N</text><g id="needle"><path d="M32 10l5 22h-10z" fill="#e8c47a"/><path d="M32 54l5-22h-10z" fill="rgba(255,240,210,.35)"/><rect x="28.5" y="6" width="7" height="7" rx="1" fill="#2a2026" stroke="#e8c47a" stroke-width=".8"/></g><circle cx="32" cy="32" r="2.4" fill="#fff2d6"/></svg><div>Qibla</div></div>
      <div id="hint" class="hidden fade"></div>
      <div id="toast" class="hidden fade"><div class="big"></div><div class="small"></div></div>
      <div id="modal"></div>
    `;
    document.body.appendChild(root);
    this.root = root;
    this.$ = (id) => root.querySelector('#' + id);
    this.bindTouch();
    this.$('pausebtn').addEventListener('click', () => game.pause());
  }

  buildDayMarks(times) {
    const bar = this.$('daybar');
    bar.querySelectorAll('.mark').forEach((m) => m.remove());
    this.marks = {};
    for (const [name, h0] of PRAYERS) {
      const h = times?.[name.toLowerCase()] ?? h0;
      const m = document.createElement('div');
      m.className = 'mark';
      m.style.left = `calc(6px + (100% - 12px) * ${(h - 3.8) / (22 - 3.8)})`;
      m.innerHTML = `<span>${name}</span>`;
      bar.appendChild(m);
      this.marks[name] = m;
    }
  }

  bindTouch() {
    const input = this.game.input;
    const hold = (el, key) => {
      const on = (e) => {
        e.preventDefault();
        input.touch[key] = true;
        el.classList.add('on');
        this.game.audio.init();
      };
      const off = (e) => {
        e.preventDefault();
        input.touch[key] = false;
        el.classList.remove('on');
      };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
    };
    hold(this.$('t-left'), 'left');
    hold(this.$('t-right'), 'right');
    this.$('t-act').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.pressed.add('act');
    });
  }

  show(id, on = true) {
    this.$(id).classList.toggle('hidden', !on);
  }

  showGameUI(on) {
    this.show('hud', on);
    this.show('touch', on && this.game.touch);
  }

  hud(world) {
    const set = (id, v) => {
      const el = this.$(id);
      if (el.textContent !== String(v)) {
        el.textContent = v;
        el.parentElement.classList.remove('bump');
        void el.parentElement.offsetWidth;
        el.parentElement.classList.add('bump');
      }
    };
    set('c-dates', world.stats.dates + (world.stats.golden ? ` +${world.stats.golden}✦` : ''));
    set('c-deeds', world.stats.deeds);
    set('c-post', world.stats.postcards);
    set('c-light', (this.game.carriedLights || 0) + world.stats.nightLights);
    for (const [name] of PRAYERS) this.marks[name].classList.toggle('done', !!world.prayed[name]);
  }

  tick(world) {
    const p = world.dayProgress();
    this.$('dayfill').style.width = `calc((100% - 12px) * ${p})`;
    this.$('daylantern').style.left = `calc(6px + (100% - 12px) * ${p})`;
  }

  setChapter(ch) {
    this.$('chlabel').textContent = `${ch.night} · ${ch.city}`;
    this.buildDayMarks(ch.plan?.times);
  }

  calm(on) {
    this.$('hud').classList.toggle('dim', on);
    this.$('touch').style.opacity = on ? 0.15 : '';
  }

  interactHint(on) {
    this.$('t-act').classList.toggle('ready', on);
  }

  caption(text, dur) {
    const el = this.$('caption');
    clearTimeout(this._capT);
    if (!text) return el.classList.add('hidden');
    el.textContent = text;
    el.classList.remove('hidden');
    if (dur) this._capT = setTimeout(() => el.classList.add('hidden'), dur * 1000);
  }

  hint(text) {
    const el = this.$('hint');
    if (!text) return el.classList.add('hidden');
    el.textContent = text;
    el.classList.remove('hidden');
  }

  prayerBanner(name) {
    const el = this.$('banner');
    el.querySelector('.n').textContent = name;
    el.classList.remove('hidden');
    clearTimeout(this._banT);
    this._banT = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  prayerCaption(name, rakat) {
    const el = this.$('prayercap');
    if (!name) return el.classList.add('hidden');
    el.querySelector('.n').textContent = name;
    el.querySelector('.dots').innerHTML = Array.from({ length: rakat }, () => '<i></i>').join('');
    el.classList.remove('hidden');
  }

  rakah(i) {
    this.$('prayercap').querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k < i + 1 && k <= i));
  }

  compass(bearing, on) {
    this.$('compass').classList.toggle('hidden', !on);
    if (on) this.$('needle').setAttribute('transform', `rotate(${bearing} 32 32)`);
  }

  toast(big, small, dur = 2.8) {
    const el = this.$('toast');
    el.querySelector('.big').innerHTML = big;
    el.querySelector('.small').textContent = small || '';
    el.classList.remove('hidden');
    clearTimeout(this._toT);
    this._toT = setTimeout(() => el.classList.add('hidden'), dur * 1000);
  }

  nightLight(n, label) {
    this.toast(`${ICON.light.replace('<svg', '<svg style="width:40px;height:40px;vertical-align:middle"')} +${n} Night Light${n > 1 ? 's' : ''}`, label === 'Tahajjud' ? 'A golden date is waiting somewhere today' : 'The lanterns glow a little brighter', 3.4);
  }

  deedStar() {
    // a star flies from the middle of the screen to the counter
    const s = document.createElement('div');
    s.className = 'deedstar';
    s.innerHTML = ICON.star;
    s.style.left = '50%';
    s.style.top = '45%';
    this.root.appendChild(s);
    const target = this.$('c-deeds').getBoundingClientRect();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        s.style.left = target.left - 8 + 'px';
        s.style.top = target.top - 6 + 'px';
        s.style.transform = 'scale(0.7)';
      })
    );
    setTimeout(() => s.remove(), 1300);
  }

  // ------------------------------------------------------------ modals (return promises)
  modal(html, cls = '') {
    const m = this.$('modal');
    const o = document.createElement('div');
    o.className = `overlay ${cls} hidden`;
    o.innerHTML = html;
    m.appendChild(o);
    requestAnimationFrame(() => requestAnimationFrame(() => o.classList.remove('hidden')));
    o.close = () => {
      o.classList.add('hidden');
      setTimeout(() => o.remove(), 900);
    };
    return o;
  }

  titleCard(ch) {
    this.game.audio.page();
    const o = this.modal(`<div><div class="num">${ch.night}</div><div class="name">${ch.city}</div>${ICON.orn.replace('<svg', '<svg class="orn"')}<div class="sub">${ch.subtitle}</div></div>`, 'titlecard');
    return new Promise((res) => {
      setTimeout(() => {
        o.close();
        res();
      }, 4200);
    });
  }

  choice(question, yes, no, sub = '') {
    this.game.input.clear();
    const o = this.modal(`<div class="panel"><div class="moon">${ICON.moon}</div><h2>${question}</h2>${sub ? `<p>${sub}</p>` : ''}<div class="btnrow"><button class="btn primary" data-v="1">${yes}</button><button class="btn" data-v="0">${no}</button></div></div>`, 'choice');
    return new Promise((res) => {
      let done = false;
      const pick = (v) => {
        if (done) return;
        done = true;
        this.game.audio.click();
        o.close();
        this.game.input.offKey = null;
        res(v);
      };
      o.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pick(b.dataset.v === '1')));
      this.game.input.offKey = (k) => {
        if (k === 'enter' || k === 'y') pick(true);
        if (k === 'n') pick(false);
      };
    });
  }

  postcard(card) {
    const c = paintPostcard(card);
    const o = this.modal(`<div class="panel"><div class="pc"></div><h2>${card.title}</h2><p>${card.text}</p><div class="btnrow"><button class="btn primary">Keep it</button></div></div>`, 'postcard reflection');
    o.querySelector('.pc').appendChild(c);
    return new Promise((res) => {
      o.querySelector('button').addEventListener('click', () => {
        this.game.audio.click();
        o.close();
        res();
      });
    });
  }

  reflection(ch, stats) {
    const o = this.modal(`<div class="panel"><div class="small">End of the day · ${ch.city}</div><div class="quote">“${ch.reflection}”</div>
      <div class="stats">
        <div>${ICON.date} ${stats.dates} dates${stats.golden ? ' + golden' : ''}</div>
        <div>${ICON.star} ${stats.deeds} good deeds</div>
        <div>${ICON.postcard} ${stats.postcards} postcard${stats.postcards === 1 ? '' : 's'}</div>
        <div>${ICON.light} ${stats.nightLights} Night Light${stats.nightLights === 1 ? '' : 's'}</div>
      </div>
      <p style="margin:2px 0 6px">Five prayers, prayed with a quiet heart.</p>
      <div class="btnrow"><button class="btn primary">Continue</button></div></div>`, 'reflection');
    return new Promise((res) => {
      o.querySelector('button').addEventListener('click', () => {
        this.game.audio.click();
        o.close();
        res();
      });
    });
  }

  // ------------------------------------------------------------ menus
  closeMenus() {
    this.$('modal').querySelectorAll('.menu').forEach((m) => m.close());
  }

  pauseMenu() {
    const o = this.modal(`<div class="panel menu-panel"><h2>Paused</h2><p>Take your time.</p>
      <button class="btn primary" data-a="resume">Resume</button>
      <button class="btn" data-a="settings">Settings</button>
      <button class="btn" data-a="chapters">Chapters</button>
      <button class="btn" data-a="restart">Restart this day</button></div>`, 'menu reflection');
    o.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        this.game.audio.click();
        const a = b.dataset.a;
        if (a === 'resume') {
          o.close();
          this.game.resume();
        } else if (a === 'settings') this.settingsMenu(o);
        else if (a === 'chapters') this.chapterMenu(o);
        else if (a === 'restart') {
          o.close();
          this.game.startChapter(this.game.chapterIndex);
        }
      })
    );
    return o;
  }

  settingsMenu(parent) {
    const s = this.game.settings;
    const o = this.modal(`<div class="panel menu-panel"><h2>Settings</h2>
      <div class="setting"><span>Sound</span><div class="seg" data-k="sound"><button data-v="on">On</button><button data-v="off">Off</button></div></div>
      <div class="setting"><span>Audio</span><div class="seg" data-k="mode"><button data-v="music">Soft music</button><button data-v="nature">Nature only</button></div></div>
      <div class="setting"><span>Volume</span><input type="range" min="0" max="1" step="0.05" value="${s.volume}" /></div>
      <div class="setting"><span>Prayer pace</span><div class="seg" data-k="pace"><button data-v="gentle">Gentle</button><button data-v="brief">Brief</button></div></div>
      <div class="btnrow"><button class="btn primary" data-a="back">Done</button></div></div>`, 'menu reflection');
    const refresh = () => {
      o.querySelectorAll('.seg').forEach((seg) => {
        const k = seg.dataset.k;
        const cur = k === 'sound' ? (s.sound ? 'on' : 'off') : s[k];
        seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === cur));
      });
    };
    refresh();
    o.querySelectorAll('.seg button').forEach((b) =>
      b.addEventListener('click', () => {
        const k = b.parentElement.dataset.k;
        if (k === 'sound') s.sound = b.dataset.v === 'on';
        else s[k] = b.dataset.v;
        this.game.applySettings();
        this.game.audio.click();
        refresh();
      })
    );
    o.querySelector('input').addEventListener('input', (e) => {
      s.volume = +e.target.value;
      this.game.applySettings();
    });
    o.querySelector('[data-a=back]').addEventListener('click', () => {
      this.game.audio.click();
      o.close();
    });
    return o;
  }

  chapterMenu() {
    const save = this.game.save;
    const items = CHAPTERS.map((c, i) => {
      const unlocked = i + 1 <= save.unlocked && c.build;
      const done = save.completed[c.id];
      const note = !c.build ? 'coming soon' : done ? '✓ prayed' : unlocked ? '' : 'locked';
      return `<button data-i="${i}" ${unlocked ? '' : 'disabled'}><span>${c.night} · ${c.city}</span><small class="${done ? 'done' : ''}">${note}</small></button>`;
    }).join('');
    const t = totals(save);
    const o = this.modal(`<div class="panel menu-panel"><h2>Chapters</h2><p>${t.chapters} of ${CHAPTERS.length} days · ${t.nightLights} Night Lights</p><div class="chapters">${items}</div><div class="btnrow"><button class="btn" data-a="back">Back</button></div></div>`, 'menu reflection');
    o.querySelectorAll('.chapters button').forEach((b) =>
      b.addEventListener('click', () => {
        this.game.audio.click();
        this.closeMenus();
        this.game.startChapter(+b.dataset.i);
      })
    );
    o.querySelector('[data-a=back]').addEventListener('click', () => {
      this.game.audio.click();
      o.close();
    });
    return o;
  }
}
