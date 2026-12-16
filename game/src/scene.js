// Harbor Ledger scene painter. One harbor, drawn entirely with canvas
// vector shapes — no images, no fonts beyond the system stack, no network.
// `opts` carries every mutable detail (see levels.js); the left panel gets
// the base options, the right panel gets the altered ones. `t` is seconds
// for gentle motion (gull bob, water shimmer); differences never move.

import { PANEL_W, PANEL_H } from './levels.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function line(ctx, x1, y1, x2, y2, stroke, width = 2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawSky(ctx, level, o, t) {
  const p = level.palette;
  const grad = ctx.createLinearGradient(0, 0, 0, 262);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(0.62, p.skyMid);
  grad.addColorStop(1, p.skyLow);
  rect(ctx, 0, 0, PANEL_W, 264, grad);

  if (o.stars) {
    const rnd = seeded(1234567);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * PANEL_W;
      const y = rnd() * 200;
      const r = 0.7 + rnd() * 1.3;
      const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 1.3);
      circle(ctx, x, y, r, `rgba(235,242,255,${(0.75 * tw).toFixed(3)})`);
    }
    if (o.bigStar) {
      const x = 330;
      const y = 48;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 11 : 3.4;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      circle(ctx, x, y, 3, '#fffbe8');
    }
  }

  // Sun or moon, top right.
  const sx = 472;
  const sy = 68;
  if (o.moon) {
    const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 58);
    glow.addColorStop(0, 'rgba(244,236,216,0.5)');
    glow.addColorStop(1, 'rgba(244,236,216,0)');
    circle(ctx, sx, sy, 58, glow);
    circle(ctx, sx, sy, o.sunR, '#f4ecd8');
    circle(ctx, sx - 9, sy - 6, 5, 'rgba(190,180,155,0.55)');
    circle(ctx, sx + 7, sy + 10, 4, 'rgba(190,180,155,0.5)');
    circle(ctx, sx + 11, sy - 12, 3, 'rgba(190,180,155,0.45)');
    if (o.moon === 'crescent') {
      circle(ctx, sx + 14, sy - 7, o.sunR - 3, p.skyTop);
    }
  } else {
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 74);
    glow.addColorStop(0, 'rgba(255,205,110,0.65)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    circle(ctx, sx, sy, 74, glow);
    circle(ctx, sx, sy, o.sunR, o.sunColor);
    circle(ctx, sx, sy, o.sunR * 0.78, 'rgba(255,236,190,0.85)');
  }

  // Clouds: overlapping ellipses, drifting a few pixels and back.
  const drift = Math.sin(t * 0.12) * 5;
  const cloud = (cx, cy, s) => {
    ctx.fillStyle = p.cloud;
    for (const [dx, dy, rx, ry] of [[0, 0, 34, 15], [-26, 5, 24, 11], [27, 5, 26, 12], [2, -9, 24, 13]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s + drift, cy + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  cloud(128, 58, 1);
  cloud(298, 40, 0.78);
  if (!o.stars) cloud(392, 92, 0.6);
}

function drawGull(ctx, x, y, s, flap, ink) {
  const lift = Math.sin(flap) * 4 * s;
  ctx.beginPath();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2 * s;
  ctx.lineCap = 'round';
  ctx.moveTo(x - 13 * s, y - lift);
  ctx.quadraticCurveTo(x - 5 * s, y - 6 * s - lift, x, y);
  ctx.quadraticCurveTo(x + 5 * s, y - 6 * s - lift, x + 13 * s, y - lift);
  ctx.stroke();
  circle(ctx, x, y + 1.5 * s, 2.1 * s, ink);
}

function drawGulls(ctx, level, o, t) {
  const ink = level.id === 'night' ? 'rgba(220,232,245,0.85)' : '#33566e';
  const bob = (phase) => Math.sin(t * 1.6 + phase) * 3;
  drawGull(ctx, 182, 86 + bob(0), 1, t * 5, ink);
  if (o.gullExtra) drawGull(ctx, 262, 72 + bob(2.1), 1.12, t * 5 + 2, ink);
  drawGull(ctx, 392, 140 + bob(4.2), 0.85, t * 5 + 4, ink);
  if (level.id !== 'night') drawGull(ctx, 120, 128 + bob(1.2), 0.75, t * 5 + 1, ink);
}

function drawHillsAndTown(ctx, level, o, t) {
  const p = level.palette;
  // Far headland, then nearer hill.
  poly(ctx, [[0, 264], [0, 216], [90, 192], [190, 208], [280, 196], [360, 222], [560, 210], [560, 264]], p.hillFar);
  poly(ctx, [[0, 264], [0, 238], [120, 220], [240, 236], [340, 228], [560, 240], [560, 264]], p.hill);

  // Town row along the water, x 292..552, base y 264.
  const night = level.id === 'night';
  const houses = [
    { x: 292, w: 40, h: 52 },
    { x: 330, w: 42, h: 66 },
    { x: 372, w: 40, h: 46 },
    { x: 452, w: 44, h: 58 },
    { x: 496, w: 56, h: 72 },
  ];
  houses.forEach((hs, i) => {
    const top = 264 - hs.h;
    rect(ctx, hs.x, top, hs.w, hs.h, p.building[i % p.building.length]);
    poly(ctx, [[hs.x - 3, top], [hs.x + hs.w / 2, top - 16], [hs.x + hs.w + 3, top]], p.roof);
    // Window grid; deterministic lit pattern at night.
    const cols = Math.max(2, Math.floor(hs.w / 15));
    const rows = Math.max(2, Math.floor(hs.h / 18));
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const wx = hs.x + 7 + c * 14;
        const wy = top + 9 + r * 16;
        let lit = night && ((i * 7 + c * 3 + r * 5) % 4 !== 0);
        // The ledger's special window lives in the second house.
        if (i === 1 && c === 1 && r === 1) lit = o.windowLit;
        rect(ctx, wx, wy, 8, 10, lit ? '#ffd98a' : night ? '#22384c' : '#7fa6bd');
        rect(ctx, wx, wy, 8, 2, 'rgba(255,255,255,0.35)');
      }
    }
  });

  // Chimney smoke on the last house.
  const smokeX = 528;
  const smokeY = 264 - 72 - 14;
  rect(ctx, smokeX - 4, smokeY, 9, 14, '#7a5a48');
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.22 + i / 3) % 1;
    circle(
      ctx,
      smokeX + ph * 16,
      smokeY - 6 - ph * 26,
      4 + ph * 6,
      night ? `rgba(190,205,220,${0.3 * (1 - ph)})` : `rgba(255,255,255,${0.55 * (1 - ph)})`,
    );
  }

  // Clock tower between the houses.
  const tx = 414;
  rect(ctx, tx, 150, 36, 114, p.building[2]);
  poly(ctx, [[tx - 4, 150], [tx + 18, 122], [tx + 40, 150]], p.roof);
  line(ctx, tx + 18, 122, tx + 18, 108, p.ink, 2.5);
  poly(ctx, [[tx + 18, 108], [tx + 32, 112], [tx + 18, 117]], '#c0392b');
  circle(ctx, 432, 168, 15, '#fdf6e3');
  ctx.beginPath();
  ctx.arc(432, 168, 15, 0, Math.PI * 2);
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line(ctx, 432 + Math.cos(a) * 12, 168 + Math.sin(a) * 12, 432 + Math.cos(a) * 14, 168 + Math.sin(a) * 14, p.ink, 1.4);
  }
  const hourA = ((o.clockHour % 12) + o.clockMinute / 60) * (Math.PI / 6) - Math.PI / 2;
  const minA = o.clockMinute * (Math.PI / 30) - Math.PI / 2;
  line(ctx, 432, 168, 432 + Math.cos(hourA) * 8, 168 + Math.sin(hourA) * 8, '#274156', 3);
  line(ctx, 432, 168, 432 + Math.cos(minA) * 12, 168 + Math.sin(minA) * 12, '#274156', 2);
  circle(ctx, 432, 168, 2, '#c0392b');
  rect(ctx, tx + 12, 226, 12, 38, night ? '#3a2c22' : '#6f5741');
}

function drawLighthouse(ctx, level, o, t) {
  const night = level.id === 'night';
  // Rocks.
  poly(ctx, [[18, 306], [44, 282], [86, 280], [118, 292], [128, 308], [110, 318], [30, 318]], night ? '#3d4a52' : '#6b7c84');
  poly(ctx, [[40, 300], [66, 286], [96, 292], [104, 306], [52, 308]], night ? '#4a5a63' : '#8296a0');

  // Beam first, so the tower paints over its root.
  if (o.beam) {
    const flicker = 0.16 + 0.03 * Math.sin(t * 2.2);
    const grad = ctx.createLinearGradient(80, 116, 330, 150);
    grad.addColorStop(0, `rgba(255,236,170,${flicker + 0.14})`);
    grad.addColorStop(1, 'rgba(255,236,170,0)');
    poly(ctx, [[80, 108], [332, 128], [332, 176], [80, 126]], grad);
  }

  // Tapered tower with painted bands (clipped to the silhouette).
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(50, 292);
  ctx.lineTo(58, 132);
  ctx.lineTo(86, 132);
  ctx.lineTo(94, 292);
  ctx.closePath();
  ctx.clip();
  rect(ctx, 46, 128, 52, 168, '#f3ead8');
  const bands = [150, 190, 230, 268];
  for (const y of bands) rect(ctx, 46, y, 52, 20, o.lighthouseStripe);
  rect(ctx, 80, 128, 18, 168, 'rgba(60,40,30,0.13)');
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(50, 292);
  ctx.lineTo(58, 132);
  ctx.lineTo(86, 132);
  ctx.lineTo(94, 292);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(39,65,86,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Door and two small windows up the tower.
  rect(ctx, 65, 264, 14, 28, '#4a3628');
  circle(ctx, 72, 180, 5, night ? '#ffd98a' : '#33566e');
  circle(ctx, 72, 222, 5, night ? '#ffd98a' : '#33566e');

  // Gallery, lamp room, dome.
  rect(ctx, 52, 124, 40, 7, '#33566e');
  rect(ctx, 59, 102, 26, 23, night ? '#ffe9a8' : '#bcd9e8');
  line(ctx, 65, 102, 65, 125, '#33566e', 2);
  line(ctx, 72, 102, 72, 125, '#33566e', 2);
  line(ctx, 79, 102, 79, 125, '#33566e', 2);
  if (night) circle(ctx, 72, 113, 6, '#fff3c4');
  poly(ctx, [[55, 102], [72, 84], [89, 102]], '#c0392b');
  circle(ctx, 72, 82, 3.4, '#c0392b');
}

function drawCrane(ctx, level, o) {
  const steel = level.id === 'night' ? '#2c3e4c' : '#3d5a6c';
  const accent = '#e9b44c';
  // Mast with cross braces.
  rect(ctx, 496, 118, 12, 250, steel);
  for (let y = 140; y < 350; y += 34) {
    line(ctx, 496, y, 508, y + 30, steel, 3);
    line(ctx, 508, y, 496, y + 30, steel, 3);
  }
  rect(ctx, 488, 356, 28, 12, steel);
  // Operator cab.
  rect(ctx, 478, 132, 22, 20, accent);
  rect(ctx, 482, 136, 14, 10, level.id === 'night' ? '#ffd98a' : '#bcd9e8');
  // Jib and counter-jib, tie bars.
  line(ctx, 502, 122, 348, 100, steel, 6);
  line(ctx, 502, 122, 548, 132, steel, 6);
  line(ctx, 502, 96, 356, 100, steel, 2);
  line(ctx, 502, 96, 544, 130, steel, 2);
  line(ctx, 502, 122, 502, 94, steel, 5);
  circle(ctx, 502, 92, 4, accent);
  rect(ctx, 534, 132, 16, 22, steel);

  // Trolley, cable, hook and load.
  rect(ctx, 378, 98, 16, 9, accent);
  line(ctx, 386, 107, 386, 178, steel, 2);
  if (o.load === 'crate') {
    line(ctx, 386, 178, 370, 188, steel, 1.8);
    line(ctx, 386, 178, 402, 188, steel, 1.8);
    rect(ctx, 368, 188, 36, 30, '#b98a5a');
    rect(ctx, 368, 188, 36, 6, '#a1764c');
    line(ctx, 368, 188, 404, 218, '#8a6238', 3);
    line(ctx, 404, 188, 368, 218, '#8a6238', 3);
  } else if (o.load === 'barrel') {
    line(ctx, 386, 178, 376, 186, steel, 1.8);
    line(ctx, 386, 178, 396, 186, steel, 1.8);
    ctx.beginPath();
    ctx.ellipse(386, 204, 15, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7a4a2e';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(386, 204, 15, 19, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#5d3822';
    ctx.lineWidth = 2;
    ctx.stroke();
    line(ctx, 372, 194, 400, 194, '#3d3d3d', 3);
    line(ctx, 372, 214, 400, 214, '#3d3d3d', 3);
  } else {
    // Empty hook, swinging free.
    ctx.beginPath();
    ctx.arc(386, 186, 7, Math.PI * 0.9, Math.PI * 2.15);
    ctx.strokeStyle = steel;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawBunting(ctx, level, o, t) {
  // One sagging line from lighthouse gallery to crane mast: pennant flags
  // by day, a string of bulbs at night. The middle item is a ledger entry.
  const x0 = 94;
  const y0 = 100;
  const x1 = 496;
  const y1 = 108;
  const cx = 295;
  const cy = 158;
  const point = (u) => {
    const a = (1 - u) * (1 - u);
    const b = 2 * (1 - u) * u;
    const c = u * u;
    return [a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1];
  };
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.strokeStyle = level.id === 'night' ? 'rgba(220,232,245,0.5)' : 'rgba(51,86,110,0.65)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const flagColors = ['#e4572e', '#e9b44c', '#2e9e6b', '#3d7ea6', '#7b5ea7'];
  const n = 13;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const [x, y] = point(u);
    const isMid = i === Math.floor(n / 2);
    if (o.stringLights) {
      line(ctx, x, y, x, y + 6, 'rgba(220,232,245,0.6)', 1.4);
      const on = !isMid || o.bulbMid;
      if (on) {
        const glow = ctx.createRadialGradient(x, y + 11, 1, x, y + 11, 13);
        glow.addColorStop(0, 'rgba(255,214,130,0.75)');
        glow.addColorStop(1, 'rgba(255,214,130,0)');
        circle(ctx, x, y + 11, 13, glow);
        circle(ctx, x, y + 11, 4.2, '#ffd98a');
      } else {
        circle(ctx, x, y + 11, 4.2, '#46586a');
      }
    } else {
      const sway = Math.sin(t * 2 + i) * 1.6;
      const color = isMid ? o.buntingMid : flagColors[i % flagColors.length];
      poly(ctx, [[x - 8, y], [x + 8, y], [x + sway, y + 17]], color);
    }
  }
}

function drawSea(ctx, level, o, t) {
  const p = level.palette;
  const grad = ctx.createLinearGradient(0, 262, 0, 372);
  grad.addColorStop(0, p.seaTop);
  grad.addColorStop(1, p.seaLow);
  rect(ctx, 0, 262, PANEL_W, 112, grad);

  // Sun / moon glitter path.
  const rnd = seeded(777);
  for (let i = 0; i < 26; i++) {
    const y = 270 + rnd() * 92;
    const spread = 8 + (y - 262) * 0.45;
    const x = 472 + (rnd() - 0.5) * 2 * spread + Math.sin(t * 1.4 + i) * 2;
    const w = 6 + rnd() * 16;
    rect(ctx, x - w / 2, y, w, 2.2, level.id === 'night' ? 'rgba(244,236,216,0.35)' : 'rgba(255,220,150,0.5)');
  }

  // Wave strokes in rows, phase-shifted by time.
  ctx.strokeStyle = level.id === 'night' ? 'rgba(190,215,235,0.28)' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let row = 0; row < 5; row++) {
    const y = 282 + row * 19;
    for (let i = 0; i < 9; i++) {
      const x = 18 + i * 62 + ((row * 29 + Math.floor(t * 9)) % 22);
      ctx.beginPath();
      ctx.arc(x, y, 11, Math.PI * 1.12, Math.PI * 1.72);
      ctx.stroke();
    }
  }
}

function drawBoats(ctx, level, o, t) {
  const night = level.id === 'night';
  const bob = Math.sin(t * 1.3) * 1.8;
  const bob2 = Math.sin(t * 1.1 + 2) * 1.6;

  // Rowboat, far left.
  poly(ctx, [[86, 340 + bob2], [140, 340 + bob2], [128, 354 + bob2], [98, 354 + bob2]], night ? '#5d4632' : '#8a6238');
  rect(ctx, 100, 336 + bob2, 26, 5, night ? '#6f5741' : '#a1764c');
  line(ctx, 128, 338 + bob2, 146, 326 + bob2, '#6f5741', 3);

  // Sailboat, centre left.
  const sy = bob;
  line(ctx, 202, 216 + sy, 202, 308 + sy, '#5d4632', 3.4);
  poly(ctx, [[206, 224 + sy], [206, 300 + sy], [250, 300 + sy]], o.sailColor);
  poly(ctx, [[198, 234 + sy], [198, 300 + sy], [162, 300 + sy]], night ? '#c9c0aa' : '#fdf3da');
  line(ctx, 206, 250 + sy, 234, 300 + sy, 'rgba(120,90,60,0.35)', 1.6);
  poly(ctx, [[202, 216 + sy], [222, 221 + sy], [202, 227 + sy]], '#c0392b');
  poly(ctx, [[158, 306 + sy], [252, 306 + sy], [236, 326 + sy], [174, 326 + sy]], o.hullColor);
  rect(ctx, 158, 302 + sy, 94, 6, night ? '#d9d2c0' : '#f3ead8');
  circle(ctx, 190, 315 + sy, 4, '#ffd98a');
  circle(ctx, 214, 315 + sy, 4, '#ffd98a');

  // Fishing boat, centre right, with cabin, flag and lantern.
  const fy = bob2;
  line(ctx, 332, 268 + fy, 332, 322 + fy, '#5d4632', 3.2);
  poly(ctx, [[332, 270 + fy], [356, 277 + fy], [332, 285 + fy]], o.boatFlag);
  line(ctx, 332, 292 + fy, 332, 298 + fy, '#5d4632', 1.6);
  const lampGlow = ctx.createRadialGradient(332, 304 + fy, 1, 332, 304 + fy, 16);
  lampGlow.addColorStop(0, night ? 'rgba(255,217,138,0.8)' : 'rgba(255,217,138,0.35)');
  lampGlow.addColorStop(1, 'rgba(255,217,138,0)');
  circle(ctx, 332, 304 + fy, 16, lampGlow);
  circle(ctx, 332, 304 + fy, 5, o.lantern);
  rect(ctx, 302, 300 + fy, 34, 22, night ? '#cbbfa5' : '#f3ead8');
  poly(ctx, [[298, 300 + fy], [340, 300 + fy], [334, 290 + fy], [304, 290 + fy]], '#9c5a44');
  rect(ctx, 310, 306 + fy, 10, 9, night ? '#ffd98a' : '#7fa6bd');
  poly(ctx, [[282, 322 + fy], [374, 322 + fy], [358, 342 + fy], [298, 342 + fy]], night ? '#274b3a' : '#2e7d5b');
  rect(ctx, 282, 318 + fy, 92, 6, '#e9b44c');
  // Crates and a coiled rope on deck.
  rect(ctx, 344, 306 + fy, 18, 13, '#b98a5a');
  ctx.beginPath();
  ctx.arc(292, 314 + fy, 6, 0, Math.PI * 2);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Channel buoy, right.
  const by = Math.sin(t * 1.5 + 1) * 2;
  poly(ctx, [[438, 362 + by], [466, 362 + by], [460, 340 + by], [444, 340 + by]], o.buoyColor);
  rect(ctx, 441, 350 + by, 22, 6, '#f3ead8');
  line(ctx, 452, 340 + by, 452, 330 + by, '#33566e', 3);
  circle(ctx, 452, 327 + by, 4.6, o.buoyLight);
  if (night) {
    const g = ctx.createRadialGradient(452, 327 + by, 1, 452, 327 + by, 18);
    g.addColorStop(0, 'rgba(255,89,100,0.65)');
    g.addColorStop(1, 'rgba(255,89,100,0)');
    circle(ctx, 452, 327 + by, 18, g);
  }
  ctx.beginPath();
  ctx.ellipse(452, 366 + by, 22, 4, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawCat(ctx, x, y, night) {
  const fur = night ? '#2e2a33' : '#4a4038';
  // Sitting cat silhouette: haunch, chest, head, ears, curled tail.
  ctx.beginPath();
  ctx.ellipse(x, y, 13, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = fur;
  ctx.fill();
  circle(ctx, x + 2, y - 19, 9, fur);
  poly(ctx, [[x - 6, y - 25], [x - 4, y - 34], [x + 1, y - 26]], fur);
  poly(ctx, [[x + 4, y - 27], [x + 9, y - 35], [x + 11, y - 25]], fur);
  ctx.beginPath();
  ctx.arc(x - 12, y + 10, 10, Math.PI * 0.4, Math.PI * 1.5);
  ctx.strokeStyle = fur;
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  rect(ctx, x + 6, y - 2, 5, 17, fur);
  if (night) {
    circle(ctx, x - 1, y - 20, 1.7, '#ffd166');
    circle(ctx, x + 6, y - 20, 1.7, '#ffd166');
  }
}

function drawStall(ctx, x, awning, fruit, night) {
  // Market stall: posts, striped awning, counter with fruit crates.
  line(ctx, x + 6, 326, x + 6, 398, '#6f5741', 4);
  line(ctx, x + 102, 326, x + 102, 398, '#6f5741', 4);
  rect(ctx, x, 360, 108, 38, night ? '#6f5741' : '#8a6f55');
  rect(ctx, x, 360, 108, 7, '#a1764c');
  for (let i = 0; i < 3; i++) {
    const cx = x + 8 + i * 34;
    rect(ctx, cx, 344, 30, 17, '#b98a5a');
    for (let f = 0; f < 4; f++) {
      circle(ctx, cx + 6 + f * 6.4, 341 - (f % 2) * 4, 5.6, fruit);
      circle(ctx, cx + 4.6 + f * 6.4, 339 - (f % 2) * 4, 1.8, 'rgba(255,255,255,0.45)');
    }
  }
  // Awning with scalloped edge.
  poly(ctx, [[x - 6, 330], [x + 14, 304], [x + 94, 304], [x + 114, 330]], awning);
  for (let i = 0; i < 6; i++) {
    const sx = x + 4 + i * 18;
    poly(ctx, [[sx, 307], [sx + 9, 307], [sx + 13, 330], [sx - 4, 330]], i % 2 ? 'rgba(255,248,235,0.9)' : 'rgba(0,0,0,0.08)');
    ctx.beginPath();
    ctx.arc(sx + 5, 330, 9, 0, Math.PI);
    ctx.fillStyle = awning;
    ctx.fill();
  }
}

function drawQuay(ctx, level, o) {
  const p = level.palette;
  const night = level.id === 'night';
  rect(ctx, 0, 368, PANEL_W, PANEL_H - 368, p.quay);
  rect(ctx, 0, 368, PANEL_W, 7, p.quayEdge);
  // Paving joints.
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 1.6;
  for (let x = 34; x < PANEL_W; x += 56) line(ctx, x, 378, x - 8, 420, 'rgba(0,0,0,0.14)', 1.6);
  line(ctx, 0, 396, PANEL_W, 396, 'rgba(0,0,0,0.12)', 1.6);

  if (o.stalls) {
    drawStall(ctx, 28, o.awningL, o.fruit, night);
    drawStall(ctx, 436, o.awningR, '#c0392b', night);
  } else {
    // Crate stack, left.
    rect(ctx, 96, 372, 56, 32, '#b98a5a');
    line(ctx, 96, 372, 152, 404, '#8a6238', 3);
    line(ctx, 152, 372, 96, 404, '#8a6238', 3);
    rect(ctx, 106, 344, 42, 29, '#c79a68');
    line(ctx, 106, 344, 148, 373, '#96703f', 3);
    line(ctx, 148, 344, 106, 373, '#96703f', 3);
    // Sacks beside the crates.
    ctx.beginPath();
    ctx.ellipse(168, 392, 15, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = night ? '#8a7a5c' : '#cbb98a';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(192, 396, 12, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = night ? '#7d6c50' : '#bfa87c';
    ctx.fill();
  }

  if (o.cat && !o.stalls) drawCat(ctx, 58, 388, night);
  if (o.cat && o.stalls) drawCat(ctx, 58, 388, night);

  // Painted sign board.
  line(ctx, 158, 392, 158, 410, '#5d4632', 4);
  line(ctx, 218, 392, 218, 410, '#5d4632', 4);
  rect(ctx, 146, 372, 84, 30, night ? '#33566e' : '#27567d');
  rect(ctx, 146, 372, 84, 30, 'rgba(0,0,0,0)');
  ctx.strokeStyle = '#e9b44c';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(149.5, 375.5, 77, 23);
  ctx.fillStyle = '#fdf3da';
  ctx.font = '700 17px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.signText, 188, 388);

  // Quay lamp.
  line(ctx, 330, 404, 330, 340, '#2c3e4c', 4.4);
  poly(ctx, [[318, 340], [342, 340], [336, 326], [324, 326]], '#2c3e4c');
  if (o.lampOn) {
    const g = ctx.createRadialGradient(330, 334, 2, 330, 334, 44);
    g.addColorStop(0, 'rgba(255,217,138,0.85)');
    g.addColorStop(1, 'rgba(255,217,138,0)');
    circle(ctx, 330, 334, 44, g);
    circle(ctx, 330, 334, 6.4, '#ffe9a8');
  } else {
    circle(ctx, 330, 334, 6.4, night ? '#46586a' : '#bcd9e8');
  }
  rect(ctx, 320, 400, 20, 6, '#2c3e4c');

  // Barrels; the middle one is a ledger entry on market day.
  const spots = [356, 378, 400];
  spots.forEach((bx, i) => {
    if (o.barrels === 2 && i === 1) return;
    ctx.beginPath();
    ctx.ellipse(bx, 388, 11, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = night ? '#7d543a' : '#a06a42';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(bx, 388, 11, 17, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(60,38,22,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    line(ctx, bx - 5, 373, bx - 6, 403, 'rgba(60,38,22,0.4)', 1.6);
    line(ctx, bx + 5, 373, bx + 6, 403, 'rgba(60,38,22,0.4)', 1.6);
    line(ctx, bx - 10, 379, bx + 10, 379, '#3d3d3d', 2.6);
    line(ctx, bx - 10, 397, bx + 10, 397, '#3d3d3d', 2.6);
  });

  // Bollards with a mooring rope.
  for (const bx of [252, 428]) {
    rect(ctx, bx - 6, 380, 12, 22, '#2c3e4c');
    rect(ctx, bx - 9, 376, 18, 7, '#2c3e4c');
  }
  ctx.beginPath();
  ctx.moveTo(252, 384);
  ctx.quadraticCurveTo(340, 402, 428, 384);
  ctx.strokeStyle = 'rgba(60,45,30,0.55)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
}

// Paint one full panel. The caller clips/translates; we draw in panel space.
export function drawScene(ctx, level, o, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  drawSky(ctx, level, o, t);
  drawGulls(ctx, level, o, t);
  drawHillsAndTown(ctx, level, o, t);
  drawSea(ctx, level, o, t);
  drawLighthouse(ctx, level, o, t);
  drawBoats(ctx, level, o, t);
  drawCrane(ctx, level, o);
  drawBunting(ctx, level, o, t);
  drawQuay(ctx, level, o);
  ctx.restore();
}
