// Drawing only: a view of the run in, pixels out. The stage is a fixed
// 1280x720; the renderer fits it into the window and maps pointer positions
// back. The counter of remaining differences is the loudest thing on the
// HUD — a gold pill, readable even when the frame is shrunk to a thumbnail.

import { BUTTONS, CTA, FLASH, FONT, HUD, PALETTE, PANEL, VIEW, formatClock, insideRect, panelOrigin } from './config.js';
import { SCENES, alterationSet } from './scenes.js';
import { paintScene } from './art.js';
import { foundCount, isFound, remainingCount, totalStars, victoryTitle } from './logic.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_TIMEOUT = 'timeout';

function font(size, weight = 700) {
  return `${weight} ${size}px ${FONT.family}`;
}

function text(ctx, value, x, y, size, fill, align = 'left', weight = 700) {
  ctx.fillStyle = fill;
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function rounded(ctx, x, y, w, h, r, fill, stroke) {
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
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.46;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function trophy(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(-34, -44);
  ctx.lineTo(34, -44);
  ctx.lineTo(28, -6);
  ctx.quadraticCurveTo(0, 8, -28, -6);
  ctx.closePath();
  ctx.fillStyle = '#f2c14e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-38, -30, 12, Math.PI * 0.4, Math.PI * 1.5);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(38, -30, 12, -Math.PI * 0.5, Math.PI * 0.6);
  ctx.stroke();
  ctx.fillStyle = '#d9a832';
  ctx.fillRect(-6, 2, 12, 16);
  ctx.fillRect(-22, 18, 44, 8);
  ctx.fillRect(-28, 26, 56, 7);
  star(ctx, 0, -26, 13, '#fff3c4');
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    offsetX = (canvas.width - VIEW.width * scale) / 2;
    offsetY = (canvas.height - VIEW.height * scale) / 2;
  }

  function toStage(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width;
    const py = ((clientY - rect.top) / rect.height) * canvas.height;
    return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
  }

  function drawPanelFrame(panel) {
    const origin = panelOrigin(panel);
    rounded(ctx, origin.x - 5, origin.y - 5, PANEL.width + 10, PANEL.height + 10, 14, '#0d0820', PALETTE.panelFrame);
    ctx.save();
    ctx.beginPath();
    ctx.rect(origin.x, origin.y, PANEL.width, PANEL.height);
    ctx.clip();
    ctx.translate(origin.x, origin.y);
  }

  function drawPanelLabel(panel) {
    const origin = panelOrigin(panel);
    const label = panel === 0 ? PANEL.labelA : PANEL.labelB;
    ctx.font = font(15, 800);
    const w = ctx.measureText(label).width + 22;
    rounded(ctx, origin.x + 10, origin.y + 10, w, 28, 8, 'rgba(13, 8, 32, 0.82)', PALETTE.panelFrameDim);
    text(ctx, label, origin.x + 21, origin.y + 25, 15, PALETTE.ink, 'left', 800);
  }

  function drawFoundRing(diff, pulse) {
    const r = diff.r * 0.84 + pulse * 4;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.found;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, r - 4.5, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.foundCore;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawMarkers(state, panel, now) {
    const scene = SCENES[state.sceneIndex];
    for (const diff of scene.differences) {
      if (!isFound(state, diff.id)) continue;
      const fresh = state.recentFind && state.recentFind.id === diff.id ? now - state.recentFind.at : 99;
      const pulse = fresh < FLASH.findSeconds ? Math.sin((fresh / FLASH.findSeconds) * Math.PI) : 0;
      drawFoundRing(diff, pulse);
      if (fresh < FLASH.findSeconds) {
        ctx.beginPath();
        ctx.arc(diff.x, diff.y, diff.r * (0.5 + fresh * 1.1), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(61, 220, 132, ${0.7 * (1 - fresh / FLASH.findSeconds)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    if (state.hintId) {
      const diff = scene.differences.find((d) => d.id === state.hintId);
      if (diff) {
        const phase = (now * 1.6) % 1;
        ctx.beginPath();
        ctx.arc(diff.x, diff.y, diff.r * (0.7 + phase * 0.55), 0, Math.PI * 2);
        ctx.strokeStyle = PALETTE.hint;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(diff.x, diff.y, diff.r * 0.6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 213, 79, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
    for (const mark of state.wrongMarks) {
      if (mark.panel !== panel) continue;
      const age = now - mark.at;
      const alpha = Math.max(0, 1 - age / FLASH.wrongSeconds);
      const s = 13;
      ctx.strokeStyle = `rgba(255, 82, 82, ${alpha})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mark.x - s, mark.y - s);
      ctx.lineTo(mark.x + s, mark.y + s);
      ctx.moveTo(mark.x + s, mark.y - s);
      ctx.lineTo(mark.x - s, mark.y + s);
      ctx.stroke();
    }
    if (state.recentFind && state.recentFind.panel === panel) {
      const age = now - state.recentFind.at;
      if (age < 1.1) {
        const diff = scene.differences.find((d) => d.id === state.recentFind.id);
        if (diff) {
          ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
          ctx.font = font(24, 800);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.strokeStyle = 'rgba(10, 30, 18, 0.9)';
          ctx.lineWidth = 5;
          const label = `+${state.recentFind.points}`;
          const ly = diff.y - diff.r - 8 - age * 26;
          ctx.strokeText(label, diff.x, ly);
          ctx.fillStyle = '#a7f3c9';
          ctx.fillText(label, diff.x, ly);
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  function drawCursor(view) {
    const { cursor, pointer } = view;
    if (cursor && cursor.visible) {
      const origin = panelOrigin(cursor.panel);
      const x = origin.x + cursor.x;
      const y = origin.y + cursor.y;
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.counterBg;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 24, y);
      ctx.lineTo(x - 9, y);
      ctx.moveTo(x + 9, y);
      ctx.lineTo(x + 24, y);
      ctx.moveTo(x, y - 24);
      ctx.lineTo(x, y - 9);
      ctx.moveTo(x, y + 9);
      ctx.lineTo(x, y + 24);
      ctx.stroke();
      return;
    }
    if (pointer) {
      for (const panel of [0, 1]) {
        const origin = panelOrigin(panel);
        const local = { x: pointer.x - origin.x, y: pointer.y - origin.y };
        if (local.x >= 0 && local.x <= PANEL.width && local.y >= 0 && local.y <= PANEL.height) {
          ctx.beginPath();
          ctx.arc(pointer.x, pointer.y, 15, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(pointer.x, pointer.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fill();
        }
      }
    }
  }

  function drawHud(view) {
    const { state } = view;
    const scene = SCENES[state.sceneIndex];
    ctx.fillStyle = PALETTE.hudBar;
    ctx.fillRect(0, 0, VIEW.width, HUD.topHeight);
    ctx.fillStyle = PALETTE.hudEdge;
    ctx.fillRect(0, HUD.topHeight - 3, VIEW.width, 3);
    // left: title and scene
    text(ctx, 'DUA PASAR SENJA', 20, 28, 23, PALETTE.counterBg, 'left', 800);
    text(ctx, `Scene ${state.sceneIndex + 1}/3 · ${scene.name}`, 20, 58, 18, PALETTE.ink, 'left', 700);
    text(ctx, scene.subtitle, 20, 82, 14, PALETTE.inkDim, 'left', 600);
    // centre: the remaining counter, as loud as it gets
    const remaining = remainingCount(state);
    const pillW = 430;
    const pillX = (VIEW.width - pillW) / 2;
    rounded(ctx, pillX, 10, pillW, 54, 27, PALETTE.counterBg, '#fff3c4');
    text(ctx, `SISA PERBEDAAN: ${remaining}`, VIEW.width / 2, 38, 31, PALETTE.counterInk, 'center', 800);
    // progress pips under the pill
    const total = scene.differences.length;
    const pipGap = 26;
    const pipStart = VIEW.width / 2 - ((total - 1) * pipGap) / 2;
    scene.differences.forEach((diff, i) => {
      ctx.beginPath();
      ctx.arc(pipStart + i * pipGap, 80, 8, 0, Math.PI * 2);
      ctx.fillStyle = isFound(state, diff.id) ? PALETTE.found : PALETTE.starOff;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
    text(ctx, `Ketemu ${foundCount(state)} dari ${total}`, VIEW.width / 2 + ((total - 1) * pipGap) / 2 + 22, 81, 15, PALETTE.ink, 'left', 700);
    // right: timer, its bar, and the score line
    const low = state.timeLeft <= 30 && !state.finished;
    const pulse = low ? 0.65 + 0.35 * Math.sin(view.now * 8) : 1;
    ctx.globalAlpha = pulse;
    text(ctx, formatClock(state.timeLeft), 1260, 30, 36, low ? PALETTE.timeLow : PALETTE.ink, 'right', 800);
    ctx.globalAlpha = 1;
    const barW = 330;
    const barX = 1260 - barW;
    rounded(ctx, barX, 52, barW, 13, 6.5, '#171126', PALETTE.hudEdge);
    const share = Math.max(0, Math.min(1, state.timeLeft / scene.timeLimit));
    if (share > 0) rounded(ctx, barX + 2, 54, (barW - 4) * share, 9, 4.5, low ? PALETTE.timeLow : PALETTE.timeOk);
    text(ctx, `SKOR ${state.score}   ·   Salah ${state.mistakes}   ·   Petunjuk ${state.hintsLeft}`, 1260, 84, 16, PALETTE.ink, 'right', 700);
  }

  function drawBottomBar(view) {
    const { state, pointer, muted, message } = view;
    ctx.fillStyle = PALETTE.hudBar;
    ctx.fillRect(0, HUD.bottomY, VIEW.width, VIEW.height - HUD.bottomY);
    ctx.fillStyle = PALETTE.hudEdge;
    ctx.fillRect(0, HUD.bottomY, VIEW.width, 3);
    for (const button of BUTTONS) {
      const hover = pointer && insideRect(pointer.x, pointer.y, button);
      rounded(ctx, button.x, button.y, button.w, button.h, 12, hover ? PALETTE.buttonHover : PALETTE.buttonBg, PALETTE.buttonEdge);
      let label = button.label;
      if (button.id === 'hint') label = `PETUNJUK (${state.hintsLeft})`;
      if (button.id === 'mute') label = muted ? 'SUARA: MATI' : 'SUARA: NYALA';
      if (button.id === 'pause' && view.screen === SCREEN_PAUSED) label = 'LANJUT';
      text(ctx, label, button.x + button.w / 2, button.y + 20, 16, PALETTE.ink, 'center', 800);
      text(ctx, `tombol ${button.key}`, button.x + button.w / 2, button.y + 40, 12, PALETTE.inkDim, 'center', 600);
    }
    text(ctx, message || '', 806, 640, 16.5, '#ffe9b8', 'left', 700);
    text(ctx, 'Klik gambar · Panah/WASD + Enter · H · R · P · M', 806, 668, 13, PALETTE.inkDim, 'left', 600);
    // scene progress dots
    for (let i = 0; i < SCENES.length; i += 1) {
      ctx.beginPath();
      ctx.arc(810 + i * 26, 696, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < state.sceneIndex ? PALETTE.found : i === state.sceneIndex ? PALETTE.counterBg : PALETTE.starOff;
      ctx.fill();
    }
    text(ctx, `Scene ${state.sceneIndex + 1} dari 3`, 896, 697, 13.5, PALETTE.inkDim, 'left', 600);
  }

  function drawPlayfield(view) {
    const { state, t, now } = view;
    const scene = SCENES[state.sceneIndex];
    for (const panel of [0, 1]) {
      drawPanelFrame(panel);
      paintScene(ctx, scene.id, panel === 0 ? new Set() : alterationSet(scene), t);
      drawMarkers(state, panel, now);
      ctx.restore();
      drawPanelLabel(panel);
    }
    drawCursor(view);
  }

  function drawCard(x, y, w, h) {
    ctx.fillStyle = PALETTE.overlay;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    rounded(ctx, x, y, w, h, 20, PALETTE.card, PALETTE.cardEdge);
  }

  function drawCta(view, label) {
    const hover = view.pointer && insideRect(view.pointer.x, view.pointer.y, CTA);
    rounded(ctx, CTA.x, CTA.y, CTA.w, CTA.h, 16, hover ? '#ffd54f' : PALETTE.counterBg, '#fff3c4');
    text(ctx, label, CTA.x + CTA.w / 2, CTA.y + CTA.h / 2 + 1, 23, PALETTE.counterInk, 'center', 800);
  }

  function drawTitle(view) {
    drawPlayfield(view);
    drawCard(330, 128, 620, 472);
    text(ctx, 'DUA PASAR SENJA', 640, 182, 44, PALETTE.counterBg, 'center', 800);
    text(ctx, '— Cari Bedanya —', 640, 222, 24, PALETTE.ink, 'center', 700);
    const lines = [
      'Dua gambar yang nyaris sama, berdampingan.',
      'Temukan semua perbedaan sebelum waktu habis!',
      '',
      'Klik salah satu gambar untuk menandai perbedaan.',
      'Klik keliru: −30 poin dan −5 detik.',
      'Petunjuk (H) menyalakan satu perbedaan, 3× per scene.',
      '',
      'Scene 1 · Pasar Senja — 5 perbedaan',
      'Scene 2 · Pelabuhan Fajar — 7 perbedaan',
      'Scene 3 · Kampung Malam Festival — 9 perbedaan',
    ];
    lines.forEach((line, i) => {
      text(ctx, line, 640, 254 + i * 26, 17.5, PALETTE.ink, 'center', 600);
    });
    text(ctx, 'atau tekan Enter', 640, 508, 14, PALETTE.inkDim, 'center', 600);
    drawCta(view, 'MULAI BERBURU');
  }

  function drawPaused(view) {
    drawPlayfield(view);
    drawCard(440, 240, 400, 210);
    text(ctx, 'JEDA', 640, 300, 42, PALETTE.counterBg, 'center', 800);
    text(ctx, 'Waktu berhenti. Tarik napas dulu.', 640, 348, 18, PALETTE.ink, 'center', 600);
    text(ctx, 'Tekan P atau klik LANJUT untuk meneruskan', 640, 386, 15, PALETTE.inkDim, 'center', 600);
  }

  function drawComplete(view) {
    const { state } = view;
    const scene = SCENES[state.sceneIndex];
    drawPlayfield(view);
    drawCard(360, 150, 560, 450);
    text(ctx, 'SCENE SELESAI!', 640, 200, 38, PALETTE.counterBg, 'center', 800);
    text(ctx, scene.name, 640, 240, 22, PALETTE.ink, 'center', 700);
    for (let i = 0; i < 3; i += 1) {
      star(ctx, 580 + i * 60, 292, 26, i < state.stars ? PALETTE.star : PALETTE.starOff);
    }
    const rows = [
      ['Semua perbedaan ketemu', `${scene.differences.length} dari ${scene.differences.length}`],
      ['Sisa waktu', formatClock(state.timeLeft)],
      ['Bonus waktu', `+${state.timeBonus}`],
      ['Klik keliru', `${state.mistakes}`],
      ['Petunjuk dipakai', `${state.hintsUsed}`],
      ['Skor scene ini', `${state.score - state.scoreAtStart}`],
    ];
    rows.forEach(([label, value], i) => {
      text(ctx, label, 420, 344 + i * 30, 17, PALETTE.inkDim, 'left', 600);
      text(ctx, value, 860, 344 + i * 30, 17, PALETTE.ink, 'right', 800);
    });
    drawCta(view, state.sceneIndex + 1 >= SCENES.length ? 'LIHAT HASIL AKHIR' : 'SCENE BERIKUTNYA →');
  }

  function drawTimeout(view) {
    drawPlayfield(view);
    drawCard(380, 200, 520, 400);
    text(ctx, 'WAKTU HABIS!', 640, 270, 40, PALETTE.wrong, 'center', 800);
    text(ctx, `Masih ada ${remainingCount(view.state)} perbedaan yang bersembunyi.`, 640, 320, 18, PALETTE.ink, 'center', 600);
    text(ctx, 'Coba lagi — sekarang kamu sudah hafal gambarnya.', 640, 352, 16, PALETTE.inkDim, 'center', 600);
    drawCta(view, 'ULANGI SCENE');
  }

  function drawVictory(view) {
    const { run } = view;
    drawPlayfield(view);
    drawCard(320, 108, 640, 492);
    trophy(ctx, 640, 196, 1.15);
    text(ctx, 'SEMUA SCENE TUNTAS!', 640, 262, 36, PALETTE.counterBg, 'center', 800);
    text(ctx, victoryTitle(totalStars(run)), 640, 300, 24, PALETTE.ink, 'center', 800);
    const stars = totalStars(run);
    for (let i = 0; i < 9; i += 1) {
      star(ctx, 460 + i * 45, 344, 19, i < stars ? PALETTE.star : PALETTE.starOff);
    }
    text(ctx, `${stars} dari 9 bintang`, 640, 378, 17, PALETTE.inkDim, 'center', 700);
    const rows = [
      ['Skor akhir', `${run.score}`],
      ['Total waktu berburu', formatClock(run.totalTime)],
      ['Klik keliru', `${run.totalMistakes}`],
      ['Petunjuk dipakai', `${run.totalHints}`],
    ];
    rows.forEach(([label, value], i) => {
      text(ctx, label, 420, 416 + i * 29, 17, PALETTE.inkDim, 'left', 600);
      text(ctx, value, 860, 416 + i * 29, 17, PALETTE.ink, 'right', 800);
    });
    drawCta(view, 'MAIN LAGI');
  }

  /** The scene-intro ribbon that greets each new scene for two seconds. */
  function drawSceneBanner(view) {
    if (!view.banner) return;
    const scene = SCENES[view.state.sceneIndex];
    const age = view.now - view.banner.at;
    if (age < 0 || age > 2.2) return;
    const alpha = age < 0.25 ? age / 0.25 : age > 1.7 ? Math.max(0, (2.2 - age) / 0.5) : 1;
    ctx.globalAlpha = alpha;
    rounded(ctx, 340, 300, 600, 104, 18, 'rgba(23, 13, 48, 0.92)', PALETTE.cardEdge);
    text(ctx, `SCENE ${view.state.sceneIndex + 1} · ${scene.name.toUpperCase()}`, 640, 336, 30, PALETTE.counterBg, 'center', 800);
    text(ctx, `Temukan ${scene.differences.length} perbedaan sebelum waktu habis!`, 640, 374, 18, PALETTE.ink, 'center', 700);
    ctx.globalAlpha = 1;
  }

  function draw(view) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    drawHud(view);
    if (view.screen === SCREEN_TITLE) drawTitle(view);
    else if (view.screen === SCREEN_PAUSED) drawPaused(view);
    else if (view.screen === SCREEN_COMPLETE) drawComplete(view);
    else if (view.screen === SCREEN_VICTORY) drawVictory(view);
    else if (view.screen === SCREEN_TIMEOUT) drawTimeout(view);
    else drawPlayfield(view);
    if (view.screen === SCREEN_PLAY) drawSceneBanner(view);
    drawBottomBar(view);
  }

  resize();
  return { draw, resize, toStage };
}
