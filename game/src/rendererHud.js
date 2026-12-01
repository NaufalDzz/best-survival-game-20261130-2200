// rendererHud.js — Carved timber-and-slate diegetic HUD, 5 interlocking vitals (incl. Resolve),
// 24h weather forecast strip, tactical 5-biome minimap, off-screen threat chevrons,
// 6-tab 36-recipe / 18-structure Crafting Ledger, Survival Dilemma cards, and Dawn Debrief + Career Chronicle.

import { ITEMS, RECIPE_CATEGORIES, getRecipesByCategory, countItem, canCraftRecipe } from './craftingRecipes.js';
import { getDayPhase, getClockLabel, getAmbientTemperature, get24hWeatherForecast } from './dayNightWeather.js';
import { getBiomeAt, EXPEDITION_DAYS, BIOMES } from './worldGen.js';
import { canAffordChoice } from './survivalDecisions.js';
import { getOffscreenThreatWarnings, FAUNA_CODEX_LIST } from './creatureAI.js';
import { getWallIntegrityPct, BUILDABLE_STRUCTURES } from './shelterBuilder.js';

const INK = '#10141a';
const SLATE_BG = 'rgba(32, 36, 42, 0.94)';
const SLATE_CARD = 'rgba(42, 47, 54, 0.95)';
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
  rrect(ctx, x + 3, y + 4, w, h, r);
  ctx.fillStyle = 'rgba(8, 10, 14, 0.5)';
  ctx.fill();

  rrect(ctx, x, y, w, h, r);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, 'rgba(20, 24, 30, 0.96)');
  ctx.fillStyle = grad;
  ctx.fill();

  rrect(ctx, x + 3, y + 3, w - 6, Math.min(26, h * 0.35), Math.max(4, r - 2));
  ctx.fillStyle = 'rgba(248, 226, 186, 0.07)';
  ctx.fill();

  rrect(ctx, x, y, w, h, r);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4;
  ctx.stroke();

  rrect(ctx, x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(4, r - 2));
  ctx.strokeStyle = TIMBER_TRIM;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  rrect(ctx, x + 3.6, y + 3.6, w - 7.2, h - 7.2, Math.max(3, r - 3));
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.4;
  ctx.stroke();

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

  const inset = 8;
  for (const [rx, ry] of [
    [x + inset, y + inset],
    [x + w - inset, y + inset],
    [x + inset, y + h - inset],
    [x + w - inset, y + h - inset],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.4, 0, Math.PI * 2);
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
    ctx.moveTo(-10, 6); ctx.lineTo(-4, -9); ctx.lineTo(10, -4); ctx.lineTo(7, 8); ctx.closePath();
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
    ctx.fillStyle = itemId === 'glow_dust' ? '#7cf2ff' : '#f59c36';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'pelt' || itemId === 'wolf_cloak' || itemId === 'tanning_frame') {
    ctx.beginPath();
    ctx.moveTo(-10, -8); ctx.lineTo(10, -8); ctx.lineTo(12, 9); ctx.lineTo(0, 5); ctx.lineTo(-12, 9); ctx.closePath();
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
  } else if (itemId === 'resin_torch' || itemId === 'ember_flask' || itemId === 'flare_bolt') {
    rrect(ctx, -3, -2, 6, 13, 2);
    ctx.fillStyle = '#854e27';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-5, -13, 0, -16); ctx.quadraticCurveTo(6, -13, 6, -2); ctx.closePath();
    ctx.fillStyle = '#ff922e';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'resolve_draught' || itemId === 'aurora_tincture' || itemId === 'aurora_resonator') {
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(9, 0); ctx.lineTo(0, 12); ctx.lineTo(-9, 0); ctx.closePath();
    ctx.fillStyle = itemId === 'resolve_draught' ? '#a68cff' : '#78eeff';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'herbs' || itemId === 'frost_salve' || itemId === 'tonic_tea' || itemId === 'spiced_stew' || itemId === 'cedar_poultice') {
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
  } else if (itemId === 'watchtower_brazier') {
    ctx.strokeStyle = '#995c2e';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-8, 11); ctx.lineTo(-5, -4);
    ctx.moveTo(8, 11); ctx.lineTo(5, -4);
    ctx.moveTo(-9, -4); ctx.lineTo(9, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-6, -13, 0, -16); ctx.quadraticCurveTo(6, -13, 6, -4); ctx.closePath();
    ctx.fillStyle = '#ff922e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (itemId === 'hearth' || itemId === 'signal_cairn' || itemId === 'signal_brazier' || itemId === 'stone_kiln') {
    ctx.beginPath();
    ctx.ellipse(0, 6, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#738596';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 5); ctx.quadraticCurveTo(-7, -7, 0, -13); ctx.quadraticCurveTo(7, -7, 7, 5); ctx.closePath();
    ctx.fillStyle = itemId === 'signal_cairn' ? '#ff9830' : '#ff7426';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 1, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe985';
    ctx.fill();
  } else if (itemId === 'boiling_cauldron') {
    ctx.beginPath();
    ctx.arc(0, 2, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#2d3745';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -3, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6fe096';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'ice_still') {
    ctx.beginPath();
    ctx.moveTo(-9, 8); ctx.lineTo(0, -11); ctx.lineTo(9, 8); ctx.closePath();
    ctx.fillStyle = '#7ce2fa';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'windbreak' || itemId === 'bastion_gate') {
    rrect(ctx, -12, -7, 24, 15, 3);
    ctx.fillStyle = '#6e8094';
    ctx.fill();
    ctx.stroke();
    rrect(ctx, -13, -10, 26, 5, 2);
    ctx.fillStyle = '#b3703c';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'palisade_wall') {
    for (const sx of [-9, -3, 3, 9]) {
      ctx.beginPath();
      ctx.moveTo(sx - 2.6, 10); ctx.lineTo(sx - 2.6, -7); ctx.lineTo(sx, -12); ctx.lineTo(sx + 2.6, -7); ctx.lineTo(sx + 2.6, 10); ctx.closePath();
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
      ctx.moveTo(sx - 3, 9); ctx.lineTo(sx, -11); ctx.lineTo(sx + 3, 9); ctx.closePath();
      ctx.fillStyle = '#b97742';
      ctx.fill();
      ctx.stroke();
    }
  } else if (itemId === 'drying_rack' || itemId === 'snowshoe_rack') {
    ctx.strokeStyle = '#a86939';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 9); ctx.lineTo(-8, -9); ctx.lineTo(8, -9); ctx.lineTo(10, 9);
    ctx.stroke();
    for (const hx of [-4, 4]) {
      ctx.beginPath();
      ctx.ellipse(hx, 0, 3, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = itemId === 'snowshoe_rack' ? '#d9b37c' : '#d1563b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  } else if (itemId === 'supply_cache' || itemId === 'storage_crate') {
    rrect(ctx, -10, -8, 20, 16, 3);
    ctx.fillStyle = '#ba783f';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c45a';
    ctx.fill();
    ctx.stroke();
  } else if (itemId === 'snare_trap' || itemId === 'pitfall_trap' || itemId === 'hound_whistle') {
    ctx.strokeStyle = itemId === 'pitfall_trap' ? '#a6bdd1' : '#e0bb7e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, 10, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = itemId === 'pitfall_trap' ? '#f05d5d' : '#ef4768';
    ctx.fill();
  } else if (itemId === 'lantern_post' || itemId === 'watch_lantern' || itemId === 'smoke_totem') {
    rrect(ctx, -2.5, -5, 5, 15, 1.5);
    ctx.fillStyle = '#82502c';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -7, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = itemId === 'smoke_totem' ? '#58e6cc' : '#ffd666';
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#9c6236';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-9, 9); ctx.lineTo(8, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -10); ctx.lineTo(12, -11); ctx.lineTo(10, 0); ctx.closePath();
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
  ctx.font = '800 11.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 22, y + 6.5);

  ctx.textAlign = 'right';
  ctx.fillStyle = pct < 0.28 ? '#ff7c72' : '#fff5e0';
  ctx.fillText(valueText, x + w, y + 6.5);

  const ix = x + 9;
  const iy = y + 10.5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = fillColor;
  if (iconType === 'hp') {
    ctx.beginPath();
    ctx.arc(ix - 3, iy - 2, 3.8, 0, Math.PI * 2);
    ctx.arc(ix + 3, iy - 2, 3.8, 0, Math.PI * 2);
    ctx.lineTo(ix, iy + 5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (iconType === 'hunger') {
    ctx.beginPath();
    ctx.ellipse(ix, iy, 6.2, 4.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (iconType === 'warmth') {
    ctx.beginPath();
    ctx.moveTo(ix - 4.2, iy + 4);
    ctx.quadraticCurveTo(ix - 4, iy - 5, ix, iy - 6.8);
    ctx.quadraticCurveTo(ix + 4.8, iy - 4, ix + 4.2, iy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (iconType === 'resolve') {
    ctx.beginPath();
    ctx.moveTo(ix, iy - 7);
    ctx.lineTo(ix + 5.5, iy);
    ctx.lineTo(ix, iy + 7);
    ctx.lineTo(ix - 5.5, iy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(ix + 2, iy - 6.8);
    ctx.lineTo(ix - 4, iy + 1);
    ctx.lineTo(ix, iy + 1);
    ctx.lineTo(ix - 2, iy + 6.8);
    ctx.lineTo(ix + 5, iy - 1);
    ctx.lineTo(ix + 1, iy - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const by = y + 15;
  const bh = Math.max(9, h - 15);
  rrect(ctx, x + 22, by, w - 22, bh, 4);
  ctx.fillStyle = '#0e1620';
  ctx.fill();
  ctx.strokeStyle = '#334659';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const clamped = Math.max(0, Math.min(1, pct));
  if (clamped > 0.01) {
    rrect(ctx, x + 23.5, by + 1.5, Math.max(6, (w - 25) * clamped), bh - 3, 3);
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + 25, by + 2.2, Math.max(2, (w - 28) * clamped), 2.3);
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
  // 1-3. TOP HUD PANELS (Hidden during Dawn Debrief so modal NEVER clips top banner!)
  // =========================================================================
  if (!state.telemetry.active) {
    // 1. TOP-LEFT 5-VITAL PLATE (HEALTH, HUNGER, WARMTH, STAMINA, RESOLVE)
    const vpW = compact ? 256 : 284;
    const vpH = 186;
    const vpX = 16;
    const vpY = 12;
    drawSlatePanel(ctx, vpX, vpY, vpW, vpH, 11, BRASS, SLATE_BG, true);

    drawStatBar(ctx, vpX + 12, vpY + 8, vpW - 24, 25, 'HEALTH', player.hp / player.maxHp, `${Math.round(player.hp)}/${player.maxHp}`, '#e85252', 'hp');
    drawStatBar(ctx, vpX + 12, vpY + 37, vpW - 24, 25, 'HUNGER', player.hunger / 100, `${Math.round(player.hunger)}%`, '#e8a243', 'hunger');
    drawStatBar(ctx, vpX + 12, vpY + 66, vpW - 24, 25, 'WARMTH', player.warmth / 100, `${Math.round(player.warmth)}%`, '#ff7d3b', 'warmth');
    drawStatBar(ctx, vpX + 12, vpY + 95, vpW - 24, 25, 'STAMINA', player.stamina / 100, `${Math.round(player.stamina)}%`, '#56d6a2', 'stamina');
    drawStatBar(ctx, vpX + 12, vpY + 124, vpW - 24, 25, 'RESOLVE', (player.resolve ?? 84) / 100, `${Math.round(player.resolve ?? 84)}%`, '#a68cff', 'resolve');

    const pills = [];
    if (player.shelterState.nearHearth) pills.push({ text: 'HEARTH SHELTER', bg: '#b85a1c' });
    if (player.houndBond) pills.push({ text: 'HOUND BOND', bg: '#2c7858' });
    if (player.torchTimer > 0) pills.push({ text: 'TORCH WARD', bg: '#c97b1e' });
    if (clock.squallIntensity > 0.72) pills.push({ text: 'BLIZZARD CHILL', bg: '#25608a' });
    if (pills.length === 0) pills.push({ text: clock.weather.label, bg: '#3c454f' });

    let px = vpX + 12;
    const maxPx = vpX + vpW - 12;
    const py = vpY + 157;
    ctx.font = '800 9.5px "Trebuchet MS", "Segoe UI", sans-serif';
    for (const pill of pills) {
      const pw = ctx.measureText(pill.text).width + 11;
      if (px + pw > maxPx) break;
      rrect(ctx, px, py, pw, 19, 5);
      ctx.fillStyle = pill.bg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff8ea';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(pill.text, px + 5.5, py + 9.8);
      px += pw + 5;
    }

    if (!state.craftDrawerOpen && !state.activeDilemma) {
      const gpY = vpY + vpH + 8;
      const gpH = 88;
      drawSlatePanel(ctx, vpX, gpY, vpW, gpH, 10, '#c89b52', 'rgba(28, 33, 40, 0.92)', false);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '900 11px "Georgia", serif';
      ctx.fillStyle = '#f5cb78';
      ctx.fillText(`DAY ${clock.day} GOALS  ·  RESCUE ${state.stats.cairnsLit}/3 CAIRNS`, vpX + 14, gpY + 18);

      const hasShelter = structures.some((s) => s.type === 'lean_to_shelter' || s.type === 'windbreak');
      const hasPalings = structures.some((s) => s.type === 'spike_palings');
      const wallPct = getWallIntegrityPct(structures);
      const goals = [
        { done: hasShelter && hasPalings, text: 'Fortify Bastion & Spike Palings' },
        { done: state.stats.cairnsLit >= 1, text: `Light Cairn Beacons (${state.stats.cairnsLit}/3)` },
        { done: false, text: wallPct < 90 ? `Hold Palisade (${wallPct}% · Repair)` : 'Repel Dusk Wolf Raid' },
      ];
      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      for (let i = 0; i < goals.length; i++) {
        const g = goals[i];
        const gy = gpY + 38 + i * 18;
        ctx.fillStyle = g.done ? '#70eb9e' : '#ffbf66';
        ctx.fillText(g.done ? '[✓]' : '[ ]', vpX + 14, gy);
        ctx.fillStyle = g.done ? '#d6eadf' : CREAM;
        ctx.fillText(g.text, vpX + 38, gy);
      }
    }

    // 2. TOP-CENTER EXPEDITION CREST + 24H WEATHER FORECAST STRIP
    const ccW = compact ? 454 : 520;
    const ccH = 92;
    const ccX = (viewW - ccW) * 0.5;
    const ccY = 12;
    const phaseBorder = phase.isNight ? '#68e2ff' : phase.id === 'DUSK' ? '#ffaa4a' : '#edc56e';
    drawSlatePanel(ctx, ccX, ccY, ccW, ccH, 12, phaseBorder, SLATE_BG, true);

    ctx.textBaseline = 'middle';
    const brandPrefix = 'FROSTCAIRN';
    const clockSuffix = `  ·  DAY ${clock.day}/${EXPEDITION_DAYS}  ·  ${phase.label} ${getClockLabel(clock.hour)}`;
    ctx.font = compact ? '900 16px "Georgia", serif' : '900 18.5px "Georgia", serif';
    const brandW = ctx.measureText(brandPrefix).width;
    const suffixW = ctx.measureText(clockSuffix).width;
    const startX = ccX + (ccW - (brandW + suffixW)) * 0.5;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd670';
    ctx.fillText(brandPrefix, startX, ccY + 23);
    ctx.fillStyle = CREAM;
    ctx.fillText(clockSuffix, startX + brandW, ccY + 23);

    ctx.textAlign = 'center';
    ctx.font = '800 12px "Trebuchet MS", "Segoe UI", sans-serif';
    const tempColor = temp <= -22 ? '#7ae4ff' : temp <= -12 ? '#ffd075' : '#9ff0b8';
    ctx.fillStyle = tempColor;
    ctx.fillText(`${temp}°C  ·  ${clock.weather.label}  ·  ${biome.name.toUpperCase()}`, ccX + ccW * 0.5, ccY + 44);

    const forecast = get24hWeatherForecast(clock, temp);
    const stripX = ccX + 14;
    const stripY = ccY + 58;
    const stripW = ccW - 28;
    const stripH = 24;
    rrect(ctx, stripX, stripY, stripW, stripH, 6);
    ctx.fillStyle = 'rgba(11, 17, 26, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#334659';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const segW = stripW / forecast.length;
    for (let i = 0; i < forecast.length; i++) {
      const f = forecast[i];
      const sx = stripX + i * segW;
      if (f.active) {
        rrect(ctx, sx + 2, stripY + 2, segW - 4, stripH - 4, 4);
        ctx.fillStyle = 'rgba(54, 72, 92, 0.92)';
        ctx.fill();
        ctx.strokeStyle = f.tone;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.font = f.active ? '900 10.5px "Trebuchet MS", sans-serif' : '800 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = f.active ? f.tone : '#9eb4c8';
      ctx.textAlign = 'center';
      ctx.fillText(f.label, sx + segW * 0.5, stripY + stripH * 0.5 + 0.5);

      if (i < forecast.length - 1) {
        ctx.fillStyle = '#5e768e';
        ctx.font = '800 10px "Trebuchet MS", sans-serif';
        ctx.fillText('→', sx + segW, stripY + stripH * 0.5 + 0.5);
      }
    }

    // 3. TOP-RIGHT TACTICAL 5-BIOME MINIMAP & ACTION BUTTONS
    const mmSize = compact ? 120 : 138;
    const mmX = viewW - mmSize - 16;
    const mmY = 12;
    drawSlatePanel(ctx, mmX, mmY, mmSize, mmSize, 14, BRASS);

    const mmCx = mmX + mmSize * 0.5;
    const mmCy = mmY + mmSize * 0.5;
    const mmR = mmSize * 0.41;

    ctx.save();
    ctx.beginPath();
    ctx.arc(mmCx, mmCy, mmR, 0, Math.PI * 2);
    ctx.clip();

    const sectors = [
      { a0: -Math.PI * 0.78, a1: -Math.PI * 0.22, color: BIOMES.basalt_ridge.mapColor },
      { a0: -Math.PI * 0.22, a1: Math.PI * 0.36, color: BIOMES.cracked_tarn.mapColor },
      { a0: Math.PI * 0.36, a1: Math.PI * 0.78, color: BIOMES.frostcairn_summit.mapColor },
      { a0: Math.PI * 0.78, a1: Math.PI * 1.22, color: BIOMES.wolf_timberline.mapColor },
    ];
    ctx.fillStyle = BIOMES.wolf_timberline.mapColor;
    ctx.fillRect(mmCx - mmR, mmCy - mmR, mmR * 2, mmR * 2);
    for (const sec of sectors) {
      ctx.beginPath();
      ctx.moveTo(mmCx, mmCy);
      ctx.arc(mmCx, mmCy, mmR + 2, sec.a0, sec.a1);
      ctx.closePath();
      ctx.fillStyle = sec.color;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(mmCx, mmCy, mmR * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = BIOMES.cedar_hollow.mapColor;
    ctx.fill();

    if (phase.isNight) {
      ctx.fillStyle = 'rgba(8, 16, 28, 0.35)';
      ctx.fillRect(mmCx - mmR, mmCy - mmR, mmR * 2, mmR * 2);
    }
    ctx.strokeStyle = 'rgba(210, 232, 248, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mmCx, mmCy, mmR * 0.48, 0, Math.PI * 2);
    ctx.moveTo(mmCx - mmR, mmCy); ctx.lineTo(mmCx + mmR, mmCy);
    ctx.moveTo(mmCx, mmCy - mmR); ctx.lineTo(mmCx, mmCy + mmR);
    ctx.stroke();

    const mmScale = mmR / 680;
    for (const s of structures) {
      const sx = mmCx + (s.x - player.x) * mmScale;
      const sy = mmCy + (s.y - player.y) * mmScale;
      ctx.fillStyle = s.type === 'signal_cairn' || s.type === 'watchtower_brazier'
        ? '#ffcf5c'
        : s.maxFuel > 0
          ? '#ffa23b'
          : '#85c8e8';
      ctx.fillRect(sx - 2.4, sy - 2.4, 4.8, 4.8);
    }
    for (const c of creatures) {
      const cx = mmCx + (c.x - player.x) * mmScale;
      const cy = mmCy + (c.y - player.y) * mmScale;
      if (c.companion) {
        ctx.fillStyle = '#62f0a2';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (c.hostile) {
        ctx.fillStyle = c.type === 'frost_stag' ? '#70eeff' : c.type === 'ice_wraith' ? '#b89eff' : '#ff4d4d';
        ctx.beginPath();
        ctx.arc(cx, cy, c.type === 'frost_stag' ? 4.4 : 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mmCx, mmCy, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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
    ctx.font = '800 8.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#b9d4ea';
    ctx.fillText('5 BIOMES', mmCx, mmY + mmSize - 8);

    if (!state.activeDilemma) {
      const btnW = mmSize;
      const btnH = 30;
      const craftBtnY = mmY + mmSize + 8;
      drawSlatePanel(ctx, mmX, craftBtnY, btnW, btnH, 8, state.craftDrawerOpen ? '#78e8a8' : BRASS, state.craftDrawerOpen ? 'rgba(34, 72, 56, 0.95)' : SLATE_CARD);
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.fillStyle = CREAM;
      ctx.fillText('[C] CRAFT (36)', mmX + btnW * 0.5, craftBtnY + btnH * 0.5 + 0.5);
      hitRegions.push({ id: 'toggle_craft', x: mmX, y: craftBtnY, w: btnW, h: btnH });

      const audioBtnY = craftBtnY + btnH + 6;
      drawSlatePanel(ctx, mmX, audioBtnY, btnW, 26, 8, '#668099', SLATE_CARD);
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.fillStyle = MUTED;
      ctx.fillText(state.audioMuted ? '[M] SFX: OFF' : '[M] SFX: ON', mmX + btnW * 0.5, audioBtnY + 13.5);
      hitRegions.push({ id: 'toggle_audio', x: mmX, y: audioBtnY, w: btnW, h: 26 });
    }
  }

  // =========================================================================
  // 4. OFF-SCREEN DIRECTIONAL THREAT CHEVRONS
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
      if (wx > viewW - 180 && wy < 245) wy = 252;
      if (wx < 316 && wy < 305) wy = 314;
      if (wy > viewH - 120 && wx > viewW * 0.2 && wx < viewW * 0.8) wy = viewH - 126;

      ctx.save();
      ctx.translate(wx, wy);
      const pillBg = w.type === 'frost_stag' ? '#126480' : w.type === 'ice_wraith' ? '#36449c' : '#bf2a2a';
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
      ctx.fillStyle = w.type === 'frost_stag' ? '#7cf2ff' : '#ff5247';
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

      ctx.font = '800 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = selected ? '#ffd778' : '#7a94ad';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i + 1), sx + 5, sy + 4);

      if (slot && slot.count > 0) {
        const def = ITEMS[slot.item];
        drawItemIcon(ctx, slot.item, sx + slotSize * 0.5, sy + slotSize * 0.44, compact ? 15 : 17);

        ctx.font = '800 9px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#dce8f2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(def ? def.short : slot.item, sx + slotSize * 0.5, sy + slotSize - 3);

        ctx.font = '900 12px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#ffe58f';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(`x${slot.count}`, sx + slotSize - 4, sy + 3);
      }

      hitRegions.push({ id: 'inv_slot', index: i, x: sx, y: sy, w: slotSize, h: slotSize });
    }

    ctx.font = '800 10px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#c2d5e8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hint = state.buildMode.active
      ? 'BUILD MODE: CLICK SNOW TO PLACE · [R] ROTATE · [ESC] CANCEL'
      : 'WASD MOVE · LMB ATTACK · [1-8] USE / TORCH · [E] STOKE / REPAIR · [C] CRAFT (36) · [SPACE] DODGE';
    ctx.fillText(hint, dockX + dockW * 0.5, dockY + dockH - 16);
  }

  // =========================================================================
  // 6. 36-RECIPE / 18-STRUCTURE CRAFTING LEDGER (6 Category Tabs, Shot 03!)
  // =========================================================================
  if (state.craftDrawerOpen && !state.telemetry.active && !state.activeDilemma) {
    const dw = compact ? 500 : 548;
    const dy = 200;
    const maxH = viewH - dy - (compact ? 120 : 126);
    const dh = Math.max(376, Math.min(maxH, 466));
    const dx = 16;
    drawSlatePanel(ctx, dx, dy, dw, dh, 14, '#70ccf2', 'rgba(17, 27, 39, 0.96)');

    // Crisp gold header + TIER 3 · 27/36 pill + [X] close button
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 22.5px "Georgia", "Trebuchet MS", serif';
    ctx.fillStyle = '#ffdf8c';
    ctx.fillText('CRAFTING · 36 RECIPES', dx + 16, dy + 26);

    const unlockedCount = Math.min(36, 11 + structures.length * 2);
    const tierTxt = `TIER 3 · ${unlockedCount}/36 · 18 STRUCTURES`;
    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    const twP = ctx.measureText(tierTxt).width + 14;
    const tpX = dx + dw - 44 - twP;
    rrect(ctx, tpX, dy + 15, twP, 22, 6);
    ctx.fillStyle = 'rgba(26, 62, 74, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#6ec8eb';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#d4f6ff';
    ctx.textAlign = 'center';
    ctx.fillText(tierTxt, tpX + twP * 0.5, dy + 26.5);

    const closeX = dx + dw - 36;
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

    // 6 Category Tabs in a single sleek horizontal bar
    const tabY = dy + 47;
    const tabGap = 4;
    const tabW = (dw - 32 - tabGap * (RECIPE_CATEGORIES.length - 1)) / RECIPE_CATEGORIES.length;
    for (let i = 0; i < RECIPE_CATEGORIES.length; i++) {
      const cat = RECIPE_CATEGORIES[i];
      const tx = dx + 16 + i * (tabW + tabGap);
      const active = state.craftCategory === cat.id;
      rrect(ctx, tx, tabY, tabW, 27, 6);
      ctx.fillStyle = active ? cat.accent : '#1a2736';
      ctx.fill();
      ctx.strokeStyle = active ? INK : '#40566e';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.font = '900 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = active ? '#121b24' : '#d5e4f2';
      ctx.textAlign = 'center';
      ctx.fillText(`${cat.label} (${cat.count})`, tx + tabW * 0.5, tabY + 14);
      hitRegions.push({ id: 'craft_tab', category: cat.id, x: tx, y: tabY, w: tabW, h: 27 });
    }

    // 6 Recipe Cards in current category
    const list = getRecipesByCategory(state.craftCategory);
    const cardH = Math.floor((dh - 90) / 6) - 4;
    let cy = tabY + 33;
    for (const r of list) {
      const affordable = canCraftRecipe(inventory, r);
      const isSelectedBuild = state.buildMode.active && state.buildMode.recipeId === r.id;
      rrect(ctx, dx + 16, cy, dw - 32, cardH, 8);
      ctx.fillStyle = isSelectedBuild
        ? 'rgba(35, 84, 68, 0.96)'
        : affordable
          ? 'rgba(28, 43, 59, 0.95)'
          : 'rgba(22, 31, 42, 0.85)';
      ctx.fill();
      ctx.strokeStyle = isSelectedBuild ? '#62f0a8' : affordable ? BRASS : '#34475a';
      ctx.lineWidth = isSelectedBuild ? 2.6 : 1.7;
      ctx.stroke();

      drawItemIcon(ctx, r.outputItem || r.structureType, dx + 37, cy + cardH * 0.5, 15);
      ctx.textAlign = 'left';
      ctx.font = '900 15px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fff7e6';
      ctx.fillText(r.name, dx + 58, cy + 17);

      // Threat-Counter Badge
      ctx.font = '900 10.5px "Trebuchet MS", sans-serif';
      const bw = ctx.measureText(r.counterBadge).width + 12;
      const bx = dx + dw - 22 - 70 - bw - 8;
      rrect(ctx, bx, cy + 6, bw, 20, 5);
      ctx.fillStyle = r.counterTone;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#0d141c';
      ctx.textAlign = 'center';
      ctx.fillText(r.counterBadge, bx + bw * 0.5, cy + 16.5);

      // Material Costs row
      ctx.textAlign = 'left';
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      let mx = dx + 58;
      for (const [matId, need] of Object.entries(r.costs)) {
        const have = countItem(inventory, matId);
        const label = `${ITEMS[matId]?.short || matId} ${have}/${need}`;
        ctx.fillStyle = have >= need ? '#92efb8' : '#f2827c';
        ctx.fillText(label, mx, cy + cardH - 12);
        mx += ctx.measureText(label).width + 11;
      }

      // Action button
      const abW = 66;
      const abH = 26;
      const abX = dx + dw - 22 - abW;
      const abY = cy + (cardH - abH) * 0.5;
      rrect(ctx, abX, abY, abW, abH, 6);
      ctx.fillStyle = isSelectedBuild ? '#48c788' : affordable ? '#d98a36' : '#2a3745';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.font = '900 11px "Trebuchet MS", sans-serif';
      ctx.fillStyle = affordable ? '#111820' : '#768ca1';
      ctx.textAlign = 'center';
      ctx.fillText(isSelectedBuild ? 'PLACING' : r.kind === 'structure' ? 'BUILD' : 'CRAFT', abX + abW * 0.5, abY + abH * 0.5 + 0.5);

      hitRegions.push({ id: 'craft_recipe', recipe: r, x: dx + 16, y: cy, w: dw - 32, h: cardH });
      cy += cardH + 4;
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
    const my = Math.max(114, (viewH - mh) * 0.5 + 14);

    drawSlatePanel(ctx, mx, my, mw, mh, 16, '#ff9c3d', 'rgba(15, 24, 36, 0.95)');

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

    ctx.textAlign = 'left';
    ctx.font = '900 39px "Georgia", "Trebuchet MS", serif';
    ctx.fillStyle = '#ffd573';
    ctx.fillText(d.headline, mx + 24, my + 69);

    ctx.font = '800 14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ded4c2';
    const dynamicSub = d.subtitle.replace('{TEMP}', `${temp}°C`);
    ctx.fillText(dynamicSub, mx + 24, my + 102);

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

      ctx.textAlign = 'left';
      ctx.font = '900 21px "Trebuchet MS", sans-serif';
      ctx.fillStyle = CREAM;
      ctx.fillText(chItem.title, mx + 86, cy + 28);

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

      ctx.font = '900 14px "Trebuchet MS", sans-serif';
      const costLabel = chItem.costText;
      const costW = ctx.measureText(costLabel).width + 18;
      rrect(ctx, mx + 86, cy + 50, costW, 28, 6);
      ctx.fillStyle = '#5c1f22';
      ctx.fill();
      ctx.strokeStyle = '#ff7d73';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffe5e0';
      ctx.textAlign = 'center';
      ctx.fillText(costLabel, mx + 86 + costW * 0.5, cy + 64.5);

      const arrX = mx + 86 + costW + 13;
      ctx.font = '900 17px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffcf70';
      ctx.fillText('→', arrX, cy + 64);

      const gainLabel = chItem.gainText;
      ctx.font = '900 14px "Trebuchet MS", sans-serif';
      const gainW = ctx.measureText(gainLabel).width + 18;
      const gainX = arrX + 13;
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
  // 8. DAWN DEBRIEF & CAREER CHRONICLE + 5-CURVE TELEMETRY + 1-OF-3 BOONS (Shot 04)
  // =========================================================================
  if (state.telemetry.active) {
    const t = state.telemetry;
    // Warm radiant rose-gold alpine sunrise glow framing the Dawn Debrief card!
    const dawnGlow = ctx.createRadialGradient(viewW * 0.5, viewH * 0.14, 40, viewW * 0.5, viewH * 0.42, viewW * 0.72);
    dawnGlow.addColorStop(0, 'rgba(255, 198, 126, 0.34)');
    dawnGlow.addColorStop(0.45, 'rgba(218, 108, 114, 0.18)');
    dawnGlow.addColorStop(1, 'rgba(10, 14, 24, 0.56)');
    ctx.fillStyle = dawnGlow;
    ctx.fillRect(0, 0, viewW, viewH);

    const pw = Math.min(viewW - 44, 1040);
    const ph = Math.min(viewH - 42, 712);
    const px0 = (viewW - pw) * 0.5;
    const py0 = (viewH - ph) * 0.5 + 8;
    drawSlatePanel(ctx, px0, py0, pw, ph, 16, '#f5c668', 'rgba(15, 24, 36, 0.96)');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 12.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = t.isGameOver ? '#ff7c72' : '#ffbe5c';
    ctx.fillText(
      t.isGameOver
        ? `EXPEDITION LOST · DAY ${clock.day} OF ${EXPEDITION_DAYS}`
        : `NIGHT ${t.nightNumber} SURVIVED · DAWN DEBRIEF & CAREER CHRONICLE`,
      px0 + 26,
      py0 + 25,
    );

    ctx.font = '900 40px "Georgia", "Trebuchet MS", serif';
    ctx.fillStyle = '#ffdc80';
    ctx.fillText(
      t.isGameOver ? 'FROSTCAIRN DEBRIEF · RETRY' : 'DAWN DEBRIEF · PICK 1 OF 3',
      px0 + 26,
      py0 + 61,
    );

    const fcText = t.nextForecast.includes('FORECAST') ? t.nextForecast : `FORECAST · ${t.nextForecast}`;
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    const fcW = ctx.measureText(fcText).width + 24;
    rrect(ctx, px0 + pw - fcW - 24, py0 + 20, fcW, 32, 8);
    ctx.fillStyle = '#1b3650';
    ctx.fill();
    ctx.strokeStyle = '#6ad4ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#d4f3ff';
    ctx.textAlign = 'center';
    ctx.fillText(fcText, px0 + pw - 24 - fcW * 0.5, py0 + 36.5);

    // === 24-HOUR 5-CURVE TELEMETRY CHART (VITALITY, WARMTH, HUNGER, RESOLVE, THREAT) ===
    const gx = px0 + 26;
    const gy = py0 + 92;
    const gw = pw - 52;
    const gh = 216;
    rrect(ctx, gx, gy, gw, gh, 12);
    ctx.fillStyle = '#0e1722';
    ctx.fill();
    ctx.strokeStyle = '#364d63';
    ctx.lineWidth = 2;
    ctx.stroke();

    const samples = t.samples.length >= 2 ? t.samples : [
      { hourLabel: '06:00', hp: 100, warmth: 80, hunger: 90, resolve: 94, threat: 10 },
      { hourLabel: '19:00', hp: 90, warmth: 65, hunger: 75, resolve: 72, threat: 60 },
      { hourLabel: '06:00', hp: 85, warmth: 82, hunger: 64, resolve: 90, threat: 15 },
    ];

    const plotL = gx + 48;
    const plotR = gx + gw - 24;
    const plotT = gy + 34;
    const plotB = gy + gh - 30;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;

    ctx.fillStyle = 'rgba(56, 138, 198, 0.14)';
    ctx.fillRect(plotL + plotW * 0.42, plotT, plotW * 0.42, plotH);
    ctx.font = '800 10px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#7ad6ff';
    ctx.textAlign = 'left';
    ctx.fillText('LONG NIGHT BLIZZARD WINDOW', plotL + plotW * 0.435, plotB - 9);

    ctx.strokeStyle = 'rgba(130, 165, 198, 0.16)';
    ctx.lineWidth = 1;
    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#8aa4bd';
    ctx.textAlign = 'right';
    for (const v of [0, 25, 50, 75, 100]) {
      const y = plotB - (v / 100) * plotH;
      ctx.beginPath();
      ctx.moveTo(plotL, y); ctx.lineTo(plotR, y);
      ctx.stroke();
      ctx.fillText(`${v}%`, plotL - 8, y + 1);
    }

    const series = [
      { key: 'hp', label: 'VITALITY', color: '#f25c5c' },
      { key: 'warmth', label: 'WARMTH', color: '#ff9c3b' },
      { key: 'hunger', label: 'HUNGER', color: '#f0cf56' },
      { key: 'resolve', label: 'RESOLVE', color: '#a896ff' },
      { key: 'threat', label: 'THREAT', color: '#6be4ff' },
    ];
    let lx = plotL;
    ctx.textAlign = 'left';
    ctx.font = '900 11.5px "Trebuchet MS", sans-serif';
    for (const s of series) {
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, gy + 12, 15, 5);
      ctx.fillStyle = CREAM;
      ctx.fillText(s.label, lx + 20, gy + 15);
      lx += ctx.measureText(s.label).width + 38;
    }

    const fillAlphas = {
      hp: 'rgba(242, 92, 92, 0.10)',
      warmth: 'rgba(255, 156, 59, 0.12)',
      hunger: 'rgba(240, 207, 86, 0.06)',
      resolve: 'rgba(168, 150, 255, 0.12)',
      threat: 'rgba(107, 228, 255, 0.13)',
    };
    for (const s of series) {
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const x = plotL + (i / (samples.length - 1)) * plotW;
        const val = samples[i][s.key] ?? 85;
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
        const val = samples[i][s.key] ?? 85;
        const y = plotB - (Math.max(0, Math.min(100, val)) / 100) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.key === 'resolve' ? 3.8 : 4.0;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Event callout pins on telemetry chart
    for (const ev of t.events || []) {
      const idx = Math.min(samples.length - 1, Math.max(0, ev.sampleIdx));
      const ex = plotL + (idx / (samples.length - 1)) * plotW;
      const val = samples[idx][ev.series || 'threat'] ?? 50;
      const ey = plotB - (val / 100) * plotH;
      ctx.strokeStyle = ev.color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(ex, plotB); ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(ex, ey, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = ev.color;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.font = '900 10px "Trebuchet MS", sans-serif';
      const lw = ctx.measureText(ev.label).width + 14;
      const boxX = Math.max(plotL + 4, Math.min(plotR - lw - 4, ex + (ev.dx || 0) - lw * 0.5));
      const boxY = Math.max(plotT + 4, Math.min(plotB - 34, ey + (ev.dy || -24)));
      rrect(ctx, boxX, boxY, lw, 19, 5);
      ctx.fillStyle = '#152230';
      ctx.fill();
      ctx.strokeStyle = ev.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'center';
      ctx.fillText(ev.label, boxX + lw * 0.5, boxY + 10);
    }

    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9bb4cc';
    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(samples.length / 6));
    for (let i = 0; i < samples.length; i += step) {
      const x = plotL + (i / (samples.length - 1)) * plotW;
      ctx.fillText(samples[i].hourLabel, x, plotB + 15);
    }

    // === 4 NIGHT SUMMARY CARDS ===
    const stY = gy + gh + 11;
    const wallHeld = getWallIntegrityPct(structures);
    const statsItems = [
      { k: 'PALISADE BASTION', v: `${wallHeld}% INTEGRITY`, c: '#6be8a8' },
      { k: 'NIGHT SIEGE REPELLED', v: `${state.stats.wolvesWarded} HOSTILES`, c: '#ff7d70' },
      { k: 'SURVIVAL DILEMMA', v: state.stats.dilemmaOutcome || 'HEARTH STOKED', c: '#6be4ff' },
      { k: 'RESOLVE & BOND', v: `${Math.round(player.resolve ?? 92)}% STEADY`, c: '#b8a6ff' },
    ];
    const sw = (gw - 30) / 4;
    for (let i = 0; i < statsItems.length; i++) {
      const si = statsItems[i];
      const sx = gx + i * (sw + 10);
      rrect(ctx, sx, stY, sw, 48, 9);
      ctx.fillStyle = 'rgba(26, 39, 54, 0.95)';
      ctx.fill();
      ctx.strokeStyle = '#3b5169';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '800 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#9ab3ca';
      ctx.fillText(si.k, sx + sw * 0.5, stY + 15);
      ctx.font = '900 15px "Trebuchet MS", sans-serif';
      ctx.fillStyle = si.c;
      ctx.fillText(si.v, sx + sw * 0.5, stY + 34);
    }

    // === SLEEK EXPEDITION CODEX / CAREER PROGRESS STRIP ===
    const cxY = stY + 56;
    const cxH = 34;
    rrect(ctx, gx, cxY, gw, cxH, 8);
    ctx.fillStyle = 'rgba(20, 32, 46, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#c89b52';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const codexBadges = [
      { text: 'EXPEDITION CODEX', bg: '#c48126', fg: '#11161c' },
      { text: `DAY ${clock.day}/${EXPEDITION_DAYS}`, bg: '#1e3a52', fg: '#ffd97a' },
      { text: `${state.stats.cairnsLit}/3 CAIRNS`, bg: '#22473a', fg: '#78f2b0' },
      { text: `${BUILDABLE_STRUCTURES.length} STRUCTURES`, bg: '#283c54', fg: '#78dcff' },
      { text: `${FAUNA_CODEX_LIST.length} FAUNA CODEX`, bg: '#382d57', fg: '#c4b5ff' },
      { text: '36 RECIPES · 5 BIOMES', bg: '#3d3326', fg: '#ffe4a8' },
    ];
    ctx.font = '900 11px "Trebuchet MS", sans-serif';
    const widths = codexBadges.map((cb) => ctx.measureText(cb.text).width + 20);
    const totalW = widths.reduce((a, b) => a + b, 0);
    const freeSpace = Math.max(24, gw - 24 - totalW);
    const cGap = freeSpace / (codexBadges.length - 1);
    let cpx = gx + 12;
    for (let i = 0; i < codexBadges.length; i++) {
      const cb = codexBadges[i];
      const bwC = widths[i];
      rrect(ctx, cpx, cxY + 5, bwC, 24, 5);
      ctx.fillStyle = cb.bg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = cb.fg;
      ctx.textAlign = 'center';
      ctx.fillText(cb.text, cpx + bwC * 0.5, cxY + 17.5);
      cpx += bwC + cGap;
    }

    // === PICK 1 OF 3 DAWN BOONS (or Retry on Game Over) ===
    const boonY = cxY + cxH + 14;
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
      ctx.font = '900 15px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffe08c';
      ctx.fillText(`SELECT 1 OF 3 DAWN BOONS FOR DAY ${clock.day}`, gx, boonY + 8);

      const bw = (gw - 28) / 3;
      const cardTop = boonY + 22;
      const bh = Math.max(166, py0 + ph - cardTop - 18);
      for (let i = 0; i < t.boonChoices.length; i++) {
        const b = t.boonChoices[i];
        const bx = gx + i * (bw + 14);
        drawSlatePanel(ctx, bx, cardTop, bw, bh, 12, b.accent, 'rgba(26, 40, 56, 0.96)');

        rrect(ctx, bx + 14, cardTop + 13, bw - 28, 32, 7);
        ctx.fillStyle = b.accent;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.font = '900 15.5px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#11161c';
        ctx.textAlign = 'center';
        ctx.fillText(b.badge, bx + bw * 0.5 + 10, cardTop + 29.5);

        ctx.beginPath();
        ctx.arc(bx + 31, cardTop + 29, 12.5, 0, Math.PI * 2);
        ctx.fillStyle = '#182433';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        drawItemIcon(ctx, b.icon || 'flint_axe', bx + 31, cardTop + 29, 12.5);

        ctx.font = '900 19.5px "Georgia", "Trebuchet MS", serif';
        ctx.fillStyle = CREAM;
        ctx.fillText(b.title, bx + bw * 0.5, cardTop + 66);

        ctx.font = '700 13px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#d4cab8';
        wrapCenteredText(ctx, b.detail, bx + bw * 0.5, cardTop + 92, bw - 34, 17);

        rrect(ctx, bx + 20, cardTop + bh - 38, bw - 40, 27, 7);
        ctx.fillStyle = 'rgba(13, 21, 30, 0.9)';
        ctx.fill();
        ctx.strokeStyle = b.accent;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.font = '900 12px "Trebuchet MS", sans-serif';
        ctx.fillStyle = b.accent;
        ctx.fillText(`[${i + 1}] CLAIM BOON & BEGIN DAY ${clock.day}`, bx + bw * 0.5, cardTop + bh - 24);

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

    const tw = Math.min(viewW - 48, 620);
    const th = 296;
    const tx = (viewW - tw) * 0.5;
    const ty = (viewH - th) * 0.5;
    drawSlatePanel(ctx, tx, ty, tw, th, 16, '#f2be60', 'rgba(17, 27, 39, 0.96)');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#7be6ff';
    ctx.fillText('12-DAY ALPINE WILDERNESS SURVIVAL · 5 BIOMES · 36 RECIPES · 18 STRUCTURES', tx + tw * 0.5, ty + 34);

    ctx.font = '900 44px "Georgia", serif';
    ctx.fillStyle = '#ffdb7e';
    ctx.fillText('FROSTCAIRN', tx + tw * 0.5, ty + 82);

    ctx.font = '800 18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#e5eef5';
    ctx.fillText('LONG NIGHT', tx + tw * 0.5, ty + 116);

    ctx.font = '700 14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#bdd1e4';
    wrapCenteredText(
      ctx,
      'Fortify your alpine bastion, manage 5 vitals including Resolve, craft 36 threat-counter recipes across 18 structures, and survive 12 fauna & night horrors.',
      tx + tw * 0.5,
      ty + 154,
      tw - 60,
      20,
    );

    const bw = 276;
    const bh = 54;
    const bx = tx + (tw - bw) * 0.5;
    const by = ty + th - 74;
    rrect(ctx, bx, by, bw, bh, 11);
    ctx.fillStyle = '#e88b35';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = '900 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#121a24';
    ctx.fillText('LIGHT THE HEARTH  [PLAY]', bx + bw * 0.5, by + bh * 0.5 + 1);
    hitRegions.push({ id: 'start_game', x: bx, y: by, w: bw, h: bh });
  }

  // Toast feedback banner
  if (state.toast) {
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(state.toast.text).width + 32;
    const tx = (viewW - tw) * 0.5;
    const ty = 114;
    rrect(ctx, tx, ty, tw, 32, 8);
    ctx.fillStyle = 'rgba(18, 30, 44, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#ffbe5c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff5dc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.toast.text, viewW * 0.5, ty + 16.5);
  }

  return hitRegions;
}

function wrapCenteredText(ctx, text, cx, startY, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let y = startY;
  ctx.textAlign = 'center';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, y);
}
