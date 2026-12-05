// Wudu and salah sequences. They play out without input, slowly and calmly.
// The five daily prayers are never skippable, scored, or treated as collectibles.
import { clamp } from '../core/util.js';

export const RAKAT = { Fajr: 2, Dhuhr: 4, Asr: 4, Maghrib: 3, Isha: 4, Tahajjud: 2, Taraweeh: 2 };

export function* walkTo(world, x) {
  world.girl.walkTo(x);
  yield () => world.girl.goal === null;
}

export function* wudu(world, x, facing = 1) {
  const g = world.girl, a = world.audio;
  yield* walkTo(world, x - facing * 16);
  g.facing = facing;
  g.hold = null;
  world.game.ui.caption('Wudu');
  const tap = [x - facing * 1, -46];
  const water = (dur) => {
    for (let i = 0; i < Math.floor(dur * 10); i++) world.after(i * 0.1, () => world.sparks.drops(tap[0], tap[1], 2));
  };
  a.water(5.5);
  g.setPose('wuduHands', 0.5);
  water(1.4);
  yield 1.5;
  g.setPose('wuduFace', 0.5);
  yield 1.3;
  g.setPose('wuduHands', 0.4);
  water(0.6);
  yield 0.6;
  g.setPose('wuduArm', 0.5);
  yield 1.2;
  g.setPose('wuduHead', 0.5);
  yield 1.0;
  g.setPose('wuduFeet', 0.6);
  water(0.8);
  yield 1.2;
  g.setPose('stand', 0.5);
  world.game.ui.caption(null);
  yield 0.5;
}

// opts: { name, matX, facing, rows (bool), dua (bool), label, catX, catMode }
export function* pray(world, o) {
  const g = world.girl, ui = world.game.ui, a = world.audio;
  const facing = o.facing ?? 1;
  const rakat = o.rakat ?? RAKAT[o.name] ?? 2;
  const pace = world.game.settings.pace === 'brief' ? 0.72 : 1;
  const W = (s) => s * pace;
  yield* walkTo(world, o.matX);
  g.facing = facing;
  // set the bag aside and lay out the mat
  g.setPose('crouch', 0.5);
  yield 0.4;
  if (g.bag > 0) {
    g.bag = 0;
    world.props.push({ kind: 'item', id: 'bag', draw: (ctx) => drawBag(ctx, o.matX - facing * 30) });
  }
  world.mat = { x: o.matX, facing, unroll: 0, color: o.matColor || world.ch.matColor || '#8a3b3b' };
  a.matUnroll();
  for (let i = 0; i <= 10; i++) world.after(i * 0.07, () => (world.mat.unroll = i / 10));
  yield 0.8;
  g.socks = 1;
  g.setPose('stand', 0.5);
  yield 0.5;
  // the cat settles at the edge of the mat
  const c = world.cat;
  c.scripted = true;
  if (o.catMode === 'curl') c.goTo(o.catX, 'curl');
  else c.goTo(o.catX ?? o.matX - facing * 30, 'sit');
  c.faceTo = o.matX;
  ui.compass(world.ch.qibla ?? 60, true);
  world.calmMode(true);
  ui.prayerCaption(o.label || o.name, rakat);
  yield W(1.2);

  const P = (name, dur) => {
    g.setPose(name, dur);
    if (o.rows) world.setRowsPose(name, dur);
  };
  P('takbir', 0.7);
  yield W(1.5);
  for (let i = 0; i < rakat; i++) {
    ui.rakah(i);
    P('qiyam', 0.6);
    yield W(i === 0 ? 2.6 : 2.0);
    P('ruku', 0.8);
    yield W(1.5);
    P('itidal', 0.7);
    yield W(0.8);
    P('sujood', 1.0);
    yield W(1.5);
    P('jalsa', 0.7);
    yield W(0.9);
    P('sujood', 0.7);
    yield W(1.5);
    const last = i === rakat - 1;
    if ((i === 1 && rakat > 2) || last) {
      P('tashahhud', 0.8);
      yield W(last ? 3.2 : 2.2);
    }
    if (!last) {
      P('stand', 0.9);
      yield W(0.5);
    }
  }
  ui.rakah(rakat);
  P('salamR', 0.6);
  yield W(1.2);
  P('salamL', 0.9);
  yield W(1.2);
  P('jalsa', 0.6);
  yield W(0.7);
  if (o.dua) {
    g.setPose('dua', 0.8);
    yield 0.8;
    // small lights rise from her hands
    for (let k = 0; k < 18; k++) world.after(k * 0.18, () => world.sparks.rise(g.x + facing * 12, -36, 14, 1, '#fff0c0', { speed: 16, life: 3.2, r: 5 }));
    yield 3.6;
    g.setPose('jalsa', 0.7);
    yield 0.6;
  }
  world.calmMode(false);
  ui.prayerCaption(null);
  ui.compass(0, false);
  yield 0.4;
  g.setPose('crouch', 0.6);
  yield 0.5;
  a.matUnroll();
  for (let i = 0; i <= 10; i++) world.after(i * 0.06, () => world.mat && (world.mat.unroll = 1 - i / 10));
  yield 0.7;
  world.mat = null;
  g.socks = 0;
  const bi = world.props.findIndex((p) => p.id === 'bag');
  if (bi >= 0) {
    world.props.splice(bi, 1);
    g.bag = 1;
  }
  g.setPose('stand', 0.5);
  c.scripted = false;
  c.faceTo = null;
  if (!o.keepCat) c.follow();
  if (RAKAT[o.name] && ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].includes(o.name)) {
    world.prayed[o.name] = true;
    world.stats.prayers++;
    ui.hud(world);
  }
  yield 0.5;
}

function drawBag(ctx, x) {
  ctx.fillStyle = '#7b8a5a';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x - 6, -15, 12, 15, 4) : ctx.rect(x - 6, -15, 12, 15);
  ctx.fill();
  ctx.fillStyle = '#5f6c44';
  ctx.fillRect(x - 5, -8, 10, 5);
}

// sets up congregation silhouettes (soft, faceless) in rows ahead/around the girl
export function makeRows(world, spec) {
  const rows = [];
  const { Actor } = spec;
  const mk = (x, look, depth, lag) => {
    const a = new Actor(look, x, 1);
    a.idle = false;
    a.bag = 0;
    a.y = -depth * 7;
    a.scale = 1 - depth * 0.07;
    a.setPose('stand', 0);
    rows.push({ actor: a, depth, lag });
  };
  for (const r of spec.rows) for (let d = 0; d < r.n; d++) mk(r.x + (Math.random() - 0.5) * 3, r.look(d), r.depth0 + d, 0.12 + Math.random() * 0.35);
  rows.sort((a, b) => b.depth - a.depth);
  world.rows = rows;
}
