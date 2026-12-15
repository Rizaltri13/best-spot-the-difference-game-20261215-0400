// All of the game's artwork, drawn with plain Canvas 2D shapes. Each scene
// has one painter; a painter receives the set of trick ids the right-hand
// picture plays (empty for the left), so a difference is literally one
// branch in the drawing: a cat skipped, a colour swapped, a count changed.
// Coordinates are panel-local (612x470), matching scenes.js.

import { scatterPoints } from './random.js';

const W = 612;
const H = 470;

/* ---------- small shape helpers ---------- */

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function triangle(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function glow(ctx, x, y, r, colour) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function skyGradient(ctx, stops, horizonY) {
  const gradient = ctx.createLinearGradient(0, 0, 0, horizonY);
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, horizonY);
}

function cloud(ctx, x, y, scale, fill) {
  ellipse(ctx, x, y, 34 * scale, 12 * scale, fill);
  ellipse(ctx, x - 22 * scale, y + 4 * scale, 22 * scale, 9 * scale, fill);
  ellipse(ctx, x + 24 * scale, y + 4 * scale, 24 * scale, 10 * scale, fill);
  ellipse(ctx, x + 2 * scale, y - 8 * scale, 20 * scale, 10 * scale, fill);
}

/** A bird in flight: two arcs meeting in the middle. */
function bird(ctx, x, y, size, stroke) {
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.quadraticCurveTo(x - size * 0.45, y - size * 0.75, x, y);
  ctx.quadraticCurveTo(x + size * 0.45, y - size * 0.75, x + size, y);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A sitting cat silhouette, seen from the side. */
function cat(ctx, x, y, size, fill) {
  ellipse(ctx, x, y, size * 0.62, size * 0.5, fill);
  circle(ctx, x + size * 0.42, y - size * 0.52, size * 0.34, fill);
  triangle(ctx, x + size * 0.2, y - size * 0.78, x + size * 0.3, y - size * 1.05, x + size * 0.44, y - size * 0.8, fill);
  triangle(ctx, x + size * 0.48, y - size * 0.8, x + size * 0.62, y - size * 1.02, x + size * 0.68, y - size * 0.72, fill);
  ctx.beginPath();
  ctx.moveTo(x - size * 0.55, y + size * 0.3);
  ctx.quadraticCurveTo(x - size * 1.15, y + size * 0.1, x - size * 1.05, y - size * 0.55);
  ctx.strokeStyle = fill;
  ctx.lineWidth = size * 0.16;
  ctx.lineCap = 'round';
  ctx.stroke();
  rect(ctx, x + size * 0.28, y + size * 0.28, size * 0.14, size * 0.42, fill);
  rect(ctx, x - size * 0.05, y + size * 0.28, size * 0.14, size * 0.42, fill);
}

/** A standing person silhouette with a warm rim of light on one side. */
function person(ctx, x, y, height, fill, rim) {
  const headR = height * 0.11;
  circle(ctx, x, y - height + headR, headR, fill);
  roundRect(ctx, x - height * 0.13, y - height + headR * 2.1, height * 0.26, height * 0.52, height * 0.08, fill);
  rect(ctx, x - height * 0.11, y - height * 0.3, height * 0.09, height * 0.3, fill);
  rect(ctx, x + height * 0.02, y - height * 0.3, height * 0.09, height * 0.3, fill);
  ctx.beginPath();
  ctx.arc(x, y - height + headR, headR, -0.9, 0.9);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** A paper lantern with a soft halo and a tassel. */
function lantern(ctx, x, y, r, body, t, phase) {
  const sway = Math.sin(t * 1.3 + phase) * 2;
  glow(ctx, x + sway, y, r * 2.6, 'rgba(255, 190, 90, 0.28)');
  line(ctx, x, y - r - 9, x + sway, y - r + 2, '#3a2415', 2);
  ellipse(ctx, x + sway, y, r * 0.82, r, body);
  ellipse(ctx, x + sway - r * 0.25, y - r * 0.3, r * 0.28, r * 0.42, 'rgba(255,255,255,0.35)');
  rect(ctx, x + sway - r * 0.34, y - r - 3, r * 0.68, 5, '#7a4a21');
  rect(ctx, x + sway - r * 0.34, y + r - 2, r * 0.68, 5, '#7a4a21');
  line(ctx, x + sway, y + r + 3, x + sway, y + r + 11, '#c0392b', 2.4);
}

function crate(ctx, x, y, w, h) {
  rect(ctx, x, y, w, h, '#8a5a2e');
  rect(ctx, x, y, w, 5, '#a9713c');
  rect(ctx, x, y + h - 5, w, 5, '#6e451f');
  line(ctx, x + 4, y + 4, x + w - 4, y + h - 4, '#6e451f', 3);
  line(ctx, x + w - 4, y + 4, x + 4, y + h - 4, '#6e451f', 3);
  ctx.strokeStyle = '#5d3a18';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

/** A four-point sparkle star. */
function sparkle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function signBoard(ctx, x, y, w, h, text, boardFill, inkFill, fontPx) {
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 7, boardFill);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, 5);
  ctx.stroke();
  ctx.fillStyle = inkFill;
  ctx.font = `700 ${fontPx}px "Segoe UI", "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

/* ---------- scene 1: Pasar Senja (dusk market) ---------- */

function paintMarketStall(ctx, cx, awningA, awningB, flipStripes, goods) {
  const top = 322;
  // posts and counter
  rect(ctx, cx - 78, 238, 9, 150, '#5d3a18');
  rect(ctx, cx + 69, 238, 9, 150, '#5d3a18');
  rect(ctx, cx - 86, top, 172, 58, '#7a4a21');
  rect(ctx, cx - 86, top, 172, 9, '#96602e');
  rect(ctx, cx - 86, top + 50, 172, 8, '#5d3a18');
  // awning: a trapezoid with diagonal stripes, clipped to its shape
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 96, 244);
  ctx.lineTo(cx - 74, 196);
  ctx.lineTo(cx + 74, 196);
  ctx.lineTo(cx + 96, 244);
  ctx.closePath();
  ctx.clip();
  rect(ctx, cx - 96, 196, 192, 48, awningA);
  ctx.fillStyle = awningB;
  const slant = flipStripes ? -26 : 26;
  for (let i = -5; i < 6; i += 1) {
    const sx = cx + i * 26;
    ctx.beginPath();
    ctx.moveTo(sx, 244);
    ctx.lineTo(sx + slant, 196);
    ctx.lineTo(sx + slant + 13, 196);
    ctx.lineTo(sx + 13, 244);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(cx - 96, 244);
  ctx.lineTo(cx - 74, 196);
  ctx.lineTo(cx + 74, 196);
  ctx.lineTo(cx + 96, 244);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(40,18,4,0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // scalloped awning edge
  for (let i = 0; i < 8; i += 1) {
    circle(ctx, cx - 84 + i * 24, 246, 9, i % 2 === 0 ? awningA : awningB);
  }
  goods(ctx, cx, top);
}

function fruitPile(ctx, cx, topY, count, colour, leafColour) {
  const spots = [
    [-30, -8], [-10, -8], [10, -8], [30, -8],
    [-20, -24], [0, -24], [20, -24],
    [-10, -39], [10, -39],
    [0, -53],
  ];
  for (let i = 0; i < count; i += 1) {
    const [dx, dy] = spots[i];
    circle(ctx, cx + dx, topY + dy, 11, colour);
    circle(ctx, cx + dx - 3.5, topY + dy - 3.5, 3.4, 'rgba(255,255,255,0.45)');
  }
  ellipse(ctx, cx + 4, topY - 62, 9, 4.5, leafColour);
}

function spiceSacks(ctx, cx, topY) {
  const piles = [
    [-52, '#c0392b'], [-18, '#e67e22'], [16, '#27ae60'], [50, '#8e44ad'],
  ];
  for (const [dx, colour] of piles) {
    ctx.beginPath();
    ctx.moveTo(cx + dx - 17, topY);
    ctx.quadraticCurveTo(cx + dx, topY - 30, cx + dx + 17, topY);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    rect(ctx, cx + dx - 18, topY - 3, 36, 6, '#6e451f');
  }
}

function clothRack(ctx, cx, topY) {
  const cloths = ['#2980b9', '#e74c3c', '#f1c40f', '#16a085', '#d35400'];
  line(ctx, cx - 62, 258, cx + 62, 258, '#5d3a18', 4);
  cloths.forEach((colour, i) => {
    const x = cx - 56 + i * 24;
    rect(ctx, x, 260, 19, 52, colour);
    rect(ctx, x, 260, 19, 7, 'rgba(255,255,255,0.3)');
    triangle(ctx, x, 312, x + 19, 312, x + 9.5, 322, colour);
  });
  rect(ctx, cx - 58, topY + 6, 34, 12, '#2980b9');
  rect(ctx, cx - 20, topY + 6, 34, 12, '#e74c3c');
  rect(ctx, cx + 18, topY + 6, 34, 12, '#f1c40f');
}

export function paintMarket(ctx, altered, t) {
  skyGradient(ctx, [[0, '#35205e'], [0.45, '#8e3a63'], [0.78, '#d96b4a'], [1, '#f7a54d']], 332);
  glow(ctx, 66, 156, 92, 'rgba(255, 170, 80, 0.5)');
  circle(ctx, 66, 156, 25, '#ffd98a');
  circle(ctx, 66, 156, 19, '#ffe9b8');
  cloud(ctx, 90, 66, 1, 'rgba(90, 45, 95, 0.75)');
  cloud(ctx, 420, 44, 0.8, 'rgba(90, 45, 95, 0.7)');
  cloud(ctx, 540, 118, 0.65, 'rgba(110, 55, 100, 0.65)');
  // far mountains
  ctx.beginPath();
  ctx.moveTo(0, 332);
  ctx.lineTo(70, 268);
  ctx.lineTo(150, 306);
  ctx.lineTo(238, 258);
  ctx.lineTo(330, 304);
  ctx.lineTo(420, 266);
  ctx.lineTo(505, 308);
  ctx.lineTo(612, 276);
  ctx.lineTo(612, 332);
  ctx.closePath();
  ctx.fillStyle = '#4a2a5e';
  ctx.fill();
  // ground
  rect(ctx, 0, 332, W, H - 332, '#5a3423');
  rect(ctx, 0, 332, W, 7, '#7a4a2e');
  ellipse(ctx, 306, 442, 240, 20, 'rgba(0,0,0,0.22)');
  // birds (difference: one fewer on the right)
  bird(ctx, 476, 56, 13, '#2c183f');
  bird(ctx, 534, 50, 11, '#2c183f');
  if (!altered.has('burung-berkurang')) bird(ctx, 504, 80, 12, '#2c183f');
  // market sign, shifted right so the panel label never covers it
  rect(ctx, 250, 40, 8, 44, '#5d3a18');
  rect(ctx, 402, 40, 8, 44, '#5d3a18');
  signBoard(ctx, 330, 34, 196, 42, 'PASAR SENJA', '#7a3b1e', '#ffe9b8', 23);
  sparkle(ctx, 242, 34, 7, '#ffd54f');
  sparkle(ctx, 418, 34, 7, '#ffd54f');
  // lantern string (difference: the middle lantern changes colour)
  ctx.beginPath();
  ctx.moveTo(14, 74);
  ctx.quadraticCurveTo(306, 150, 598, 74);
  ctx.strokeStyle = '#2c183f';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const lanternColours = ['#e74c3c', '#f39c12', '#f7dc6f', '#e74c3c', '#f7dc6f', '#f39c12', '#e74c3c'];
  for (let i = 0; i < 7; i += 1) {
    const u = 0.07 + i * 0.143;
    const x = (1 - u) * (1 - u) * 14 + 2 * u * (1 - u) * 306 + u * u * 598;
    const y = (1 - u) * (1 - u) * 74 + 2 * u * (1 - u) * 150 + u * u * 74;
    let colour = lanternColours[i];
    if (i === 3 && altered.has('lampion-tengah')) colour = '#1abc9c';
    lantern(ctx, x, y + 16, 13, colour, t, i * 1.7);
  }
  // stalls
  paintMarketStall(ctx, 102, '#c0392b', '#fdf3e3', false, (c, cx, top) => {
    fruitPile(c, cx - 38, top, altered.has('jeruk-berkurang') ? 5 : 8, '#f39c12', '#27ae60');
    fruitPile(c, cx + 42, top, 6, '#e74c3c', '#27ae60');
  });
  paintMarketStall(ctx, 306, '#148f77', '#fdf3e3', altered.has('tenda-kios'), (c, cx, top) => {
    // the vendor's head and shoulders rise behind the spice sacks
    circle(c, cx + 4, top - 34, 11, '#33183f');
    roundRect(c, cx - 10, top - 24, 28, 24, 8, '#33183f');
    ctx.beginPath();
    ctx.arc(cx + 4, top - 34, 11, -0.9, 0.9);
    ctx.strokeStyle = '#ffb36b';
    ctx.lineWidth = 2;
    ctx.stroke();
    spiceSacks(c, cx, top);
  });
  paintMarketStall(ctx, 470, '#b7950b', '#fdf3e3', false, clothRack);
  // shoppers
  person(ctx, 208, 438, 92, '#2c183f', '#ffb36b');
  person(ctx, 402, 444, 84, '#2c183f', '#ffb36b');
  person(ctx, 150, 452, 62, '#3a2150', '#ffb36b');
  // crates and the cat (difference: the cat vanishes)
  crate(ctx, 474, 388, 88, 50);
  crate(ctx, 486, 342, 66, 46);
  if (!altered.has('kucing-hilang')) cat(ctx, 518, 326, 26, '#241233');
  // potted plants along the front
  for (const px of [40, 258, 352]) {
    triangle(ctx, px - 11, 452, px + 11, 452, px + 7, 470, '#a0402a');
    triangle(ctx, px - 11, 452, px - 7, 470, px + 7, 470, '#a0402a');
    circle(ctx, px, 440, 12, '#1e7a4f');
    circle(ctx, px - 10, 446, 8, '#27ae60');
    circle(ctx, px + 10, 446, 8, '#27ae60');
  }
}

/* ---------- scene 2: Pelabuhan Fajar (dawn harbour) ---------- */

const WAVE_FLECKS = scatterPoints(20261215, 46, { x: 8, y: 262, w: 596, h: 128 });

function sailBoat(ctx, cx, waterY, scale, sailFill, striped) {
  // hull
  ctx.beginPath();
  ctx.moveTo(cx - 52 * scale, waterY);
  ctx.lineTo(cx + 52 * scale, waterY);
  ctx.lineTo(cx + 36 * scale, waterY + 22 * scale);
  ctx.lineTo(cx - 36 * scale, waterY + 22 * scale);
  ctx.closePath();
  ctx.fillStyle = '#6e3b1e';
  ctx.fill();
  rect(ctx, cx - 52 * scale, waterY - 5 * scale, 104 * scale, 6 * scale, '#8a5a2e');
  // mast and sail
  line(ctx, cx, waterY, cx, waterY - 92 * scale, '#4a2a12', 4 * scale);
  ctx.beginPath();
  ctx.moveTo(cx + 3 * scale, waterY - 88 * scale);
  ctx.lineTo(cx + 3 * scale, waterY - 8 * scale);
  ctx.lineTo(cx + 44 * scale, waterY - 8 * scale);
  ctx.closePath();
  ctx.fillStyle = sailFill;
  ctx.fill();
  if (striped) {
    ctx.save();
    ctx.clip();
    rect(ctx, cx, waterY - 62 * scale, 48 * scale, 9 * scale, '#c0392b');
    rect(ctx, cx, waterY - 34 * scale, 48 * scale, 9 * scale, '#c0392b');
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 3 * scale, waterY - 84 * scale);
  ctx.lineTo(cx - 3 * scale, waterY - 8 * scale);
  ctx.lineTo(cx - 32 * scale, waterY - 8 * scale);
  ctx.closePath();
  ctx.fillStyle = '#e8dcc3';
  ctx.fill();
  ellipse(ctx, cx, waterY + 26 * scale, 46 * scale, 5 * scale, 'rgba(0,0,0,0.18)');
}

function barrel(ctx, x, y) {
  roundRect(ctx, x - 15, y - 30, 30, 32, 7, '#8a5a2e');
  rect(ctx, x - 15, y - 24, 30, 4, '#5d3a18');
  rect(ctx, x - 15, y - 10, 30, 4, '#5d3a18');
  ellipse(ctx, x, y - 30, 15, 4.5, '#a9713c');
}

export function paintHarbour(ctx, altered, t) {
  skyGradient(ctx, [[0, '#2e4a7a'], [0.55, '#c86a8a'], [0.85, '#f2a56b'], [1, '#ffd9a0']], 252);
  glow(ctx, 382, 248, 130, 'rgba(255, 190, 110, 0.55)');
  circle(ctx, 382, 250, 30, '#ffe3a3');
  cloud(ctx, 120, 58, 1.05, 'rgba(240, 170, 175, 0.8)');
  cloud(ctx, 330, 96, 0.8, 'rgba(240, 170, 175, 0.7)');
  cloud(ctx, 520, 52, 0.9, 'rgba(230, 150, 165, 0.75)');
  // gulls (difference: one fewer)
  bird(ctx, 58, 52, 13, '#26355e');
  bird(ctx, 126, 50, 12, '#26355e');
  bird(ctx, 106, 96, 11, '#26355e');
  if (!altered.has('camar-berkurang')) bird(ctx, 90, 74, 13, '#26355e');
  // sea
  const sea = ctx.createLinearGradient(0, 252, 0, 404);
  sea.addColorStop(0, '#3f7f9e');
  sea.addColorStop(1, '#1d4e6e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 252, W, 152);
  // sun reflection
  for (let i = 0; i < 9; i += 1) {
    const w = 16 + i * 7 + Math.sin(t * 2 + i * 1.9) * 4;
    rect(ctx, 382 - w / 2, 258 + i * 15, w, 3.4, 'rgba(255, 214, 140, 0.55)');
  }
  for (const fleck of WAVE_FLECKS) {
    const drift = Math.sin(t * 1.4 + fleck.phase) * 3;
    rect(ctx, fleck.x + drift, fleck.y, 10 * fleck.size, 2.2, 'rgba(210, 240, 255, 0.4)');
  }
  // extra boat on the horizon (difference: appears only on the right)
  if (altered.has('perahu-ekstra')) {
    triangle(ctx, 318, 240, 344, 240, 337, 248, '#26355e');
    triangle(ctx, 330, 240, 330, 222, 342, 240, '#26355e');
    line(ctx, 330, 240, 330, 220, '#26355e', 2.4);
  }
  // big boat with pennants (difference: middle pennant changes colour)
  sailBoat(ctx, 188, 322, 1.25, '#fdf3e3', false);
  ctx.beginPath();
  ctx.moveTo(188, 210);
  ctx.quadraticCurveTo(188, 232, 188, 210);
  ctx.strokeStyle = '#26355e';
  ctx.lineWidth = 2;
  ctx.stroke();
  const pennants = [
    { x: 158, y: 128, colour: '#2980b9' },
    { x: 188, y: 118, colour: altered.has('bendera-tiang') ? '#f1c40f' : '#e74c3c' },
    { x: 218, y: 128, colour: '#27ae60' },
  ];
  line(ctx, 188, 108, 150, 142, '#26355e', 1.8);
  line(ctx, 188, 108, 226, 142, '#26355e', 1.8);
  for (const flag of pennants) {
    triangle(ctx, flag.x - 10, flag.y - 6, flag.x + 10, flag.y - 6, flag.x, flag.y + 9, flag.colour);
  }
  circle(ctx, 188, 106, 4, '#e74c3c');
  // small boat (difference: its sail loses the stripes)
  sailBoat(ctx, 432, 322, 0.95, '#fdf3e3', !altered.has('layar-polos'));
  // lighthouse (difference: the lamp goes dark)
  ellipse(ctx, 548, 356, 62, 20, '#3d4457');
  ellipse(ctx, 528, 344, 34, 14, '#4c5468');
  ctx.beginPath();
  ctx.moveTo(526, 348);
  ctx.lineTo(532, 152);
  ctx.lineTo(548, 152);
  ctx.lineTo(554, 348);
  ctx.closePath();
  ctx.fillStyle = '#e8e2d4';
  ctx.fill();
  ctx.save();
  ctx.clip();
  rect(ctx, 524, 176, 32, 26, '#c0392b');
  rect(ctx, 524, 232, 32, 26, '#c0392b');
  rect(ctx, 524, 288, 32, 26, '#c0392b');
  ctx.restore();
  rect(ctx, 528, 140, 24, 14, '#2c3550');
  triangle(ctx, 524, 140, 556, 140, 540, 122, '#2c3550');
  if (altered.has('lampu-mercusuar')) {
    circle(ctx, 540, 129, 6, '#5a6274');
  } else {
    glow(ctx, 540, 129, 34, 'rgba(255, 220, 130, 0.6)');
    circle(ctx, 540, 129, 6.5, '#ffd54f');
    ctx.beginPath();
    ctx.moveTo(534, 129);
    ctx.lineTo(430, 104);
    ctx.lineTo(430, 152);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 220, 130, 0.16)';
    ctx.fill();
  }
  rect(ctx, 536, 262, 8, 13, '#2c3550');
  // pier
  rect(ctx, 0, 404, W, 66, '#6e4a26');
  for (let x = 6; x < W; x += 46) rect(ctx, x, 404, 4, 66, '#54371b');
  rect(ctx, 0, 404, W, 7, '#8a6136');
  for (const px of [70, 250, 430, 560]) rect(ctx, px, 404, 12, 40, '#4a2f16');
  // barrels (difference: one fewer)
  barrel(ctx, 58, 442);
  barrel(ctx, 122, 442);
  if (!altered.has('tong-berkurang')) barrel(ctx, 90, 446);
  crate(ctx, 158, 414, 46, 34);
  // fisherman (difference: his hat is gone)
  person(ctx, 300, 446, 96, '#1d2c4e', '#ffd9a0');
  if (!altered.has('topi-nelayan')) {
    ellipse(ctx, 300, 368, 19, 5, '#c8a24a');
    ctx.beginPath();
    ctx.arc(300, 368, 11, Math.PI, 0);
    ctx.fillStyle = '#d9b45c';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(300, 366, 10, Math.PI, 0);
    ctx.fillStyle = '#141c30';
    ctx.fill();
  }
  line(ctx, 312, 402, 372, 356, '#3a2415', 3);
  line(ctx, 372, 356, 380, 396, 'rgba(255,255,255,0.65)', 1.4);
  circle(ctx, 380, 398, 3.4, '#e74c3c');
  // pier lantern and rope coil
  rect(ctx, 452, 372, 6, 46, '#3a2415');
  glow(ctx, 455, 364, 26, 'rgba(255, 200, 100, 0.5)');
  roundRect(ctx, 446, 354, 18, 20, 4, '#f7c948');
  rect(ctx, 446, 354, 18, 4, '#3a2415');
  ctx.beginPath();
  ctx.arc(512, 440, 15, 0, Math.PI * 2);
  ctx.strokeStyle = '#c8a24a';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 440, 8, 0, Math.PI * 2);
  ctx.stroke();
}

/* ---------- scene 3: Kampung Malam Festival (festival night) ---------- */

const NIGHT_STARS = scatterPoints(777, 70, { x: 6, y: 8, w: 600, h: 190 });
const FIREFLIES = scatterPoints(4242, 16, { x: 20, y: 330, w: 570, h: 120 });

function house(ctx, cx, wallFill, roofFill, windows) {
  rect(ctx, cx - 76, 238, 152, 128, wallFill);
  ctx.beginPath();
  ctx.moveTo(cx - 92, 242);
  ctx.lineTo(cx, 182);
  ctx.lineTo(cx + 92, 242);
  ctx.closePath();
  ctx.fillStyle = roofFill;
  ctx.fill();
  rect(ctx, cx - 92, 238, 184, 7, 'rgba(0,0,0,0.3)');
  rect(ctx, cx - 16, 300, 32, 66, '#3a2415');
  circle(ctx, cx + 9, 334, 3, '#f2c14e');
  for (const win of windows) {
    const x = cx + win.dx;
    const y = win.y;
    rect(ctx, x - 17, y - 19, 34, 38, '#2a1a0e');
    rect(ctx, x - 13, y - 15, 26, 30, win.lit ? '#ffd98a' : '#1a2340');
    if (win.lit && win.curtain) {
      rect(ctx, x - 13, y - 15, 8, 30, win.curtain);
      rect(ctx, x + 5, y - 15, 8, 30, win.curtain);
    }
    line(ctx, x, y - 15, x, y + 15, '#2a1a0e', 2.4);
    line(ctx, x - 13, y, x + 13, y, '#2a1a0e', 2.4);
    if (win.lit) glow(ctx, x, y, 30, 'rgba(255, 200, 100, 0.3)');
  }
}

export function paintVillage(ctx, altered, t) {
  skyGradient(ctx, [[0, '#0a0f2e'], [0.6, '#1a2653'], [1, '#2c3a6e']], 368);
  for (const star of NIGHT_STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + star.phase);
    circle(ctx, star.x, star.y, star.size * 1.3, `rgba(230, 238, 255, ${0.75 * twinkle})`);
  }
  // moon and its companion star (difference: the star vanishes)
  glow(ctx, 548, 58, 58, 'rgba(220, 230, 255, 0.35)');
  circle(ctx, 548, 58, 24, '#f4ecd8');
  circle(ctx, 558, 50, 20, '#141d42');
  if (!altered.has('bintang-bulan')) sparkle(ctx, 502, 68, 10, '#ffeeb8');
  sparkle(ctx, 120, 60, 7, '#dfe8ff');
  sparkle(ctx, 250, 40, 6, '#dfe8ff');
  // distant hills and ground
  ctx.beginPath();
  ctx.moveTo(0, 368);
  ctx.lineTo(90, 322);
  ctx.lineTo(210, 356);
  ctx.lineTo(340, 318);
  ctx.lineTo(470, 354);
  ctx.lineTo(612, 328);
  ctx.lineTo(612, 368);
  ctx.closePath();
  ctx.fillStyle = '#141d42';
  ctx.fill();
  rect(ctx, 0, 368, W, H - 368, '#1c2b1e');
  rect(ctx, 0, 368, W, 6, '#2c4630');
  ellipse(ctx, 306, 448, 200, 16, 'rgba(0,0,0,0.3)');
  // festival bulb string (difference: one bulb changes colour)
  ctx.beginPath();
  ctx.moveTo(30, 80);
  ctx.quadraticCurveTo(306, 120, 582, 80);
  ctx.strokeStyle = '#0d1330';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  const bulbColours = ['#ffd54f', '#ffb74d', '#ffd54f', '#ffecb3', '#ffd54f', '#ffb74d', '#ffd54f', '#ffecb3', '#ffd54f', '#ffb74d', '#ffd54f', '#ffb74d', '#ffd54f'];
  for (let i = 0; i < 13; i += 1) {
    const u = 0.045 + i * 0.0758;
    const x = (1 - u) * (1 - u) * 30 + 2 * u * (1 - u) * 306 + u * u * 582;
    const y = (1 - u) * (1 - u) * 80 + 2 * u * (1 - u) * 120 + u * u * 80;
    let colour = bulbColours[i];
    if (i === 7 && altered.has('bohlam-festival')) colour = '#ff5e8a';
    glow(ctx, x, y + 8, 16, 'rgba(255, 205, 100, 0.4)');
    line(ctx, x, y, x, y + 5, '#0d1330', 2);
    circle(ctx, x, y + 9, 5.2, colour);
  }
  // bunting between the centre and right houses (difference: one flag gone)
  ctx.beginPath();
  ctx.moveTo(372, 138);
  ctx.quadraticCurveTo(472, 168, 578, 134);
  ctx.strokeStyle = '#0d1330';
  ctx.lineWidth = 2;
  ctx.stroke();
  const flagColours = ['#e74c3c', '#f1c40f', '#27ae60', '#2980b9', '#e67e22'];
  const flagSpots = [392, 432, 472, 512, 550];
  flagSpots.forEach((fx, i) => {
    if (i === 1 && altered.has('bendera-umbul')) return;
    const u = (fx - 372) / 206;
    const fy = (1 - u) * (1 - u) * 138 + 2 * u * (1 - u) * 168 + u * u * 134;
    triangle(ctx, fx - 10, fy, fx + 10, fy, fx, fy + 17, flagColours[i]);
  });
  // houses
  house(ctx, 186, '#4a3550', '#5e2a33', [
    { dx: -40, y: 272, lit: true, curtain: '#7fb3d5' },
    { dx: 42, y: 272, lit: true, curtain: '#7fb3d5' },
  ]);
  house(ctx, 330, '#54402c', '#6e3327', [
    { dx: -42, y: 268, lit: true, curtain: '#a9dfbf' },
    { dx: 0, y: 268, lit: !altered.has('jendela-padam'), curtain: '#a9dfbf' },
    { dx: 42, y: 268, lit: true, curtain: '#a9dfbf' },
  ]);
  house(ctx, 502, '#3d4468', '#4a2a4e', [
    { dx: -40, y: 278, lit: true, curtain: '#f5cba7' },
    { dx: 0, y: 278, lit: true, curtain: altered.has('tirai-jendela') ? '#e84393' : '#16a085' },
    { dx: 40, y: 278, lit: true, curtain: '#f5cba7' },
  ]);
  // cat on the left roof (difference: it vanishes)
  if (!altered.has('kucing-atap')) cat(ctx, 186, 206, 22, '#0d1330');
  // festival sign on the centre house
  signBoard(ctx, 330, 220, 168, 30, 'FESTIVAL', '#5e2a33', '#ffe9b8', 19);
  // big tree with hanging lanterns (difference: one extra lantern)
  rect(ctx, 66, 240, 16, 128, '#2a1a0e');
  line(ctx, 74, 262, 40, 214, '#2a1a0e', 8);
  line(ctx, 74, 250, 112, 206, '#2a1a0e', 8);
  circle(ctx, 74, 168, 52, '#173d24');
  circle(ctx, 36, 196, 34, '#1c4a2c');
  circle(ctx, 114, 196, 34, '#1c4a2c');
  circle(ctx, 74, 140, 34, '#205434');
  circle(ctx, 56, 158, 20, '#12301c');
  circle(ctx, 96, 186, 16, '#12301c');
  circle(ctx, 48, 138, 5, '#2c6e42');
  circle(ctx, 88, 126, 4, '#2c6e42');
  circle(ctx, 112, 160, 4.5, '#2c6e42');
  circle(ctx, 30, 182, 4, '#2c6e42');
  lantern(ctx, 52, 214, 10, '#f39c12', t, 0.5);
  lantern(ctx, 100, 222, 10, '#e74c3c', t, 2.1);
  if (altered.has('lampion-pohon')) lantern(ctx, 84, 196, 10, '#f7dc6f', t, 3.4);
  // well (difference: the bucket is gone)
  rect(ctx, 272, 352, 8, 52, '#3a2415');
  rect(ctx, 320, 352, 8, 52, '#3a2415');
  triangle(ctx, 262, 354, 338, 354, 300, 326, '#5e2a33');
  line(ctx, 300, 354, 300, 392, '#c8b28a', 2.2);
  roundRect(ctx, 266, 404, 68, 40, 6, '#5a6274');
  rect(ctx, 266, 404, 68, 8, '#788196');
  rect(ctx, 266, 422, 68, 4, '#454d5e');
  ellipse(ctx, 300, 406, 30, 6, '#141d42');
  if (!altered.has('ember-sumur')) {
    ctx.beginPath();
    ctx.moveTo(288, 392);
    ctx.lineTo(312, 392);
    ctx.lineTo(308, 408);
    ctx.lineTo(292, 408);
    ctx.closePath();
    ctx.fillStyle = '#8a5a2e';
    ctx.fill();
    rect(ctx, 288, 392, 24, 4, '#a9713c');
  }
  // fence and bushes
  for (let x = 10; x < W; x += 34) {
    if (x > 250 && x < 350) continue;
    rect(ctx, x, 436, 7, 30, '#2a1a0e');
    triangle(ctx, x - 1, 436, x + 8, 436, x + 3.5, 428, '#2a1a0e');
  }
  rect(ctx, 0, 448, W, 5, '#2a1a0e');
  circle(ctx, 140, 448, 17, '#173d24');
  circle(ctx, 430, 450, 15, '#173d24');
  circle(ctx, 580, 446, 13, '#1c4a2c');
  // people: an adult by the well, a kid with a sparkler (difference: no sparks)
  person(ctx, 238, 452, 88, '#0d1330', '#ffe9b8');
  person(ctx, 528, 452, 64, '#0d1330', '#ffe9b8');
  line(ctx, 538, 414, 550, 392, '#0d1330', 5);
  line(ctx, 550, 392, 554, 382, '#c8b28a', 2);
  if (!altered.has('kembang-api')) {
    glow(ctx, 556, 378, 22, 'rgba(255, 220, 130, 0.55)');
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + t * 3;
      const len = 9 + Math.sin(t * 9 + i * 2.3) * 3;
      line(ctx, 556, 378, 556 + Math.cos(angle) * len, 378 + Math.sin(angle) * len, '#ffd54f', 1.8);
    }
    circle(ctx, 556, 378, 3, '#fff3c4');
  }
  // fireflies drifting over the grass
  for (const fly of FIREFLIES) {
    const x = fly.x + Math.sin(t * 0.7 + fly.phase) * 9;
    const y = fly.y + Math.cos(t * 0.9 + fly.phase * 1.7) * 6;
    const glowAlpha = 0.35 + 0.3 * Math.sin(t * 2.6 + fly.phase * 3);
    circle(ctx, x, y, 2.2, `rgba(255, 240, 160, ${glowAlpha})`);
  }
}

/* ---------- dispatch ---------- */

const PAINTERS = {
  'pasar-senja': paintMarket,
  'pelabuhan-fajar': paintHarbour,
  'kampung-malam': paintVillage,
};

/** Paint one scene into a panel-local context. `altered` is a Set of trick ids. */
export function paintScene(ctx, sceneId, altered, t) {
  const painter = PAINTERS[sceneId];
  if (!painter) throw new Error(`unknown scene ${sceneId}`);
  painter(ctx, altered, t);
}
