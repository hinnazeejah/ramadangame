// A small, rounded, storybook character rig. Used for the girl, NPCs, and the soft
// silhouettes in prayer rows (same rig, flat color, no face).
// Coordinates: origin at the feet, character faces +x, y grows downward.
import { rgba, hex, shade, mix, TAU, lerp, clamp } from '../core/util.js';
import { capsuleHull, roundRect } from './paint.js';

const D = Math.PI / 180;
const down = (a) => [Math.sin(a * D), Math.cos(a * D)]; // 0 = straight down, + toward +x
const up = (a) => [Math.sin(a * D), -Math.cos(a * D)]; // 0 = straight up, + toward +x

export const LEN = { thigh: 17, shin: 16, torso: 21, uarm: 11.5, farm: 11, head: 9.6, foot: 2 };

// ------------------------------------------------------------------ poses
const P = (o) => ({
  hipX: 0, hipY: -35, torso: 0, head: 0,
  thighF: 0, kneeF: 0, thighB: 0, kneeB: 0,
  armFu: 8, armFl: 10, armBu: -6, armBl: 8,
  turn: 0, eyes: 0, toes: 0, hands: 0, ...o,
});

const SIT = { hipX: -4, hipY: -15, torso: -2, thighF: 45, kneeF: 135, thighB: 42, kneeB: 132, toes: 1 };

export const POSES = {
  stand: P({}),
  // hands folded over the chest
  qiyam: P({ armFu: 14, armFl: 118, armBu: 10, armBl: 112, eyes: 0.8, head: 10 }),
  // opening takbir: hands raised by the ears, palms forward
  takbir: P({ armFu: -10, armFl: 160, armBu: -14, armBl: 156, eyes: 0.6 }),
  // bowing: flat back, hands on knees
  ruku: P({ hipX: -3, hipY: -34.5, torso: 88, head: 4, ik: 1, hfx: 1, hfy: -19, hbx: 0, hby: -19, eyes: 1 }),
  // standing straight after ruku, arms at the sides
  itidal: P({ armFu: 4, armFl: 4, armBu: -2, armBl: 4, eyes: 0.8, head: 8 }),
  // prostration: forehead, nose, palms, knees and toes on the ground
  sujood: P({ hipX: -4, hipY: -19, torso: 100, head: 35, thighF: 25, kneeF: 115, thighB: 22, kneeB: 112, ik: 1, hfx: 19, hfy: -1.5, hbx: 17, hby: -1.5, eyes: 1, toes: 1 }),
  // sitting between prostrations / tashahhud
  jalsa: P({ ...SIT, head: 10, ik: 1, hfx: 9, hfy: -8, hbx: 7, hby: -8, eyes: 0.8 }),
  tashahhud: P({ ...SIT, head: 12, ik: 1, hfx: 10, hfy: -9, hbx: 7, hby: -8, eyes: 0.9, hands: 1 }),
  salamR: P({ ...SIT, head: 4, ik: 1, hfx: 9, hfy: -8, hbx: 7, hby: -8, eyes: 0.3, turn: 1 }),
  salamL: P({ ...SIT, head: 4, ik: 1, hfx: 9, hfy: -8, hbx: 7, hby: -8, eyes: 0.3, turn: -1 }),
  // dua: sitting, both hands raised in front, palms up
  dua: P({ ...SIT, torso: -4, head: 14, ik: 1, hfx: 13, hfy: -36, hbx: 11, hby: -35, eyes: 0.9, hands: 2 }),
  sitEat: P({ ...SIT, torso: 4, head: 4, ik: 1, hfx: 8, hfy: -45, hbx: 8, hby: -9 }),
  sitRest: P({ ...SIT, torso: 2, head: 6, ik: 1, hfx: 9, hfy: -8, hbx: 7, hby: -8 }),
  // wudu stages: hands under water, face, arms, head, feet
  wuduHands: P({ torso: 16, head: 14, ik: 1, hfx: 17, hfy: -36, hbx: 15, hby: -35, eyes: 0.6 }),
  wuduFace: P({ torso: 8, head: 6, ik: 1, hfx: 10, hfy: -62, hbx: 9, hby: -61, eyes: 1 }),
  wuduArm: P({ torso: 12, head: 16, ik: 1, hfx: 14, hfy: -42, hbx: 9, hby: -44, eyes: 0.6 }),
  wuduHead: P({ torso: 6, head: 4, ik: 1, hfx: 4, hfy: -73, hbx: 2, hby: -72, eyes: 0.8 }),
  wuduFeet: P({ hipX: -2, hipY: -33, torso: 52, head: 20, thighF: 14, kneeF: 30, ik: 1, hfx: 10, hfy: -6, hbx: 8, hby: -7, eyes: 0.6 }),
  // kneel to lay the mat
  crouch: P({ hipX: -4, hipY: -20, torso: 40, head: 20, thighF: 70, kneeF: 80, thighB: 10, kneeB: 100, ik: 1, hfx: 22, hfy: -3, hbx: 20, hby: -3, toes: 1 }),
  carry: P({ armFu: 20, armFl: 70, armBu: 16, armBl: 76 }),
  wave: P({ armFu: -40, armFl: 150 }),
  stretch: P({ armFu: -170, armFl: 10, armBu: -176, armBl: 10, eyes: 0.7, head: -8 }),
};

// forward-kinematics hand positions, so FK poses can blend smoothly with IK poses
function shoulderOf(p, L = LEN) {
  const td = up(p.torso);
  const perp = [-td[1], td[0]];
  const neck = [p.hipX + td[0] * L.torso, p.hipY + td[1] * L.torso];
  return [neck[0] - perp[0] * 1 - td[0] * 7, neck[1] - perp[1] * 1 - td[1] * 7];
}
export function toIK(p) {
  if (p.ik > 0.99) return p;
  const s = shoulderOf(p);
  const hand = (u, l) => {
    const a = down(u), b = down(u + l);
    return [s[0] + a[0] * LEN.uarm + b[0] * LEN.farm, s[1] + a[1] * LEN.uarm + b[1] * LEN.farm];
  };
  const f = hand(p.armFu, p.armFl), bk = hand(p.armBu, p.armBl);
  return { ...p, ik: 1, hfx: f[0], hfy: f[1], hbx: bk[0], hby: bk[1] };
}

export function lerpPose(a, b, t) {
  if ((a.ik || 0) !== (b.ik || 0)) {
    a = toIK(a);
    b = toIK(b);
  }
  const o = {};
  for (const k in a) o[k] = typeof a[k] === 'number' ? lerp(a[k], b[k] ?? a[k], t) : t < 0.5 ? a[k] : b[k];
  for (const k in b) if (!(k in o)) o[k] = b[k];
  return o;
}

export function walkPose(phase, amount = 1, base = POSES.stand) {
  const s = Math.sin(phase), c = Math.cos(phase);
  const p = { ...base };
  p.thighF = base.thighF + s * 24 * amount;
  p.thighB = base.thighB - s * 24 * amount;
  p.kneeF = base.kneeF + Math.max(0, -c) * 30 * amount;
  p.kneeB = base.kneeB + Math.max(0, c) * 30 * amount;
  p.hipY = base.hipY + Math.abs(c) * 1.2 * amount - 1.2 * amount;
  p.torso = base.torso + 3 * amount;
  if (base === POSES.stand) {
    p.armFu = base.armFu - s * 22 * amount;
    p.armBu = base.armBu + s * 22 * amount;
  }
  return p;
}

// ------------------------------------------------------------------ looks
export const LOOKS = {
  girl: { skin: '#d9a47e', hijab: '#c9877f', hijabDark: '#a86a66', coat: '#d6a347', dress: '#5f7c86', shoe: '#5a3b30', bag: '#7b8a5a', scarf: '#b85a4a', style: 'girl', scale: 1 },
};

// ------------------------------------------------------------------ drawing
export function drawPerson(ctx, x, y, pose, look, facing = 1, opts = {}) {
  const sc = (look.scale || 1) * (opts.scale || 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * sc, sc);
  const sil = look.sil ? rgba(look.sil, look.silAlpha ?? 1) : null;
  const col = (c, f = 0) => sil || rgba(f ? shade(c, f) : c);
  const L = look.child ? { thigh: 12, shin: 11, torso: 15, uarm: 8.5, farm: 8, head: 9, foot: 2 } : LEN;
  const p = pose;

  // ---- joints
  const hip = [p.hipX, p.hipY];
  const td = up(p.torso);
  const chest = [hip[0] + td[0] * L.torso * 0.55, hip[1] + td[1] * L.torso * 0.55];
  const neck = [hip[0] + td[0] * L.torso, hip[1] + td[1] * L.torso];
  const hd = up(p.torso + p.head);
  const headC = [neck[0] + hd[0] * (L.head * 0.95), neck[1] + hd[1] * (L.head * 0.95)];
  const leg = (thigh, knee) => {
    const a = down(thigh);
    const k = [hip[0] + a[0] * L.thigh, hip[1] + a[1] * L.thigh];
    const b = down(thigh - knee);
    const an = [k[0] + b[0] * L.shin, k[1] + b[1] * L.shin];
    return [k, an];
  };
  const [kF, aF] = leg(p.thighF, p.kneeF);
  const [kB, aB] = leg(p.thighB, p.kneeB);
  // shoulder sits slightly back from the neck
  const perp = [-td[1], td[0]]; // points "forward-ish" perpendicular to torso
  const shoulder = [neck[0] - perp[0] * 1 - td[0] * 7, neck[1] - perp[1] * 1 - td[1] * 7];
  const arm = (u, l) => {
    const a = down(u);
    const e = [shoulder[0] + a[0] * L.uarm, shoulder[1] + a[1] * L.uarm];
    const b = down(u + l);
    const h = [e[0] + b[0] * L.farm, e[1] + b[1] * L.farm];
    return [e, h];
  };
  const ik = (tx, ty) => {
    // two-bone IK, elbow bends down/back
    const dx = tx - shoulder[0], dy = ty - shoulder[1];
    let d = Math.hypot(dx, dy);
    const a = L.uarm, b = L.farm;
    d = Math.min(d, a + b - 0.01);
    const base = Math.atan2(dy, dx);
    const ang = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const ea = base + ang * (dx >= 0 ? 1 : -1);
    const e = [shoulder[0] + Math.cos(ea) * a, shoulder[1] + Math.sin(ea) * a];
    const h = [shoulder[0] + Math.cos(base) * d, shoulder[1] + Math.sin(base) * d];
    return [e, h];
  };
  const [eF, hF] = p.ik > 0.5 ? ik(p.hfx, p.hfy) : arm(p.armFu, p.armFl);
  const [eB, hB] = p.ik > 0.5 ? ik(p.hbx, p.hby) : arm(p.armBu, p.armBl);

  const isMan = look.style === 'man';
  const sleeve = look.coat || look.dress || look.thobe || '#888';
  const lw = look.child ? 4.2 : 5;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ---- back arm
  limb(ctx, shoulder, eB, hB, col(sleeve, -0.25), lw);
  hand(ctx, hB, col(look.skin, -0.15), look.child ? 2.2 : 2.6);

  // ---- backpack
  if (look.bag && !sil && (opts.bag ?? 1) > 0.01) {
    ctx.save();
    ctx.globalAlpha = opts.bag ?? 1;
    ctx.translate(chest[0] - perp[0] * 0 - td[1] * 0, chest[1]);
    ctx.rotate(p.torso * D);
    ctx.fillStyle = rgba(look.bag);
    roundRect(ctx, -14, -9, 9, 15, 3.5);
    ctx.fill();
    ctx.fillStyle = rgba(shade(look.bag, -0.2));
    roundRect(ctx, -15, -2, 5, 7, 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- shoes (back)
  const kneeling = p.hipY > -28;
  const shoe = col(opts.socks ? '#e6d8c6' : look.shoe || '#4a3530');
  foot(ctx, aB, p, shoe, L);
  if (kneeling) foot(ctx, aF, p, shoe, L);

  // ---- skirt / coat lower part: padded hull of hip, knees, ankles
  const lower = isMan ? (look.thobe || look.coat || '#ddd') : look.coat || look.dress;
  const hemR = look.child ? 4 : 5;
  const skirtPts = [
    [hip[0] - 4, hip[1], 7.5], [hip[0] + 4, hip[1], 7.5],
    [kF[0], kF[1], 6.5], [kB[0], kB[1], 6.5],
    [aF[0] + 3, aF[1] - 3, hemR], [aB[0] - 3, aB[1] - 3, hemR],
  ];
  if (p.hipY > -25) {
    // kneeling/sitting: fabric pools on the floor
    skirtPts.push([aB[0], aB[1] - 4, 5], [(aB[0] + kF[0]) / 2, Math.max(aB[1], kF[1]) - 4, 6]);
  }
  capsuleHull(ctx, skirtPts, col(lower, isMan ? -0.04 : 0));
  // dress hem peeking under a coat
  if (!sil && look.coat && look.dress && p.hipY < -25) {
    capsuleHull(ctx, [[aF[0] + 2, aF[1] - 3, 4], [aB[0] - 2, aB[1] - 3, 4]], rgba(look.dress));
  }

  // ---- torso
  capsuleHull(ctx, [[hip[0], hip[1], 7.5], [chest[0], chest[1], 8], [neck[0] - td[0] * 3, neck[1] - td[1] * 3, 6.5]], col(lower, 0.04));
  if (!sil && !isMan) {
    // soft fold lines on the coat
    ctx.strokeStyle = rgba(shade(lower, -0.25), 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chest[0] + perp[0] * 3, chest[1] + perp[1] * 3);
    ctx.lineTo(hip[0] + 4, hip[1] + 6);
    ctx.stroke();
  }

  // ---- front shoe
  if (!kneeling) foot(ctx, aF, p, shoe, L);

  // ---- head
  const hr = L.head;
  if (isMan) {
    // neck + head + kufi
    ctx.fillStyle = col(look.skin);
    ctx.beginPath();
    ctx.arc(headC[0], headC[1], hr * 0.86, 0, TAU);
    ctx.fill();
    if (look.beard) {
      ctx.fillStyle = col(look.beard);
      ctx.beginPath();
      ctx.ellipse(headC[0] + hd[0] * -2 + 3, headC[1] + 4, hr * 0.6, hr * 0.55, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = col(look.kufi || '#efe8da');
    ctx.save();
    ctx.translate(headC[0], headC[1]);
    ctx.rotate((p.torso + p.head) * D);
    ctx.beginPath();
    ctx.ellipse(0, -hr * 0.45, hr * 0.84, hr * 0.5, 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();
    if (!sil) face(ctx, headC, hr * 0.86, p, look, true);
  } else {
    // khimar drape over the shoulders
    const sh1 = [neck[0] + perp[0] * 5 + td[0] * -5, neck[1] + perp[1] * 5 + td[1] * -5];
    const sh2 = [neck[0] - perp[0] * 6 + td[0] * -6, neck[1] - perp[1] * 6 + td[1] * -6];
    capsuleHull(ctx, [[headC[0], headC[1], hr + 0.8], [sh1[0], sh1[1], 5.5], [sh2[0], sh2[1], 5.5], [chest[0] + perp[0] * 1, chest[1] + perp[1] * 1, 5]], col(look.hijab));
    if (!sil) face(ctx, headC, hr, p, look, false);
  }

  // ---- front arm
  limb(ctx, shoulder, eF, hF, col(sleeve, -0.08), lw);
  if (!sil && look.cuff) {
    ctx.strokeStyle = rgba(look.cuff);
    ctx.lineWidth = lw * 0.9;
    const t = 0.78;
    ctx.beginPath();
    ctx.moveTo(lerp(eF[0], hF[0], t), lerp(eF[1], hF[1], t));
    ctx.lineTo(lerp(eF[0], hF[0], 0.9), lerp(eF[1], hF[1], 0.9));
    ctx.stroke();
  }
  hand(ctx, hF, col(look.skin), look.child ? 2.3 : 2.7);

  // held item
  if (opts.hold && !sil) drawHeld(ctx, hF, opts.hold);
  if (look.cane && !sil) {
    ctx.strokeStyle = rgba('#6a4a36');
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hF[0], hF[1] - 2);
    ctx.lineTo(hF[0] + 2, 0);
    ctx.stroke();
  }

  ctx.restore();
  return { hand: [x + hF[0] * facing * sc, y + hF[1] * sc], head: [x + headC[0] * facing * sc, y + headC[1] * sc] };
}

function limb(ctx, s, e, h, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(s[0], s[1]);
  ctx.lineTo(e[0], e[1]);
  ctx.lineTo(h[0], h[1]);
  ctx.stroke();
}
function hand(ctx, h, color, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(h[0], h[1], r, 0, TAU);
  ctx.fill();
}
function foot(ctx, a, p, color, L) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (p.toes > 0.5 && p.hipY > -28) {
    // toes tucked, foot behind the heel
    ctx.ellipse(a[0] - 4, a[1] + 0.5, 3.6, 2.2, 0, 0, TAU);
  } else {
    ctx.ellipse(a[0] + 2.2, a[1] - 1.6, 4.4, 2.4, 0, 0, TAU);
  }
  ctx.fill();
}

function face(ctx, c, hr, p, look, man) {
  const turn = clamp(p.turn, -1, 1);
  ctx.save();
  ctx.translate(c[0], c[1]);
  ctx.rotate((p.torso + p.head) * D);
  // clip to the head so the face slides around it when turning
  ctx.beginPath();
  ctx.arc(0, 0, hr - (man ? 0 : 1.6), 0, TAU);
  ctx.clip();
  // face offset: profile (0) => forward, toward camera (+1) => center, away (-1) => hidden behind
  const fx = turn >= 0 ? lerp(3.4, 0.2, turn) : lerp(3.4, 9.5, -turn);
  const fw = turn >= 0 ? lerp(6.6, 7.4, turn) : 6.6;
  ctx.fillStyle = rgba(look.skin);
  ctx.beginPath();
  ctx.ellipse(fx, 1.2, fw, man ? 8 : 7.6, 0, 0, TAU);
  ctx.fill();
  if (turn > -0.6) {
    const ex = fx + (turn > 0 ? lerp(2.6, -2.4, turn) : 2.6);
    const eyeC = rgba('#2e2226');
    // eyes: dots when open, small arcs when closed
    const drawEye = (exx) => {
      if (p.eyes > 0.5 || p.blink) {
        ctx.strokeStyle = eyeC;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(exx, 0.2, 1.4, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else {
        ctx.fillStyle = eyeC;
        ctx.beginPath();
        ctx.ellipse(exx, 0, 1.1, 1.45, 0, 0, TAU);
        ctx.fill();
      }
    };
    drawEye(ex);
    if (turn > 0.4) drawEye(ex + 4.8);
    // blush
    ctx.fillStyle = rgba('#e88a7a', 0.38);
    ctx.beginPath();
    ctx.ellipse(ex - 0.5 + (turn > 0.4 ? -0.6 : 0), 3.4, 1.9, 1.2, 0, 0, TAU);
    ctx.fill();
    if (turn > 0.4) {
      ctx.beginPath();
      ctx.ellipse(ex + 5.4, 3.4, 1.9, 1.2, 0, 0, TAU);
      ctx.fill();
    }
    // small calm mouth
    ctx.strokeStyle = rgba('#8a4a44', 0.7);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    const mx = turn > 0.4 ? ex + 2.2 : ex + 1.6;
    ctx.arc(mx, 3.8, 1.2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  if (!man) {
    // hijab rim around the face
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.rotate((p.torso + p.head) * D);
    ctx.strokeStyle = rgba(shade(look.hijab, -0.18), 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, hr - 1.2, -1.2, 1.4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHeld(ctx, h, what) {
  ctx.save();
  ctx.translate(h[0], h[1]);
  if (what === 'groceries') {
    ctx.fillStyle = rgba('#c9a77a');
    roundRect(ctx, -6, -2, 12, 13, 2);
    ctx.fill();
    ctx.fillStyle = rgba('#6f9a5a');
    ctx.beginPath();
    ctx.arc(-2, -3, 3, 0, TAU);
    ctx.arc(3, -3.5, 2.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba('#e6c26a');
    ctx.fillRect(0, -7, 2, 6);
  } else if (what === 'bowl') {
    ctx.fillStyle = rgba('#e9ddd0');
    ctx.beginPath();
    ctx.ellipse(1, 1, 5, 2.4, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = rgba('#9cc4d8');
    ctx.fillRect(-3, 0, 8, 1);
  } else if (what === 'toy') {
    ctx.fillStyle = rgba('#e8d8ec');
    ctx.beginPath();
    ctx.ellipse(1, 0, 4, 4.5, 0, 0, TAU);
    ctx.ellipse(-1, -6, 1.3, 3.5, -0.2, 0, TAU);
    ctx.ellipse(2.5, -6, 1.3, 3.5, 0.2, 0, TAU);
    ctx.fill();
  } else if (what === 'date') {
    ctx.fillStyle = rgba('#7a3e22');
    ctx.beginPath();
    ctx.ellipse(0, -1, 1.6, 2.6, 0.3, 0, TAU);
    ctx.fill();
  } else if (what === 'water') {
    ctx.fillStyle = rgba('#cfe4ee', 0.9);
    roundRect(ctx, -2, -6, 4.5, 8, 1);
    ctx.fill();
  } else if (what === 'plate') {
    ctx.fillStyle = rgba('#f0e8dc');
    ctx.beginPath();
    ctx.ellipse(2, -1, 7, 2.2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba('#c47a3a');
    ctx.beginPath();
    ctx.arc(0, -3, 2.2, 0, TAU);
    ctx.arc(4, -3, 2.2, 0, TAU);
    ctx.fill();
  } else if (what === 'mat') {
    ctx.fillStyle = rgba('#8a3b3b');
    roundRect(ctx, -3, -10, 6, 14, 2);
    ctx.fill();
  }
  ctx.restore();
}
