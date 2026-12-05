// Chapter 1 — Dearborn, Michigan. A snowy street, string lights on every porch, and a
// masjid dome glowing at the end of the road.
import { rng, rgba, TAU, mix, shade } from '../core/util.js';
import { house, bareTree, pine, snowbank, bush, lampPost, fence, car, bench, mailbox, rooftopRow, treeLine, distantMosque, wires, wash, rectPts, cluster, snowCap, stringLights, crescentShape, star } from './painters.js';
import { homeBuilding, shopBuilding, centerBuilding, masjidBuilding } from './interiors.js';
import { LOOKS, drawPerson, POSES } from '../render/person.js';
import { drawGlow } from '../render/paint.js';
import { crescent } from '../render/sky.js';

const GIRL = { ...LOOKS.girl, coat: '#d6a347', dress: '#5f7c86', hijab: '#c9877f', cuff: '#b85a4a' };
const MAMA = { skin: '#c9946e', hijab: '#6f6488', coat: '#8a6a5a', dress: '#8a6a5a', shoe: '#4a3530', style: 'girl', scale: 1.12 };
const YUSUF = { skin: '#b98a64', style: 'man', thobe: '#6a6058', coat: '#5a5550', beard: '#e8e4dc', kufi: '#efe8da', shoe: '#3a3030', cane: true, scale: 1.06 };
const BAKER = { skin: '#c49068', style: 'man', thobe: '#f0e8dc', coat: '#f0e8dc', beard: '#4a3a34', kufi: '#ffffff', shoe: '#3a3030', scale: 1.1 };
const LIBRARIAN = { skin: '#8a5e44', hijab: '#4f6f6a', coat: '#c9b49a', dress: '#c9b49a', style: 'girl', scale: 1.1 };
const ZAID = { skin: '#d8a882', style: 'man', thobe: '#4f6a8a', coat: '#4f6a8a', kufi: '#b8463e', shoe: '#3a3030', child: true, scale: 0.92 };
const STRAY = { body: '#8a8a90', belly: '#d8d8dc', stripe: '#5a5a62', scale: 0.92 };

export default {
  id: 'dearborn',
  night: 'Night I',
  city: 'Dearborn',
  subtitle: 'Dearborn, Michigan — snow on the porches, a light in every window',
  climate: { cool: 0.7 },
  weather: 'snow',
  weatherDensity: 1,
  surface: 'snow',
  groundColor: '#e3e7ef',
  groundColor2: '#cdd3e2',
  qibla: 56,
  matColor: '#7a3b42',
  look: GIRL,
  rowWomen: '#4c3f4f',
  rowMen: '#3c4254',
  reflection: 'Kindness is the lightest thing to carry.',
  catNoticeLine: 'Mishmish? What did you find?',
  goldenLine: 'A golden date! SubhanAllah.',
  plan: {
    home: 'home',
    bedX: 85, matX: 182, sinkX: 552, tableX: 400, cushion2X: 456, stoveX: 505, doorX: 600, outsideX: 668, catBedX: 168,
    times: { tahajjud: 4.0, suhoor: 4.55, fajr: 5.4, morning: 7.3, dhuhr: 12.6, asr: 15.9, maghrib: 18.35, isha: 20.1 },
    explore: [85, 80, 85, 42],
    dhuhr: { building: 'bakery', keeper: 'baker', keeperLine: 'Ahlan, ya binti! The back corner is quiet — pray there.', keeperAfter: 'Take some ka’ak and dates for iftar!', gift: (w) => { w.stats.dates += 3; w.audio.collect(); w.sparkleAt(w.girl.x, -50, '#ffe0a0', 14); w.game.ui.hud(w); } },
    asr: { building: 'library', keeper: 'librarian', keeperLine: 'The prayer room is by the tall window, habibti.' },
    maghrib: { building: 'masjid' },
    isha: { building: 'masjid' },
  },
  lines: {
    suhoorCall: 'Suhoor is ready, habibti! Eat before Fajr comes.',
    suhoorMama: 'Drink a little more water — it’s a long, cold day.',
    fajr: 'The sky is turning blue... it’s Fajr.',
    afterFajr: 'Collect dates on your way — we’ll share them at the masjid iftar!',
    morning: 'Morning in Dearborn',
    morningSay: 'Brr! Come on, Mishmish.',
    dhuhr: 'Dhuhr! Hajj Ali’s bakery has a quiet corner.',
    dhuhrPlace: 'Pray Dhuhr at the bakery',
    asr: 'Asr already — the light is going gold.',
    asrPlace: 'Pray Asr at the library',
    maghrib: 'The sun is setting... it’s time for iftar!',
    shareDates: (n) => `I brought ${n} dates to share with everyone!`,
    iftarDua: 'Bismillah...',
    iftarJoy: 'Alhamdulillah. That first sip of water!',
    afterMaghrib: 'All the lights are on now. Isha is soon.',
    isha: 'Isha. Let’s go in, Mishmish.',
    taraweehAsk: 'Stay for Taraweeh?',
    taraweehShot: 'Taraweeh, under the dome',
  },
  postcard: {
    city: 'Dearborn',
    title: 'A postcard from Dearborn',
    text: 'Home to one of the largest Arab American communities in the country. In Ramadan, bakeries on Warren Avenue stay busy late into the night.',
    seed: 11,
    sky: ['#1c2550', '#4c4a80', '#c98a8a'],
    stamp: '#4f6a8a',
    paint: (g, px, pw, ph, r) => {
      // snowy rooftops, string lights and a dome
      g.fillStyle = '#3a3a5a';
      g.beginPath();
      g.moveTo(px, 0);
      let x = px;
      while (x < px + pw) {
        const w = 50 + r() * 40, h = 50 + r() * 40;
        g.lineTo(x, -h);
        g.lineTo(x + w / 2, -h - 22);
        g.lineTo(x + w, -h);
        x += w;
      }
      g.lineTo(px + pw, 0);
      g.fill();
      g.fillStyle = '#5a6a8a';
      g.beginPath();
      g.arc(px + pw * 0.62, -120, 44, Math.PI, 0);
      g.fill();
      g.fillRect(px + pw * 0.62 - 50, -120, 100, 120);
      g.fillRect(px + pw * 0.62 - 80, -190, 10, 190);
      for (let i = 0; i < 60; i++) {
        const lx = px + i * (pw / 60);
        g.fillStyle = ['#ffd38a', '#ffb3a0', '#fff0c4'][i % 3];
        g.beginPath();
        g.arc(lx, -70 + Math.sin(i * 0.7) * 6, 2.2, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#eef0f6';
      g.fillRect(px, -18, pw, 18);
      g.fillStyle = '#ffcf8a';
      for (let i = 0; i < 14; i++) g.fillRect(px + 20 + i * 38, -52 - (i % 3) * 10, 8, 10);
    },
  },

  build(w) {
    const P = this.plan;
    w.startX = 120;
    w.levelEnd = 6150;
    w.camMin = -160;
    w.camMax = 6150;
    w.bounds = [20, 6080];

    // ---------------- far layer: tree line, distant roofs, the masjid dome far away
    const far = { factor: 0.25, yMin: -260, yMax: 10, haze: 0.55, items: [], lights: [] };
    far.items.push(treeLine(-200, 2000, 3, '#6a6a80', 70, { bare: true }));
    far.items.push(rooftopRow(-200, 2000, 4, '#7a7f98', { minH: 20, maxH: 50, snow: true, base: 0 }));
    const fm = distantMosque(560, 5, { scale: 0.9, snow: true, color: '#c8c4c4', dome: '#7a96a6' });
    far.items.push(fm);
    far.lights.push(...fm.lights);
    const fm2 = distantMosque(1320, 6, { scale: 0.55, color: '#bcbcc4', dome: '#8a9aaa', snow: true });
    far.items.push(fm2);
    far.lights.push(...fm2.lights);
    w.layer(far);

    // ---------------- mid layer: roofs with lit windows, bare trees, wires
    const mid = { factor: 0.55, yMin: -240, yMax: 10, haze: 0.28, items: [], lights: [] };
    mid.items.push(rooftopRow(-300, 3800, 21, '#8f8aa0', { minH: 50, maxH: 90, snow: true, windows: true }));
    for (let x = -200; x < 3800; x += 160 + (x % 70)) mid.items.push(bareTree(x + 40, x, { h: 110, color: '#5a5060', trunk: 6 }));
    mid.items.push(wires(-200, 3800, 33, 260));
    // lit windows on the mid row
    const mr = rng(22);
    for (let x = -260; x < 3800; x += 46) if (mr() < 0.5) mid.lights.push({ x: x + mr() * 30, y: -30 - mr() * 40, r: 16, color: '#ffcf8a', kind: 'window' });
    for (let x = -200; x < 3800; x += 400) {
      const ls = [];
      stringLights(ls, [[x, -96], [x + 120, -104]], mr, ['#ffd38a', '#fff0c4', '#ffb3a0'], 10);
      mid.lights.push(...ls.map((l) => ({ ...l, r: 5 })));
    }
    w.layer(mid);

    // ---------------- street layer
    const street = { factor: 1, yMin: -340, yMax: 70, haze: 0, items: [], lights: [] };
    street.paintBg = (ctx, x0, x1) => {
      const r = rng(Math.floor(x0) + 999);
      // trodden snowy sidewalk
      ctx.fillStyle = rgba('#d8dce6');
      ctx.fillRect(x0 - 2, -6, x1 - x0 + 4, 16);
      ctx.fillStyle = rgba('#c2c8d6', 0.6);
      for (let i = 0; i < 30; i++) ctx.fillRect(x0 + r() * (x1 - x0), -4 + r() * 12, 6 + r() * 10, 1.2);
      // curb with snow
      ctx.fillStyle = rgba('#a8acb8');
      ctx.fillRect(x0 - 2, 10, x1 - x0 + 4, 3);
      ctx.fillStyle = rgba('#eef0f6');
      for (let x = x0 - 10; x < x1 + 10; x += 14) {
        ctx.beginPath();
        ctx.ellipse(x + r() * 6, 10, 9, 3 + r() * 2, 0, 0, TAU);
        ctx.fill();
      }
      // road
      const g = ctx.createLinearGradient(0, 13, 0, 60);
      g.addColorStop(0, rgba('#7a7e8e'));
      g.addColorStop(1, rgba('#8e93a4'));
      ctx.fillStyle = g;
      ctx.fillRect(x0 - 2, 13, x1 - x0 + 4, 44);
      ctx.strokeStyle = rgba('#c8ccd8', 0.6);
      ctx.lineWidth = 1.5;
      for (const ty of [24, 30, 42, 48]) {
        ctx.beginPath();
        ctx.moveTo(x0 - 2, ty + r());
        ctx.lineTo(x1 + 2, ty + r());
        ctx.stroke();
      }
      ctx.fillStyle = rgba('#e8c87a', 0.55);
      for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) ctx.fillRect(x, 35, 26, 2);
      // snow ridge at the far edge of the road
      ctx.fillStyle = rgba('#e3e7ef');
      ctx.fillRect(x0 - 2, 56, x1 - x0 + 4, 20);
    };
    const S = street.items;
    const L = street.lights;
    const add = (it) => {
      S.push(it);
      if (it.lights) L.push(...it.lights);
      return it;
    };
    // zone 1 houses
    add(pine(700, 71, { h: 120 }));
    add(house(800, 101, { w: 170, color: '#9fb0bd' }));
    add(mailbox(905, 3));
    add(house(1000, 102, { w: 160, color: '#d8c9ac' }));
    add(lampPost(1105, 1, { banner: '#7a3e4a' }));
    add(bareTree(1160, 7, { h: 150 }));
    add(house(1260, 103, { w: 180, color: '#b98d7d' }));
    const yusufHouse = add(house(1490, 104, { w: 190, color: '#a9b7a0', doorAt: 0.3 }));
    add(fence(1600, 1700, 9));
    add(lampPost(1720, 2, { banner: '#3e5a6a' }));
    add(car(1640, 4, '#8a5a5a', -1));
    // zone 2: park
    add(lampPost(2190, 3, { banner: '#7a3e4a' }));
    add(bareTree(2260, 11, { h: 170 }));
    add(pine(2380, 12, { h: 140 }));
    add(bench(2470, 1));
    add(bareTree(2620, 13, { h: 160 }));
    add(snowman(2730));
    add(pine(2820, 14, { h: 110 }));
    add(bench(2900, 2));
    add(bareTree(3020, 15, { h: 180 }));
    add(fence(3080, 3260, 10, '#d8d2c8'));
    add(pine(3150, 16, { h: 130 }));
    add(lampPost(3250, 4));
    // zone 3: shops & houses on the way to the masjid
    add(lampPost(3700, 5, { banner: '#3e5a6a' }));
    add(house(3820, 105, { w: 160, color: '#c9b49a' }));
    add(bareTree(3930, 17, { h: 150 }));
    add(shopFront(4060, 18, '#8a6a7a', 'grocery'));
    add(house(4230, 106, { w: 160, color: '#8fa4a0' }));
    add(car(4380, 5, '#5a6a8a', 1));
    add(lampPost(4450, 6, { banner: '#7a3e4a' }));
    add(pine(4530, 19, { h: 130 }));
    // zone 4: after the masjid, lantern-lit street
    add(lampPost(5380, 7, { banner: '#3e5a6a' }));
    add(house(5520, 107, { w: 180, color: '#d4bfa8' }));
    add(lantArch(5700));
    add(house(5880, 108, { w: 170, color: '#9fb0bd' }));
    add(lampPost(6000, 8));
    add(pine(6080, 20, { h: 140 }));
    w.layer(street);

    // ---------------- foreground (closer than the walkway)
    const fg = { factor: 1.2, yMin: -40, yMax: 120, haze: 0, items: [] };
    const fr = rng(55);
    for (let x = -100; x < 7400; x += 170 + fr() * 220) {
      if (fr() < 0.55) fg.items.push(snowbankFg(x, Math.floor(x)));
      else fg.items.push(bushFg(x, Math.floor(x)));
    }
    w.layer(fg, true);

    // ---------------- buildings with interiors
    const home = w.building(homeBuilding(0, { wall: '#b4c2b0' }));
    w.building(shopBuilding(1830, { id: 'bakery' }));
    w.building(centerBuilding(3300, { id: 'library' }));
    const mq = w.building(masjidBuilding(4640, {}));

    // ---------------- gates between parts of the day
    w.gate(2140, (wd) => (wd.time < P.times.dhuhr ? 'It’s nearly Dhuhr... I’ll stay near the bakery.' : 'Dhuhr first, then onward!'));
    w.gate(3680, (wd) => (wd.time < P.times.asr ? 'Asr is coming soon. The library is right here.' : 'Let’s pray Asr first.'));
    w.gate(5390, 'The masjid is right here. I’ll wait for Maghrib.');

    // ---------------- people
    w.npc('mama', MAMA, P.stoveX, -1, { speed: 40 });
    const yusuf = w.npc('yusuf', YUSUF, 1090, -1, { speed: 38 });
    const baker = w.npc('baker', BAKER, 1830 + 105, 1, {});
    const lib = w.npc('librarian', LIBRARIAN, 3300 + 135, -1, {});
    w.npc('zaid', ZAID, 3880, -1, {});
    const stray = w.strayCat('stray', 2560, STRAY);
    stray.facing = -1;
    // gentle background walkers (soft silhouettes, no faces)
    const walkers = [];
    for (const [x0, x1, look] of [[760, 1700, 'w'], [2200, 3200, 'm'], [3700, 4500, 'w'], [5420, 6050, 'm']]) {
      const a = w.npc('walker' + x0, look === 'w' ? { sil: '#6a6070', silAlpha: 0.55, style: 'girl', hijab: '#000', scale: 0.86 } : { sil: '#5a6070', silAlpha: 0.55, style: 'man', thobe: '#000', scale: 0.9 }, x0 + 50, 1, { speed: 22, y: -8 });
      a.idle = false;
      walkers.push({ a, x0, x1 });
    }

    // ---------------- quests (small kindnesses)
    w.quest({ id: 'groceries', type: 'carry', npc: 'yusuf', label: 'Carry his bags', ask: 'Oof... these bags get heavier every Ramadan.', accept: 'May Allah reward you, my dear.', deliverX: yusufHouse.doorX - 20, thanks: 'JazakAllahu khayran! You walk faster than me, mashaAllah.', after: (wd, npc) => wd.after(3.5, () => { npc.walkTo(yusufHouse.doorX); wd.after(1.5, () => (npc.visible = false)); }) });
    w.quest({ id: 'stray', type: 'give', npc: 'stray', label: 'Share some water', thanks: 'There you go, little one.' });
    w.quest({ id: 'bunny', type: 'find', npc: 'zaid', label: 'Help him look', ask: 'I lost my bunny somewhere in the snow...', accept: 'Really? Shukran!', reply: 'Mishmish has a very good nose!', itemX: 4330, item: 'toy', found: 'Here she is!', thanks: 'Bunny!! You found her! Shukran!' });
    // the toy sticking out of a snowbank until found
    w.props.push({ kind: 'item', hideWhen: (wd) => wd.quests[2].state === 'holding' || wd.quests[2].state === 'done', draw: (ctx) => { ctx.fillStyle = '#e8d8ec'; ctx.beginPath(); ctx.ellipse(4332, -5, 3, 4, 0.3, 0, TAU); ctx.ellipse(4329, -11, 1.2, 3.4, -0.3, 0, TAU); ctx.ellipse(4333, -11.5, 1.2, 3.4, 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#eef0f6'; ctx.beginPath(); ctx.ellipse(4336, -1, 10, 4, 0, 0, TAU); ctx.fill(); } });
    // grocery bags at Uncle Yusuf's feet until she takes them
    w.props.push({ kind: 'item', hideWhen: (wd) => wd.quests[0].state !== 'idle', draw: (ctx) => { for (const dx of [-14, -24]) { ctx.fillStyle = '#c9a77a'; ctx.fillRect(1090 + dx - 5, -13, 10, 13); ctx.fillStyle = '#6f9a5a'; ctx.beginPath(); ctx.arc(1090 + dx - 1, -14, 3, 0, TAU); ctx.fill(); } } });
    w.postcard({ x: 2905, card: this.postcard });

    // ---------------- dates (and one golden date for Tahajjud)
    for (const x of [760, 905, 1010, 1180, 1380, 1560, 1700, 2230, 2420, 2650, 2790, 3010, 3180, 3760, 3990, 4150, 4420, 4560, 5470, 5640, 5800, 5960]) w.addDate(x, -14 - (x % 3) * 4);
    w.addDate(2700, -26, true);

    // ---------------- lanterns in her window (Night Lights)
    const lanterns = Math.floor(((w.game.carriedLights || 0)) / 5);
    const win = home.winRect;
    w.extraLights.push({ beam: true, x0: win[0] + 6, y0: win[1] + win[3], w0: win[2] - 12, x1: win[0] + 40, w1: win[2] + 30, color: '#c8d4ff', a: (wd) => wd.moonBeam * wd.S.night * home.open });
    for (let i = 0; i < Math.max(1, lanterns + 1); i++) {
      const lx = win[0] + 12 + i * 14, ly = win[1] + 16 + (i % 2) * 6;
      if (i > 0 || lanterns >= 0) w.extraLights.push({ x: lx, y: ly, r: i === 0 ? 22 : 30, color: '#ffcf80', a: (wd) => (i === 0 ? 0.35 : 0.6) * (0.3 + wd.S.night) });
    }

    // ---------------- per-frame chapter logic
    w.chUpdate = (dt) => {
      baker.visible = w.byId.bakery.open > 0.4;
      lib.visible = w.byId.library.open > 0.4;
      for (const k of walkers) {
        const a = k.a;
        if (a.goal === null) a.walkTo(a.x < (k.x0 + k.x1) / 2 ? k.x1 : k.x0);
        a.visible = !w.girl.inside;
      }
    };

    w.drawExtras = (ctx, phase) => {
      if (phase !== 'back') return;
      // sleeping girl in bed
      if (w.sleeper) {
        const bx = 0;
        ctx.fillStyle = '#c9877f';
        ctx.beginPath();
        ctx.arc(bx + 46, -48, 8.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = GIRL.skin;
        ctx.beginPath();
        ctx.ellipse(bx + 50, -47, 5.2, 6, 0.4, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#2e2226';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(bx + 52, -48, 1.3, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
        // blanket
        ctx.fillStyle = '#7a8aa8';
        ctx.beginPath();
        ctx.moveTo(bx + 52, -36);
        ctx.quadraticCurveTo(bx + 60, -54, bx + 92, -50);
        ctx.quadraticCurveTo(bx + 130, -46, bx + 146, -38);
        ctx.lineTo(bx + 146, -32);
        ctx.lineTo(bx + 52, -32);
        ctx.fill();
        ctx.fillStyle = 'rgba(240,232,220,0.5)';
        for (let i = 0; i < 6; i++) ctx.fillRect(bx + 60 + i * 14, -46 + Math.abs(3 - i), 6, 1.2);
        const br = 1 + Math.sin(w.t * 1.3) * 0.015;
        ctx.globalAlpha = 0.0;
        ctx.globalAlpha = 1;
        void br;
      }
      // lanterns hanging in her window
      const n = Math.max(1, lanterns + 1);
      for (let i = 0; i < n; i++) {
        const lx = win[0] + 12 + i * 14, ly = win[1] + 16 + (i % 2) * 6;
        ctx.strokeStyle = 'rgba(60,40,30,0.7)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(lx, win[1] - 6);
        ctx.lineTo(lx, ly - 6);
        ctx.stroke();
        if (i === 0) {
          // a small crescent ornament is always there
          crescentShape(ctx, lx, ly, 4, '#e8c878');
        } else {
          ctx.fillStyle = '#c9973a';
          ctx.beginPath();
          ctx.moveTo(lx - 3, ly - 4);
          ctx.lineTo(lx, ly - 7);
          ctx.lineTo(lx + 3, ly - 4);
          ctx.lineTo(lx + 4, ly + 3);
          ctx.lineTo(lx, ly + 6);
          ctx.lineTo(lx - 4, ly + 3);
          ctx.fill();
          ctx.fillStyle = '#ffe8b0';
          ctx.fillRect(lx - 2, ly - 3, 4, 6);
        }
      }
      // community iftar: soft silhouettes sitting along the table
      const m = w.byId.masjid;
      if (m.open > 0.05 && w.time > 18 && w.time < 19.2) {
        for (let i = 0; i < 5; i++) {
          if (i === 2) continue;
          const px = m.x + 140 + i * 24;
          drawPerson(ctx, px, -3 - (i % 2) * 3, i % 2 ? POSES.sitEat : POSES.sitRest, { sil: i % 2 ? '#5a4a5a' : '#4c4858', silAlpha: 0.75 * m.open, style: i === 3 ? 'man' : 'girl', hijab: '#000', thobe: '#000', scale: 0.95 }, i < 2 ? 1 : -1);
        }
      }
    };
  },
};

// ------------------------------------------------------------ local painters
function snowman(x) {
  return {
    x, w: 40,
    draw: (ctx) => {
      const r = rng(x);
      wash(ctx, r, [[x - 14, 0], [x - 15, -14], [x - 8, -24], [x + 8, -24], [x + 15, -14], [x + 14, 0]], '#f4f4f8', { layers: 2, amp: 1, edge: 0.2 });
      wash(ctx, r, [[x - 9, -22], [x - 10, -32], [x - 5, -38], [x + 5, -38], [x + 10, -32], [x + 9, -22]], '#f4f4f8', { layers: 2, amp: 0.8, edge: 0.2 });
      ctx.fillStyle = '#b8463e';
      ctx.fillRect(x - 9, -26, 18, 3);
      ctx.fillRect(x + 4, -26, 3, 9);
      ctx.fillStyle = '#e08a3a';
      ctx.beginPath();
      ctx.moveTo(x + 4, -32);
      ctx.lineTo(x + 11, -31);
      ctx.lineTo(x + 4, -30);
      ctx.fill();
      ctx.fillStyle = '#2e2a2a';
      ctx.fillRect(x, -34, 1.6, 1.6);
      ctx.fillStyle = '#4f6a8a';
      ctx.fillRect(x - 7, -42, 14, 5);
      ctx.fillRect(x - 5, -46, 10, 5);
      ctx.strokeStyle = '#5a4a3a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - 12, -16);
      ctx.lineTo(x - 22, -24);
      ctx.moveTo(x + 12, -16);
      ctx.lineTo(x + 21, -25);
      ctx.stroke();
    },
  };
}

function shopFront(x, seed, color, kind) {
  const lights = [{ x, y: -60, r: 50, color: '#ffcf8a', kind: 'window', rect: [x - 50, -90, 100, 56] }];
  const sl = [];
  const wire = stringLights(sl, [[x - 70, -118], [x + 70, -118]], rng(seed), ['#ffd38a', '#fff0c4', '#ffb3a0'], 8);
  lights.push(...sl);
  return {
    x, w: 150, lights,
    draw: (ctx) => {
      const r = rng(seed);
      wash(ctx, r, rectPts(x - 72, -140, 144, 140), color, { layers: 3, smoothEdges: false, amp: 1, edge: 0.3, base: 1 });
      wash(ctx, r, rectPts(x - 76, -146, 152, 8), shade(color, -0.3), { layers: 1, smoothEdges: false, amp: 0.4 });
      snowCap(ctx, r, [[x - 76, -146], [x + 76, -146]], 4);
      ctx.fillStyle = '#4a3a3a';
      ctx.fillRect(x - 54, -94, 108, 64);
      const g = ctx.createLinearGradient(0, -92, 0, -32);
      g.addColorStop(0, '#9a7a5a');
      g.addColorStop(1, '#6a4a3a');
      ctx.fillStyle = g;
      ctx.fillRect(x - 50, -90, 100, 56);
      // crates of fruit
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = ['#e0a040', '#c84a3a', '#8aa04a', '#e8c060'][i % 4];
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.arc(x - 44 + i * 16 + (k % 2) * 5, -40 - Math.floor(k / 2) * 4, 2.6, 0, TAU);
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(255,240,200,0.9)';
      crescentShape(ctx, x, -70, 9, '#e8c878');
      ctx.fillStyle = '#e8c878';
      star(ctx, x + 14, -76, 4, 1.8, 5);
      wash(ctx, r, rectPts(x - 64, -124, 128, 18), '#2f4a48', { layers: 1, smoothEdges: false, amp: 0.3 });
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = 'rgba(232,200,120,0.85)';
        ctx.fillRect(x - 50 + i * 12, -117, 6, 3);
      }
      wire(ctx);
    },
  };
}

function lantArch(x) {
  // a festive arch of lanterns over the street (Ramadan decoration)
  const lights = [];
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push([x - 70 + t * 140, -150 - Math.sin(t * Math.PI) * 30]);
  }
  for (const [px, py] of pts) lights.push({ x: px, y: py + 10, r: 16, color: '#ffcf80', kind: 'string', phase: px });
  return {
    x, w: 160, lights,
    draw: (ctx) => {
      ctx.fillStyle = '#4a3a3a';
      ctx.fillRect(x - 74, -150, 4, 150);
      ctx.fillRect(x + 70, -150, 4, 150);
      ctx.strokeStyle = 'rgba(60,40,40,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();
      for (const [px, py] of pts) {
        ctx.fillStyle = '#c9973a';
        ctx.beginPath();
        ctx.moveTo(px - 3, py + 4);
        ctx.lineTo(px, py + 1);
        ctx.lineTo(px + 3, py + 4);
        ctx.lineTo(px + 4, py + 11);
        ctx.lineTo(px, py + 14);
        ctx.lineTo(px - 4, py + 11);
        ctx.fill();
        ctx.fillStyle = '#ffe4a8';
        ctx.fillRect(px - 2, py + 5, 4, 5);
      }
      crescentShape(ctx, x, -196, 8, '#e8c878');
    },
  };
}

function snowbankFg(x, seed) {
  return {
    x, w: 160, pad: 60,
    draw: (ctx) => {
      const r = rng(seed);
      const w = 110 + r() * 110, h = 12 + r() * 12;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        pts.push([x - w / 2 + t * w, 64 - Math.sin(t * Math.PI) * h * (0.8 + r() * 0.3)]);
      }
      wash(ctx, r, pts, '#f3f5fa', { layers: 3, amp: 1.4, alpha: 0.35, edge: 0.1, base: 0.95 });
      // blue shadow on the shaded side
      ctx.fillStyle = 'rgba(176,186,214,0.3)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.18, 62, w * 0.3, 3.5, 0, 0, TAU);
      ctx.fill();
    },
  };
}

function bushFg(x, seed) {
  return {
    x, w: 90, pad: 50,
    draw: (ctx) => {
      const r = rng(seed);
      cluster(ctx, r, x, 56, 70, 30, '#6f8a78', { count: 10, alpha: 0.5 });
      cluster(ctx, r, x, 44, 60, 14, '#f2f2f6', { count: 7, alpha: 0.7, dark: 0.05, light: 0 });
    },
  };
}
