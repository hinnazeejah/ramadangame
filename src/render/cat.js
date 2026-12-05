// The small orange cat. Drawn facing +x with origin at the paws.
import { rgba, shade, TAU, lerp, clamp } from '../core/util.js';

const ORANGE = '#d98a45';
const LIGHT = '#f1c58e';
const DARK = '#b56a30';

// st: { walk (0..1 amount), phase, sit (0..1), curl (0..1), stretch (0..1), sniff (0..1), tail (wag offset), blink, look (-1..1 head tilt up) }
export function drawCat(ctx, x, y, st, facing = 1, t = 0, look = {}) {
  const body = look.body || ORANGE;
  const belly = look.belly || LIGHT;
  const stripe = look.stripe || DARK;
  const sc = look.scale || 1;
  const sil = look.sil;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * sc, sc);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const c = (col) => (sil ? rgba(sil, look.silAlpha ?? 1) : rgba(col));

  const sit = clamp(st.sit || 0);
  const curl = clamp(st.curl || 0);
  const stretch = clamp(st.stretch || 0);
  const sniff = clamp(st.sniff || 0);
  const walk = clamp(st.walk || 0);
  const ph = st.phase || 0;

  if (curl > 0.5) {
    // curled up asleep: a soft round loaf with the tail wrapped around
    const breathe = 1 + Math.sin(t * 1.6) * 0.03;
    ctx.fillStyle = c(body);
    ctx.beginPath();
    ctx.ellipse(0, -6, 12 * breathe, 6.5 * breathe, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = c(belly);
    ctx.beginPath();
    ctx.ellipse(6, -4, 5, 3, 0, 0, TAU);
    ctx.fill();
    // head tucked
    ctx.fillStyle = c(body);
    ctx.beginPath();
    ctx.arc(8, -7, 5.2, 0, TAU);
    ctx.fill();
    ear(ctx, 6, -11.5, -0.6, c(body), c(shade(body, -0.2)));
    ear(ctx, 10.5, -11, 0.2, c(body), c(shade(body, -0.2)));
    if (!sil) {
      ctx.strokeStyle = rgba('#4a2e22', 0.8);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(10, -7, 1.3, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      stripes(ctx, stripe, -4, -10, 3);
    }
    // tail wrapped
    ctx.strokeStyle = c(body);
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-11, -4);
    ctx.quadraticCurveTo(-6, 1, 6, -0.5);
    ctx.stroke();
    if (!sil) {
      // little z's
      const z = (t * 0.6) % 1;
      ctx.fillStyle = rgba('#fff4e0', 0.6 * Math.sin(z * Math.PI));
      ctx.font = 'italic 5px serif';
      ctx.fillText('z', 12 + z * 4, -14 - z * 8);
    }
    ctx.restore();
    return;
  }

  // ---- body geometry
  const bodyY = lerp(-11, -9, sniff) + Math.sin(ph * 2) * walk * 0.6;
  const hipY = lerp(bodyY, -4, sit);
  const chestY = lerp(bodyY, -13, sit) + stretch * 5;
  const backX = lerp(-8, -3, sit);
  const frontX = lerp(8, 6, sit) + stretch * 3;
  const headX = frontX + lerp(4, 3, sit) + sniff * 3 + stretch * 4;
  const headY = lerp(chestY - 7, chestY - 5.5, sit) + sniff * 9 + stretch * 6 - (look.up || 0) * 2;

  // ---- tail
  const wag = Math.sin(t * (sit > 0.5 ? 1.4 : 3) + (st.tail || 0)) * (sit > 0.5 ? 0.35 : 0.25);
  const flick = st.flick || 0;
  ctx.strokeStyle = c(body);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  const tx0 = backX - 1, ty0 = hipY - 1;
  if (sit > 0.5) {
    // tail curls around the paws, with a flicking tip
    ctx.moveTo(tx0, ty0 + 2);
    ctx.quadraticCurveTo(tx0 - 8, 1, 2, 0.5);
    ctx.quadraticCurveTo(7, 0, 9 + wag * 4, -3 - flick * 4);
  } else {
    const up = 1 - stretch * 0.2;
    ctx.moveTo(tx0, ty0);
    ctx.quadraticCurveTo(tx0 - 9, ty0 - 2 - 6 * up, tx0 - 8 + wag * 8, ty0 - 13 * up);
  }
  ctx.stroke();
  if (!sil) {
    ctx.strokeStyle = rgba(stripe, 0.7);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    if (sit > 0.5) {
      ctx.moveTo(8 + wag * 4, -2 - flick * 4);
      ctx.lineTo(9 + wag * 4, -3 - flick * 4);
    } else {
      ctx.moveTo(tx0 - 8 + wag * 8, ty0 - 12);
      ctx.lineTo(tx0 - 8 + wag * 8, ty0 - 13);
    }
    ctx.stroke();
  }

  // ---- legs (back pair darker)
  const leg = (lx, ly, ang, len, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.sin(ang) * len, ly + Math.cos(ang) * len);
    ctx.stroke();
  };
  const sw = Math.sin(ph) * 0.5 * walk;
  const backCol = c(shade(body, -0.15));
  const frontLegX = frontX - 1 + stretch * 4;
  if (sit > 0.5) {
    leg(frontLegX + 0.5, chestY + 4, 0.08, -chestY - 4, backCol);
    leg(frontLegX - 1.5, chestY + 4, 0.05, -chestY - 4, c(body));
  } else {
    leg(backX + 2, hipY + 2, -sw, -hipY - 2, backCol);
    leg(frontLegX, chestY + 2, sw + stretch * 0.5, -chestY - 2 + stretch * 0, backCol);
  }

  // ---- body
  ctx.fillStyle = c(body);
  ctx.beginPath();
  if (sit > 0.5) {
    ctx.ellipse(1, (hipY + chestY) / 2 - 1, 7.5, 7.8, -0.35, 0, TAU);
  } else {
    const ang = Math.atan2(chestY - hipY, frontX - backX);
    ctx.ellipse((backX + frontX) / 2, (hipY + chestY) / 2, (frontX - backX) / 2 + 4, 5.8, ang, 0, TAU);
  }
  ctx.fill();
  if (!sil) {
    // belly highlight
    ctx.fillStyle = rgba(belly, 0.85);
    ctx.beginPath();
    if (sit > 0.5) ctx.ellipse(4, chestY + 4, 3.4, 5, -0.2, 0, TAU);
    else ctx.ellipse((backX + frontX) / 2 + 3, (hipY + chestY) / 2 + 3, 6, 2.4, 0, 0, TAU);
    ctx.fill();
    stripes(ctx, stripe, (backX + frontX) / 2 - 3, (hipY + chestY) / 2 - 5, sit > 0.5 ? 2 : 3);
  }
  if (sit <= 0.5) {
    leg(backX + 4, hipY + 2, sw, -hipY - 2, c(body));
    leg(frontLegX + 2, chestY + 2, -sw + stretch * 0.6, -chestY - 2, c(body));
  }

  // ---- head
  ctx.fillStyle = c(body);
  ctx.beginPath();
  ctx.ellipse(headX, headY, 6.2, 5.6, 0, 0, TAU);
  ctx.fill();
  ear(ctx, headX - 3.4, headY - 4.2, -0.35, c(body), c('#e8a58a'));
  ear(ctx, headX + 2.4, headY - 4.6, 0.25, c(body), c('#e8a58a'));
  if (!sil) {
    ctx.fillStyle = rgba(belly);
    ctx.beginPath();
    ctx.ellipse(headX + 2.6, headY + 2.2, 3.2, 2.4, 0, 0, TAU);
    ctx.fill();
    // eye
    const blink = st.blink || sniff > 0.5;
    if (blink) {
      ctx.strokeStyle = rgba('#3a2620');
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(headX + 2.2, headY - 0.6, 1.2, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.fillStyle = rgba('#2e2a20');
      ctx.beginPath();
      ctx.ellipse(headX + 2.4, headY - 0.6, 1, 1.3, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#fff', 0.8);
      ctx.fillRect(headX + 2.6, headY - 1.3, 0.5, 0.5);
    }
    // nose
    ctx.fillStyle = rgba('#d0786a');
    ctx.beginPath();
    ctx.arc(headX + 5.8, headY + 1.2, 0.8, 0, TAU);
    ctx.fill();
    // whiskers
    ctx.strokeStyle = rgba('#fff3e0', 0.6);
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(headX + 5, headY + 2);
    ctx.lineTo(headX + 10, headY + 1);
    ctx.moveTo(headX + 5, headY + 2.5);
    ctx.lineTo(headX + 10, headY + 3.2);
    ctx.stroke();
    stripes(ctx, stripe, headX - 2, headY - 4.5, 2, 0.6);
  }
  ctx.restore();
}

function ear(ctx, x, y, rot, col, inner) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-2.6, 1.5);
  ctx.quadraticCurveTo(-0.5, -5.5, 0.4, -5.2);
  ctx.quadraticCurveTo(2, -2, 2.8, 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.moveTo(-1.2, 0.8);
  ctx.lineTo(0.2, -3.2);
  ctx.lineTo(1.4, 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function stripes(ctx, col, x, y, n, s = 1) {
  ctx.strokeStyle = rgba(col, 0.55);
  ctx.lineWidth = 1.1 * s;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 3 * s, y);
    ctx.quadraticCurveTo(x + i * 3 * s + 1, y + 2 * s, x + i * 3 * s, y + 3.5 * s);
    ctx.stroke();
  }
}
