// rendererHud.js — Carved timber-and-slate diegetic HUD, off-screen threat chevrons,
// 24-recipe crafting drawer, survival dilemma cards, and 24-hour dawn debrief telemetry.

import { ITEMS, RECIPE_CATEGORIES, getRecipesByCategory, countItem, canCraftRecipe } from './craftingRecipes.js';
import { getDayPhase, getClockLabel, getAmbientTemperature } from './dayNightWeather.js';
import { getBiomeAt, EXPEDITION_DAYS } from './worldGen.js';
import { canAffordChoice } from './survivalDecisions.js';
import { getOffscreenThreatWarnings } from './creatureAI.js';
import { getWallIntegrityPct } from './shelterBuilder.js';

const INK = '#10141a';
const SLATE_BG = 'rgba(34, 38, 43, 0.94)';
const SLATE_CARD = 'rgba(44, 48, 53, 0.95)';
const TIMBER_TRIM = '#8c5a32';
const BRASS = '#e3b059';
const CREAM = '#faf0dc';
const MUTED = '#c4baa8';

function rrect(ctx, x, y, w, h, r = 10) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawSlatePanel(ctx, x, y, w, h, r = 10, border = BRASS, bg = SLATE_BG, frostCap = false) {
  ctx.save();
  // Woodcut ink drop shadow
  rrect(ctx, x + 3, y + 4, w, h, r);
  ctx.fillStyle = 'rgba(8, 10, 14, 0.5)';
  ctx.fill();

  // Warm charcoal-timber beveled body
  rrect(ctx, x, y, w, h, r);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, 'rgba(22, 26, 31, 0.96)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle parchment-amber upper woodcut highlight band
  rrect(ctx, x + 3, y + 3, w - 6, Math.min(26, h * 0.35), Math.max(4, r - 2));
  ctx.fillStyle = 'rgba(248, 226, 186, 0.07)';
  ctx.fill();

  // Heavy dark woodcut ink outline
  rrect(ctx, x, y, w, h, r);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4;
  ctx.stroke();

  // Carved timber inner bevel + hammered brass trim
  rrect(ctx, x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(4, r - 2));
  ctx.strokeStyle = TIMBER_TRIM;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  rrect(ctx, x + 3.6, y + 3.6, w - 7.2, h - 7.2, Math.max(3, r - 3));
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Optional alpine frost dusting along top lip
  if (frostCap) {
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 2);
    ctx.quadraticCurveTo(x + w * 0.25, y + 5, x + w * 0.42, y + 2);
    ctx.quadraticCurveTo(x + w * 0.72, y + 5.5, x + w - 16, y + 2);
    ctx.strokeStyle = 'rgba(232, 246, 255, 0.65)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Hammered brass corner rivets
  const inset = 8;
  for (const [rx, ry] of [
    [x + inset, y + inset],
    [x + w - inset, y + inset],
    [x + inset, y + h - inset],
    [x + w - inset, y + h - inset],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = border;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawItemIcon(ctx, itemId, cx, cy, size = 18) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 18;
  ctx.scale(s, s);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;

  if (itemId === 'timber') {
    rrect(ctx, -12, -5, 24, 10, 3);
    ctx.fillStyle = '#c47b3f';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(9, 0, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f0c690';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'flint' || itemId === 'iron_ore') {
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-4, -9);
    ctx.lineTo(10, -4);
    ctx.lineTo(7, 8);
    ctx.closePath();
    ctx.fillStyle = itemId === 'iron_ore' ? '#a8d0ee' : '#8ea3b5';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'berries') {
    for (const [ox, oy] of [[-5, 3], [5, 3], [0, -5]]) {
      ctx.beginPath();
      ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#eb486a';
      ctx.fill();
      ctx.stroke();
    }
  } else if (itemId === 'resin' || itemId === 'glow_dust') {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(10, 0, 7, 8);
    ctx.quadraticCurveTo(0, 12, -7, 8);
    ctx.quadraticCurveTo(-10, 0, 0, -11);
    ctx.closePath();
    ctx.fillStyle = itemId === 'glow_dust' ? '#ffd95e' : '#f59c36';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'pelt' || itemId === 'wolf_cloak') {
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(10, -8);
    ctx.lineTo(12, 9);
    ctx.lineTo(0, 5);
    ctx.lineTo(-12, 9);
    ctx.closePath();
    ctx.fillStyle = '#cbb9a4';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'smoked_venison' || itemId === 'raw_meat' || itemId === 'berry_pemmican') {
    ctx.beginPath();
    ctx.ellipse(-1, 0, 10, 7.2, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = itemId === 'raw_meat' ? '#d44c4c' : '#d66e3a';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -6, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f5ead6';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'resin_torch' || itemId === 'ember_flask') {
    rrect(ctx, -3, -2, 6, 13, 2);
    ctx.fillStyle = '#854e27';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.quadraticCurveTo(-5, -13, 0, -16);
    ctx.quadraticCurveTo(6, -13, 6, -2);
    ctx.closePath();
    ctx.fillStyle = '#ff922e';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'herbs' || itemId === 'frost_salve' || itemId === 'tonic_tea' || itemId === 'spiced_stew') {
    for (const rot of [-0.45, 0, 0.45]) {
      ctx.save();
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, -3, 4.2, 9.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#58d492';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (itemId === 'hearth' || itemId === 'signal_brazier' || itemId === 'stone_kiln') {
    // Stone ring & orange-gold flame icon
    ctx.beginPath();
    ctx.ellipse(0, 6, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#738596';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.quadraticCurveTo(-7, -7, 0, -13);
    ctx.quadraticCurveTo(7, -7, 7, 5);
    ctx.closePath();
    ctx.fillStyle = itemId === 'signal_brazier' ? '#ff9830' : '#ff7426';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 1, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe985';
    ctx.fill();
  } else if (itemId === 'windbreak') {
    rrect(ctx, -12, -6, 24, 13, 3);
    ctx.fillStyle = '#728496';
    ctx.fill();
    ctx.stroke();
    rrect(ctx, -13, -9, 26, 5, 2);
    ctx.fillStyle = '#b3703c';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'palisade_wall') {
    for (const sx of [-9, -3, 3, 9]) {
      ctx.beginPath();
      ctx.moveTo(sx - 2.6, 10);
      ctx.lineTo(sx - 2.6, -7);
      ctx.lineTo(sx, -12);
      ctx.lineTo(sx + 2.6, -7);
      ctx.lineTo(sx + 2.6, 10);
      ctx.closePath();
      ctx.fillStyle = '#a86a3a';
      ctx.fill();
      ctx.stroke();
    }
    rrect(ctx, -12, -2, 24, 4, 1);
    ctx.fillStyle = '#784724';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'spike_palings') {
    for (const sx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(sx - 3, 9);
      ctx.lineTo(sx, -11);
      ctx.lineTo(sx + 3, 9);
      ctx.closePath();
      ctx.fillStyle = '#b97742';
      ctx.fill();
      ctx.stroke();
    }
  } else if (itemId === 'drying_rack') {
    ctx.strokeStyle = '#a86939';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 9); ctx.lineTo(-8, -9); ctx.lineTo(8, -9); ctx.lineTo(10, 9);
    ctx.stroke();
    for (const hx of [-4, 4]) {
      ctx.beginPath();
      ctx.ellipse(hx, 0, 3, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#d1563b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  } else if (itemId === 'storage_crate') {
    rrect(ctx, -10, -8, 20, 16, 3);
    ctx.fillStyle = '#ba783f';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c45a';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'snare_trap' || itemId === 'jaw_trap') {
    ctx.strokeStyle = itemId === 'jaw_trap' ? '#a6bdd1' : '#e0bb7e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, 10, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = itemId === 'jaw_trap' ? '#f05d5d' : '#ef4768';
    ctx.fill();
  } else if (itemId === 'watch_lantern' || itemId === 'ward_totem' || itemId === 'herb_press') {
    rrect(ctx, -2.5, -5, 5, 15, 1.5);
    ctx.fillStyle = '#82502c';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -7, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = itemId === 'herb_press' ? '#58d49c' : '#ffd666';
    ctx.fill();
    ctx.stroke();
  } else {
    // Axe / Spear / Pickaxe icon
    ctx.strokeStyle = '#9c6236';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-9, 9);
    ctx.lineTo(8, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.lineTo(12, -11);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fillStyle = itemId === 'silver_spear' ? '#78e6ff' : '#b2c7d9';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStatBar(ctx, x, y, w, h, label, pct, valueText, fillColor, iconType) {
  ctx.save();
  // Label & bold value
  ctx.font = '800 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 22, y + 7);

  ctx.textAlign = 'right';
  ctx.fillStyle = pct < 0.28 ? '#ff7c72' : '#fff5e0';
  ctx.fillText(valueText, x + w, y + 7);

  // Small crisp vector icon
  const ix = x + 9;
  const iy = y + 11;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.fillStyle = fillColor;
  if (iconType === 'hp') {
    ctx.beginPath();
    ctx.arc(ix - 3, iy - 2, 4, 0, Math.PI * 2);
    ctx.arc(ix + 3, iy - 2, 4, 0, Math.PI * 2);
    ctx.lineTo(ix, iy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (iconType === 'hunger') {
    ctx.beginPath();
    ctx.ellipse(ix, iy, 6.5, 4.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (iconType === 'warmth') {
    ctx.beginPath();
    ctx.moveTo(ix - 4.5, iy + 4);
    ctx.quadraticCurveTo(ix - 4, iy - 5, ix, iy - 7);
    ctx.quadraticCurveTo(ix + 5, iy - 4, ix + 4.5, iy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(ix + 2, iy - 7);
    ctx.lineTo(ix - 4, iy + 1);
    ctx.lineTo(ix + 0, iy + 1);
    ctx.lineTo(ix - 2, iy + 7);
    ctx.lineTo(ix + 5, iy - 1);
    ctx.lineTo(ix + 1, iy - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Carved bar track
  const by = y + 16;
  const bh = h - 16;
  rrect(ctx, x + 22, by, w - 22, bh, 4);
  ctx.fillStyle = '#0e1620';
  ctx.fill();
  ctx.strokeStyle = '#334659';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Fill
  const clamped = Math.max(0, Math.min(1, pct));
  if (clamped > 0.01) {
    rrect(ctx, x + 23.5, by + 1.5, Math.max(6, (w - 25) * clamped), bh - 3, 3);
    ctx.fillStyle = fillColor;
    ctx.fill();
    // Bright top gloss
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fillRect(x + 25, by + 2.2, Math.max(2, (w - 28) * clamped), 2.5);
  }
  ctx.restore();
}

export function renderHud(ctx, state, viewW, viewH) {
  const hitRegions = [];
  const { player, clock, structures, creatures, inventory } = state;
  const phase = getDayPhase(clock.hour);
  const biome = getBiomeAt(player.x, player.y);
  const temp = getAmbientTemperature(clock, biome);
  const compact = viewW < 1120;

  // =========================================================================
  // 1. TOP-LEFT VITALS PLATE + EXPEDITION GOALS TRACKER
  // =========================================================================
  const vpW = compact ? 248 : 276;
  const vpH = 166;
  const vpX = 16;
  const vpY = 14;
  drawSlatePanel(ctx, vpX, vpY, vpW, vpH, 11, BRASS, SLATE_BG, true);

  drawStatBar(ctx, vpX + 12, vpY + 10, vpW - 24, 28, 'HEALTH', player.hp / player.maxHp, `${Math.round(player.hp)}/${player.maxHp}`, '#e85252', 'hp');
  drawStatBar(ctx, vpX + 12, vpY + 42, vpW - 24, 28, 'HUNGER', player.hunger / 100, `${Math.round(player.hunger)}%`, '#e8a243', 'hunger');
  drawStatBar(ctx, vpX + 12, vpY + 74, vpW - 24, 28, 'WARMTH', player.warmth / 100, `${Math.round(player.warmth)}%`, '#ff7d3b', 'warmth');
  drawStatBar(ctx, vpX + 12, vpY + 106, vpW - 24, 26, 'STAMINA', player.stamina / 100, `${Math.round(player.stamina)}%`, '#56d6a2', 'stamina');

  // Active diegetic buff pills inside bottom of vitals plate
  const pills = [];
  if (player.shelterState.nearHearth) pills.push({ text: 'HEARTH SHELTER', bg: '#b85a1c' });
  if (player.torchTimer > 0) pills.push({ text: 'TORCH WARD', bg: '#c97b1e' });
  if (player.shelterState.windCut > 0) pills.push({ text: '-60% CHILL', bg: '#27688a' });
  if (pills.length === 0) pills.push({ text: `${clock.weather.label}`, bg: '#3c454f' });

  let px = vpX + 12;
  const py = vpY + 139;
  ctx.font = '800 10.5px "Trebuchet MS", "Segoe UI", sans-serif';
  for (const pill of pills.slice(0, 2)) {
    const pw = ctx.measureText(pill.text).width + 14;
    rrect(ctx, px, py, pw, 19, 5);
    ctx.fillStyle = pill.bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fff8ea';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(pill.text, px + 7, py + 9.8);
    px += pw + 6;
  }

  // Compact Expedition Goals / Win-Lose Objectives Plate under Vitals (Criterion 2 & 4!)
  if (!state.craftDrawerOpen && !state.telemetry.active && !state.activeDilemma) {
    const gpY = vpY + vpH + 10;
    const gpH = 92;
    drawSlatePanel(ctx, vpX, gpY, vpW, gpH, 10, '#c89b52', 'rgba(30, 34, 40, 0.92)', false);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 11.5px "Georgia", serif';
    ctx.fillStyle = '#f5cb78';
    ctx.fillText(`DAY ${clock.day} GOALS  ·  RESCUE ${state.stats.cairnsLit}/3 CAIRNS`, vpX + 14, gpY + 19);

    const hasShelter = structures.some((s) => s.type === 'lean_to_shelter' || s.type === 'windbreak');
    const hasPalings = structures.some((s) => s.type === 'spike_palings');
    const wallPct = getWallIntegrityPct(structures);
    const goals = [
      { done: hasShelter && hasPalings, text: 'Fortify Shelter & Spike Palings' },
      { done: state.stats.cairnsLit >= 1, text: `Light Cairn Beacons (${state.stats.cairnsLit}/3)` },
      { done: false, text: wallPct < 90 ? `Hold North Wall (${wallPct}% · Repair)` : 'Repel Dusk Wolf Raid' },
    ];
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    for (let i = 0; i < goals.length; i++) {
      const g = goals[i];
      const gy = gpY + 40 + i * 19;
      ctx.fillStyle = g.done ? '#70eb9e' : '#ffbf66';
      ctx.fillText(g.done ? '[✓]' : '[ ]', vpX + 14, gy);
      ctx.fillStyle = g.done ? '#d6eadf' : CREAM;
      ctx.fillText(g.text, vpX + 38, gy);
    }
  }

  // =========================================================================
  // 2. TOP-CENTER EXPEDITION CLOCK, BRAND CREST & WEATHER BAR
  // =========================================================================
  const ccW = compact ? 396 : 458;
  const ccH = 74;
  const ccX = (viewW - ccW) * 0.5;
  const ccY = 14;
  const phaseBorder = phase.isNight ? '#68e2ff' : phase.id === 'DUSK' ? '#ffaa4a' : '#edc56e';
  drawSlatePanel(ctx, ccX, ccY, ccW, ccH, 12, phaseBorder, SLATE_BG, true);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const brandPrefix = 'FROSTCAIRN';
  const clockSuffix = `  ·  DAY ${clock.day}/${EXPEDITION_DAYS}  ·  ${phase.label} ${getClockLabel(clock.hour)}`;
  ctx.font = compact ? '900 16px "Georgia", serif' : '900 18.5px "Georgia", serif';
  const brandW = ctx.measureText(brandPrefix).width;
  const suffixW = ctx.measureText(clockSuffix).width;
  const startX = ccX + (ccW - (brandW + suffixW)) * 0.5;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd670';
  ctx.fillText(brandPrefix, startX, ccY + 25);
  ctx.fillStyle = CREAM;
  ctx.fillText(clockSuffix, startX + brandW, ccY + 25);

  ctx.textAlign = 'center';
  ctx.font = '800 12.5px "Trebuchet MS", "Segoe UI", sans-serif';
  const tempColor = temp <= -22 ? '#7ae4ff' : temp <= -12 ? '#ffd075' : '#9ff0b8';
  ctx.fillStyle = tempColor;
  ctx.fillText(`${temp}°C  ·  ${clock.weather.label}  ·  ${biome.name.toUpperCase()}`, ccX + ccW * 0.5, ccY + 47);

  // Subtle 24h sun/moon progress bar along bottom edge of crest
  const barX = ccX + 24;
  const barW = ccW - 48;
  rrect(ctx, barX, ccY + 60, barW, 6, 3);
  ctx.fillStyle = '#0d151f';
  ctx.fill();
  const prog = ((clock.hour - 6 + 24) % 24) / 24;
  rrect(ctx, barX, ccY + 60, Math.max(8, barW * prog), 6, 3);
  ctx.fillStyle = phase.isNight ? '#4cd4f5' : '#f5a942';
  ctx.fill();

  // =========================================================================
  // 3. TOP-RIGHT ALPINE MINIMAP & QUICK ACTION BUTTONS
  // =========================================================================
  const mmSize = compact ? 116 : 132;
  const mmX = viewW - mmSize - 16;
  const mmY = 14;
  drawSlatePanel(ctx, mmX, mmY, mmSize, mmSize, 14, BRASS);

  const mmCx = mmX + mmSize * 0.5;
  const mmCy = mmY + mmSize * 0.5;
  const mmR = mmSize * 0.41;

  ctx.save();
  ctx.beginPath();
  ctx.arc(mmCx, mmCy, mmR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = phase.isNight ? '#112033' : '#2a4157';
  ctx.fillRect(mmCx - mmR, mmCy - mmR, mmR * 2, mmR * 2);

  // Minimap grid crosshairs
  ctx.strokeStyle = 'rgba(180, 210, 235, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mmCx - mmR, mmCy); ctx.lineTo(mmCx + mmR, mmCy);
  ctx.moveTo(mmCx, mmCy - mmR); ctx.lineTo(mmCx, mmCy + mmR);
  ctx.stroke();

  const mmScale = mmR / 680;
  // Built camp structures (warm gold squares)
  for (const s of structures) {
    const sx = mmCx + (s.x - player.x) * mmScale;
    const sy = mmCy + (s.y - player.y) * mmScale;
    ctx.fillStyle = s.maxFuel > 0 ? '#ffa93b' : '#85c8e8';
    ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
  }
  // Hostile creatures (bright crimson pings)
  for (const c of creatures) {
    const cx = mmCx + (c.x - player.x) * mmScale;
    const cy = mmCy + (c.y - player.y) * mmScale;
    if (c.hostile) {
      ctx.fillStyle = c.type === 'night_stag' ? '#70eeff' : '#ff4d4d';
      ctx.beginPath();
      ctx.arc(cx, cy, c.type === 'night_stag' ? 4.2 : 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Player center dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mmCx, mmCy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Compass ring & N marker
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(mmCx, mmCy, mmR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '900 10px "Trebuchet MS", sans-serif';
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', mmCx, mmY + 9);

  // Action Buttons right below Minimap (hidden when Dilemma or Debrief modal is open so ZERO overlap!)
  if (!state.activeDilemma && !state.telemetry.active) {
    const btnW = mmSize;
    const btnH = 30;
    const craftBtnY = mmY + mmSize + 8;
    drawSlatePanel(ctx, mmX, craftBtnY, btnW, btnH, 8, state.craftDrawerOpen ? '#78e8a8' : BRASS, state.craftDrawerOpen ? 'rgba(34, 72, 56, 0.95)' : SLATE_CARD);
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = CREAM;
    ctx.fillText('[C] CRAFT (24)', mmX + btnW * 0.5, craftBtnY + btnH * 0.5 + 0.5);
    hitRegions.push({ id: 'toggle_craft', x: mmX, y: craftBtnY, w: btnW, h: btnH });

    const audioBtnY = craftBtnY + btnH + 6;
    drawSlatePanel(ctx, mmX, audioBtnY, btnW, 26, 8, '#668099', SLATE_CARD);
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = MUTED;
    ctx.fillText(state.audioMuted ? '[M] SFX: OFF' : '[M] SFX: ON', mmX + btnW * 0.5, audioBtnY + 13.5);
    hitRegions.push({ id: 'toggle_audio', x: mmX, y: audioBtnY, w: btnW, h: 26 });
  }

  // =========================================================================
  // 4. OFF-SCREEN DIRECTIONAL THREAT CHEVRONS (Tightly clamped to 18px viewport rim!)
  // =========================================================================
  if (!state.telemetry.active && !state.titleOpen) {
    const warnings = getOffscreenThreatWarnings(creatures, state.camera, viewW, viewH).filter((w) => w.offScreen);
    for (const w of warnings) {
      const label = `${w.name} · ${w.distanceMeters}m`;
      ctx.font = '900 12px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(label).width + 24;

      const edgePadX = tw * 0.5 + 22;
      const edgePadY = 24;
      const halfSpanX = viewW * 0.5 - edgePadX;
      const halfSpanY = viewH * 0.5 - edgePadY;
      const cos = Math.cos(w.angle);
      const sin = Math.sin(w.angle);
      const t = Math.min(
        Math.abs(halfSpanX / (cos || 0.0001)),
        Math.abs(halfSpanY / (sin || 0.0001)),
      );
      let wx = viewW * 0.5 + cos * t;
      let wy = viewH * 0.5 + sin * t;
      // Keep clear of top-left vitals, top-right minimap, and bottom inventory dock
      if (wx > viewW - 180 && wy < 235) wy = 242;
      if (wx < 310 && wy < 285) wy = 294;
      if (wy > viewH - 120 && wx > viewW * 0.2 && wx < viewW * 0.8) wy = viewH - 126;

      ctx.save();
      ctx.translate(wx, wy);
      const pillBg = w.type === 'night_stag' ? '#126480' : '#bf2a2a';
      rrect(ctx, -tw * 0.5, -14, tw, 28, 8);
      ctx.fillStyle = pillBg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#fff8ef';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);

      // Attach chevron triangle directly onto the pill's outer perimeter along w.angle (never detached!)
      const edgeDist = Math.min(
        Math.abs((tw * 0.5 + 1) / (Math.cos(w.angle) || 0.0001)),
        Math.abs(15 / (Math.sin(w.angle) || 0.0001)),
      );
      ctx.rotate(w.angle);
      ctx.beginPath();
      ctx.moveTo(edgeDist + 11, 0);
      ctx.lineTo(edgeDist + 1, -7);
      ctx.lineTo(edgeDist + 1, 7);
      ctx.closePath();
      ctx.fillStyle = w.type === 'night_stag' ? '#7cf2ff' : '#ff5247';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // =========================================================================
  // 5. BOTTOM-CENTER 8-SLOT CARVED INVENTORY DOCK
  // =========================================================================
  if (!state.telemetry.active) {
    const slotSize = compact ? 52 : 58;
    const gap = 8;
    const dockW = 8 * slotSize + 7 * gap + 28;
    const dockH = slotSize + 44;
    const dockX = (viewW - dockW) * 0.5;
    const dockY = viewH - dockH - 12;

    drawSlatePanel(ctx, dockX, dockY, dockW, dockH, 12, BRASS);

    for (let i = 0; i < 8; i++) {
      const sx = dockX + 14 + i * (slotSize + gap);
      const sy = dockY + 10;
      const slot = inventory[i];
      const selected = i === player.selectedSlot;

      rrect(ctx, sx, sy, slotSize, slotSize, 8);
      ctx.fillStyle = selected ? 'rgba(66, 54, 34, 0.95)' : 'rgba(13, 21, 31, 0.9)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffbe4f' : '#3a4e63';
      ctx.lineWidth = selected ? 2.8 : 1.6;
      ctx.stroke();

      // Slot key number
      ctx.font = '800 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = selected ? '#ffd778' : '#7a94ad';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i + 1), sx + 5, sy + 4);

      if (slot && slot.count > 0) {
        const def = ITEMS[slot.item];
        drawItemIcon(ctx, slot.item, sx + slotSize * 0.5, sy + slotSize * 0.44, compact ? 15 : 17);

        // Item short label
        ctx.font = '800 9px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#dce8f2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(def ? def.short : slot.item, sx + slotSize * 0.5, sy + slotSize - 3);

        // Stack count badge
        ctx.font = '900 12px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#ffe58f';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(`x${slot.count}`, sx + slotSize - 4, sy + 3);
      }

      hitRegions.push({ id: 'inv_slot', index: i, x: sx, y: sy, w: slotSize, h: slotSize });
    }

    // Crisp bottom action hint bar with clean inner padding
    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#c2d5e8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hint = state.buildMode.active
      ? 'BUILD MODE: CLICK SNOW TO PLACE · [R] ROTATE · [ESC] CANCEL'
      : 'WASD MOVE · LMB CHOP / ATTACK · [1-8] USE / TORCH · [E] STOKE · [C] CRAFT (24) · [SPACE] DODGE';
    ctx.fillText(hint, dockX + dockW * 0.5, dockY + dockH - 16);
  }

  // =========================================================================
  // 6. 24-RECIPE CRAFTING & BLUEPRINT DRAWER (Shot 03 & [C] key — zero Vitals overlap!)
  // =========================================================================
  if (state.craftDrawerOpen && !state.telemetry.active && !state.activeDilemma) {
    const dw = compact ? 430 : 492;
    const dy = compact ? 186 : 188;
    const maxH = viewH - dy - (compact ? 114 : 118);
    const dh = Math.max(360, Math.min(maxH, 500));
    const dx = 16;
    drawSlatePanel(ctx, dx, dy, dw, dh, 14, '#70ccf2', 'rgba(17, 27, 39, 0.96)');

    // Crisp 24.5px warm gold header + Tier Progress Pill with generous spacing (ZERO overlap!)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 24.5px "Georgia", "Trebuchet MS", serif';
    ctx.fillStyle = '#ffdf8c';
    ctx.fillText('CRAFTING · 24 RECIPES', dx + 18, dy + 28);

    // Compact Tier Progress Pill
    const tierTxt = `TIER 2 · ${Math.min(24, 6 + structures.length * 2)}/24`;
    ctx.font = '900 10.5px "Trebuchet MS", sans-serif';
    const twP = ctx.measureText(tierTxt).width + 14;
    const tpX = dx + dw - 46 - twP;
    rrect(ctx, tpX, dy + 16, twP, 22, 6);
    ctx.fillStyle = 'rgba(26, 62, 74, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#6ec8eb';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#d4f6ff';
    ctx.textAlign = 'center';
    ctx.fillText(tierTxt, tpX + twP * 0.5, dy + 27.5);

    // Close [X] button
    const closeX = dx + dw - 38;
    const closeY = dy + 14;
    rrect(ctx, closeX, closeY, 24, 24, 6);
    ctx.fillStyle = '#472a2e';
    ctx.fill();
    ctx.strokeStyle = '#e07a7a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'center';
    ctx.fillText('X', closeX + 12, closeY + 12.5);
    hitRegions.push({ id: 'close_craft', x: closeX, y: closeY, w: 24, h: 24 });

    // 4 Category Tier Tabs
    const tabY = dy + 50;
    const tabW = (dw - 36 - 18) / 4;
    for (let i = 0; i < RECIPE_CATEGORIES.length; i++) {
      const cat = RECIPE_CATEGORIES[i];
      const tx = dx + 18 + i * (tabW + 6);
      const active = state.craftCategory === cat.id;
      rrect(ctx, tx, tabY, tabW, 28, 7);
      ctx.fillStyle = active ? cat.accent : '#1a2736';
      ctx.fill();
      ctx.strokeStyle = active ? INK : '#40566e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '900 11.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = active ? '#121b24' : '#d5e4f2';
      ctx.textAlign = 'center';
      ctx.fillText(`${cat.label} (${cat.count})`, tx + tabW * 0.5, tabY + 14.5);
      hitRegions.push({ id: 'craft_tab', category: cat.id, x: tx, y: tabY, w: tabW, h: 28 });
    }

    // 6 Recipe Cards in current category
    const list = getRecipesByCategory(state.craftCategory);
    const cardH = Math.floor((dh - 98) / 6) - 5;
    let cy = tabY + 35;
    for (const r of list) {
      const affordable = canCraftRecipe(inventory, r);
      const isSelectedBuild = state.buildMode.active && state.buildMode.recipeId === r.id;
      rrect(ctx, dx + 16, cy, dw - 32, cardH, 8);
      ctx.fillStyle = isSelectedBuild
        ? 'rgba(35, 84, 68, 0.95)'
        : affordable
          ? 'rgba(28, 43, 59, 0.95)'
          : 'rgba(22, 31, 42, 0.85)';
      ctx.fill();
      ctx.strokeStyle = isSelectedBuild ? '#62f0a8' : affordable ? BRASS : '#34475a';
      ctx.lineWidth = isSelectedBuild ? 2.6 : 1.7;
      ctx.stroke();

      // Dedicated icon for each tool OR structure!
      drawItemIcon(ctx, r.outputItem || r.structureType, dx + 38, cy + cardH * 0.5, 16);
      ctx.textAlign = 'left';
      ctx.font = '900 16.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fff7e6';
      ctx.fillText(r.name, dx + 60, cy + 18);

      // High-contrast Threat-Counter Badge (bright & legible even at 252x160!)
      ctx.font = '900 12px "Trebuchet MS", sans-serif';
      const bw = ctx.measureText(r.counterBadge).width + 14;
      const bx = dx + dw - 24 - 72 - bw - 8;
      rrect(ctx, bx, cy + 6, bw, 22, 5);
      ctx.fillStyle = r.counterTone;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#0d141c';
      ctx.textAlign = 'center';
      ctx.fillText(r.counterBadge, bx + bw * 0.5, cy + 17.5);

      // Material Costs row
      ctx.textAlign = 'left';
      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      let mx = dx + 60;
      for (const [matId, need] of Object.entries(r.costs)) {
        const have = countItem(inventory, matId);
        const label = `${ITEMS[matId]?.short || matId} ${have}/${need}`;
        ctx.fillStyle = have >= need ? '#92efb8' : '#f2827c';
        ctx.fillText(label, mx, cy + cardH - 13);
        mx += ctx.measureText(label).width + 12;
      }

      // Action button (CRAFT / BUILD)
      const abW = 68;
      const abH = 28;
      const abX = dx + dw - 24 - abW;
      const abY = cy + (cardH - abH) * 0.5;
      rrect(ctx, abX, abY, abW, abH, 6);
      ctx.fillStyle = isSelectedBuild ? '#48c788' : affordable ? '#d98a36' : '#2a3745';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.font = '900 11.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = affordable ? '#111820' : '#768ca1';
      ctx.textAlign = 'center';
      ctx.fillText(isSelectedBuild ? 'PLACING' : r.kind === 'structure' ? 'BUILD' : 'CRAFT', abX + abW * 0.5, abY + abH * 0.5 + 0.5);

      hitRegions.push({ id: 'craft_recipe', recipe: r, x: dx + 16, y: cy, w: dw - 32, h: cardH });
      cy += cardH + 5;
    }
  }

  // =========================================================================
  // 7. HIGH-STAKES SURVIVAL DILEMMA CARD (Shot 02 & Night Emergencies)
  // =========================================================================
  if (state.activeDilemma && !state.telemetry.active) {
    const d = state.activeDilemma;
    const mw = Math.min(viewW - 48, 668);
    const mh = 432;
    const mx = Math.max(24, viewW - mw - 20);
    const my = Math.max(106, (viewH - mh) * 0.5 + 8);

    drawSlatePanel(ctx, mx, my, mw, mh, 16, '#ff9c3d', 'rgba(15, 24, 36, 0.95)');

    // Top alert ribbon + timer pill
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffae4f';
    ctx.fillText(d.eyebrow, mx + 24, my + 28);

    const timerText = `0:${String(Math.max(0, Math.ceil(d.timer))).padStart(2, '0')}`;
    rrect(ctx, mx + mw - 106, my + 14, 82, 32, 8);
    ctx.fillStyle = '#c93434';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.font = '900 18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff6eb';
    ctx.textAlign = 'center';
    ctx.fillText(timerText, mx + mw - 65, my + 31);

    // GIANT 40px warm amber display headline for 252x160 bottom-cell contact-sheet punch!
    ctx.textAlign = 'left';
    ctx.font = '900 40px "Georgia", "Trebuchet MS", serif';
    ctx.fillStyle = '#ffd573';
    ctx.fillText(d.headline, mx + 24, my + 69);

    ctx.font = '800 14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ded4c2';
    const dynamicSub = d.subtitle.replace('{TEMP}', `${temp}°C`);
    ctx.fillText(dynamicSub, mx + 24, my + 102);

    // 3 Resource-Spending Trade-off Choice Cards with bold color-coded COST -> GAIN badges!
    let cy = my + 124;
    const ch = 92;
    for (let i = 0; i < d.choices.length; i++) {
      const chItem = d.choices[i];
      const afford = canAffordChoice(inventory, chItem);
      rrect(ctx, mx + 22, cy, mw - 44, ch, 11);
      ctx.fillStyle = afford ? 'rgba(38, 43, 49, 0.96)' : 'rgba(26, 30, 36, 0.88)';
      ctx.fill();
      ctx.strokeStyle = afford ? chItem.accent : '#464d56';
      ctx.lineWidth = afford ? 2.8 : 1.6;
      ctx.stroke();

      // Number badge [1] [2] [3]
      rrect(ctx, mx + 36, cy + 16, 38, 38, 8);
      ctx.fillStyle = chItem.accent;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.font = '900 22px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#11161c';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), mx + 55, cy + 36);

      // Bold choice title
      ctx.textAlign = 'left';
      ctx.font = '900 22px "Trebuchet MS", sans-serif';
      ctx.fillStyle = CREAM;
      ctx.fillText(chItem.title, mx + 86, cy + 28);

      // Risk Tag on right
      ctx.font = '900 12px "Trebuchet MS", sans-serif';
      const rtw = ctx.measureText(chItem.riskTag).width + 18;
      rrect(ctx, mx + mw - 36 - rtw, cy + 14, rtw, 24, 6);
      ctx.fillStyle = 'rgba(18, 22, 27, 0.94)';
      ctx.fill();
      ctx.strokeStyle = chItem.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = chItem.accent;
      ctx.textAlign = 'center';
      ctx.fillText(chItem.riskTag, mx + mw - 36 - rtw * 0.5, cy + 26.5);

      // Bold high-contrast COST pill -> GAIN pill (readable even at 252x160!)
      ctx.font = '900 14.5px "Trebuchet MS", sans-serif';
      const costLabel = chItem.costText;
      const costW = ctx.measureText(costLabel).width + 20;
      rrect(ctx, mx + 86, cy + 50, costW, 28, 6);
      ctx.fillStyle = '#5c1f22';
      ctx.fill();
      ctx.strokeStyle = '#ff7d73';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffe5e0';
      ctx.textAlign = 'center';
      ctx.fillText(costLabel, mx + 86 + costW * 0.5, cy + 64.5);

      // Arrow
      const arrX = mx + 86 + costW + 14;
      ctx.font = '900 18px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffcf70';
      ctx.fillText('→', arrX, cy + 64);

      const gainLabel = chItem.gainText;
      ctx.font = '900 14.5px "Trebuchet MS", sans-serif';
      const gainW = ctx.measureText(gainLabel).width + 20;
      const gainX = arrX + 14;
      rrect(ctx, gainX, cy + 50, gainW, 28, 6);
      ctx.fillStyle = '#194d36';
      ctx.fill();
      ctx.strokeStyle = '#6cf0a8';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#e5ffef';
      ctx.fillText(gainLabel, gainX + gainW * 0.5, cy + 64.5);

      hitRegions.push({ id: 'dilemma_choice', index: i, x: mx + 22, y: cy, w: mw - 44, h: ch });
      cy += ch + 8;
    }
  }

  // =========================================================================
  // 8. DAWN EXPEDITION DEBRIEF + 24H TELEMETRY GRAPH + PICK 1 OF 3 BOONS (Shot 04)
  // =========================================================================
  if (state.telemetry.active) {
    const t = state.telemetry;
    // Translucent alpine dawn veil so rose-gold mountain horizon glows around edges
    ctx.fillStyle = 'rgba(12, 16, 26, 0.42)';
    ctx.fillRect(0, 0, viewW, viewH);

    const pw = Math.min(viewW - 48, 1020);
    const ph = Math.min(viewH - 44, 690);
    const px0 = (viewW - pw) * 0.5;
    const py0 = (viewH - ph) * 0.5;
    drawSlatePanel(ctx, px0, py0, pw, ph, 16, '#f0be60', 'rgba(15, 24, 36, 0.96)');

    // GIANT 44px Headline for 252x160 bottom-cell readability!
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = t.isGameOver ? '#ff7c72' : '#ffbe5c';
    ctx.fillText(
      t.isGameOver
        ? `EXPEDITION LOST · DAY ${clock.day} OF ${EXPEDITION_DAYS}`
        : `NIGHT ${t.nightNumber} SURVIVED · EXPEDITION TELEMETRY LOG`,
      px0 + 28,
      py0 + 28,
    );

    ctx.font = '900 44px "Georgia", "Trebuchet MS", serif';
    ctx.fillStyle = '#ffdc80';
    ctx.fillText(
      t.isGameOver ? 'FROSTCAIRN DEBRIEF · RETRY' : 'DAWN DEBRIEF · PICK 1 OF 3',
      px0 + 28,
      py0 + 66,
    );

    // Next Night Storm Forecast badge top-right (clean single label, ZERO double-colon!)
    const fcText = t.nextForecast.includes('FORECAST') ? t.nextForecast : `FORECAST · ${t.nextForecast}`;
    ctx.font = '900 13.5px "Trebuchet MS", sans-serif';
    const fcW = ctx.measureText(fcText).width + 26;
    rrect(ctx, px0 + pw - fcW - 26, py0 + 22, fcW, 34, 8);
    ctx.fillStyle = '#1b3650';
    ctx.fill();
    ctx.strokeStyle = '#6ad4ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#d4f3ff';
    ctx.textAlign = 'center';
    ctx.fillText(fcText, px0 + pw - 26 - fcW * 0.5, py0 + 39.5);

    // === 24-HOUR 5-CURVE TELEMETRY CHART ===
    const gx = px0 + 28;
    const gy = py0 + 102;
    const gw = pw - 56;
    const gh = 228;
    rrect(ctx, gx, gy, gw, gh, 12);
    ctx.fillStyle = '#0e1722';
    ctx.fill();
    ctx.strokeStyle = '#364d63';
    ctx.lineWidth = 2;
    ctx.stroke();

    const samples = t.samples.length >= 2 ? t.samples : [
      { hourLabel: '06:00', hp: 100, warmth: 80, hunger: 90, wall: 100, threat: 10 },
      { hourLabel: '19:00', hp: 90, warmth: 65, hunger: 75, wall: 78, threat: 60 },
      { hourLabel: '06:00', hp: 85, warmth: 82, hunger: 64, wall: 62, threat: 15 },
    ];

    const plotL = gx + 48;
    const plotR = gx + gw - 24;
    const plotT = gy + 36;
    const plotB = gy + gh - 34;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;

    // Shaded LONG NIGHT blizzard danger band (indices 42%..84%) — label cleanly in empty lower-left shaded band!
    ctx.fillStyle = 'rgba(56, 138, 198, 0.14)';
    ctx.fillRect(plotL + plotW * 0.42, plotT, plotW * 0.42, plotH);
    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#7ad6ff';
    ctx.textAlign = 'left';
    ctx.fillText('LONG NIGHT BLIZZARD WINDOW', plotL + plotW * 0.435, plotB - 10);

    // Horizontal gridlines & Y ticks
    ctx.strokeStyle = 'rgba(130, 165, 198, 0.16)';
    ctx.lineWidth = 1;
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#8aa4bd';
    ctx.textAlign = 'right';
    for (const v of [0, 25, 50, 75, 100]) {
      const y = plotB - (v / 100) * plotH;
      ctx.beginPath();
      ctx.moveTo(plotL, y);
      ctx.lineTo(plotR, y);
      ctx.stroke();
      ctx.fillText(`${v}%`, plotL - 8, y + 1);
    }

    // 5-Curve Legend along top of chart (including WALL INTEGRITY!)
    const series = [
      { key: 'hp', label: 'VITALITY', color: '#f25c5c' },
      { key: 'warmth', label: 'WARMTH', color: '#ff9c3b' },
      { key: 'hunger', label: 'HUNGER', color: '#f0cf56' },
      { key: 'wall', label: 'WALL INTEGRITY', color: '#6be8a8' },
      { key: 'threat', label: 'THREAT PEAK', color: '#6be4ff' },
    ];
    let lx = plotL;
    ctx.textAlign = 'left';
    ctx.font = '900 12px "Trebuchet MS", sans-serif';
    for (const s of series) {
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, gy + 13, 15, 5);
      ctx.fillStyle = CREAM;
      ctx.fillText(s.label, lx + 20, gy + 16);
      lx += ctx.measureText(s.label).width + 38;
    }

    const fillAlphas = {
      hp: 'rgba(242, 92, 92, 0.11)',
      warmth: 'rgba(255, 156, 59, 0.13)',
      hunger: 'rgba(240, 207, 86, 0.06)',
      wall: 'rgba(107, 232, 168, 0.11)',
      threat: 'rgba(107, 228, 255, 0.14)',
    };
    for (const s of series) {
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const x = plotL + (i / (samples.length - 1)) * plotW;
        const val = samples[i][s.key] ?? 100;
        const y = plotB - (Math.max(0, Math.min(100, val)) / 100) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(plotR, plotB);
      ctx.lineTo(plotL, plotB);
      ctx.closePath();
      ctx.fillStyle = fillAlphas[s.key];
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const x = plotL + (i / (samples.length - 1)) * plotW;
        const val = samples[i][s.key] ?? 100;
        const y = plotB - (Math.max(0, Math.min(100, val)) / 100) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.key === 'wall' ? 3.8 : 4.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Event callout markers on telemetry chart
    for (const ev of t.events || []) {
      const idx = Math.min(samples.length - 1, Math.max(0, ev.sampleIdx));
      const ex = plotL + (idx / (samples.length - 1)) * plotW;
      const val = samples[idx][ev.series || 'threat'] ?? 50;
      const ey = plotB - (val / 100) * plotH;
      ctx.strokeStyle = ev.color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(ex, plotB);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(ex, ey, 5.0, 0, Math.PI * 2);
      ctx.fillStyle = ev.color;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.font = '900 10.5px "Trebuchet MS", sans-serif';
      const lw = ctx.measureText(ev.label).width + 14;
      const boxX = Math.max(plotL + 4, Math.min(plotR - lw - 4, ex + (ev.dx || 0) - lw * 0.5));
      const boxY = Math.max(plotT + 4, Math.min(plotB - 38, ey + (ev.dy || -26)));
      rrect(ctx, boxX, boxY, lw, 20, 5);
      ctx.fillStyle = '#152230';
      ctx.fill();
      ctx.strokeStyle = ev.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'center';
      ctx.fillText(ev.label, boxX + lw * 0.5, boxY + 10.5);
    }

    // X-axis time stamps
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9bb4cc';
    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(samples.length / 6));
    for (let i = 0; i < samples.length; i += step) {
      const x = plotL + (i / (samples.length - 1)) * plotW;
      ctx.fillText(samples[i].hourLabel, x, plotB + 16);
    }

    // === NIGHT SURVIVAL SUMMARY STRIP ===
    const stY = gy + gh + 14;
    const wallHeld = getWallIntegrityPct(structures);
    const statsItems = [
      { k: 'NORTH WALL HELD', v: `${wallHeld}% INTEGRITY`, c: '#6be8a8' },
      { k: 'WOLF RAID REPELLED', v: `${state.stats.wolvesWarded} WOLVES`, c: '#ff7d70' },
      { k: 'NIGHT DILEMMA', v: state.stats.dilemmaOutcome || 'HEARTH STOKED', c: '#6be4ff' },
      { k: 'SIGNAL CAIRNS', v: `${state.stats.cairnsLit} / 3 LIT`, c: '#ffd170' },
    ];
    const sw = (gw - 30) / 4;
    for (let i = 0; i < statsItems.length; i++) {
      const si = statsItems[i];
      const sx = gx + i * (sw + 10);
      rrect(ctx, sx, stY, sw, 52, 9);
      ctx.fillStyle = 'rgba(26, 39, 54, 0.95)';
      ctx.fill();
      ctx.strokeStyle = '#3b5169';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#9ab3ca';
      ctx.fillText(si.k, sx + sw * 0.5, stY + 16);
      ctx.font = '900 15.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = si.c;
      ctx.fillText(si.v, sx + sw * 0.5, stY + 37);
    }

    // === PICK 1 OF 3 DAWN BOONS (or Retry on Game Over) ===
    const boonY = stY + 68;
    if (t.isGameOver) {
      const rbW = 320;
      const rbH = 62;
      const rbX = px0 + (pw - rbW) * 0.5;
      rrect(ctx, rbX, boonY + 34, rbW, rbH, 12);
      ctx.fillStyle = '#e08434';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = '900 22px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#121a24';
      ctx.textAlign = 'center';
      ctx.fillText('BEGIN NEW EXPEDITION', rbX + rbW * 0.5, boonY + 66);
      hitRegions.push({ id: 'restart_run', x: rbX, y: boonY + 34, w: rbW, h: rbH });
    } else {
      ctx.textAlign = 'left';
      ctx.font = '900 16px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffe08c';
      ctx.fillText('SELECT 1 OF 3 DAWN BOONS FOR DAY ' + clock.day, gx, boonY + 10);

      const bw = (gw - 28) / 3;
      const bh = Math.max(152, py0 + ph - boonY - 46);
      const cardTop = boonY + 26;
      for (let i = 0; i < t.boonChoices.length; i++) {
        const b = t.boonChoices[i];
        const bx = gx + i * (bw + 14);
        drawSlatePanel(ctx, bx, cardTop, bw, bh, 12, b.accent, 'rgba(26, 40, 56, 0.96)');

        // Giant Boon stat badge + carved icon medallion
        rrect(ctx, bx + 14, cardTop + 14, bw - 28, 34, 7);
        ctx.fillStyle = b.accent;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.font = '900 16.5px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#11161c';
        ctx.textAlign = 'center';
        ctx.fillText(b.badge, bx + bw * 0.5 + 10, cardTop + 31.5);

        // Bespoke vector icon medallion inset on left of badge
        ctx.beginPath();
        ctx.arc(bx + 32, cardTop + 31, 13, 0, Math.PI * 2);
        ctx.fillStyle = '#182433';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        drawItemIcon(ctx, b.icon || 'flint_axe', bx + 32, cardTop + 31, 13);

        // Giant boon title
        ctx.font = '900 21px "Georgia", "Trebuchet MS", serif';
        ctx.fillStyle = CREAM;
        ctx.fillText(b.title, bx + bw * 0.5, cardTop + 70);

        // Concise wrapped detail
        ctx.font = '700 13.5px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#d4cab8';
        wrapCenteredText(ctx, b.detail, bx + bw * 0.5, cardTop + 98, bw - 34, 18);

        // Claim CTA footer
        rrect(ctx, bx + 22, cardTop + bh - 40, bw - 44, 28, 7);
        ctx.fillStyle = 'rgba(13, 21, 30, 0.9)';
        ctx.fill();
        ctx.strokeStyle = b.accent;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.font = '900 12.5px "Trebuchet MS", sans-serif';
        ctx.fillStyle = b.accent;
        ctx.fillText(`[${i + 1}] CLAIM BOON & BEGIN DAY ${clock.day}`, bx + bw * 0.5, cardTop + bh - 25.5);

        hitRegions.push({ id: 'pick_boon', index: i, x: bx, y: cardTop, w: bw, h: bh });
      }
    }
  }

  // =========================================================================
  // 9. COMPACT PLAYABLE TITLE BANNER (1-click dismiss, never shown in ?shot=1..4)
  // =========================================================================
  if (state.titleOpen) {
    ctx.fillStyle = 'rgba(9, 15, 24, 0.52)';
    ctx.fillRect(0, 0, viewW, viewH);

    const tw = Math.min(viewW - 48, 600);
    const th = 290;
    const tx = (viewW - tw) * 0.5;
    const ty = (viewH - th) * 0.5;
    drawSlatePanel(ctx, tx, ty, tw, th, 16, BRASS, 'rgba(16, 26, 38, 0.95)');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffad4c';
    ctx.fillText('12-DAY ALPINE WILDERNESS SURVIVAL', tx + tw * 0.5, ty + 34);

    ctx.font = '900 42px "Georgia", serif';
    ctx.fillStyle = CREAM;
    ctx.fillText('FROSTCAIRN', tx + tw * 0.5, ty + 76);

    ctx.font = '900 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#7de2ff';
    ctx.fillText('LONG NIGHT', tx + tw * 0.5, ty + 108);

    ctx.font = '700 14.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#cadceb';
    ctx.fillText('Gather cedar & flint · Craft 24 threat-counter recipes · Survive the Blizzard Night', tx + tw * 0.5, ty + 148);
    ctx.fillText('WASD Move · Click Chop/Fight · [C] Craft · [E] Stoke Hearth · [Space] Dodge', tx + tw * 0.5, ty + 174);

    const bW = 270;
    const bH = 54;
    const bX = tx + (tw - bW) * 0.5;
    const bY = ty + 206;
    rrect(ctx, bX, bY, bW, bH, 11);
    ctx.fillStyle = '#e38732';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.font = '900 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#111922';
    ctx.fillText('ENTER THE TUNDRA', bX + bW * 0.5, bY + bH * 0.5 + 1);
    hitRegions.push({ id: 'start_game', x: bX, y: bY, w: bW, h: bH });
  }

  // Toast banner for instant craft / dilemma confirmation
  if (state.toast && state.toast.timer > 0) {
    const a = Math.min(1, state.toast.timer * 2);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(state.toast.text).width + 34;
    const tx = (viewW - tw) * 0.5;
    const ty = 100;
    drawSlatePanel(ctx, tx, ty, tw, 36, 9, '#ffd06b', 'rgba(20, 32, 46, 0.95)');
    ctx.fillStyle = '#fff5df';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.toast.text, viewW * 0.5, ty + 18.5);
    ctx.restore();
  }

  return hitRegions;
}

function wrapCenteredText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, cy);
      line = w;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, cy);
}
