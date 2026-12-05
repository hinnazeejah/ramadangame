// Cutaway buildings with painted interiors, parameterized so other chapters can restyle them.
import { rng, rgba, shade, mix, TAU } from '../core/util.js';
import { wash, rectPts, cluster, roundRect, snowCap, windowRect, stringLights, crescentShape, star, WARM_WINDOW } from './painters.js';

const archPath = (ctx, x, y, w, h, pointed = true) => {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h + w * 0.5);
  if (pointed) {
    ctx.quadraticCurveTo(x, y - h, x + w / 2, y - h - w * 0.15);
    ctx.quadraticCurveTo(x + w, y - h, x + w, y - h + w * 0.5);
  } else ctx.arc(x + w / 2, y - h + w * 0.5, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y);
  ctx.closePath();
};

function rug(ctx, r, x, w, col, y = 0) {
  wash(ctx, r, rectPts(x, y - 3, w, 4), col, { layers: 2, smoothEdges: false, amp: 0.4, edge: 0.3 });
  ctx.fillStyle = rgba('#e8c878', 0.6);
  ctx.fillRect(x + 2, y - 2, w - 4, 0.8);
}

function wallTexture(ctx, r, x, y, w, h, col) {
  wash(ctx, r, rectPts(x, y, w, h), col, { layers: 3, amp: 1.2, smoothEdges: false, alpha: 0.25, base: 1, edge: 0 });
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba(shade(col, -0.25), 0.35));
  g.addColorStop(0.3, rgba(shade(col, 0), 0));
  g.addColorStop(1, rgba(shade(col, -0.15), 0.25));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function lanternShape(ctx, x, y, s = 1, col = '#c9973a') {
  ctx.strokeStyle = rgba('#4a3a30', 0.8);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x, y - 30 * s);
  ctx.lineTo(x, y - 9 * s);
  ctx.stroke();
  ctx.fillStyle = rgba(col);
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y - 6 * s);
  ctx.lineTo(x, y - 10 * s);
  ctx.lineTo(x + 4 * s, y - 6 * s);
  ctx.lineTo(x + 5 * s, y + 3 * s);
  ctx.lineTo(x, y + 7 * s);
  ctx.lineTo(x - 5 * s, y + 3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgba('#ffe4a8', 0.95);
  ctx.fillRect(x - 2.5 * s, y - 5 * s, 5 * s, 7 * s);
}

// ================================================================== HOME
export function homeBuilding(x, o = {}) {
  const w = 620, h = 175, roofH = 90;
  const wall = o.wall || '#b4c2b0';
  const roof = o.roof || '#5d5a66';
  const inWall = o.inWall || '#efe0c6';
  const inWall2 = o.inWall2 || '#e7d2b8';
  const floor = o.floor || '#a8795a';
  const snow = o.snow ?? true;
  const X = (v) => x + v;
  const spots = {
    bed: X(85), window: X(185), mat: X(178), sink: X(552), table: X(430), stove: X(500), door: X(600), outside: X(660), wall: X(275), mama: X(505),
  };
  const winRect = [X(150), -128, 70, 62];
  const lights = [
    { x: X(470), y: -60, r: 34, color: WARM_WINDOW, kind: 'window', rect: [X(450), -100, 40, 46] },
    { x: X(300), y: -80, r: 22, color: WARM_WINDOW, kind: 'window', rect: [X(285), -100, 30, 40] },
    { x: X(624), y: -60, r: 26, color: '#ffd9a0', kind: 'lamp' },
  ];
  const interiorLights = [
    { x: X(440), y: -132, r: 120, color: '#ffcf8a', kind: 'ilamp', on: 'kitchen' },
    { x: X(105), y: -92, r: 60, color: '#ffcf8a', kind: 'ilamp', on: 'bedlamp' },
  ];
  const lightsWire = [];
  const wire = stringLights(lightsWire, [[X(-6), -h + 3], [X(155), -h - roofH * 0.5 + 4], [X(w / 2), -h - roofH + 8], [X(w - 155), -h - roofH * 0.5 + 4], [X(w + 6), -h + 3]], rng(5), ['#ffd38a', '#fff0c4', '#ffc4a0']);
  lights.push(...lightsWire);

  const roofPts = [[X(-12), -h + 2], [X(w / 2), -h - roofH], [X(w + 12), -h + 2], [X(w + 4), -h + 8], [X(w / 2), -h - roofH + 8], [X(-4), -h + 8]];

  const facade = (ctx) => {
    const r = rng(101);
    wash(ctx, r, rectPts(X(0), -h, w, h), wall, { layers: 3, amp: 1.2, smoothEdges: false, edge: 0.25, base: 1 });
    ctx.strokeStyle = rgba(shade(wall, -0.3), 0.16);
    ctx.lineWidth = 0.7;
    for (let yy = -h + 6; yy < 0; yy += 6) {
      ctx.beginPath();
      ctx.moveTo(X(1), yy);
      ctx.lineTo(X(w - 1), yy);
      ctx.stroke();
    }
    wash(ctx, r, [[X(2), -h], [X(w / 2), -h - roofH + 6], [X(w - 2), -h]], shade(wall, 0.05), { layers: 2, smoothEdges: false, amp: 1 });
    ctx.fillStyle = rgba('#f2ebe0');
    ctx.beginPath();
    ctx.arc(X(w / 2), -h - roofH * 0.42 + 12, 13, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba('#6a5050');
    ctx.beginPath();
    ctx.arc(X(w / 2), -h - roofH * 0.42 + 12, 10, 0, TAU);
    ctx.fill();
    wash(ctx, r, roofPts, roof, { layers: 3, smoothEdges: false, amp: 1, edge: 0.3 });
    if (snow) snowCap(ctx, r, [[X(-12), -h + 1], [X(w / 2), -h - roofH - 1], [X(w + 12), -h + 1]], 6);
    // bedroom window (lantern window) - transparent panes so lanterns & night show
    windowRect(ctx, r, winRect[0], winRect[1], winRect[2], winRect[3], { frame: '#f3ece0', curtain: '#e8c4b4', pane: '#6a5a6a' });
    windowRect(ctx, r, X(30), -110, 40, 46, { curtain: '#e8c4b4' });
    windowRect(ctx, r, X(285), -100, 30, 40, {});
    windowRect(ctx, r, X(450), -100, 40, 46, { curtain: '#d8e0c4', crescent: true });
    // door
    wash(ctx, r, rectPts(X(586), -56, 30, 56), '#efe6d8', { layers: 1, smoothEdges: false, amp: 0.5 });
    wash(ctx, r, rectPts(X(589), -53, 24, 53), o.door || '#7a4a3e', { layers: 2, smoothEdges: false, amp: 0.5, edge: 0.3 });
    ctx.fillStyle = rgba('#e8c070', 0.9);
    star(ctx, X(601), -40, 4.5, 2, 8);
    ctx.fillStyle = rgba('#e8c070');
    ctx.beginPath();
    ctx.arc(X(608), -26, 1.4, 0, TAU);
    ctx.fill();
    // porch
    wash(ctx, r, rectPts(X(576), -64, 54, 6), shade(roof, 0.1), { layers: 2, smoothEdges: false, amp: 0.5 });
    if (snow) snowCap(ctx, r, [[X(575), -64], [X(631), -64]], 3);
    ctx.fillStyle = rgba('#ece4d8');
    ctx.fillRect(X(578), -58, 2.5, 58);
    ctx.fillRect(X(626), -58, 2.5, 58);
    ctx.fillStyle = rgba('#3a3232');
    ctx.fillRect(X(620), -62, 4, 6);
    wash(ctx, r, rectPts(X(578), -4, 50, 5), '#c8bcb0', { layers: 1, smoothEdges: false, amp: 0.4 });
    if (snow) wash(ctx, r, [[X(-8), 2], [X(-2), -7], [X(200), -9], [X(400), -6], [X(570), -7], [X(574), 2]], '#eef0f4', { layers: 2, amp: 1.5, base: 0.9 });
    wire(ctx);
  };

  const interior = (ctx) => {
    const r = rng(202);
    // roof cross-section
    wash(ctx, r, roofPts, roof, { layers: 2, smoothEdges: false, amp: 1, edge: 0.3 });
    if (snow) snowCap(ctx, r, [[X(-12), -h + 1], [X(w / 2), -h - roofH - 1], [X(w + 12), -h + 1]], 6);
    wash(ctx, r, [[X(4), -h], [X(w / 2), -h - roofH + 10], [X(w - 4), -h]], '#8a6a58', { layers: 2, smoothEdges: false, amp: 1 });
    // attic beams
    ctx.strokeStyle = rgba('#6a4a3a', 0.6);
    ctx.lineWidth = 3;
    for (const bx of [140, 310, 480]) {
      ctx.beginPath();
      ctx.moveTo(X(bx), -h);
      ctx.lineTo(X(bx), -h - (roofH - 10) * (1 - Math.abs(bx - w / 2) / (w / 2)));
      ctx.stroke();
    }
    // outer walls cross-section
    wash(ctx, r, rectPts(X(0), -h - 4, w, 8), shade(wall, -0.2), { layers: 1, smoothEdges: false, amp: 0.4 });
    // bedroom walls
    wallTexture(ctx, r, X(6), -h + 4, 268, h - 4, inWall);
    // wallpaper dots
    ctx.fillStyle = rgba(shade(inWall, -0.15), 0.35);
    for (let yy = -h + 18; yy < -30; yy += 16) for (let xx = 14; xx < 268; xx += 16) if ((xx + yy) % 32 === 0) {
      ctx.beginPath();
      ctx.arc(X(xx), yy, 1.3, 0, TAU);
      ctx.fill();
    }
    // kitchen walls
    wallTexture(ctx, r, X(274), -h + 4, w - 280, h - 4, inWall2);
    // tiles behind counter
    ctx.strokeStyle = rgba('#ffffff', 0.35);
    ctx.lineWidth = 0.6;
    for (let yy = -90; yy < -40; yy += 8) {
      ctx.beginPath();
      ctx.moveTo(X(510), yy);
      ctx.lineTo(X(w - 8), yy);
      ctx.stroke();
    }
    // dividing wall with doorway
    wash(ctx, r, rectPts(X(268), -h + 4, 12, h - 84), shade(inWall, -0.25), { layers: 1, smoothEdges: false, amp: 0.4 });
    ctx.fillStyle = rgba(shade(inWall, -0.35), 0.5);
    ctx.fillRect(X(268), -82, 12, 82);
    // window with transparent glass (the world shows through)
    const [wx, wy, ww, wh] = winRect;
    wash(ctx, r, rectPts(wx - 5, wy - 5, ww + 10, wh + 10), '#f3ece0', { layers: 1, smoothEdges: false, amp: 0.4, base: 1 });
    ctx.clearRect(wx, wy, ww, wh);
    ctx.fillStyle = rgba('#f3ece0');
    ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
    ctx.fillRect(wx, wy + wh / 2 - 1, ww, 2);
    wash(ctx, r, rectPts(wx - 8, wy + wh + 2, ww + 16, 5), '#e6dccb', { layers: 1, smoothEdges: false, amp: 0.3 });
    // curtains
    ctx.fillStyle = rgba('#d9a8a0', 0.9);
    ctx.beginPath();
    ctx.moveTo(wx - 8, wy - 8);
    ctx.quadraticCurveTo(wx + 2, wy + 20, wx - 4, wy + wh + 10);
    ctx.lineTo(wx - 12, wy + wh + 10);
    ctx.lineTo(wx - 12, wy - 8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wx + ww + 8, wy - 8);
    ctx.quadraticCurveTo(wx + ww - 2, wy + 20, wx + ww + 4, wy + wh + 10);
    ctx.lineTo(wx + ww + 12, wy + wh + 10);
    ctx.lineTo(wx + ww + 12, wy - 8);
    ctx.fill();
    ctx.fillStyle = rgba('#6a4a3a');
    ctx.fillRect(wx - 16, wy - 10, ww + 32, 2.5);
    // floor
    wash(ctx, r, rectPts(X(4), -6, w - 8, 10), floor, { layers: 2, smoothEdges: false, amp: 0.5, edge: 0.3 });
    ctx.strokeStyle = rgba(shade(floor, -0.3), 0.4);
    ctx.lineWidth = 0.6;
    for (let xx = 10; xx < w; xx += 22) {
      ctx.beginPath();
      ctx.moveTo(X(xx), -6);
      ctx.lineTo(X(xx - 3), 4);
      ctx.stroke();
    }
    // bedroom rug
    wash(ctx, r, rectPts(X(140), -6, 90, 4), '#b5765e', { layers: 2, smoothEdges: false, amp: 0.5 });
    // bed
    wash(ctx, r, rectPts(X(20), -34, 130, 28), '#8a5e48', { layers: 2, smoothEdges: false, amp: 0.6, edge: 0.3 });
    wash(ctx, r, rectPts(X(14), -62, 12, 62), '#7a5040', { layers: 2, smoothEdges: false, amp: 0.4 });
    wash(ctx, r, rectPts(X(144), -46, 10, 46), '#7a5040', { layers: 2, smoothEdges: false, amp: 0.4 });
    wash(ctx, r, rectPts(X(24), -40, 122, 9), '#f2ece4', { layers: 1, smoothEdges: false, amp: 0.4 });
    // pillow
    wash(ctx, r, [[X(28), -40], [X(30), -50], [X(56), -51], [X(60), -41]], '#f6f0e8', { layers: 2, amp: 0.8 });
    // bookshelf
    wash(ctx, r, rectPts(X(232), -120, 30, 114), '#8a6450', { layers: 2, smoothEdges: false, amp: 0.4, edge: 0.3 });
    for (let sh = 0; sh < 4; sh++) {
      const sy = -112 + sh * 28;
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = rgba(r.pick(['#a65d4e', '#5e7d8a', '#c9a060', '#6d8a5e', '#8e6a9a']), 0.9);
        ctx.fillRect(X(235 + b * 5), sy + 4 + r() * 3, 4, 18);
      }
    }
    // framed calligraphy-like ornament (abstract)
    wash(ctx, r, rectPts(X(60), -140, 46, 30), '#c9a878', { layers: 1, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#f4ead4');
    ctx.fillRect(X(64), -136, 38, 22);
    ctx.strokeStyle = rgba('#5a6a4a', 0.9);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(X(70), -122);
    ctx.bezierCurveTo(X(76), -132, X(82), -116, X(88), -126);
    ctx.quadraticCurveTo(X(92), -130, X(96), -121);
    ctx.stroke();
    // kitchen: counter + sink + stove + shelves
    wash(ctx, r, rectPts(X(505), -40, 108, 40), '#c9b49a', { layers: 2, smoothEdges: false, amp: 0.4, edge: 0.3 });
    wash(ctx, r, rectPts(X(502), -43, 114, 5), '#e8ded0', { layers: 1, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#9aa8b0');
    ctx.fillRect(X(538), -44, 28, 3);
    ctx.strokeStyle = rgba('#8a9aa4');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(552), -44);
    ctx.lineTo(X(552), -56);
    ctx.quadraticCurveTo(X(552), -60, X(558), -58);
    ctx.stroke();
    // stove pot
    wash(ctx, r, rectPts(X(578), -54, 22, 10), '#5a6470', { layers: 1, smoothEdges: false, amp: 0.3 });
    // upper shelves with jars
    wash(ctx, r, rectPts(X(505), -128, 108, 4), '#8a6450', { layers: 1, smoothEdges: false, amp: 0.3 });
    for (let j = 0; j < 6; j++) {
      ctx.fillStyle = rgba(r.pick(['#e6c88a', '#c47a5a', '#9ab08a', '#e8e0d0']), 0.9);
      roundRect(ctx, X(512 + j * 16), -142, 10, 14, 3);
      ctx.fill();
    }
    // window in kitchen (transparent)
    ctx.fillStyle = rgba('#f3ece0');
    ctx.fillRect(X(446), -104, 48, 54);
    ctx.clearRect(X(450), -100, 40, 46);
    ctx.fillRect(X(469), -100, 2, 46);
    // dining table + chairs
    wash(ctx, r, rectPts(X(380), -32, 100, 5), '#9a6a4e', { layers: 2, smoothEdges: false, amp: 0.4, edge: 0.3 });
    ctx.fillStyle = rgba('#7a5040');
    ctx.fillRect(X(386), -28, 4, 28);
    ctx.fillRect(X(470), -28, 4, 28);
    wash(ctx, r, rectPts(X(376), -36, 108, 4), '#f0e4d0', { layers: 1, smoothEdges: false, amp: 0.3 });
    // floor cushions for eating
    for (const cx of [400, 456]) wash(ctx, r, [[X(cx - 12), -4], [X(cx - 10), -11], [X(cx + 10), -11], [X(cx + 12), -4]], '#b8645a', { layers: 2, amp: 0.6 });
    // ceiling lamp
    ctx.strokeStyle = rgba('#3a3030');
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(X(440), -h + 4);
    ctx.lineTo(X(440), -140);
    ctx.stroke();
    ctx.fillStyle = rgba('#c9973a');
    ctx.beginPath();
    ctx.moveTo(X(428), -132);
    ctx.lineTo(X(440), -142);
    ctx.lineTo(X(452), -132);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba('#ffe8b0');
    ctx.beginPath();
    ctx.arc(X(440), -131, 3.5, 0, TAU);
    ctx.fill();
    // bedside lamp
    wash(ctx, r, rectPts(X(156), -26, 22, 26), '#8a6450', { layers: 1, smoothEdges: false, amp: 0.3 });
    // inner door frame (front door)
    wash(ctx, r, rectPts(X(586), -60, 26, 56), '#6a4034', { layers: 2, smoothEdges: false, amp: 0.3 });
    // outer wall edges
    wash(ctx, r, rectPts(X(0), -h, 7, h), shade(wall, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(X(w - 7), -h, 7, h), shade(wall, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    if (snow) wash(ctx, r, [[X(-8), 2], [X(-6), -6], [X(4), -6], [X(4), 2]], '#eef0f4', { layers: 1, amp: 1 });
  };

  return {
    id: 'home', x, w, top: -h - roofH - 30, bottom: 30, room: [x + 6, -h + 4, w - 12, h - 4], lamp: (wd) => (wd.byId.home.on?.kitchen ? '#f6dab4' : '#b8aed0'), lampAmt: (wd) => (wd.byId.home.on?.kitchen ? 0.9 : wd.byId.home.on?.bedlamp ? 0.55 : 0.3), facade, interior, lights, interiorLights, spots, winRect,
    // bedside lamp glow (lit for tahajjud), kitchen lamp lit for suhoor
  };
}

// ================================================================== BAKERY / SHOP
export function shopBuilding(x, o = {}) {
  const w = o.w || 270, h = o.h || 150;
  const brick = o.brick || '#b07a64';
  const X = (v) => x + v;
  const spots = { door: X(42), sink: X(236), mat: X(190), counter: X(110), keeper: X(105), outside: X(42) };
  const lights = [
    { x: X(150), y: -70, r: 60, color: WARM_WINDOW, kind: 'window', rect: [X(80), -105, 140, 70] },
  ];
  const interiorLights = [{ x: X(140), y: -120, r: 130, color: '#ffd8a0', kind: 'ilamp' }];
  const awning = o.awning || ['#a85a4a', '#efe2cc'];
  const awningDraw = (ctx, r) => {
    for (let i = 0; i < 12; i++) {
      const ax = X(70 + i * 14);
      ctx.fillStyle = rgba(awning[i % 2]);
      ctx.beginPath();
      ctx.moveTo(ax, -120);
      ctx.lineTo(ax + 14, -120);
      ctx.lineTo(ax + 16, -102);
      ctx.quadraticCurveTo(ax + 9, -97, ax + 2, -102);
      ctx.closePath();
      ctx.fill();
    }
    if (o.snow ?? true) snowCap(ctx, r, [[X(68), -121], [X(240), -121]], 3);
  };
  const facade = (ctx) => {
    const r = rng(303 + x);
    wash(ctx, r, rectPts(X(0), -h, w, h), brick, { layers: 3, amp: 1, smoothEdges: false, edge: 0.3, base: 1 });
    ctx.strokeStyle = rgba(shade(brick, -0.35), 0.25);
    ctx.lineWidth = 0.6;
    for (let yy = -h + 5, row = 0; yy < 0; yy += 5, row++) {
      ctx.beginPath();
      ctx.moveTo(X(0), yy);
      ctx.lineTo(X(w), yy);
      ctx.stroke();
      for (let xx = (row % 2) * 6; xx < w; xx += 12) {
        ctx.beginPath();
        ctx.moveTo(X(xx), yy);
        ctx.lineTo(X(xx), yy + 5);
        ctx.stroke();
      }
    }
    // cornice
    wash(ctx, r, rectPts(X(-6), -h - 8, w + 12, 10), shade(brick, -0.25), { layers: 1, smoothEdges: false, amp: 0.4 });
    if (o.snow ?? true) snowCap(ctx, r, [[X(-6), -h - 8], [X(w + 6), -h - 8]], 4);
    // sign board with a painted loaf + crescent
    wash(ctx, r, rectPts(X(80), -h + 8, 140, 22), o.sign || '#2f4a48', { layers: 2, smoothEdges: false, amp: 0.4, edge: 0.3 });
    ctx.fillStyle = rgba('#e8c878');
    ctx.beginPath();
    ctx.ellipse(X(150), -h + 19, 14, 6, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rgba('#2f4a48');
    ctx.lineWidth = 1;
    for (const k of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(X(150 + k - 2), -h + 15);
      ctx.lineTo(X(150 + k + 2), -h + 23);
      ctx.stroke();
    }
    crescentShape(ctx, X(122), -h + 19, 5, '#e8c878');
    crescentShape(ctx, X(178), -h + 19, 5, '#e8c878');
    // shop window
    wash(ctx, r, rectPts(X(76), -108, 148, 78), '#3a3030', { layers: 1, smoothEdges: false, amp: 0.3 });
    const g = ctx.createLinearGradient(0, -105, 0, -32);
    g.addColorStop(0, rgba('#8a6048'));
    g.addColorStop(1, rgba('#5a3c30'));
    ctx.fillStyle = g;
    ctx.fillRect(X(80), -105, 140, 72);
    // breads in window
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = rgba(r.pick(['#d9a35a', '#c98a48', '#e8c078', '#b5763a']));
      ctx.beginPath();
      ctx.ellipse(X(92 + i * 17), -40 - (i % 2) * 4, 7, 4, 0, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = rgba('#e8b46a');
      ctx.beginPath();
      ctx.arc(X(100 + i * 26), -70, 6, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = rgba('#3a3030');
    ctx.fillRect(X(149), -105, 2, 72);
    awningDraw(ctx, r);
    // door
    wash(ctx, r, rectPts(X(24), -70, 36, 70), '#3a3030', { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(X(28), -66, 28, 66), o.door || '#3e5a58', { layers: 2, smoothEdges: false, amp: 0.4 });
    ctx.fillStyle = rgba('#8a6a50');
    ctx.fillRect(X(32), -60, 20, 28);
    // upstairs windows
    for (const wx of [30, 180]) windowRect(ctx, r, X(wx), -h + 8, 26, 0 + 24, { curtain: '#e8d4b4' });
  };
  const interior = (ctx) => {
    const r = rng(404 + x);
    wash(ctx, r, rectPts(X(-6), -h - 8, w + 12, 10), shade(brick, -0.25), { layers: 1, smoothEdges: false, amp: 0.4 });
    if (o.snow ?? true) snowCap(ctx, r, [[X(-6), -h - 8], [X(w + 6), -h - 8]], 4);
    wash(ctx, r, rectPts(X(0), -h, w, 6), shade(brick, -0.1), { layers: 1, smoothEdges: false, amp: 0.3 });
    wallTexture(ctx, r, X(4), -h + 6, w - 8, h - 6, o.inWall || '#ecd9bc');
    // shelves with bread
    for (let s = 0; s < 3; s++) {
      const sy = -128 + s * 26;
      wash(ctx, r, rectPts(X(40), sy, 130, 3), '#7a5440', { layers: 1, smoothEdges: false, amp: 0.2 });
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = rgba(r.pick(['#d9a35a', '#c98a48', '#e8c078', '#b5763a', '#f0d8a8']));
        ctx.beginPath();
        ctx.ellipse(X(48 + i * 14), sy - 4, 6, 3.6, 0, 0, TAU);
        ctx.fill();
      }
    }
    // counter
    wash(ctx, r, rectPts(X(70), -40, 100, 40), '#8a5e44', { layers: 2, smoothEdges: false, amp: 0.4, edge: 0.3 });
    wash(ctx, r, rectPts(X(66), -44, 108, 5), '#d8c8b0', { layers: 1, smoothEdges: false, amp: 0.3 });
    // tray of sweets on counter
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = rgba(i % 2 ? '#e0b060' : '#c88a50');
      ctx.fillRect(X(84 + i * 9), -50, 7, 5);
    }
    // quiet corner: small rug rolled & a little shelf, a sink in the back
    wash(ctx, r, rectPts(X(222), -42, 32, 40), '#d8d0c4', { layers: 1, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#9aa8b0');
    ctx.fillRect(X(226), -44, 24, 4);
    ctx.strokeStyle = rgba('#8a9aa4');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(238), -44);
    ctx.lineTo(X(238), -56);
    ctx.quadraticCurveTo(X(238), -60, X(244), -58);
    ctx.stroke();
    // little framed crescent
    wash(ctx, r, rectPts(X(186), -120, 26, 26), '#c9a878', { layers: 1, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#2f4a48');
    ctx.fillRect(X(189), -117, 20, 20);
    crescentShape(ctx, X(199), -107, 6, '#e8c878');
    // hanging lamp
    ctx.strokeStyle = rgba('#3a3030');
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(X(140), -h + 6);
    ctx.lineTo(X(140), -134);
    ctx.stroke();
    ctx.fillStyle = rgba('#c9973a');
    ctx.beginPath();
    ctx.arc(X(140), -130, 7, Math.PI, 0);
    ctx.fill();
    // floor
    wash(ctx, r, rectPts(X(4), -5, w - 8, 9), o.floor || '#9a7a60', { layers: 2, smoothEdges: false, amp: 0.4 });
    ctx.fillStyle = rgba('#e8dccb', 0.3);
    for (let xx = 4; xx < w - 8; xx += 16) ctx.fillRect(X(xx), -5, 8, 9);
    wash(ctx, r, rectPts(X(0), -h, 6, h), shade(brick, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(X(w - 6), -h, 6, h), shade(brick, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
  };
  return { id: o.id || 'shop', x, w, top: -h - 40, bottom: 30, room: [x + 4, -h + 6, w - 8, h - 6], facade, interior, lights, interiorLights, spots };
}

// ================================================================== COMMUNITY CENTER / LIBRARY
export function centerBuilding(x, o = {}) {
  const w = o.w || 300, h = o.h || 165;
  const stone = o.stone || '#cbbca6';
  const X = (v) => x + v;
  const spots = { door: X(40), sink: X(66), mat: X(210), outside: X(40) };
  const lights = [];
  for (const wx of [90, 160, 230]) lights.push({ x: X(wx + 18), y: -95, r: 34, color: WARM_WINDOW, kind: 'window', rect: [X(wx), -125, 36, 60] });
  const interiorLights = [{ x: X(150), y: -120, r: 150, color: '#ffd8a0', kind: 'ilamp' }];
  const facade = (ctx) => {
    const r = rng(505 + x);
    wash(ctx, r, rectPts(X(0), -h, w, h), stone, { layers: 3, amp: 1, smoothEdges: false, edge: 0.3, base: 1 });
    // pediment
    wash(ctx, r, [[X(-8), -h], [X(w / 2), -h - 40], [X(w + 8), -h]], shade(stone, -0.08), { layers: 2, smoothEdges: false, amp: 0.6, edge: 0.3 });
    if (o.snow ?? true) snowCap(ctx, r, [[X(-8), -h - 1], [X(w / 2), -h - 41], [X(w + 8), -h - 1]], 5);
    // round window in pediment
    ctx.fillStyle = rgba('#5a4a44');
    ctx.beginPath();
    ctx.arc(X(w / 2), -h - 16, 9, 0, TAU);
    ctx.fill();
    // tall arched windows
    for (const wx of [90, 160, 230]) {
      ctx.fillStyle = rgba('#f0e8dc');
      archPath(ctx, X(wx - 3), -62, 42, 68, false);
      ctx.fill();
      ctx.fillStyle = rgba('#7a5a4a');
      archPath(ctx, X(wx), -65, 36, 60, false);
      ctx.fill();
      ctx.fillStyle = rgba('#f0e8dc');
      ctx.fillRect(X(wx + 17), -122, 2, 57);
    }
    // columns
    for (const cx of [72, 140, 210, 280]) {
      wash(ctx, r, rectPts(X(cx - 4), -h + 6, 8, h - 6), shade(stone, 0.1), { layers: 1, smoothEdges: false, amp: 0.3 });
    }
    // door
    ctx.fillStyle = rgba('#f0e8dc');
    archPath(ctx, X(22), 0, 40, 72, false);
    ctx.fill();
    ctx.fillStyle = rgba(o.door || '#5a4a3a');
    archPath(ctx, X(26), 0, 32, 66, false);
    ctx.fill();
    // steps
    wash(ctx, r, rectPts(X(12), -4, 60, 5), shade(stone, -0.1), { layers: 1, smoothEdges: false, amp: 0.4 });
    // little books emblem
    ctx.fillStyle = rgba('#7a5040');
    ctx.fillRect(X(w / 2 - 10), -h + 10, 20, 14);
    ctx.fillStyle = rgba('#e8dcc4');
    ctx.fillRect(X(w / 2 - 8), -h + 12, 7, 10);
    ctx.fillRect(X(w / 2 + 1), -h + 12, 7, 10);
    if (o.snow ?? true) wash(ctx, r, [[X(-6), 2], [X(-2), -6], [X(w * 0.5), -7], [X(w + 2), -5], [X(w + 6), 2]], '#eef0f4', { layers: 2, amp: 1.3, base: 0.9 });
  };
  const interior = (ctx) => {
    const r = rng(606 + x);
    wash(ctx, r, [[X(-8), -h], [X(w / 2), -h - 40], [X(w + 8), -h]], shade(stone, -0.08), { layers: 2, smoothEdges: false, amp: 0.6, edge: 0.3 });
    if (o.snow ?? true) snowCap(ctx, r, [[X(-8), -h - 1], [X(w / 2), -h - 41], [X(w + 8), -h - 1]], 5);
    wallTexture(ctx, r, X(4), -h, w - 8, h, o.inWall || '#e9dcc6');
    // bookshelves left
    for (let b = 0; b < 2; b++) {
      wash(ctx, r, rectPts(X(90 + b * 34), -140, 30, 136), '#7a5440', { layers: 1, smoothEdges: false, amp: 0.3, edge: 0.3 });
      for (let s = 0; s < 5; s++) for (let k = 0; k < 5; k++) {
        ctx.fillStyle = rgba(r.pick(['#a65d4e', '#5e7d8a', '#c9a060', '#6d8a5e', '#8e6a9a', '#d8c8a8']), 0.9);
        ctx.fillRect(X(93 + b * 34 + k * 5), -134 + s * 27 + r() * 3, 4, 20);
      }
    }
    // tall window (transparent) behind prayer corner
    ctx.fillStyle = rgba('#f0e8dc');
    archPath(ctx, X(193), -58, 46, 82, false);
    ctx.fill();
    ctx.save();
    archPath(ctx, X(197), -62, 38, 74, false);
    ctx.clip();
    ctx.clearRect(X(190), -160, 60, 120);
    ctx.restore();
    ctx.fillStyle = rgba('#f0e8dc');
    ctx.fillRect(X(215), -128, 2, 66);
    // sink & small towel
    wash(ctx, r, rectPts(X(52), -40, 30, 38), '#d8d0c4', { layers: 1, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#9aa8b0');
    ctx.fillRect(X(55), -42, 24, 4);
    ctx.strokeStyle = rgba('#8a9aa4');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(67), -42);
    ctx.lineTo(X(67), -54);
    ctx.quadraticCurveTo(X(67), -58, X(73), -56);
    ctx.stroke();
    ctx.fillStyle = rgba('#a8c4b8');
    ctx.fillRect(X(84), -36, 6, 14);
    // carpet in prayer corner
    wash(ctx, r, rectPts(X(170), -5, 120, 5), '#6a8070', { layers: 2, smoothEdges: false, amp: 0.3 });
    // reading table
    wash(ctx, r, rectPts(X(250), -30, 40, 4), '#8a5e44', { layers: 1, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#6a4434');
    ctx.fillRect(X(254), -26, 3, 26);
    ctx.fillRect(X(283), -26, 3, 26);
    // floor
    wash(ctx, r, rectPts(X(4), -4, w - 8, 8), o.floor || '#a8866a', { layers: 2, smoothEdges: false, amp: 0.4 });
    wash(ctx, r, rectPts(X(0), -h, 6, h), shade(stone, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(X(w - 6), -h, 6, h), shade(stone, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    // pendant lights
    for (const lx of [80, 150, 230]) {
      ctx.strokeStyle = rgba('#3a3030');
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(X(lx), -h);
      ctx.lineTo(X(lx), -142);
      ctx.stroke();
      ctx.fillStyle = rgba('#e8c878');
      ctx.beginPath();
      ctx.arc(X(lx), -139, 4, 0, TAU);
      ctx.fill();
    }
  };
  return { id: o.id || 'center', x, w, top: -h - 60, bottom: 30, room: [x + 4, -h, w - 8, h], facade, interior, lights, interiorLights, spots };
}

// ================================================================== MASJID
export function masjidBuilding(x, o = {}) {
  const w = o.w || 720, h = o.h || 190;
  const wall = o.wall || '#e6dccb';
  const dome = o.dome || '#7f9fa6';
  const X = (v) => x + v;
  const hallEnd = 270;
  const domeC = X(500), domeR = 120;
  const spots = {
    door: X(40), outside: X(40), shoes: X(28), wudu: X(110), iftar: X(196), iftarSeat: X(196),
    hallDoor: X(hallEnd + 10), mat: X(430), rowsWomen: [X(400), X(440), X(480)], rowsMen: [X(560), X(610), X(655)], imam: X(690), shot: X(470),
  };
  const lights = [
    { x: domeC, y: -h - domeR - 44, r: 14, color: '#ffe8b0', kind: 'finial' },
    { x: X(-30), y: -h - 175, r: 12, color: '#ffe8b0', kind: 'finial' },
  ];
  for (const wx of [330, 390, 600, 660]) lights.push({ x: X(wx + 14), y: -110, r: 34, color: WARM_WINDOW, kind: 'window', rect: [X(wx), -140, 28, 60] });
  for (const wx of [80, 150, 210]) lights.push({ x: X(wx + 12), y: -100, r: 28, color: WARM_WINDOW, kind: 'window', rect: [X(wx), -122, 24, 44] });
  // string lights across the front (Ramadan decorations)
  const wire = stringLights(lights, [[X(0), -h + 4], [X(hallEnd / 2), -h + 16], [X(hallEnd), -h + 4], [X(hallEnd + 110), -h + 14], [X(w - 20), -h + 4]], rng(8), ['#ffd38a', '#fff0c4', '#ffc8a0']);
  const interiorLights = [];
  const lanternXs = [380, 440, 500, 560, 620];
  for (const lx of lanternXs) interiorLights.push({ x: X(lx), y: -120 - (lx === 500 ? 20 : 0), r: 70, color: '#ffcf80', kind: 'lantern' });
  interiorLights.push({ x: X(140), y: -150, r: 140, color: '#ffd8a0', kind: 'ilamp' });
  interiorLights.push({ x: domeC, y: -h - 50, r: 105, color: '#ffe0a8', kind: 'dome' });

  const domeShape = (ctx, r, col, alpha = 1) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI + (i / 24) * Math.PI;
      const bulge = 1 + 0.12 * Math.sin((i / 24) * Math.PI);
      pts.push([domeC + Math.cos(a) * domeR * 0.72 * bulge, -h - 22 + Math.sin(a) * domeR * 0.8]);
    }
    wash(ctx, r, pts, col, { layers: 3, amp: 0.8, alpha: 0.32 * alpha, edge: 0.25 });
  };
  const minaret = (ctx, r) => {
    const mx = X(-30);
    wash(ctx, r, rectPts(mx - 11, -h - 150, 22, h + 150), shade(wall, -0.04), { layers: 2, smoothEdges: false, amp: 0.6, edge: 0.25 });
    wash(ctx, r, rectPts(mx - 16, -h - 70, 32, 8), shade(wall, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(mx - 16, -h - 128, 32, 7), shade(wall, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, [[mx - 11, -h - 150], [mx, -h - 178], [mx + 11, -h - 150]], dome, { layers: 2, smoothEdges: false, amp: 0.4 });
    crescentShape(ctx, mx, -h - 186, 4, '#e8c878');
    ctx.fillStyle = rgba('#5a4a44', 0.7);
    for (const yy of [-h - 110, -h - 50, -h + 20]) {
      archPath(ctx, mx - 4, yy + 16, 8, 16, true);
      ctx.fill();
    }
    if (o.snow ?? true) {
      snowCap(ctx, r, [[mx - 16, -h - 71], [mx + 16, -h - 71]], 2.5);
      snowCap(ctx, r, [[mx - 16, -h - 129], [mx + 16, -h - 129]], 2.5);
    }
  };
  const roofline = (ctx, r) => {
    wash(ctx, r, rectPts(X(-6), -h - 8, w + 12, 10), shade(wall, -0.2), { layers: 1, smoothEdges: false, amp: 0.4 });
    // crenellations
    ctx.fillStyle = rgba(shade(wall, -0.12));
    for (let cx = 0; cx < w; cx += 18) ctx.fillRect(X(cx + 4), -h - 16, 9, 8);
    if (o.snow ?? true) snowCap(ctx, r, [[X(-6), -h - 8], [X(w + 6), -h - 8]], 4);
    // drum
    wash(ctx, r, rectPts(domeC - 92, -h - 26, 184, 20), shade(wall, 0.04), { layers: 1, smoothEdges: false, amp: 0.4 });
    ctx.fillStyle = rgba('#6a5a54', 0.7);
    for (let i = -4; i <= 4; i++) {
      archPath(ctx, domeC + i * 19 - 4, -h - 10, 8, 12, true);
      ctx.fill();
    }
  };
  const facade = (ctx) => {
    const r = rng(707 + x);
    minaret(ctx, r);
    domeShape(ctx, r, dome);
    ctx.fillStyle = rgba('#fff', 0.14);
    ctx.beginPath();
    ctx.ellipse(domeC - 40, -h - 80, 16, 36, -0.4, 0, TAU);
    ctx.fill();
    if (o.snow ?? true) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + 0.3 + (i / 12) * (Math.PI - 0.6);
        pts.push([domeC + Math.cos(a) * domeR * 0.8, -h - 22 + Math.sin(a) * domeR * 0.8 - 1]);
      }
      snowCap(ctx, r, pts, 4);
    }
    ctx.fillStyle = rgba('#e8c878');
    ctx.fillRect(domeC - 1, -h - domeR * 0.8 - 40, 2, 20);
    crescentShape(ctx, domeC, -h - domeR * 0.8 - 46, 6, '#e8c878');
    wash(ctx, r, rectPts(X(0), -h, w, h), wall, { layers: 3, amp: 1, smoothEdges: false, edge: 0.3, base: 1 });
    roofline(ctx, r);
    // decorative band
    ctx.fillStyle = rgba(o.band || '#4f7a7a', 0.85);
    ctx.fillRect(X(0), -h + 14, w, 6);
    ctx.fillStyle = rgba('#e8c878', 0.8);
    for (let bx = 6; bx < w; bx += 16) star(ctx, X(bx), -h + 17, 2.4, 1.1, 8);
    // windows
    for (const wx of [330, 390, 600, 660]) {
      ctx.fillStyle = rgba('#f3ece0');
      archPath(ctx, X(wx - 3), -77, 34, 66, true);
      ctx.fill();
      ctx.fillStyle = rgba('#5a4a4a');
      archPath(ctx, X(wx), -80, 28, 60, true);
      ctx.fill();
    }
    for (const wx of [80, 150, 210]) {
      ctx.fillStyle = rgba('#f3ece0');
      archPath(ctx, X(wx - 3), -75, 30, 50, true);
      ctx.fill();
      ctx.fillStyle = rgba('#5a4a4a');
      archPath(ctx, X(wx), -78, 24, 44, true);
      ctx.fill();
    }
    // grand entrance (pointed arch) at the middle
    ctx.fillStyle = rgba(shade(wall, -0.1));
    archPath(ctx, domeC - 46, 0, 92, 140, true);
    ctx.fill();
    ctx.fillStyle = rgba(o.band || '#4f7a7a');
    archPath(ctx, domeC - 36, 0, 72, 124, true);
    ctx.fill();
    ctx.fillStyle = rgba('#e8c878', 0.6);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) star(ctx, domeC - 24 + j * 16, -100 + i * 16, 3, 1.4, 8);
    ctx.fillStyle = rgba('#5a3a30');
    archPath(ctx, domeC - 22, 0, 44, 70, true);
    ctx.fill();
    // side door (used by the girl)
    ctx.fillStyle = rgba('#f3ece0');
    archPath(ctx, X(20), 0, 42, 70, true);
    ctx.fill();
    ctx.fillStyle = rgba('#6a4434');
    archPath(ctx, X(24), 0, 34, 64, true);
    ctx.fill();
    // steps
    wash(ctx, r, rectPts(domeC - 60, -5, 120, 6), shade(wall, -0.12), { layers: 1, smoothEdges: false, amp: 0.4 });
    if (o.snow ?? true) wash(ctx, r, [[X(-8), 2], [X(-4), -6], [X(w * 0.3), -8], [domeC - 70, -6], [domeC - 64, 2]], '#eef0f4', { layers: 2, amp: 1.3, base: 0.9 });
    wire(ctx);
  };
  const interior = (ctx) => {
    const r = rng(808 + x);
    minaret(ctx, r);
    // dome interior (cut away): show the inner dome painted warm
    domeShape(ctx, r, dome, 1);
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI + (i / 24) * Math.PI;
      const bulge = 1 + 0.12 * Math.sin((i / 24) * Math.PI);
      pts.push([domeC + Math.cos(a) * domeR * 0.66 * bulge, -h - 22 + Math.sin(a) * domeR * 0.74]);
    }
    wash(ctx, r, pts, '#e9d6b4', { layers: 2, amp: 0.6, alpha: 0.35 });
    // dome pattern: radiating ribs and stars
    ctx.strokeStyle = rgba('#b89a6a', 0.5);
    ctx.lineWidth = 0.8;
    for (let i = 1; i < 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(domeC, -h - 22);
      ctx.lineTo(domeC + Math.cos(a) * domeR * 0.7, -h - 22 + Math.sin(a) * domeR * 0.72);
      ctx.stroke();
    }
    ctx.fillStyle = rgba('#d8b46a', 0.8);
    star(ctx, domeC, -h - 70, 10, 4.5, 8);
    ctx.fillStyle = rgba('#e8c878');
    ctx.fillRect(domeC - 1, -h - domeR * 0.8 - 40, 2, 20);
    crescentShape(ctx, domeC, -h - domeR * 0.8 - 46, 6, '#e8c878');
    roofline(ctx, r);
    // hall walls
    wallTexture(ctx, r, X(4), -h, hallEnd - 4, h, o.hallWall || '#ecdcc0');
    wallTexture(ctx, r, X(hallEnd), -h, w - hallEnd - 4, h, o.prayerWall || '#f0e4cc');
    // arches along the prayer hall walls
    for (let ax = hallEnd + 20; ax < w - 60; ax += 60) {
      ctx.fillStyle = rgba('#e2cfae', 0.9);
      archPath(ctx, X(ax), -20, 46, 140, true);
      ctx.fill();
      ctx.strokeStyle = rgba('#b89a6a', 0.5);
      ctx.lineWidth = 1.2;
      archPath(ctx, X(ax), -20, 46, 140, true);
      ctx.stroke();
    }
    // tile dado
    for (let tx = hallEnd; tx < w - 4; tx += 10) {
      ctx.fillStyle = rgba((tx / 10) % 2 ? '#5f8a88' : '#e8dcc4', 0.75);
      ctx.fillRect(X(tx), -24, 10, 8);
    }
    ctx.fillStyle = rgba('#5f8a88', 0.9);
    ctx.fillRect(X(hallEnd), -26, w - hallEnd - 4, 2);
    // mihrab on the qibla wall (right)
    ctx.fillStyle = rgba('#d8c09a');
    archPath(ctx, X(w - 70), -4, 60, 120, true);
    ctx.fill();
    ctx.fillStyle = rgba(o.band || '#4f7a7a', 0.95);
    archPath(ctx, X(w - 62), -4, 44, 104, true);
    ctx.fill();
    ctx.fillStyle = rgba('#e8c878', 0.7);
    for (let i = 0; i < 4; i++) star(ctx, X(w - 40), -88 + i * 18, 3.4, 1.5, 8);
    // minbar (steps) beside the mihrab
    ctx.fillStyle = rgba('#8a5e44');
    ctx.beginPath();
    ctx.moveTo(X(w - 120), -4);
    for (let s = 0; s < 5; s++) {
      ctx.lineTo(X(w - 120 + s * 9), -10 - s * 8);
      ctx.lineTo(X(w - 120 + (s + 1) * 9), -10 - s * 8);
    }
    ctx.lineTo(X(w - 75), -4);
    ctx.fill();
    // divider between hall and prayer hall (archway)
    wash(ctx, r, rectPts(X(hallEnd - 6), -h, 14, h - 80), shade(wall, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    // iftar tables in hall
    wash(ctx, r, rectPts(X(150), -6, 110, 4), '#e8d8c4', { layers: 1, smoothEdges: false, amp: 0.3 });
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = rgba(i % 3 === 0 ? '#c9884a' : i % 3 === 1 ? '#e6ddd0' : '#7a3e22');
      ctx.beginPath();
      ctx.ellipse(X(158 + i * 13), -8, 3.2, 2, 0, 0, TAU);
      ctx.fill();
    }
    // wudu area: low wall with taps and a small stool row
    wash(ctx, r, rectPts(X(84), -36, 60, 32), '#cfd8d8', { layers: 1, smoothEdges: false, amp: 0.3, edge: 0.3 });
    for (let t = 0; t < 3; t++) {
      ctx.strokeStyle = rgba('#8a9aa4');
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(X(96 + t * 18), -36);
      ctx.lineTo(X(96 + t * 18), -42);
      ctx.lineTo(X(100 + t * 18), -42);
      ctx.stroke();
    }
    ctx.fillStyle = rgba('#9aa8b0');
    ctx.fillRect(X(86), -10, 56, 3);
    // shoe rack by the door
    wash(ctx, r, rectPts(X(6), -34, 44, 30), '#8a6450', { layers: 1, smoothEdges: false, amp: 0.3, edge: 0.3 });
    for (let s = 0; s < 3; s++) for (let k = 0; k < 4; k++) {
      ctx.fillStyle = rgba(r.pick(['#4a3a34', '#6a5040', '#3a4a5a', '#8a4a3a']), 0.9);
      ctx.beginPath();
      ctx.ellipse(X(12 + k * 10), -26 + s * 9, 3.6, 1.8, 0, 0, TAU);
      ctx.fill();
    }
    // carpets with row lines
    wash(ctx, r, rectPts(X(hallEnd + 2), -5, w - hallEnd - 8, 6), o.carpet || '#8a3e3e', { layers: 2, smoothEdges: false, amp: 0.3 });
    ctx.fillStyle = rgba('#e8c878', 0.5);
    for (let lx = hallEnd + 30; lx < w - 10; lx += 46) ctx.fillRect(X(lx), -5, 1.2, 6);
    wash(ctx, r, rectPts(X(4), -4, hallEnd - 6, 8), '#b8a088', { layers: 1, smoothEdges: false, amp: 0.3 });
    // lanterns
    for (const lx of lanternXs) lanternShape(ctx, X(lx), -120 - (lx === 500 ? 20 : 0), lx === 500 ? 1.6 : 1.1);
    // hall lamp
    ctx.strokeStyle = rgba('#3a3030');
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(X(140), -h);
    ctx.lineTo(X(140), -156);
    ctx.stroke();
    ctx.fillStyle = rgba('#c9973a');
    ctx.beginPath();
    ctx.arc(X(140), -152, 7, Math.PI, 0);
    ctx.fill();
    // outer wall edges
    wash(ctx, r, rectPts(X(0), -h, 6, h), shade(wall, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
    wash(ctx, r, rectPts(X(w - 6), -h, 6, h), shade(wall, -0.15), { layers: 1, smoothEdges: false, amp: 0.3 });
  };
  return { id: 'masjid', x, w, top: -h - domeR - 80, bottom: 30, pad: 60, room: [x + 4, -h, w - 8, h], lamp: '#f8dcb0', lampAmt: (wd) => 0.85 + wd.glowBoost * 0.1, facade, interior, lights, interiorLights, spots, domeC };
}
