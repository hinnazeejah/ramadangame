// The shape of one Ramadan day. Chapters supply places, people and words; this script
// supplies the rhythm: Tahajjud -> Suhoor -> Fajr -> Dhuhr -> Asr -> Iftar+Maghrib -> Isha -> Taraweeh.
import { wudu, pray, walkTo, makeRows } from './prayer.js';
import { Actor } from './actor.js';
import { POSES } from '../render/person.js';
import { clamp } from '../core/util.js';

function* waitInteract(world, x, label, o = {}) {
  let done = false;
  const it = { x, label, range: o.range || 36, act: () => (done = true), y: o.y };
  world.extraInteract = [...(world.extraInteract || []), it];
  if (o.marker !== false) world.marker(x, o.markerY ?? -40);
  yield () => done;
  world.extraInteract = world.extraInteract.filter((i) => i !== it);
  world.clearMarkers();
}

function* fade(world, to, dur = 0.8) {
  const from = world.fadeBlack;
  const steps = Math.ceil(dur * 30);
  for (let i = 1; i <= steps; i++) {
    world.after((i * dur) / steps, () => (world.fadeBlack = from + (to - from) * (i / steps)));
  }
  yield dur + 0.05;
}

function* enter(world, id, o = {}) {
  const b = world.byId[id];
  const g = world.girl;
  world.control = false;
  yield* walkTo(world, b.spots.door);
  world.audio.door();
  b.target = 1;
  g.inside = id;
  world.cam.focus = o.focus ?? b.x + b.w / 2;
  world.cat.x = Math.max(world.cat.x, b.x + 16);
  yield 0.6;
}

function* exit(world, id, o = {}) {
  const b = world.byId[id];
  const g = world.girl;
  yield* walkTo(world, b.spots.door);
  world.audio.door();
  b.target = 0;
  g.inside = null;
  world.cam.focus = null;
  world.rows = [];
  yield 0.4;
  if (o.stepOut) yield* walkTo(world, b.spots.door + o.stepOut);
}

function* call(world, name, line) {
  world.audio.prayerCall();
  world.game.ui.prayerBanner(name);
  if (line) world.after(1.5, () => world.girl.say(line, 3.2));
  yield 0.2;
}

function awardNightLight(world, label) {
  const n = world.ch.doubleNightLights ? 2 : 1;
  world.stats.nightLights += n;
  world.audio.nightLight();
  world.game.ui.nightLight(n, label);
  world.game.ui.hud(world);
}

function rowLooks(ch) {
  const w = ch.rowWomen || '#4c3f4f', m = ch.rowMen || '#3f4352';
  return {
    woman: (d) => ({ sil: w, silAlpha: 0.62 - d * 0.14, style: 'girl', hijab: '#000', scale: 1 }),
    man: (d) => ({ sil: m, silAlpha: 0.5 - d * 0.12, style: 'man', thobe: '#000', scale: 1.04 }),
  };
}

function setupRows(world, b) {
  const L = rowLooks(world.ch);
  const s = b.spots;
  const rows = [];
  // the girl's row (women), with neighbours standing beside her (further into the scene)
  rows.push({ x: s.mat + 2, n: 2, depth0: 1.2, look: L.woman });
  rows.push({ x: s.mat + 52, n: 2, depth0: 0.8, look: L.woman });
  for (const mx of s.rowsMen || []) rows.push({ x: mx, n: 2, depth0: 1.2, look: L.man });
  makeRows(world, { Actor, rows });
}

export function* dayScript(world, game) {
  const ch = world.ch, P = ch.plan, T = P.times, ui = game.ui, g = world.girl, cat = world.cat, A = world.audio;
  const home = world.byId[P.home];
  const lines = ch.lines;
  const mama = world.byId.mama;

  // ------------------------------------------------ night: asleep
  world.time = T.tahajjud;
  home.target = home.open = 1;
  g.inside = P.home;
  g.x = P.bedX + 60;
  g.visible = false;
  world.sleeper = true;
  cat.x = P.catBedX;
  cat.mode = 'curl';
  cat.scripted = true;
  mama.visible = false;
  world.cam.focus = home.x + 230;
  world.control = false;
  world.moonBeam = 1;
  ui.hud(world);
  yield ui.titleCard(ch);
  yield 0.8;

  // ------------------------------------------------ Tahajjud
  A.chime();
  const wake = yield ui.choice(lines.tahajjudAsk || 'Wake up for Tahajjud?', 'Yes', 'Sleep a bit more', 'The night is quiet. The moon is in the window.');
  if (wake) {
    home.on = { bedlamp: true };
    yield 0.4;
    world.sleeper = false;
    g.visible = true;
    g.x = P.bedX + 70;
    g.facing = 1;
    g.setPose('stretch', 0);
    g.setPose('stand', 1.2);
    yield 1.0;
    cat.mode = 'sit';
    cat.stretch();
    A.meow();
    yield 1.2;
    cat.scripted = false;
    cat.follow();
    g.say(lines.tahajjudWake || 'Bismillah... quietly now.', 2.6);
    world.cam.focus = home.x + 360;
    yield* wudu(world, P.sinkX);
    world.cam.focus = home.x + 230;
    yield* pray(world, { name: 'Tahajjud', label: 'Tahajjud', matX: P.matX, dua: true, catX: P.matX - 28 });
    world.stats.tahajjud++;
    awardNightLight(world, 'Tahajjud');
    for (const d of world.dates) if (d.golden) d.hidden = false;
    yield 1.4;
  } else {
    yield* fade(world, 0.85, 1.2);
    world.timeTo(T.suhoor, 0.1);
    yield 1.4;
  }

  // ------------------------------------------------ Suhoor
  world.timeTo(T.suhoor, 2);
  home.on = { ...(home.on || {}), kitchen: true };
  mama.visible = true;
  mama.x = P.stoveX;
  mama.facing = -1;
  if (world.fadeBlack > 0) yield* fade(world, 0, 1.2);
  if (!wake) {
    world.sleeper = false;
    g.visible = true;
    g.x = P.bedX + 70;
    g.setPose('stretch', 0);
    g.setPose('stand', 1.2);
    cat.mode = 'sit';
    cat.stretch();
    cat.scripted = false;
    cat.follow();
  }
  mama.say(lines.suhoorCall, 3.4);
  world.cam.focus = home.x + 330;
  yield 1.2;
  world.control = true;
  ui.hint(game.touch ? 'Use ◀ ▶ to walk, ✋ to interact' : 'Walk with ← → (or A / D) · Interact with E or Space');
  yield* waitInteract(world, P.tableX, 'Eat suhoor');
  ui.hint(null);
  world.control = false;
  yield* walkTo(world, P.tableX);
  g.facing = 1;
  g.setPose('sitRest', 0.6);
  mama.walkTo(P.cushion2X);
  yield 0.8;
  g.say('Bismillah.', 2);
  for (let i = 0; i < 3; i++) {
    g.setPose('sitEat', 0.5);
    yield 0.8;
    g.setPose('sitRest', 0.5);
    yield 0.7;
  }
  mama.facing = -1;
  mama.setPose('sitRest', 0.6);
  mama.say(lines.suhoorMama, 3.2);
  yield 2.6;

  // ------------------------------------------------ Fajr
  world.timeTo(T.fajr, 3);
  yield 2;
  g.setPose('stand', 0.6);
  mama.setPose('stand', 0.6);
  yield 0.6;
  yield* call(world, 'Fajr', lines.fajr);
  world.control = true;
  yield* waitInteract(world, P.sinkX - 14, 'Make wudu');
  world.control = false;
  yield* wudu(world, P.sinkX);
  world.timeTo(T.fajr + 0.75, 26);
  world.cam.focus = home.x + 230;
  mama.walkTo(P.matX + 60);
  yield* pray(world, { name: 'Fajr', matX: P.matX, catX: P.matX - 28 });
  mama.walkTo(P.stoveX);
  mama.say(lines.afterFajr, 3.6);
  world.cam.focus = home.x + 400;
  yield 1.4;
  world.control = true;
  yield* waitInteract(world, P.doorX - 8, 'Step outside');
  world.control = false;
  yield* walkTo(world, P.doorX - 8);
  A.door();
  yield* fade(world, 1, 0.9);
  // ------------------------------------------------ Morning
  world.time = T.morning;
  home.target = home.open = 0;
  mama.visible = false;
  g.inside = null;
  g.x = P.outsideX;
  cat.x = P.outsideX - 30;
  world.cam.focus = null;
  world._camInit = false;
  world.flowTo(T.dhuhr, P.explore[0]);
  yield 0.3;
  yield* fade(world, 0, 1.2);
  ui.caption(lines.morning || 'Morning', 3.2);
  world.control = true;
  yield 1;
  g.say(lines.morningSay, 3);

  // ------------------------------------------------ Dhuhr
  yield () => world.time >= T.dhuhr - 0.001;
  yield* call(world, 'Dhuhr', lines.dhuhr);
  yield* waitInteract(world, world.byId[P.dhuhr.building].spots.door, lines.dhuhrPlace || 'Pray here');
  yield* prayerAt(world, P.dhuhr, 'Dhuhr');
  world.gates[0].open = true;
  world.time = Math.max(world.time, T.dhuhr + 0.3);
  world.flowTo(T.asr, P.explore[1]);
  world.control = true;

  // ------------------------------------------------ Asr
  yield () => world.time >= T.asr - 0.001;
  yield* call(world, 'Asr', lines.asr);
  yield* waitInteract(world, world.byId[P.asr.building].spots.door, lines.asrPlace || 'Pray here');
  yield* prayerAt(world, P.asr, 'Asr');
  world.gates[1].open = true;
  world.time = Math.max(world.time, T.asr + 0.3);
  world.flowTo(T.maghrib, P.explore[2]);
  world.control = true;

  // ------------------------------------------------ Iftar + Maghrib
  yield () => world.time >= T.maghrib - 0.001;
  yield* call(world, 'Maghrib', lines.maghrib);
  const mq = world.byId[P.maghrib.building];
  yield* waitInteract(world, mq.spots.door, 'Go to iftar');
  yield* enter(world, P.maghrib.building, { focus: mq.x + 220 });
  world.iftar = true;
  yield* walkTo(world, mq.spots.iftarSeat);
  g.facing = 1;
  g.setPose('sitRest', 0.6);
  yield 0.8;
  const n = world.stats.dates;
  if (n > 0) g.say(lines.shareDates ? lines.shareDates(n) : `I brought ${n} dates to share!`, 3);
  yield 2.4;
  g.say(lines.iftarDua || 'Bismillah.', 2.4);
  g.hold = 'date';
  g.setPose('sitEat', 0.6);
  A.collect();
  yield 1.4;
  g.setPose('sitRest', 0.5);
  yield 0.5;
  g.hold = 'water';
  g.setPose('sitEat', 0.6);
  yield 1.4;
  g.hold = null;
  g.setPose('sitRest', 0.5);
  yield 0.6;
  g.say(lines.iftarJoy || 'Alhamdulillah.', 2.4);
  yield 2;
  g.setPose('stand', 0.6);
  yield 0.6;
  world.cam.focus = mq.x + 300;
  yield* wudu(world, mq.spots.wudu);
  world.iftar = false;
  world.cam.focus = mq.spots.mat + 40;
  setupRows(world, mq);
  yield* pray(world, { name: 'Maghrib', matX: mq.spots.mat, rows: true, catX: mq.spots.mat - 32 });
  world.rows = [];
  world.cam.focus = mq.x + 220;
  yield* exit(world, P.maghrib.building, { stepOut: -30 });
  world.gates[2].open = true;
  world.time = Math.max(world.time, T.maghrib + 0.4);
  world.flowTo(T.isha, P.explore[3]);
  world.control = true;
  g.say(lines.afterMaghrib, 3);

  // ------------------------------------------------ Isha
  yield () => world.time >= T.isha - 0.001;
  yield* call(world, 'Isha', lines.isha);
  yield* waitInteract(world, mq.spots.door, 'Go to the masjid');
  yield* enter(world, P.isha.building, { focus: mq.x + 300 });
  yield* wudu(world, mq.spots.wudu);
  world.cam.focus = mq.spots.mat + 40;
  setupRows(world, mq);
  yield* pray(world, { name: 'Isha', matX: mq.spots.mat, rows: true, catX: mq.spots.mat - 32, keepCat: true });

  // ------------------------------------------------ Taraweeh (optional)
  const stay = yield ui.choice(lines.taraweehAsk || 'Stay for Taraweeh?', 'Yes', 'Head home', 'The lanterns are glowing softly.');
  if (stay) {
    cat.scripted = true;
    cat.goTo(mq.spots.shoes, 'curl');
    world.glowTarget = 1;
    for (let i = 0; i <= 30; i++) world.after(i * 0.1, () => (world.glowBoost = i / 30));
    yield 1.2;
    yield* pray(world, { name: 'Taraweeh', label: 'Taraweeh', rakat: 2, matX: mq.spots.mat, rows: true, catX: mq.spots.shoes, catMode: 'curl', keepCat: true });
    // the special shot: full rows under the dome
    ui.caption(lines.taraweehShot || 'Taraweeh, under the dome', 5);
    world.cam.focus = mq.spots.shot;
    world.cam.focusPivot = mq.spots.shot;
    world.cam.tzoom = 0.8;
    world.calmMode(true);
    g.setPose('qiyam', 0.8);
    world.setRowsPose('qiyam', 0.8);
    yield 2.2;
    g.setPose('ruku', 0.8);
    world.setRowsPose('ruku', 0.8);
    yield 1.8;
    g.setPose('itidal', 0.7);
    world.setRowsPose('itidal', 0.7);
    yield 1;
    g.setPose('sujood', 1);
    world.setRowsPose('sujood', 1);
    yield 2.2;
    g.setPose('jalsa', 0.8);
    world.setRowsPose('jalsa', 0.8);
    yield 1.4;
    world.calmMode(false);
    world.cam.tzoom = 1;
    world.cam.focusPivot = null;
    g.setPose('stand', 0.6);
    world.setRowsPose('stand', 0.6);
    world.stats.taraweeh++;
    awardNightLight(world, 'Taraweeh');
    yield 2;
    yield* walkTo(world, mq.spots.shoes + 30);
    cat.mode = 'sit';
    cat.stretch();
    A.purr(1.6);
    yield 1.4;
    cat.scripted = false;
    cat.follow();
  } else {
    cat.scripted = false;
    cat.follow();
  }
  world.rows = [];
  yield* exit(world, P.isha.building, { stepOut: -60 });
  world.control = false;
  world.timeTo(Math.max(world.time, 21.2), 4);
  g.walkTo(g.x - 120);
  yield 2.5;

  // ------------------------------------------------ Reflection
  yield ui.reflection(ch, world.stats, world);
  game.completeChapter(world);
}

function* prayerAt(world, spec, name) {
  const b = world.byId[spec.building];
  world.control = false;
  yield* enter(world, spec.building);
  const keeper = spec.keeper && world.byId[spec.keeper];
  if (keeper && spec.keeperLine) keeper.say(spec.keeperLine, 3.2);
  yield* wudu(world, b.spots.sink, spec.sinkFacing ?? 1);
  yield* pray(world, { name, matX: b.spots.mat, catX: b.spots.mat - 30 });
  if (keeper && spec.keeperAfter) keeper.say(spec.keeperAfter, 3);
  if (spec.gift) {
    yield 0.6;
    spec.gift(world);
  }
  yield* exit(world, spec.building, { stepOut: 30 });
}
