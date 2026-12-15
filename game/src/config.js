// Dua Pasar Senja — Cari Bedanya. Every shared number lives here: the fixed
// 1280x720 stage, where the two pictures sit, how scoring and penalties work,
// and the palette the HUD is painted with. Rules code reads these; nothing
// else hard-codes a layout number.

export const VIEW = { width: 1280, height: 720 };

/** The two pictures. Each is drawn in its own 612x470 local space. */
export const PANEL = {
  width: 612,
  height: 470,
  y: 118,
  leftX: 16,
  rightX: 652,
  labelA: 'GAMBAR A · ASLI',
  labelB: 'GAMBAR B · UBAHAN',
};

/** Panel-local point -> stage point, for panel 0 (left) or 1 (right). */
export function panelOrigin(panel) {
  return { x: panel === 0 ? PANEL.leftX : PANEL.rightX, y: PANEL.y };
}

export const HUD = {
  topHeight: 104,
  bottomY: 604,
  counterY: 52,
};

export const SCORE = {
  find: 100,
  comboBonus: 15,
  comboWindow: 6,
  wrongPenalty: 30,
  wrongTimePenalty: 5,
  hintCost: 40,
  secondBonus: 5,
};

export const HINTS_PER_SCENE = 3;

/** How long the red cross of a wrong click and the hint ring stay on screen. */
export const FLASH = { wrongSeconds: 0.7, hintSeconds: 1.8, findSeconds: 0.9 };

export const FONT = {
  family: '"Segoe UI", "Trebuchet MS", Verdana, sans-serif',
  title: 700,
};

export const PALETTE = {
  backdrop: '#171126',
  hudBar: '#221640',
  hudEdge: '#4a2f7d',
  panelFrame: '#f2c14e',
  panelFrameDim: '#8a6a2f',
  ink: '#fff7e6',
  inkDim: '#cdbfe8',
  counterBg: '#f2c14e',
  counterInk: '#2a1602',
  found: '#3ddc84',
  foundCore: '#eafff2',
  wrong: '#ff5252',
  hint: '#ffd54f',
  timeOk: '#3ddc84',
  timeLow: '#ff5252',
  buttonBg: '#33205e',
  buttonEdge: '#6b4fae',
  buttonHover: '#452a7d',
  overlay: 'rgba(16, 9, 34, 0.78)',
  card: '#251647',
  cardEdge: '#f2c14e',
  star: '#ffd54f',
  starOff: '#55477a',
};

/** Clickable HUD buttons along the bottom bar, in stage coordinates. */
export const BUTTONS = [
  { id: 'hint', label: 'PETUNJUK', key: 'H', x: 24, y: 626, w: 196, h: 52 },
  { id: 'restart', label: 'ULANG SCENE', key: 'R', x: 236, y: 626, w: 196, h: 52 },
  { id: 'pause', label: 'JEDA', key: 'P', x: 448, y: 626, w: 160, h: 52 },
  { id: 'mute', label: 'SUARA', key: 'M', x: 624, y: 626, w: 160, h: 52 },
];

/** The big call-to-action button reused by the title and end cards. */
export const CTA = { x: 490, y: 528, w: 300, h: 60 };

export function insideRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Seconds -> "3:05" for the timer read-out. */
export function formatClock(totalSeconds) {
  const whole = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
