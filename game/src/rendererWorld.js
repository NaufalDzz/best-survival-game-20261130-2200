// rendererWorld.js — Painterly 2.5D alpine tundra world renderer:
// 18 distinct camp structures + A-frame timber cabin with glowing window, Watchtower Brazier,
// Boiling Cauldron, Basalt Ember Kiln, Stone Bastion Gate, North Palisade Bastion with repair sparks,
// upgraded Survivor with scarf & flaming torch-ward arc, intercepting Camp Hound, muscular Wolves,
// towering Aurora-Rune Frost Stag Boss, drifting Ice Wraith, and layered atmospheric lighting.

import { getSunLightLevel, getDuskFactor, getAuroraIntensity } from './dayNightWeather.js';
import { validatePlacement, STRUCTURE_SPECS } from './shelterBuilder.js';
import { drawAlpineHorizon, drawTerrainFloor } from './rendererTerrain.js';

const INK = '#141e2c';

function drawOutlinedCircle(ctx, x, y, r, fill, stroke = INK, lineWidth = 2.0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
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

export function createWorldRenderer() {
  const snowflakes = [];
  for (let i = 0; i < 240; i++) {
    snowflakes.push({
      x: ((i * 7919) % 1000) / 1000,
      y: ((i * 6271) % 1000) / 1000,
      size: 1.2 + (i % 4) * 0.8,
      speed: 0.55 + (i % 5) * 0.22,
      phase: (i * 1.37) % (Math.PI * 2),
    });
  }

  let lightCanvas = null;
  let lightCtx = null;

  function ensureLightLayer(w, h) {
    const lw = Math.max(320, Math.round(w * 0.5));
    const lh = Math.max(200, Math.round(h * 0.5));
    if (!lightCanvas || lightCanvas.width !== lw || lightCanvas.height !== lh) {
      lightCanvas = document.createElement('canvas');
      lightCanvas.width = lw;
      lightCanvas.height = lh;
      lightCtx = lightCanvas.getContext('2d');
    }
    return { lightCanvas, lightCtx, lw, lh };
  }

  function drawDiegeticPill(ctx, x, y, text, bg, fg = '#fff8ec', border = INK, fontSize = 13) {
    ctx.save();
    ctx.font = `900 ${fontSize}px "Trebuchet MS", "Segoe UI", sans-serif`;
    const w = ctx.measureText(text).width + 22;
    const h = fontSize + 13;
    drawRoundedRect(ctx, x - w * 0.5 + 2, y - h * 0.5 + 2.5, w, h, 7);
    ctx.fillStyle = 'rgba(8, 12, 18, 0.52)';
    ctx.fill();

    drawRoundedRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 7);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2.3;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5 + 7, y - h * 0.5 + 2);
    ctx.lineTo(x + w * 0.5 - 7, y - h * 0.5 + 2);
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function getNearestLitFire(structures, x, y) {
    let best = null;
    let bestD = 340;
    for (const s of structures) {
      if ((s.maxFuel > 0 && s.fuel > 2) || s.type === 'stone_kiln') {
        const d = Math.hypot(x - s.x, y - s.y);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
    }
    return best ? { fire: best, dist: bestD } : null;
  }

  function drawResourceNode(ctx, node, time, sunLight, structures) {
    if (node.depleted) return;
    ctx.save();
    const shakeX = node.shakeTimer > 0 ? Math.sin(time * 55) * 4.5 * node.shakeTimer : 0;
    ctx.translate(node.x + shakeX, node.y);
    ctx.scale(node.scale, node.scale);

    const nearFire = getNearestLitFire(structures, node.x, node.y);
    const fireWarmth = nearFire ? Math.max(0, 1 - nearFire.dist / 340) : 0;

    // Directional grounded alpine shadow
    let shDx = sunLight > 0.65 ? 20 : 12;
    let shDy = sunLight > 0.65 ? 14 : 11;
    if (nearFire && sunLight <= 0.65) {
      const ang = Math.atan2(node.y - nearFire.fire.y, node.x - nearFire.fire.x);
      shDx = Math.cos(ang) * 18;
      shDy = Math.sin(ang) * 11 + 8;
    }
    ctx.fillStyle = sunLight > 0.65 ? 'rgba(38, 72, 110, 0.28)' : 'rgba(8, 14, 26, 0.46)';
    ctx.beginPath();
    ctx.ellipse(shDx, shDy, node.radius * 1.36, node.radius * 0.6, 0.22, 0, Math.PI * 2);
    ctx.fill();

    const sway = Math.sin(time * 1.8 + node.swayPhase) * 2.2;

    if (node.type === 'cedar' || node.type === 'resin_pine') {
      // Textured cedar trunk with exposed roots & bark highlight
      ctx.fillStyle = '#4a2b17';
      ctx.beginPath();
      ctx.moveTo(-12, 22);
      ctx.quadraticCurveTo(-8, 12, -7.5, 0);
      ctx.lineTo(7.5, 0);
      ctx.quadraticCurveTo(8, 12, 13, 22);
      ctx.quadraticCurveTo(0, 25, -12, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Lush painterly 5-tiered windswept alpine conifer clusters (retiring flat cartoon triangles!)
      const boughs = [
        { y: 10, w: 45, h: 24, under: '#0e2826', base: node.type === 'resin_pine' ? '#1a4233' : '#133531', hi: node.type === 'resin_pine' ? '#316a50' : '#255d52' },
        { y: -4, w: 39, h: 23, under: '#11302d', base: node.type === 'resin_pine' ? '#20523e' : '#19453e', hi: node.type === 'resin_pine' ? '#3c7f5e' : '#2f7264' },
        { y: -18, w: 31, h: 22, under: '#163b36', base: node.type === 'resin_pine' ? '#29644b' : '#22584f', hi: node.type === 'resin_pine' ? '#49936d' : '#3d8876' },
        { y: -32, w: 23, h: 20, under: '#1c4942', base: node.type === 'resin_pine' ? '#337658' : '#2c6b5f', hi: node.type === 'resin_pine' ? '#58a67e' : '#4e9d8a' },
        { y: -45, w: 14, h: 18, under: '#245950', base: node.type === 'resin_pine' ? '#3e8866' : '#367d70', hi: node.type === 'resin_pine' ? '#68b990' : '#60b29e' },
      ];
      for (let bi = 0; bi < boughs.length; bi++) {
        const b = boughs[bi];
        const lean = sway * (0.4 + bi * 0.14);
        // Deep underside shadow fringe for 3D bough volume
        ctx.beginPath();
        ctx.ellipse(lean * 0.4, b.y + 6, b.w * 0.86, b.h * 0.36, 0, 0, Math.PI * 2);
        ctx.fillStyle = b.under;
        ctx.fill();

        // Sweeping irregular drooping pine-needle silhouette
        ctx.beginPath();
        ctx.moveTo(lean, b.y - b.h);
        ctx.bezierCurveTo(b.w * 0.34, b.y - b.h * 0.62, b.w * 0.78, b.y - b.h * 0.18, b.w + lean * 0.35, b.y + 5);
        ctx.quadraticCurveTo(b.w * 0.72, b.y + 11, b.w * 0.56, b.y + 5);
        ctx.quadraticCurveTo(b.w * 0.36, b.y + 12, b.w * 0.18, b.y + 5);
        ctx.quadraticCurveTo(0, b.y + 13, -b.w * 0.18, b.y + 5);
        ctx.quadraticCurveTo(-b.w * 0.36, b.y + 12, -b.w * 0.56, b.y + 5);
        ctx.quadraticCurveTo(-b.w * 0.72, b.y + 11, -b.w + lean * 0.35, b.y + 5);
        ctx.bezierCurveTo(-b.w * 0.78, b.y - b.h * 0.18, -b.w * 0.34, b.y - b.h * 0.62, lean, b.y - b.h);
        ctx.closePath();

        if (node.hitFlash > 0.2) {
          ctx.fillStyle = '#fff0c8';
        } else {
          const fg = ctx.createLinearGradient(-b.w * 0.6, b.y - b.h, b.w * 0.6, b.y + 10);
          fg.addColorStop(0, b.hi);
          fg.addColorStop(0.55, b.base);
          fg.addColorStop(1, b.under);
          ctx.fillStyle = fg;
        }
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.stroke();

        // Sculpted heavy snow pillow resting naturally on upper needles with cool underside
        ctx.beginPath();
        ctx.moveTo(lean, b.y - b.h + 1.5);
        ctx.bezierCurveTo(b.w * 0.28, b.y - b.h * 0.62, b.w * 0.62, b.y - b.h * 0.2, b.w * 0.74 + lean * 0.3, b.y - 1);
        ctx.quadraticCurveTo(b.w * 0.42, b.y + 3, b.w * 0.2, b.y - 4);
        ctx.quadraticCurveTo(0, b.y + 2, -b.w * 0.2, b.y - 4);
        ctx.quadraticCurveTo(-b.w * 0.42, b.y + 3, -b.w * 0.72 + lean * 0.3, b.y - 1);
        ctx.bezierCurveTo(-b.w * 0.62, b.y - b.h * 0.2, -b.w * 0.28, b.y - b.h * 0.62, lean, b.y - b.h + 1.5);
        ctx.closePath();
        const snowGrad = ctx.createLinearGradient(0, b.y - b.h, 0, b.y + 3);
        if (sunLight > 0.65) {
          snowGrad.addColorStop(0, '#fffdf5');
          snowGrad.addColorStop(1, '#c9dfef');
        } else if (fireWarmth > 0.18) {
          snowGrad.addColorStop(0, `rgba(255, 224, 186, ${0.84 + fireWarmth * 0.15})`);
          snowGrad.addColorStop(1, 'rgba(148, 172, 204, 0.85)');
        } else {
          snowGrad.addColorStop(0, '#d2e6f5');
          snowGrad.addColorStop(1, '#7ea0be');
        }
        ctx.fillStyle = snowGrad;
        ctx.fill();

        // Warm camp firelight rim-bounce along fire-facing pine needles!
        if (fireWarmth > 0.18 && nearFire) {
          const dir = Math.sign(nearFire.fire.x - node.x) || 1;
          ctx.strokeStyle = `rgba(255, 186, 84, ${fireWarmth * 0.78})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(lean, b.y - b.h + 2);
          ctx.quadraticCurveTo(dir * b.w * 0.56, b.y - b.h * 0.3, dir * b.w * 0.92, b.y + 4);
          ctx.stroke();
        }
      }

      if (node.type === 'resin_pine') {
        drawOutlinedCircle(ctx, -6, 6, 4.4, '#ffae38', INK, 1.4);
        drawOutlinedCircle(ctx, 7, -4, 3.8, '#ffd468', INK, 1.4);
      }
    } else if (node.type === 'flint_vein') {
      ctx.beginPath();
      ctx.moveTo(-25, 11);
      ctx.lineTo(-19, -14);
      ctx.lineTo(-2, -25);
      ctx.lineTo(17, -12);
      ctx.lineTo(25, 10);
      ctx.lineTo(6, 17);
      ctx.lineTo(-15, 15);
      ctx.closePath();
      ctx.fillStyle = node.hitFlash > 0.2 ? '#fff4d6' : '#4a5c70';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-16, -11);
      ctx.lineTo(-2, -23);
      ctx.lineTo(14, -10);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.65 ? '#aec4d6' : '#7b92a8';
      ctx.fill();

      ctx.fillStyle = 'rgba(104, 176, 146, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-10, 8, 7, 4, -0.25, 0, Math.PI * 2);
      ctx.fill();

      drawOutlinedCircle(ctx, 8, -4, 4.5, '#c6ecff', INK, 1.4);
      drawOutlinedCircle(ctx, -7, 2, 3.6, '#d8f4ff', INK, 1.3);
    } else if (node.type === 'berry_briar') {
      for (const [ox, oy, r] of [[-11, 4, 13], [11, 4, 13], [0, -5, 14.5]]) {
        drawOutlinedCircle(ctx, ox, oy, r, '#275246', INK, 2.0);
      }
      ctx.fillStyle = sunLight > 0.65 ? '#eef6fa' : '#b2cce0';
      ctx.beginPath();
      ctx.ellipse(0, -14, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [ox, oy] of [[-9, -1], [0, -8], [9, 0], [-2, 5], [7, -6]]) {
        drawOutlinedCircle(ctx, ox, oy, 4.2, '#f04668', INK, 1.4);
      }
    } else if (node.type === 'herb_tuft') {
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * 0.36);
        ctx.beginPath();
        ctx.ellipse(0, -9, 4.5, 11.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#48c884';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();
      }
      drawOutlinedCircle(ctx, 0, -4, 4.2, '#c8ffe6', INK, 1.3);
    } else if (node.type === 'relic_cairn') {
      for (const [y, rx, ry] of [[8, 20, 9], [0, 15, 7], [-7, 10, 5]]) {
        ctx.beginPath();
        ctx.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#6c7c8e';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -30);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(18 + sway, -25);
      ctx.lineTo(0, -20);
      ctx.closePath();
      ctx.fillStyle = '#eb7936';
      ctx.fill();
      ctx.stroke();
    }

    if (node.hp < node.maxHp) {
      drawRoundedRect(ctx, -18, -node.radius - 16, 36, 6, 3);
      ctx.fillStyle = '#18222e';
      ctx.fill();
      drawRoundedRect(ctx, -17, -node.radius - 15, 34 * (node.hp / node.maxHp), 4, 2);
      ctx.fillStyle = '#f5c04e';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawStructure(ctx, s, time, sunLight) {
    ctx.save();
    ctx.translate(s.x, s.y);

    // Grounded contact shadow
    ctx.fillStyle = sunLight > 0.65 ? 'rgba(42, 72, 104, 0.28)' : 'rgba(8, 14, 26, 0.44)';
    ctx.beginPath();
    ctx.ellipse(6, 12, s.radius * 1.28, s.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    if (s.type === 'palisade_wall') {
      const hpPct = Math.max(0, Math.min(1, s.hp / s.maxHp));
      const damaged = hpPct < 0.85;

      ctx.save();
      ctx.rotate(s.angle || 0);

      // Basalt stone footing + snowdrift bank
      drawRoundedRect(ctx, -60, 2, 120, 14, 5);
      ctx.fillStyle = '#4b5c6e';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Heavy sculpted snowdrifts banked solidly along base of North Palisade Bastion!
      ctx.fillStyle = sunLight > 0.65 ? '#f4f8fc' : '#b2c8df';
      ctx.beginPath();
      ctx.ellipse(-34, 15, 30, 8.5, 0, 0, Math.PI * 2);
      ctx.ellipse(2, 16, 26, 7.5, 0, 0, Math.PI * 2);
      ctx.ellipse(34, 15, 28, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(22, 34, 52, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 9 heavy vertical pointed palisade timber logs
      for (let i = 0; i < 9; i++) {
        const lx = -48 + i * 12;
        const isBreachedLog = damaged && (i === 4 || i === 5);
        const topY = isBreachedLog ? -16 : -35 - ((i % 2) * 3);
        const tilt = isBreachedLog ? (i === 4 ? -0.18 : 0.2) : 0;

        ctx.save();
        ctx.translate(lx, 8);
        ctx.rotate(tilt);

        ctx.beginPath();
        ctx.moveTo(-5.8, 2);
        ctx.lineTo(-5.8, topY + 7);
        ctx.lineTo(0, topY);
        ctx.lineTo(5.8, topY + 7);
        ctx.lineTo(5.8, 2);
        ctx.closePath();
        const lg = ctx.createLinearGradient(-5, 0, 5, 0);
        lg.addColorStop(0, isBreachedLog ? '#734222' : '#8c532c');
        lg.addColorStop(0.55, isBreachedLog ? '#985e36' : '#c07c48');
        lg.addColorStop(1, '#543018');
        ctx.fillStyle = s.hitFlash > 0.2 ? '#ffe0b8' : lg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.stroke();

        if (!isBreachedLog) {
          ctx.beginPath();
          ctx.moveTo(-4.8, topY + 8);
          ctx.lineTo(0, topY + 1);
          ctx.lineTo(4.8, topY + 8);
          ctx.closePath();
          ctx.fillStyle = sunLight > 0.65 ? '#f8fbfe' : '#d2e2f0';
          ctx.fill();
        }
        ctx.restore();
      }

      // Corner bastion posts with snow caps
      for (const px of [-55, 55]) {
        drawRoundedRect(ctx, px - 6.5, -37, 13, 48, 3);
        ctx.fillStyle = '#734222';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();
        drawRoundedRect(ctx, px - 8.5, -41, 17, 7, 2.5);
        ctx.fillStyle = sunLight > 0.65 ? '#f8fbfe' : '#c6d8e8';
        ctx.fill();
        ctx.stroke();
      }

      // Horizontal lashed crossbeams + forged iron straps
      for (const cy of [-15, -3]) {
        drawRoundedRect(ctx, -56, cy, 112, 6.5, 2.5);
        ctx.fillStyle = '#754422';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.fillStyle = '#2d3947';
      for (const bx of [-36, 0, 36]) {
        ctx.fillRect(bx - 2.2, -16, 4.4, 21);
      }

      // Warm firelight reflection across bottom planks
      ctx.strokeStyle = 'rgba(255, 198, 96, 0.6)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-48, 8);
      ctx.lineTo(48, 8);
      ctx.stroke();

      // Breach crack + glowing repair sparks when damaged!
      if (damaged) {
        ctx.strokeStyle = '#10141c';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(2, -18);
        ctx.lineTo(-5, -8);
        ctx.lineTo(7, 1);
        ctx.lineTo(0, 11);
        ctx.stroke();

        ctx.strokeStyle = '#ff8a3b';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(2, -16);
        ctx.lineTo(-4, -8);
        ctx.lineTo(6, 1);
        ctx.stroke();

        // Repair & splinter sparks
        for (let k = 0; k < 6; k++) {
          const ang = (k * 1.15) + time * 2.4;
          const r = 6 + (k % 3) * 5;
          ctx.fillStyle = k % 2 === 0 ? '#ffe57f' : '#ff8c38';
          ctx.beginPath();
          ctx.arc(2 + Math.cos(ang) * r, -5 + Math.sin(ang) * r, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (s.hasLantern) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-48, -26);
        ctx.lineTo(-60, -26);
        ctx.lineTo(-60, -18);
        ctx.stroke();
        const lg = ctx.createRadialGradient(-60, -14, 2, -60, -14, 30);
        lg.addColorStop(0, 'rgba(255, 228, 122, 0.88)');
        lg.addColorStop(0.5, 'rgba(255, 152, 46, 0.34)');
        lg.addColorStop(1, 'rgba(255, 120, 30, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(-60, -14, 30, 0, Math.PI * 2);
        ctx.fill();
        drawOutlinedCircle(ctx, -60, -14, 5.2, '#ffe078', INK, 1.8);
      }
      ctx.restore();

      if (hpPct < 0.99) {
        drawRoundedRect(ctx, -36, 18, 72, 8, 3);
        ctx.fillStyle = '#121a24';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawRoundedRect(ctx, -34.5, 19.5, Math.max(4, 69 * hpPct), 5, 2);
        ctx.fillStyle = hpPct < 0.7 ? '#f55649' : '#f2b84b';
        ctx.fill();
      }
    } else if (s.type === 'bastion_gate') {
      // GROUNDED STONE BASTION GATE — snowbank footings, flanking palisade wings, stone arch & iron hinges!
      ctx.save();
      ctx.rotate(s.angle || 0);

      // Elongated grounded shadow & flanking snowdrifts
      ctx.fillStyle = sunLight > 0.65 ? 'rgba(42, 74, 112, 0.34)' : 'rgba(8, 14, 26, 0.46)';
      ctx.beginPath();
      ctx.ellipse(6, 15, 76, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flanking sharpened timber palisade stubs anchoring gate into the terrain!
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const lx = side * (48 + k * 9.5);
          ctx.beginPath();
          ctx.moveTo(lx - 4.5, 12);
          ctx.lineTo(lx - 4.5, -20 + k * 2);
          ctx.lineTo(lx, -27 + k * 2);
          ctx.lineTo(lx + 4.5, -20 + k * 2);
          ctx.lineTo(lx + 4.5, 12);
          ctx.closePath();
          ctx.fillStyle = '#8b5228';
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        drawRoundedRect(ctx, side > 0 ? 44 : -72, -10, 28, 5, 2);
        ctx.fillStyle = '#6c3e1e';
        ctx.fill();
        ctx.stroke();
      }

      // Basalt foundation slab
      drawRoundedRect(ctx, -50, 4, 100, 12, 4);
      ctx.fillStyle = '#47586b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Twin basalt stone towers with ashlar masonry seams
      for (const tx of [-44, 24]) {
        drawRoundedRect(ctx, tx, -36, 20, 48, 4);
        const tg = ctx.createLinearGradient(tx, -36, tx + 20, 12);
        tg.addColorStop(0, '#6c7f94');
        tg.addColorStop(1, '#435365');
        ctx.fillStyle = tg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(18, 26, 38, 0.45)';
        ctx.lineWidth = 1.3;
        for (const my of [-22, -10, 2]) {
          ctx.beginPath(); ctx.moveTo(tx + 2, my); ctx.lineTo(tx + 18, my); ctx.stroke();
        }
        drawRoundedRect(ctx, tx - 2, -41, 24, 8, 2);
        ctx.fillStyle = sunLight > 0.65 ? '#f8fbfe' : '#c9dceb';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }

      // Heavy iron-bound cedar double gate doors with brass rivets
      drawRoundedRect(ctx, -24, -26, 48, 36, 4);
      ctx.fillStyle = '#8e5329';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -26); ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.fillStyle = '#25303d';
      ctx.fillRect(-23, -18, 46, 5);
      ctx.fillRect(-23, -2, 46, 5);
      for (const rx of [-18, -8, 8, 18]) {
        drawOutlinedCircle(ctx, rx, -15.5, 1.5, '#e8bc62', INK, 0.5);
        drawOutlinedCircle(ctx, rx, 0.5, 1.5, '#e8bc62', INK, 0.5);
      }

      // Carved stone lintel & snow ridge
      drawRoundedRect(ctx, -32, -35, 64, 10, 3);
      ctx.fillStyle = '#6c7e90';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawRoundedRect(ctx, -28, -37, 56, 4.5, 2);
      ctx.fillStyle = sunLight > 0.65 ? '#fafcfe' : '#d2e2f0';
      ctx.fill();

      // Snowdrifts banked up against base stones
      ctx.fillStyle = sunLight > 0.65 ? '#f4f8fc' : '#9bb4ce';
      ctx.beginPath();
      ctx.ellipse(-48, 13, 22, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(48, 13, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (s.type === 'lean_to_shelter') {
      // ALPINE A-FRAME TIMBER LODGE — notched log walls, glowing mullioned cabin window,
      // snow-laden gabled roof with icicles, stovepipe smoke, eave lantern & stacked cordwood!
      // Iron stovepipe chimney venting warm cozy smoke curls
      drawRoundedRect(ctx, 16, -48, 8, 22, 2);
      ctx.fillStyle = '#364352';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      // Glowing rising sparks drifting from A-Frame Cabin chimney
      for (let i = 0; i < 6; i++) {
        const t = (time * 0.68 + i * 0.16) % 1;
        ctx.fillStyle = `rgba(255, 206, 98, ${(1 - t) * 0.9})`;
        ctx.beginPath();
        ctx.arc(20 + t * 28 + Math.sin(time * 3 + i) * 5, -50 - t * 46, 1.8 * (1 - t * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Timber cabin front gable wall
      ctx.beginPath();
      ctx.moveTo(-36, 15);
      ctx.lineTo(-34, -10);
      ctx.lineTo(0, -40);
      ctx.lineTo(34, -10);
      ctx.lineTo(36, 15);
      ctx.closePath();
      const wallGrad = ctx.createLinearGradient(0, -38, 0, 15);
      wallGrad.addColorStop(0, '#6a3e21');
      wallGrad.addColorStop(1, '#4c2c18');
      ctx.fillStyle = wallGrad;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Horizontal log planking lines
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.42)';
      ctx.lineWidth = 1.4;
      for (const ly of [-18, -10, -2, 6]) {
        ctx.beginPath();
        ctx.moveTo(-30, ly); ctx.lineTo(30, ly);
        ctx.stroke();
      }

      // Cozy recessed timber door on left
      drawRoundedRect(ctx, -23, -8, 17, 23, 3);
      ctx.fillStyle = '#352014';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      drawOutlinedCircle(ctx, -10, 4, 1.8, '#e8b454', INK, 0.8);

      // GLOWING WARM MULLIONED CABIN WINDOW casting amber firelight!
      const winGlow = ctx.createRadialGradient(11, -1, 4, 11, -1, 34);
      winGlow.addColorStop(0, 'rgba(255, 226, 126, 0.65)');
      winGlow.addColorStop(0.6, 'rgba(255, 146, 48, 0.22)');
      winGlow.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath();
      ctx.arc(11, -1, 34, 0, Math.PI * 2);
      ctx.fill();

      drawRoundedRect(ctx, 2, -10, 19, 17, 3);
      const wg = ctx.createLinearGradient(2, -10, 21, 7);
      wg.addColorStop(0, '#fff5b8');
      wg.addColorStop(0.55, '#ffc24a');
      wg.addColorStop(1, '#f2822e');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      // Window cross-mullions
      ctx.strokeStyle = '#3a2214';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(11.5, -10); ctx.lineTo(11.5, 7);
      ctx.moveTo(2, -1.5); ctx.lineTo(21, -1.5);
      ctx.stroke();

      // Steep timber A-frame eaves & thick snow-laden gable roof!
      ctx.beginPath();
      ctx.moveTo(-45, -4);
      ctx.lineTo(0, -45);
      ctx.lineTo(45, -4);
      ctx.lineTo(39, 1);
      ctx.lineTo(0, -35);
      ctx.lineTo(-39, 1);
      ctx.closePath();
      ctx.fillStyle = '#9c5f30';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Sculpted thick alpine snow cap across A-frame roof ridges
      ctx.beginPath();
      ctx.moveTo(-43, -5);
      ctx.lineTo(0, -46);
      ctx.lineTo(43, -5);
      ctx.quadraticCurveTo(24, -13, 14, -22);
      ctx.quadraticCurveTo(0, -34, -14, -22);
      ctx.quadraticCurveTo(-24, -13, -43, -5);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.65 ? '#fbfdfe' : '#dbeaf6';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Glowing brass lantern dangling from front eave
      const swing = Math.sin(time * 2.6) * 1.3;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-34, -4);
      ctx.lineTo(-34 + swing, 4);
      ctx.stroke();
      drawOutlinedCircle(ctx, -34 + swing, 8, 4.4, '#ffe580', INK, 1.6);

      // Stacked cordwood pile sheltered on right side
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4 - row; col++) {
          const wx = 36 + col * 6.0 + row * 3.0;
          const wy = 15 - row * 5.0;
          drawOutlinedCircle(ctx, wx, wy, 3.6, '#b86f34', INK, 1.4);
          drawOutlinedCircle(ctx, wx, wy, 1.8, '#f2cc92', INK, 0);
        }
      }
    } else if (s.type === 'watchtower_brazier') {
      // GROUNDED WATCHTOWER BRAZIER — sturdy snow-banked basalt/timber deck, cross-braced tower & firebasket!
      const lit = s.fuel > 2;

      // Grounded snowbank + stacked basalt foundation deck (ZERO floating stilt gap!)
      drawRoundedRect(ctx, -30, 8, 60, 15, 5);
      ctx.fillStyle = '#4e5f72';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      drawRoundedRect(ctx, -28, 3, 56, 8, 3);
      ctx.fillStyle = '#855029';
      ctx.fill();
      ctx.stroke();

      // Banked snow cushions hugging the stone footing
      ctx.fillStyle = sunLight > 0.65 ? '#f5f9fc' : '#a4bdd6';
      ctx.beginPath();
      ctx.ellipse(-26, 20, 14, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(26, 20, 14, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Heavy angled timber tower posts anchored firmly into the deck
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 10); ctx.lineTo(-15, -36);
      ctx.moveTo(22, 10); ctx.lineTo(15, -36);
      ctx.moveTo(-9, 10); ctx.lineTo(-6, -36);
      ctx.moveTo(9, 10); ctx.lineTo(6, -36);
      ctx.stroke();
      ctx.strokeStyle = '#965a2e';
      ctx.lineWidth = 4.4;
      ctx.stroke();

      // Diagonal X cross-braces + horizontal ladder rungs
      ctx.strokeStyle = '#6c3e1e';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-19, 3); ctx.lineTo(16, -26);
      ctx.moveTo(19, 3); ctx.lineTo(-16, -26);
      for (const ly of [-4, -14, -24]) {
        ctx.moveTo(-6, ly); ctx.lineTo(6, ly);
      }
      ctx.stroke();

      // Snow-dusted timber observation deck & iron corner bolts
      drawRoundedRect(ctx, -26, -42, 52, 10, 3);
      ctx.fillStyle = '#ad6c3a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      drawRoundedRect(ctx, -27, -44, 54, 4.2, 2);
      ctx.fillStyle = sunLight > 0.65 ? '#f8fbfe' : '#cddfed';
      ctx.fill();

      // Wrought-iron brazier firebasket mounted atop tower
      ctx.beginPath();
      ctx.moveTo(-18, -57); ctx.lineTo(18, -57); ctx.lineTo(13, -42); ctx.lineTo(-13, -42);
      ctx.closePath();
      ctx.fillStyle = '#25313e';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      if (lit) {
        const pulse = 1 + Math.sin(s.flamePhase * 1.5) * 0.06;
        const glow = ctx.createRadialGradient(0, -66, 6, 0, -66, 78 * pulse);
        glow.addColorStop(0, 'rgba(255, 212, 92, 0.38)');
        glow.addColorStop(0.55, 'rgba(255, 130, 38, 0.15)');
        glow.addColorStop(1, 'rgba(255, 96, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -66, 78 * pulse, 0, Math.PI * 2);
        ctx.fill();

        const f = Math.sin(s.flamePhase * 2.4) * 3.8;
        ctx.beginPath();
        ctx.moveTo(-15, -57);
        ctx.quadraticCurveTo(-17, -80, f * 0.5, -95 - Math.abs(f));
        ctx.quadraticCurveTo(17, -79, 15, -57);
        ctx.closePath();
        ctx.fillStyle = '#ff7d24';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-8.5, -57);
        ctx.quadraticCurveTo(-6, -72, -f * 0.3, -82);
        ctx.quadraticCurveTo(7.5, -72, 8.5, -57);
        ctx.closePath();
        ctx.fillStyle = '#fff5aa';
        ctx.fill();

        for (let i = 0; i < 12; i++) {
          const t = (time * 0.9 + i * 0.085) % 1;
          ctx.fillStyle = `rgba(255, 224, 120, ${(1 - t) * 0.95})`;
          ctx.beginPath();
          ctx.arc(Math.sin(time * 3 + i) * 14 + t * 24, -70 - t * 66, 2.2 * (1 - t * 0.3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (s.type === 'boiling_cauldron') {
      // BOILING CAULDRON — notched cedar tripod suspending blackened kettle over coals + steam!
      // Glowing ember bed
      const cg = ctx.createRadialGradient(0, 8, 2, 0, 8, 16);
      cg.addColorStop(0, '#ffae3d');
      cg.addColorStop(0.65, '#d6451c');
      cg.addColorStop(1, 'rgba(60, 24, 16, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(0, 8, 17, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cedar tripod legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-21, 13); ctx.lineTo(0, -28);
      ctx.moveTo(21, 13); ctx.lineTo(0, -28);
      ctx.moveTo(0, 12); ctx.lineTo(0, -28);
      ctx.stroke();
      ctx.strokeStyle = '#995c30';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Cast-iron cauldron kettle
      ctx.beginPath();
      ctx.arc(0, -2, 13.5, 0, Math.PI * 2);
      ctx.fillStyle = '#252f3a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Simmering golden-sage broth surface
      ctx.beginPath();
      ctx.ellipse(0, -8, 11.5, 4.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#6fe096';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawOutlinedCircle(ctx, -3, -8, 2.0, '#ffe892', INK, 0.8);
      drawOutlinedCircle(ctx, 4, -7.5, 1.7, '#d8ffe4', INK, 0.8);

      // Rising white-gold stew steam wisps
      for (let i = 0; i < 4; i++) {
        const t = (time * 0.65 + i * 0.25) % 1;
        ctx.fillStyle = `rgba(232, 248, 244, ${(1 - t) * 0.42})`;
        ctx.beginPath();
        ctx.arc(Math.sin(time * 2.5 + i * 1.9) * 6, -15 - t * 34, 3.5 + t * 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.type === 'stone_kiln') {
      // BASALT EMBER KILN — domed volcanic stone kiln with chimney flue & glowing lava-orange mouth!
      // Iron flue pipe
      drawRoundedRect(ctx, -5, -42, 10, 18, 2);
      ctx.fillStyle = '#2c3745';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Domed basalt masonry body
      ctx.beginPath();
      ctx.moveTo(-24, 12);
      ctx.quadraticCurveTo(-24, -26, 0, -28);
      ctx.quadraticCurveTo(24, -26, 24, 12);
      ctx.closePath();
      const kg = ctx.createLinearGradient(-22, -26, 22, 12);
      kg.addColorStop(0, '#6a7c8f');
      kg.addColorStop(1, '#3b4a5c');
      ctx.fillStyle = kg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Snow dusting on dome crown
      ctx.beginPath();
      ctx.moveTo(-16, -18);
      ctx.quadraticCurveTo(0, -28, 16, -18);
      ctx.quadraticCurveTo(0, -14, -16, -18);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.65 ? '#f5f9fc' : '#bcd2e6';
      ctx.fill();

      // Glowing ember sparks drifting from Basalt Ember Kiln chimney flue!
      for (let i = 0; i < 7; i++) {
        const t = (time * 0.8 + i * 0.14) % 1;
        ctx.fillStyle = i % 2 === 0
          ? `rgba(255, 226, 122, ${(1 - t) * 0.95})`
          : `rgba(255, 134, 48, ${(1 - t) * 0.9})`;
        ctx.beginPath();
        ctx.arc(t * 24 + Math.sin(time * 3.2 + i) * 6, -44 - t * 52, 2.0 * (1 - t * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing arched firebox mouth
      ctx.beginPath();
      ctx.moveTo(-10, 11);
      ctx.lineTo(-10, -2);
      ctx.arc(0, -2, 10, Math.PI, 0);
      ctx.lineTo(10, 11);
      ctx.closePath();
      const fg = ctx.createRadialGradient(0, 4, 2, 0, 2, 12);
      fg.addColorStop(0, '#fff5a8');
      fg.addColorStop(0.55, '#ff8824');
      fg.addColorStop(1, '#b82e12');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
    } else if (s.type === 'hearth') {
      const lit = s.fuel > 2;
      if (lit) {
        const pulse = 1 + Math.sin(s.flamePhase * 1.3) * 0.06;
        const glow = ctx.createRadialGradient(0, -4, 8, 0, -4, 72 * pulse);
        glow.addColorStop(0, 'rgba(255, 184, 68, 0.32)');
        glow.addColorStop(0.55, 'rgba(255, 114, 34, 0.14)');
        glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -4, 72 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < 9; i++) {
        const a = (Math.PI * 2 * i) / 9;
        const sx = Math.cos(a) * 24;
        const sy = Math.sin(a) * 16;
        drawOutlinedCircle(ctx, sx, sy, 8.2, '#6d7e8f', INK, 2.1);
        if (lit) {
          ctx.fillStyle = 'rgba(255, 174, 72, 0.48)';
          ctx.beginPath();
          ctx.arc(sx - Math.cos(a) * 2.5, sy - Math.sin(a) * 2.0, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (lit) {
        const cg = ctx.createRadialGradient(0, 2, 2, 0, 2, 16);
        cg.addColorStop(0, '#ffae3d');
        cg.addColorStop(0.6, '#d9451c');
        cg.addColorStop(1, '#3a1a14');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(0, 2, 16, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -5); ctx.lineTo(14, 7);
      ctx.moveTo(14, -5); ctx.lineTo(-14, 7);
      ctx.stroke();
      ctx.strokeStyle = '#6f3e20';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      if (lit) {
        for (let i = 0; i < 6; i++) {
          const t = (time * 0.45 + i * 0.17) % 1;
          const sx = t * 34 + Math.sin(time * 1.8 + i * 1.5) * 8;
          const sy = -28 - t * 88;
          const sr = 8 + t * 18;
          ctx.fillStyle = `rgba(182, 198, 218, ${(1 - t) * 0.18})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }

        const flick = Math.sin(s.flamePhase * 2.2) * 3.8;
        ctx.beginPath();
        ctx.moveTo(-17, 4);
        ctx.quadraticCurveTo(-20, -14, -9 + flick * 0.5, -24);
        ctx.quadraticCurveTo(-5, -15, flick * 0.6, -38 - Math.abs(flick));
        ctx.quadraticCurveTo(8, -17, 11 + flick * 0.3, -25);
        ctx.quadraticCurveTo(19, -13, 17, 4);
        ctx.quadraticCurveTo(0, 11, -17, 4);
        ctx.closePath();
        ctx.fillStyle = '#eb4e1e';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-12, 3);
        ctx.quadraticCurveTo(-12, -15, flick * 0.4, -30);
        ctx.quadraticCurveTo(12, -15, 12, 3);
        ctx.quadraticCurveTo(0, 8, -12, 3);
        ctx.closePath();
        ctx.fillStyle = '#ff982e';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-6.5, 2);
        ctx.quadraticCurveTo(-4, -10, -flick * 0.3, -20);
        ctx.quadraticCurveTo(6, -10, 6.5, 2);
        ctx.closePath();
        ctx.fillStyle = '#fff5b0';
        ctx.fill();

        for (let i = 0; i < 28; i++) {
          const t = (time * 0.72 + i * 0.036) % 1;
          const ex = Math.sin(time * 2.6 + i * 1.7) * 30 + t * 48;
          const ey = -10 - t * 96 - (i % 3) * 8;
          const r = (1.6 + (i % 3) * 0.75) * (1 - t * 0.4);
          ctx.fillStyle = i % 3 === 0
            ? `rgba(255, 246, 172, ${(1 - t) * 0.98})`
            : i % 3 === 1
              ? `rgba(255, 178, 72, ${(1 - t) * 0.92})`
              : `rgba(255, 108, 42, ${(1 - t) * 0.88})`;
          ctx.beginPath();
          ctx.arc(ex, ey, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (s.type === 'windbreak') {
      ctx.save();
      ctx.rotate(s.angle || -0.35);
      drawRoundedRect(ctx, -36, -12, 72, 23, 5);
      ctx.fillStyle = '#627385';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawRoundedRect(ctx, -38, -17, 76, 9, 3);
      ctx.fillStyle = '#b06d3a';
      ctx.fill();
      ctx.stroke();
      for (const px of [-25, 0, 25]) {
        drawRoundedRect(ctx, px - 4, -20, 8, 32, 2);
        ctx.fillStyle = '#874f28';
        ctx.fill();
        ctx.stroke();
      }
      drawRoundedRect(ctx, -32, -18, 64, 4.5, 2);
      ctx.fillStyle = '#eef6fc';
      ctx.fill();
      ctx.restore();
    } else if (s.type === 'spike_palings') {
      ctx.save();
      ctx.rotate(s.angle || 0.25);
      drawRoundedRect(ctx, -32, 0, 64, 9, 3);
      ctx.fillStyle = '#734321';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      for (const sx of [-24, -12, 0, 12, 24]) {
        ctx.beginPath();
        ctx.moveTo(sx - 4.6, 11);
        ctx.lineTo(sx, -22);
        ctx.lineTo(sx + 4.6, 11);
        ctx.closePath();
        ctx.fillStyle = '#c27e46';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - 2.8, -12);
        ctx.lineTo(sx, -22);
        ctx.lineTo(sx + 2.8, -12);
        ctx.closePath();
        ctx.fillStyle = '#f04f4f';
        ctx.fill();
      }
      ctx.restore();
    } else if (s.type === 'drying_rack') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-25, 13); ctx.lineTo(-18, -20);
      ctx.moveTo(25, 13); ctx.lineTo(18, -20);
      ctx.moveTo(-25, -17); ctx.lineTo(25, -17);
      ctx.stroke();
      ctx.strokeStyle = '#a36535';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      for (const hx of [-11, 0, 11]) {
        ctx.beginPath();
        ctx.ellipse(hx, -4, 5.2, 9.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#cc5036';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    } else if (s.type === 'snare_trap') {
      ctx.strokeStyle = '#d9b57e';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      drawRoundedRect(ctx, -18, -6, 6, 15, 2);
      ctx.fillStyle = '#8d562d';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawOutlinedCircle(ctx, 1, 2, 4.2, '#f04668', INK, 1.4);
    } else if (s.type === 'pitfall_trap') {
      ctx.beginPath();
      ctx.ellipse(0, 2, 22, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1b2634';
      ctx.fill();
      ctx.strokeStyle = '#9db4c8';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      for (const sx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(sx - 3, 6); ctx.lineTo(sx, -7); ctx.lineTo(sx + 3, 6);
        ctx.closePath();
        ctx.fillStyle = '#d49052';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else if (s.type === 'smoke_totem') {
      drawRoundedRect(ctx, -5, -34, 10, 46, 3);
      ctx.fillStyle = '#7c4c2a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      // Antler crown & glowing sage censer
      ctx.strokeStyle = '#dce8f2';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -30); ctx.lineTo(-14, -42);
      ctx.moveTo(4, -30); ctx.lineTo(14, -42);
      ctx.stroke();
      drawOutlinedCircle(ctx, 0, -24, 6.5, '#5ce6c8', INK, 1.8);
      for (let i = 0; i < 4; i++) {
        const t = (time * 0.5 + i * 0.25) % 1;
        ctx.fillStyle = `rgba(110, 240, 215, ${(1 - t) * 0.34})`;
        ctx.beginPath();
        ctx.arc(Math.sin(time * 2 + i) * 9, -30 - t * 38, 4 + t * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.type === 'ice_still') {
      drawRoundedRect(ctx, -16, -6, 32, 18, 4);
      ctx.fillStyle = '#697e92';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -6); ctx.lineTo(0, -26); ctx.lineTo(14, -6);
      ctx.closePath();
      ctx.fillStyle = '#7ad4ec';
      ctx.fill();
      ctx.stroke();
    } else if (s.type === 'tanning_frame') {
      ctx.strokeStyle = '#995c2e';
      ctx.lineWidth = 4.2;
      ctx.strokeRect(-18, -22, 36, 32);
      ctx.beginPath();
      ctx.moveTo(-13, -17); ctx.lineTo(13, -17); ctx.lineTo(15, 5); ctx.lineTo(0, 1); ctx.lineTo(-15, 5);
      ctx.closePath();
      ctx.fillStyle = '#cbb49a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (s.type === 'snowshoe_rack') {
      ctx.strokeStyle = '#8b5228';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, 12); ctx.lineTo(-16, -18); ctx.lineTo(16, -18); ctx.lineTo(16, 12);
      ctx.stroke();
      for (const ox of [-7, 7]) {
        ctx.beginPath();
        ctx.ellipse(ox, -4, 5.5, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#d9b37c';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }
    } else if (s.type === 'signal_cairn' || s.type === 'signal_brazier') {
      const lit = s.fuel > 2;
      if (lit) {
        const pulse = 1 + Math.sin(s.flamePhase * 1.4) * 0.06;
        const glow = ctx.createRadialGradient(0, -24, 8, 0, -24, 74 * pulse);
        glow.addColorStop(0, 'rgba(255, 206, 86, 0.34)');
        glow.addColorStop(0.55, 'rgba(255, 126, 38, 0.14)');
        glow.addColorStop(1, 'rgba(255, 96, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -24, 74 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      drawRoundedRect(ctx, -26, 2, 52, 16, 6);
      ctx.fillStyle = '#536578';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      drawRoundedRect(ctx, -21, -8, 42, 13, 5);
      ctx.fillStyle = '#6c7e90';
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = lit ? '#ffda78' : '#7b9ab2';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -5); ctx.lineTo(-6, 4); ctx.lineTo(0, 12); ctx.lineTo(6, 4); ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-21, -21); ctx.lineTo(21, -21); ctx.lineTo(15, -6); ctx.lineTo(-15, -6);
      ctx.closePath();
      ctx.fillStyle = '#25303c';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      if (lit) {
        const f = Math.sin(s.flamePhase * 2.4) * 4.2;
        ctx.beginPath();
        ctx.moveTo(-17, -21);
        ctx.quadraticCurveTo(-18, -46, f * 0.5, -62 - Math.abs(f));
        ctx.quadraticCurveTo(18, -45, 17, -21);
        ctx.closePath();
        ctx.fillStyle = '#ff7d24';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-9, -21);
        ctx.quadraticCurveTo(-7, -38, -f * 0.3, -48);
        ctx.quadraticCurveTo(8, -38, 9, -21);
        ctx.closePath();
        ctx.fillStyle = '#fff5aa';
        ctx.fill();

        for (let i = 0; i < 12; i++) {
          const t = (time * 0.95 + i * 0.085) % 1;
          const sx = Math.sin(time * 3.1 + i * 1.8) * 14 + t * 22;
          const sy = -32 - t * 84;
          ctx.fillStyle = `rgba(255, 224, 120, ${(1 - t) * 0.95})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.3 * (1 - t * 0.3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (s.type === 'aurora_resonator') {
      // AURORA RESONATOR — forged basalt base + hovering glowing cyan crystal spire!
      drawRoundedRect(ctx, -20, 0, 40, 14, 5);
      ctx.fillStyle = '#485a6e';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      const hover = Math.sin(time * 3.2) * 3;
      ctx.beginPath();
      ctx.moveTo(0, -44 + hover);
      ctx.lineTo(13, -18 + hover);
      ctx.lineTo(0, 0 + hover);
      ctx.lineTo(-13, -18 + hover);
      ctx.closePath();
      ctx.fillStyle = '#7cf2ff';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130, 255, 224, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, -18 + hover, 22, 8, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.type === 'supply_cache' || s.type === 'storage_crate') {
      drawRoundedRect(ctx, -19, -14, 38, 27, 4);
      ctx.fillStyle = '#b9773f';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = '#3b4754';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-19, -3); ctx.lineTo(19, -3);
      ctx.stroke();
      drawOutlinedCircle(ctx, 0, -3, 3.8, '#f5c656', INK, 1.4);
    } else if (s.type === 'lantern_post' || s.type === 'watch_lantern') {
      drawRoundedRect(ctx, -4, -32, 8, 44, 2.5);
      ctx.fillStyle = '#734423';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawRoundedRect(ctx, -5.5, -35, 11, 5, 2);
      ctx.fillStyle = sunLight > 0.65 ? '#f5f9fc' : '#c8daea';
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(2, -28);
      ctx.lineTo(15, -28);
      ctx.lineTo(15, -21);
      ctx.moveTo(4, -20);
      ctx.lineTo(11, -28);
      ctx.stroke();
      const lg = ctx.createRadialGradient(15, -14, 2, 15, -14, 32);
      lg.addColorStop(0, 'rgba(255, 228, 128, 0.72)');
      lg.addColorStop(0.55, 'rgba(255, 152, 48, 0.22)');
      lg.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(15, -14, 32, 0, Math.PI * 2);
      ctx.fill();
      drawRoundedRect(ctx, 9, -21, 12, 14, 3);
      ctx.fillStyle = '#ffdf78';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = '#364454';
      ctx.fillRect(8, -23, 14, 3.2);
      ctx.fillRect(8, -8, 14, 3.0);
      ctx.fillStyle = '#fff9d2';
      ctx.beginPath();
      ctx.arc(15, -14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawRoundedRect(ctx, -16, -14, 32, 26, 6);
      ctx.fillStyle = '#8c5e3a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawOutlinedCircle(ctx, 0, -2, 6, '#ff9c3d', INK, 1.5);
    }

    if (s.maxFuel > 0) {
      const pct = Math.max(0, Math.min(1, s.fuel / s.maxFuel));
      // Only show fuel bar when fire actually needs stoking (< 72%) — keeps hero cover clean of stray bars!
      if (pct < 0.72) {
        drawRoundedRect(ctx, -21, 24, 42, 6.5, 3);
        ctx.fillStyle = '#151f2b';
        ctx.fill();
        drawRoundedRect(ctx, -20, 25, 40 * pct, 4.5, 2);
        ctx.fillStyle = pct > 0.35 ? '#ffa43b' : '#f25252';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawCreature(ctx, c, time) {
    ctx.save();
    ctx.translate(c.x, c.y);

    // Bold crimson/cyan lunge telegraph cone + motion trail
    if (c.hostile && (c.state === 'telegraph' || c.state === 'lunge')) {
      const prog = c.state === 'lunge' ? 1 : c.telegraphProgress;
      const isIce = c.type === 'frost_stag' || c.type === 'ice_wraith';
      const coneLen = c.type === 'frost_stag' ? 190 : 128;
      const spread = c.type === 'frost_stag' ? 0.36 : 0.28;
      ctx.save();
      ctx.rotate(c.lungeAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, coneLen, -spread, spread);
      ctx.closePath();
      ctx.fillStyle = isIce
        ? `rgba(82, 224, 255, ${0.15 + prog * 0.22})`
        : `rgba(245, 56, 56, ${0.18 + prog * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = isIce
        ? `rgba(130, 246, 255, ${0.75 + prog * 0.25})`
        : `rgba(255, 96, 78, ${0.72 + prog * 0.28})`;
      ctx.lineWidth = 2.8;
      ctx.setLineDash([8, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, coneLen * prog, -spread, spread);
      ctx.closePath();
      ctx.fillStyle = isIce ? 'rgba(98, 232, 255, 0.28)' : 'rgba(255, 70, 56, 0.32)';
      ctx.fill();
      ctx.restore();
    }

    // Frost Stag Boss crystalline aurora shockwave rings & cracked ground ice fissures!
    if (c.type === 'frost_stag') {
      const pulse = 0.88 + Math.sin(time * 3.5) * 0.12;
      const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, 188 * pulse);
      aura.addColorStop(0, 'rgba(136, 250, 255, 0.54)');
      aura.addColorStop(0.45, 'rgba(72, 206, 255, 0.25)');
      aura.addColorStop(0.75, 'rgba(148, 108, 255, 0.15)');
      aura.addColorStop(1, 'rgba(72, 180, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 188 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Cracked radiating ground-ice shockwave fissures fracturing snow beneath hooves!
      ctx.strokeStyle = 'rgba(182, 252, 255, 0.78)';
      ctx.lineWidth = 2.0;
      for (let f = 0; f < 8; f++) {
        const ang = (f * Math.PI) / 4 + 0.22;
        const r1 = 22;
        const r2 = 64 + (f % 2) * 28;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, 16 + Math.sin(ang) * r1 * 0.52);
        ctx.lineTo(Math.cos(ang + 0.1) * (r2 * 0.55), 16 + Math.sin(ang + 0.1) * (r2 * 0.55) * 0.52);
        ctx.lineTo(Math.cos(ang) * r2, 16 + Math.sin(ang) * r2 * 0.52);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(154, 252, 255, 0.82)';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.ellipse(0, 12, 104 * pulse, 52 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(196, 152, 255, 0.56)';
      ctx.lineWidth = 1.9;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 12, 136 * pulse, 68 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 6; i++) {
        const a = time * 1.4 + (i * Math.PI) / 3;
        const ix = Math.cos(a) * 72;
        const iy = -24 + Math.sin(a) * 28;
        ctx.fillStyle = 'rgba(198, 254, 255, 0.94)';
        ctx.beginPath();
        ctx.moveTo(ix, iy - 7.5);
        ctx.lineTo(ix + 4.8, iy);
        ctx.lineTo(ix, iy + 7.5);
        ctx.lineTo(ix - 4.8, iy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Ice Wraith spectral frost mist halo
    if (c.type === 'ice_wraith') {
      const wg = ctx.createRadialGradient(0, -6, 6, 0, -6, 64);
      wg.addColorStop(0, 'rgba(130, 246, 255, 0.44)');
      wg.addColorStop(0.55, 'rgba(146, 114, 255, 0.2)');
      wg.addColorStop(1, 'rgba(82, 168, 255, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(0, -6, 64, 0, Math.PI * 2);
      ctx.fill();
    }

    // Contact shadow
    ctx.fillStyle = 'rgba(10, 18, 28, 0.38)';
    ctx.beginPath();
    ctx.ellipse(3, 12, c.radius * 1.35, c.radius * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    const facingLeft = Math.cos(c.angle) < -0.15;
    const stride = Math.sin(c.animPhase) * 5;

    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);

    if (c.type === 'camp_hound') {
      // LOYAL ALPINE CAMP HOUND — expressive husky posture, crimson-brass collar & protective bark wave!
      ctx.scale(1.22, 1.22);
      const wag = Math.sin(time * 9) * 4;

      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.quadraticCurveTo(-25, -16 + wag * 0.5, -16, -21 + wag * 0.4);
      ctx.quadraticCurveTo(-8, -14, -9, -1);
      ctx.closePath();
      ctx.fillStyle = '#e2ebf2';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 4); ctx.lineTo(-12, 14);
      ctx.moveTo(-3, 5); ctx.lineTo(-3, 15);
      ctx.moveTo(7, 4); ctx.lineTo(9, 14);
      ctx.moveTo(11, 3); ctx.lineTo(16, 13);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, 15.5, 9.2, -0.06, 0, Math.PI * 2);
      ctx.fillStyle = '#475c74';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(2, 3, 11.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f5ede0';
      ctx.fill();

      ctx.strokeStyle = '#e8612e';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(9, -7);
      ctx.lineTo(13, 4);
      ctx.stroke();
      drawOutlinedCircle(ctx, 13.5, 2.5, 2.1, '#ffd45e', INK, 0.8);

      drawOutlinedCircle(ctx, 15.5, -7, 8.4, '#475c74', INK, 2.0);
      ctx.beginPath();
      ctx.ellipse(18.5, -5, 6.4, 4.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f7f0e4';
      ctx.fill();
      drawOutlinedCircle(ctx, 23.5, -6, 2.0, INK, INK, 0);
      drawOutlinedCircle(ctx, 16.5, -9, 1.9, '#ffe285', INK, 0.8);

      // Twin perked husky ears
      ctx.beginPath();
      ctx.moveTo(9.5, -13); ctx.lineTo(10.5, -21.5); ctx.lineTo(15, -13);
      ctx.closePath();
      ctx.fillStyle = '#475c74';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14.5, -12.5); ctx.lineTo(17, -20.5); ctx.lineTo(19, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (c.barkAlert) {
        ctx.fillStyle = 'rgba(232, 246, 255, 0.56)';
        ctx.beginPath();
        ctx.arc(28, -9, 4.2, 0, Math.PI * 2);
        ctx.arc(34, -12, 3.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffd258';
        ctx.lineWidth = 2.4;
        for (const r of [10, 17, 23]) {
          ctx.beginPath();
          ctx.arc(24, -8, r, -0.58, 0.48);
          ctx.stroke();
        }
      }
    } else if (c.type === 'timber_wolf' || c.type === 'alpha_direwolf') {
      const isAlpha = c.type === 'alpha_direwolf';
      const sc = isAlpha ? 1.52 : 1.3;
      ctx.scale(sc, sc);
      const isPouncing = c.state === 'telegraph' || c.state === 'lunge';
      if (isPouncing) ctx.rotate(-0.12); // dynamic arched pounce angle!

      // Motion-blur lunge streak + kicked-up snow-spray powder behind leaping paws
      if (isPouncing) {
        ctx.strokeStyle = isAlpha ? 'rgba(255, 86, 72, 0.42)' : 'rgba(216, 238, 255, 0.42)';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, -6); ctx.lineTo(-50, -3);
        ctx.moveTo(-20, 4); ctx.lineTo(-44, 7);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(232, 246, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(-24, 14, 6.2, 0, Math.PI * 2);
      ctx.arc(-33, 11, 4.4, 0, Math.PI * 2);
      ctx.arc(-16, 16, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Layered silver-frost & charcoal wolf tail
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.quadraticCurveTo(-34, -15 + stride * 0.4, -39, -2);
      ctx.quadraticCurveTo(-31, 9, -15, 4);
      ctx.closePath();
      ctx.fillStyle = isAlpha ? '#7d98b2' : '#cadced';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Dynamic arched pouncing lupine legs (back leg pushing off, front claws reaching!)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 3); ctx.lineTo(-24 - stride * 0.5, 16);
      ctx.moveTo(-8, 5); ctx.lineTo(-13 + stride * 0.4, 17);
      ctx.moveTo(9, 4); ctx.lineTo(18 - stride * 0.4, 15);
      ctx.moveTo(14, 1); ctx.lineTo(28 + stride * 0.5, 10);
      ctx.stroke();
      ctx.strokeStyle = isAlpha ? '#2f3f52' : '#5c7896';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Layered shaded muscular torso with bristling dorsal spine hackles!
      ctx.beginPath();
      ctx.moveTo(-19, 3);
      ctx.quadraticCurveTo(-15, -10, -2, -10);
      ctx.lineTo(2, -15);
      ctx.lineTo(6, -11);
      ctx.lineTo(10, -16);
      ctx.lineTo(15, -9);
      ctx.quadraticCurveTo(19, -4, 16, 6);
      ctx.quadraticCurveTo(5, 8.5, -5, 7);
      ctx.quadraticCurveTo(-14, 8, -19, 3);
      ctx.closePath();
      const coatGrad = ctx.createLinearGradient(0, -16, 0, 9);
      if (c.hitFlash > 0.2) {
        coatGrad.addColorStop(0, '#fff4d8');
        coatGrad.addColorStop(1, '#ffe0a8');
      } else if (isAlpha) {
        coatGrad.addColorStop(0, '#465d78');
        coatGrad.addColorStop(0.5, '#1d2838');
        coatGrad.addColorStop(1, '#101824');
      } else {
        coatGrad.addColorStop(0, '#7896b5');
        coatGrad.addColorStop(0.55, '#46617f');
        coatGrad.addColorStop(1, '#26384d');
      }
      ctx.fillStyle = coatGrad;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Lighter pale-silver belly & rib fur shading
      ctx.beginPath();
      ctx.ellipse(-2, 4, 11, 3.2, 0.08, 0, Math.PI * 2);
      ctx.fillStyle = isAlpha ? 'rgba(148, 174, 198, 0.42)' : 'rgba(220, 236, 248, 0.55)';
      ctx.fill();

      // Shaggy multi-layered jagged frost-mane ruff around shoulders
      ctx.beginPath();
      ctx.moveTo(2, -11);
      ctx.lineTo(9, -17);
      ctx.lineTo(13, -11);
      ctx.lineTo(19, -12);
      ctx.lineTo(20, -2);
      ctx.lineTo(13, 8.5);
      ctx.lineTo(6, 5);
      ctx.lineTo(1, 2);
      ctx.closePath();
      const maneGrad = ctx.createLinearGradient(4, -17, 16, 8);
      maneGrad.addColorStop(0, isAlpha ? '#b6cce0' : '#eef6fc');
      maneGrad.addColorStop(1, isAlpha ? '#647d96' : '#9eb8cf');
      ctx.fillStyle = maneGrad;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Fierce snarling wolf head, open crimson maw & gleaming upper + lower fangs!
      ctx.beginPath();
      ctx.moveTo(11, -13);
      ctx.lineTo(31, -7.5);
      ctx.lineTo(30, -2);
      ctx.lineTo(20, -0.5);
      ctx.lineTo(28, 5.5);
      ctx.lineTo(13, 5.5);
      ctx.closePath();
      ctx.fillStyle = coatGrad;
      ctx.fill();
      ctx.stroke();

      // Dark crimson inner snarling mouth + sharp white upper & lower fangs
      ctx.fillStyle = '#6e1820';
      ctx.beginPath();
      ctx.moveTo(20, -0.5); ctx.lineTo(29, -1.5); ctx.lineTo(26.5, 4.2); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(22.5, -1.2); ctx.lineTo(24, 3.0); ctx.lineTo(25.6, -1.2);
      ctx.moveTo(26.2, -1.4); ctx.lineTo(27.5, 2.2); ctx.lineTo(28.8, -1.5);
      ctx.moveTo(22, 4.2); ctx.lineTo(23.5, 1.4); ctx.lineTo(24.8, 4.4);
      ctx.closePath();
      ctx.fill();

      // Billowing frost-breath vapor plume
      const bPulse = Math.sin(time * 4.5 + c.id) * 1.5;
      ctx.fillStyle = 'rgba(224, 245, 255, 0.54)';
      ctx.beginPath();
      ctx.arc(34, -1 + bPulse * 0.4, 4.5, 0, Math.PI * 2);
      ctx.arc(40, -3 + bPulse * 0.6, 5.8, 0, Math.PI * 2);
      ctx.arc(47, -5 + bPulse, 4.0, 0, Math.PI * 2);
      ctx.fill();

      // Twin sharp laid-back predator ears
      ctx.beginPath();
      ctx.moveTo(10, -12); ctx.lineTo(9.5, -22.5); ctx.lineTo(16, -12);
      ctx.closePath();
      ctx.fillStyle = isAlpha ? '#1d2838' : '#46617f';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15, -11); ctx.lineTo(17.5, -21); ctx.lineTo(20.5, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing amber/crimson eye + dramatic emissive motion streak!
      const eyeColor = isAlpha ? '#ff3636' : '#ffd84a';
      ctx.strokeStyle = isAlpha ? 'rgba(255, 62, 54, 0.72)' : 'rgba(255, 218, 72, 0.68)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(19, -7.5);
      ctx.lineTo(8, -9.5);
      ctx.stroke();
      ctx.fillStyle = isAlpha ? 'rgba(255, 64, 64, 0.46)' : 'rgba(255, 216, 72, 0.42)';
      ctx.beginPath();
      ctx.arc(19.5, -7.5, 6.8, 0, Math.PI * 2);
      ctx.fill();
      drawOutlinedCircle(ctx, 19.5, -7.5, 2.9, eyeColor, INK, 1.0);
    } else if (c.type === 'frost_stag') {
      // TOWERING TRANSLUCENT GLACIER-ICE FROST STAG BOSS — sculpted crystalline facets, aurora runes & mist hooves!
      ctx.scale(1.9, 1.9);

      // Billowing frost mist swirling around sharp crystalline hooves
      ctx.fillStyle = 'rgba(176, 246, 255, 0.42)';
      for (const hx of [-17, -5, 12, 20]) {
        ctx.beginPath();
        ctx.ellipse(hx, 24, 7.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tall sculpted crystalline glacier-ice legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 5); ctx.lineTo(-18 - stride * 0.4, 15); ctx.lineTo(-16 - stride * 0.5, 24);
      ctx.moveTo(-6, 6); ctx.lineTo(-7 + stride * 0.4, 15); ctx.lineTo(-5 + stride * 0.5, 25);
      ctx.moveTo(10, 5); ctx.lineTo(13 - stride * 0.4, 14); ctx.lineTo(12 - stride * 0.5, 24);
      ctx.moveTo(16, 4); ctx.lineTo(21 + stride * 0.4, 14); ctx.lineTo(20 + stride * 0.5, 23);
      ctx.stroke();
      ctx.strokeStyle = '#6adcf2';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Sculpted angular translucent glacier-ice stag torso (NOT a flat oval!)
      ctx.beginPath();
      ctx.moveTo(-26, 2);
      ctx.lineTo(-22, -9);
      ctx.lineTo(-6, -12);
      ctx.lineTo(10, -16);
      ctx.lineTo(22, -6);
      ctx.lineTo(18, 8);
      ctx.lineTo(2, 10);
      ctx.lineTo(-16, 11);
      ctx.closePath();
      const stagGrad = ctx.createLinearGradient(-22, -16, 22, 12);
      if (c.hitFlash > 0.2) {
        stagGrad.addColorStop(0, '#ffffff');
        stagGrad.addColorStop(1, '#c8f8ff');
      } else {
        stagGrad.addColorStop(0, '#a8f4ff');
        stagGrad.addColorStop(0.32, '#2d8db8');
        stagGrad.addColorStop(0.7, '#143f66');
        stagGrad.addColorStop(1, '#0b1e36');
      }
      ctx.fillStyle = stagGrad;
      ctx.fill();
      ctx.strokeStyle = '#a4f8ff';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Translucent ice facet highlight plane along upper spine & shoulder crest
      ctx.beginPath();
      ctx.moveTo(-21, -8);
      ctx.lineTo(-6, -11);
      ctx.lineTo(10, -15);
      ctx.lineTo(18, -7);
      ctx.lineTo(4, -2);
      ctx.lineTo(-14, -1);
      ctx.closePath();
      ctx.fillStyle = 'rgba(204, 252, 255, 0.38)';
      ctx.fill();

      // Luminous emerald-aurora rune veins pulsing inside crystal flank
      ctx.strokeStyle = 'rgba(104, 255, 224, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, -4); ctx.lineTo(-7, 2); ctx.lineTo(-2, -5); ctx.lineTo(5, 3); ctx.lineTo(11, -3);
      ctx.stroke();

      // Jagged frosted ice-crystal mane crest
      ctx.beginPath();
      ctx.moveTo(4, -13);
      ctx.lineTo(11, -22);
      ctx.lineTo(15, -14);
      ctx.lineTo(21, -20);
      ctx.lineTo(22, -4);
      ctx.lineTo(14, 7);
      ctx.lineTo(7, 3);
      ctx.closePath();
      ctx.fillStyle = 'rgba(130, 236, 255, 0.65)';
      ctx.fill();
      ctx.strokeStyle = '#d4feff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Sculpted angular frost-crystal stag neck & noble horned skull
      ctx.beginPath();
      ctx.moveTo(9, -5);
      ctx.lineTo(16, -28);
      ctx.lineTo(34, -21);
      ctx.lineTo(31, -13);
      ctx.lineTo(20, -13);
      ctx.lineTo(18, 4);
      ctx.closePath();
      const headGrad = ctx.createLinearGradient(12, -28, 32, -10);
      headGrad.addColorStop(0, '#72e6ff');
      headGrad.addColorStop(1, '#1a4a70');
      ctx.fillStyle = headGrad;
      ctx.fill();
      ctx.strokeStyle = '#aef8ff';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Colossal branching crystalline aurora-rune antlers!
      ctx.save();
      ctx.strokeStyle = 'rgba(72, 255, 222, 0.48)';
      ctx.lineWidth = 10.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(17, -26); ctx.lineTo(6, -52); ctx.lineTo(-8, -62);
      ctx.moveTo(10, -41); ctx.lineTo(21, -55);
      ctx.moveTo(12, -34); ctx.lineTo(-3, -42);
      ctx.moveTo(21, -26); ctx.lineTo(31, -53); ctx.lineTo(44, -62);
      ctx.moveTo(26, -39); ctx.lineTo(41, -46);
      ctx.moveTo(24, -45); ctx.lineTo(30, -61);
      ctx.stroke();

      ctx.strokeStyle = '#dcffff';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();

      // Radiant glowing aurora eye
      ctx.fillStyle = 'rgba(142, 252, 255, 0.56)';
      ctx.beginPath();
      ctx.arc(24, -20, 7.2, 0, Math.PI * 2);
      ctx.fill();
      drawOutlinedCircle(ctx, 24, -20, 3.6, '#ffffff', '#68f0ff', 1.2);
    } else if (c.type === 'ice_wraith') {
      // HAUNTING HOODED ALPINE WRAITH — jagged tattered frost shroud, crown of ice shards & spectral trail!
      const floatY = Math.sin(time * 3.6 + c.id) * 4.5;
      ctx.translate(0, floatY);
      ctx.scale(1.42, 1.42);

      // Eerie trailing aurora-frost mist ribbons sweeping behind
      ctx.strokeStyle = 'rgba(116, 242, 255, 0.55)';
      ctx.lineWidth = 2.6;
      for (let t = 0; t < 4; t++) {
        ctx.beginPath();
        ctx.moveTo(-8, -14 + t * 9);
        ctx.bezierCurveTo(-22, -18 + t * 9, -30, -4 + t * 8, -42, -10 + t * 10);
        ctx.stroke();
      }

      // Sharp angular gothic tattered cloak tapering to wispy jagged tail (ZERO rounded Pac-Man shape!)
      ctx.beginPath();
      ctx.moveTo(-2, -38); // razor pointed cowl apex
      ctx.lineTo(12, -26);
      ctx.lineTo(18, -12);
      ctx.lineTo(11, 2);
      ctx.lineTo(16, 15);
      ctx.lineTo(5, 8);
      ctx.lineTo(-4, 24);  // long jagged spectral tail spike
      ctx.lineTo(-10, 9);
      ctx.lineTo(-22, 18); // torn trailing cloak edge
      ctx.lineTo(-14, 0);
      ctx.lineTo(-20, -14);
      ctx.lineTo(-11, -27);
      ctx.closePath();
      const wg = ctx.createLinearGradient(0, -38, 0, 24);
      wg.addColorStop(0, '#0d1b32');
      wg.addColorStop(0.38, '#1e4e7a');
      wg.addColorStop(0.75, '#4ec8f0');
      wg.addColorStop(1, 'rgba(136, 102, 255, 0.16)');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = '#9ef4ff';
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // Floating jagged ice-crystal crown spikes orbiting hood
      ctx.fillStyle = '#d4feff';
      for (const [cx, cy, ang] of [[-12, -32, -0.45], [0, -43, 0], [13, -31, 0.45]]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, -7); ctx.lineTo(2.6, 0); ctx.lineTo(0, 4); ctx.lineTo(-2.6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Glowing spectral diamond rune core in chest
      ctx.beginPath();
      ctx.moveTo(2, -11); ctx.lineTo(7, -3); ctx.lineTo(2, 5); ctx.lineTo(-3, -3); ctx.closePath();
      ctx.fillStyle = 'rgba(148, 255, 244, 0.85)';
      ctx.fill();

      // Reaching skeletal frost-clawed arms
      ctx.strokeStyle = '#b4fbff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(10, -10); ctx.lineTo(23, -7); ctx.lineTo(29, -12);
      ctx.moveTo(23, -7); ctx.lineTo(30, -5);
      ctx.moveTo(23, -7); ctx.lineTo(28, -1);
      ctx.stroke();

      // Deep shadowed angular hood void + piercing narrow ice-cyan eye slits
      ctx.beginPath();
      ctx.moveTo(-5, -27);
      ctx.lineTo(4, -31);
      ctx.lineTo(11, -21);
      ctx.lineTo(5, -13);
      ctx.lineTo(-5, -16);
      ctx.closePath();
      ctx.fillStyle = '#050c17';
      ctx.fill();

      ctx.fillStyle = '#aefeff';
      ctx.beginPath();
      ctx.moveTo(-1, -22); ctx.lineTo(3.2, -20.5); ctx.lineTo(0, -19.5); ctx.closePath();
      ctx.moveTo(8.5, -22); ctx.lineTo(4.6, -20.5); ctx.lineTo(7.8, -19.5); ctx.closePath();
      ctx.fill();
    } else if (c.type === 'cave_bear') {
      ctx.scale(1.5, 1.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#4a3a32';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawOutlinedCircle(ctx, 18, -5, 9, '#4a3a32', INK, 2.0);
      drawOutlinedCircle(ctx, 21, -7, 2.4, '#ff6858', INK, 0.8);
    } else if (c.type === 'caribou') {
      ctx.scale(1.3, 1.3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#9c8a74';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawOutlinedCircle(ctx, 15, -10, 6.5, '#b8a58e', INK, 1.9);
      ctx.strokeStyle = '#e8dcc8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(14, -15); ctx.lineTo(10, -26);
      ctx.moveTo(16, -15); ctx.lineTo(22, -25);
      ctx.stroke();
    } else if (c.type === 'snow_lynx') {
      ctx.scale(1.15, 1.15);
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#cfdbe6';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      drawOutlinedCircle(ctx, 14, -5, 6.5, '#d9e4ee', INK, 1.9);
      drawOutlinedCircle(ctx, 16, -6, 2.0, '#72f0d4', INK, 0.8);
    } else if (c.type === 'ravener_owl') {
      const flap = Math.sin(time * 12) * 8;
      ctx.beginPath();
      ctx.moveTo(-22, -6 + flap); ctx.quadraticCurveTo(0, -14, 22, -6 + flap);
      ctx.lineTo(0, 8); ctx.closePath();
      ctx.fillStyle = '#334254';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawOutlinedCircle(ctx, 4, -5, 5.5, '#e8eef4', INK, 1.6);
      drawOutlinedCircle(ctx, 6, -6, 2.0, '#ffae38', INK, 0.6);
    } else if (c.type === 'glaciation_stalker') {
      ctx.scale(1.45, 1.45);
      ctx.beginPath();
      ctx.moveTo(-18, 4); ctx.lineTo(-8, -14); ctx.lineTo(12, -12); ctx.lineTo(22, 0); ctx.lineTo(10, 10); ctx.lineTo(-14, 9);
      ctx.closePath();
      ctx.fillStyle = '#244866';
      ctx.fill();
      ctx.strokeStyle = '#8ef4ff';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawOutlinedCircle(ctx, 14, -4, 3.0, '#88f8ff', INK, 0.8);
    } else if (c.type === 'snow_hare') {
      const hopY = c.state === 'trapped' ? 0 : -Math.abs(Math.sin(c.animPhase)) * 5;
      ctx.translate(0, hopY);
      drawOutlinedCircle(ctx, -11, 1, 5, '#ffffff', INK, 1.6);
      ctx.beginPath();
      ctx.ellipse(0, 1, 11, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f6fbff';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(5, -11, 3, 8, 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#f6fbff';
      ctx.fill();
      ctx.stroke();
      drawOutlinedCircle(ctx, 9, -1, 1.9, '#263442', INK, 0);
    } else {
      // Ptarmigan snow grouse
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 7.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#eef5fa';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      drawOutlinedCircle(ctx, 8, -4, 4.5, '#f6fafd', INK, 1.6);
      drawOutlinedCircle(ctx, 10, -5, 1.5, '#e04f4f', INK, 0);
    }

    ctx.restore();

    if (c.hp < c.maxHp && !c.companion) {
      drawRoundedRect(ctx, -22, -c.radius - 16, 44, 6.5, 3);
      ctx.fillStyle = '#151e29';
      ctx.fill();
      drawRoundedRect(ctx, -21, -c.radius - 15, 42 * Math.max(0, c.hp / c.maxHp), 4.5, 2);
      ctx.fillStyle = '#ef5555';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawSurvivor(ctx, state, time) {
    const { player } = state;
    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.torchTimer > 0) {
      const pulse = 1 + Math.sin(time * 9) * 0.06;
      const tg = ctx.createRadialGradient(18, -8, 6, 18, -8, 165 * pulse);
      tg.addColorStop(0, 'rgba(255, 206, 92, 0.56)');
      tg.addColorStop(0.55, 'rgba(255, 126, 38, 0.22)');
      tg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(18, -8, 165 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Contact shadow
    ctx.fillStyle = 'rgba(10, 18, 28, 0.4)';
    ctx.beginPath();
    ctx.ellipse(3, 17, 25, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dramatic fiery Torch-Ward crescent swing arc OR steel axe/spear slash!
    if (player.swingAnim > 0 || player.torchArc) {
      const p = player.torchArc ? 0.92 : player.swingAnim / 0.24;
      const ang = player.torchArc ? player.angle : player.swingAngle;
      ctx.save();
      ctx.rotate(ang);
      if (player.torchTimer > 0) {
        // Outer blazing amber flame swoosh
        ctx.strokeStyle = `rgba(255, 130, 34, ${p * 0.65})`;
        ctx.lineWidth = 18 * p;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(4, -4, 62, -1.05, 0.92);
        ctx.stroke();

        // Inner bright white-gold fire ribbon
        ctx.strokeStyle = `rgba(255, 240, 152, ${p * 0.95})`;
        ctx.lineWidth = 7 * p;
        ctx.beginPath();
        ctx.arc(4, -4, 62, -0.95, 0.85);
        ctx.stroke();

        // Sparks flung off torch arc
        for (let k = 0; k < 7; k++) {
          const sa = -0.85 + k * 0.28;
          const sr = 58 + (k % 3) * 10;
          ctx.fillStyle = k % 2 === 0 ? '#fff5b0' : '#ff9c38';
          ctx.beginPath();
          ctx.arc(4 + Math.cos(sa) * sr, -4 + Math.sin(sa) * sr, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = `rgba(255, 238, 182, ${p * 0.92})`;
        ctx.lineWidth = 8.5 * p;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 62, -0.95, 0.95);
        ctx.stroke();
      }
      ctx.restore();
    }

    const breathe = Math.sin(time * 3.1) * 0.8;
    const bob = Math.sin(player.walkCycle) * 2.4 + breathe;
    const facingLeft = Math.cos(player.angle) < -0.15;

    ctx.save();
    ctx.scale(1.36, 1.36);
    if (facingLeft) ctx.scale(-1, 1);

    // Tall laced expedition snow boots + gaiters
    const step = Math.sin(player.walkCycle) * 4.5;
    drawRoundedRect(ctx, -9.5 + step, 7, 8, 12, 3);
    ctx.fillStyle = '#33221a';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    drawRoundedRect(ctx, -9 + step, 6, 7, 4, 1.5);
    ctx.fillStyle = '#9c7856';
    ctx.fill();

    drawRoundedRect(ctx, 2 - step, 7, 8, 12, 3);
    ctx.fillStyle = '#33221a';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    drawRoundedRect(ctx, 2.5 - step, 6, 7, 4, 1.5);
    ctx.fillStyle = '#9c7856';
    ctx.fill();

    // Fluttering crimson-gold expedition scarf streaming behind shoulder
    const scarfWave = Math.sin(time * 6.5) * 3.4;
    ctx.beginPath();
    ctx.moveTo(-7, -10 + bob);
    ctx.quadraticCurveTo(-24, -12 + bob + scarfWave * 0.4, -33, -4 + bob + scarfWave);
    ctx.lineTo(-29, 2 + bob + scarfWave);
    ctx.quadraticCurveTo(-19, -4 + bob, -7, -4 + bob);
    ctx.closePath();
    ctx.fillStyle = '#d93a3a';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.strokeStyle = '#ffcf5c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-29, -1.5 + bob + scarfWave);
    ctx.lineTo(-26, 1 + bob + scarfWave);
    ctx.stroke();

    // Expedition backpack + rolled fur bedroll + strapped axe handle
    drawRoundedRect(ctx, -21, -13 + bob, 13, 22, 4);
    ctx.fillStyle = '#6e4529';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    drawRoundedRect(ctx, -22, -18 + bob, 14.5, 7, 3);
    ctx.fillStyle = '#e0c69a';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0c458';
    ctx.fillRect(-16, -4 + bob, 4.2, 3.2);

    // Broad-shouldered alpine ranger winter parka (heroic silhouette, NOT chibi circle!)
    ctx.beginPath();
    ctx.moveTo(-14.5, 9 + bob);
    ctx.lineTo(-13, -6 + bob);
    ctx.quadraticCurveTo(-11, -14 + bob, 0, -16 + bob);
    ctx.quadraticCurveTo(11, -14 + bob, 13, -5 + bob);
    ctx.lineTo(14.5, 9 + bob);
    ctx.closePath();
    const pg = ctx.createLinearGradient(-13, -14, 13, 9);
    pg.addColorStop(0, player.hurtFlash > 0.2 ? '#ff8a8a' : '#8f3d1c');
    pg.addColorStop(0.58, player.hurtFlash > 0.2 ? '#ff8a8a' : '#cf6730');
    pg.addColorStop(1, '#f49a4f');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Leather belt, brass buckle & diagonal satchel strap
    ctx.fillStyle = '#3d2416';
    ctx.fillRect(-13.5, 0 + bob, 27, 3.8);
    ctx.fillStyle = '#f0c458';
    ctx.fillRect(-1, -0.5 + bob, 5, 4.8);
    ctx.strokeStyle = '#3d2416';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-9, -12 + bob);
    ctx.lineTo(8, 2 + bob);
    ctx.stroke();

    // Warm hearth rim-light highlight along front parka edge
    ctx.strokeStyle = 'rgba(255, 228, 152, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10, -11 + bob);
    ctx.lineTo(13, 6 + bob);
    ctx.stroke();

    // Shearling fur hem
    drawRoundedRect(ctx, -14.5, 5 + bob, 29, 5.5, 2.5);
    ctx.fillStyle = '#f5e8d0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Sculpted fur-lined parka hood (tapered ranger cowl, NOT a giant lollipop ball!)
    ctx.beginPath();
    ctx.moveTo(-9, -12 + bob);
    ctx.quadraticCurveTo(-11, -25 + bob, 0, -28 + bob);
    ctx.quadraticCurveTo(11, -26 + bob, 11, -15 + bob);
    ctx.quadraticCurveTo(8, -9 + bob, -9, -12 + bob);
    ctx.closePath();
    ctx.fillStyle = '#c25726';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Fluffy shearling hood ruff & determined ranger profile
    ctx.beginPath();
    ctx.ellipse(4.5, -18.5 + bob, 7.6, 8.2, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#f5e8d0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(6.2, -18.5 + bob, 4.6, 5.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#eab892';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawOutlinedCircle(ctx, 8.4, -19.5 + bob, 1.4, INK, INK, 0);

    // Cold-air breath mist
    ctx.fillStyle = 'rgba(228, 244, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(14, -14.5 + bob, 3.2, 0, Math.PI * 2);
    ctx.arc(18.5, -16.5 + bob, 4.1, 0, Math.PI * 2);
    ctx.fill();

    // Held Resin Torch or Flint Cedar Axe/Spear
    if (player.torchTimer > 0) {
      ctx.save();
      ctx.translate(16.5, -6 + bob);
      ctx.rotate(player.torchArc ? 0.52 : 0.22);
      drawRoundedRect(ctx, -2.5, -10, 5, 22, 2);
      ctx.fillStyle = '#754423';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const fl = Math.sin(time * 13) * 2.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, -9);
      ctx.quadraticCurveTo(-6, -25, fl, -31);
      ctx.quadraticCurveTo(7.2, -24, 7.2, -9);
      ctx.closePath();
      ctx.fillStyle = '#ff8424';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -15, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = '#fff6b2';
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(14.5, -1 + bob);
      ctx.rotate(0.35 - player.swingAnim * 4.5);
      drawRoundedRect(ctx, -2.2, -15, 4.4, 25, 1.5);
      ctx.fillStyle = '#8d572e';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1, -14); ctx.lineTo(13, -17); ctx.lineTo(11, -5); ctx.lineTo(1, -7);
      ctx.closePath();
      ctx.fillStyle = '#b4c9db';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawImpactFlash(ctx, flash) {
    ctx.save();
    ctx.translate(flash.x, flash.y);
    const spikes = 8;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (Math.PI * i) / spikes;
      const r = i % 2 === 0 ? flash.radius : flash.radius * 0.42;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = flash.color || '#ffe478';
    ctx.fill();
    ctx.strokeStyle = '#ff4d36';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawBlueprintGhost(ctx, state, sunLight) {
    const bp = state.buildMode;
    if (!bp || !bp.active || !bp.structureType) return;
    const check = validatePlacement(bp.structureType, bp.worldX, bp.worldY, state.structures, state.world.nodes, state.player);
    ctx.save();
    ctx.translate(bp.worldX, bp.worldY);

    const ringColor = check.valid ? '#44e696' : '#f25858';
    const fillColor = check.valid ? 'rgba(68, 230, 150, 0.22)' : 'rgba(242, 88, 88, 0.24)';

    // Radial light-zone / vision ring for light/beacon structures
    if (
      bp.structureType === 'watchtower_brazier'
      || bp.structureType === 'signal_cairn'
      || bp.structureType === 'hearth'
      || bp.structureType === 'aurora_resonator'
    ) {
      const lightR = bp.structureType === 'watchtower_brazier' ? 168 : 148;
      const lg = ctx.createRadialGradient(0, 0, 20, 0, 0, lightR);
      lg.addColorStop(0, 'rgba(255, 208, 92, 0.18)');
      lg.addColorStop(0.75, 'rgba(255, 198, 82, 0.08)');
      lg.addColorStop(1, 'rgba(255, 198, 82, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 0, lightR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 204, 88, 0.85)';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, lightR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.globalAlpha = 0.88;
    drawStructure(ctx, {
      type: bp.structureType,
      x: 0,
      y: 0,
      radius: 28,
      hp: 210,
      maxHp: 210,
      fuel: 120,
      maxFuel: 130,
      heatRadius: 150,
      flamePhase: state.time * 4,
      angle: 0,
    }, state.time, sunLight);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawLightingAndAtmosphere(ctx, state, camX, camY, viewW, viewH, sunLight, dusk, zoom = 1.18) {
    const { structures, player, clock } = state;
    const isDawn = clock.hour >= 5.2 && clock.hour < 7.8;
    const isMorning = sunLight > 0.68 && !isDawn;
    const isDusk = dusk > 0.35 && !isDawn;
    const darkness = Math.max(0, (1 - sunLight) * 0.76);

    if (darkness > 0.04) {
      const { lightCanvas: lc, lightCtx: lctx, lw, lh } = ensureLightLayer(viewW, viewH);
      const sx = lw / viewW;
      const sy = lh / viewH;

      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, lw, lh);
      lctx.fillStyle = isDusk
        ? `rgba(18, 18, 42, ${darkness * 0.66})`
        : isDawn
          ? `rgba(28, 22, 42, ${darkness * 0.56})`
          : `rgba(6, 13, 26, ${Math.min(0.8, darkness)})`;
      lctx.fillRect(0, 0, lw, lh);

      lctx.globalCompositeOperation = 'destination-out';
      const punchLight = (wx, wy, radius, intensity = 1) => {
        const px = ((wx - camX) * zoom + viewW * 0.5) * sx;
        const py = ((wy - camY) * zoom + viewH * 0.5) * sy;
        const r = radius * zoom * sx;
        const g = lctx.createRadialGradient(px, py, r * 0.14, px, py, r);
        g.addColorStop(0, `rgba(0, 0, 0, ${intensity})`);
        g.addColorStop(0.55, `rgba(0, 0, 0, ${intensity * 0.7})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(px, py, r, 0, Math.PI * 2);
        lctx.fill();
      };

      // Keep mountain horizon & aurora clear
      const hGrad = lctx.createLinearGradient(0, 0, 0, lh * 0.25);
      hGrad.addColorStop(0, 'rgba(0, 0, 0, 0.94)');
      hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = hGrad;
      lctx.fillRect(0, 0, lw, lh * 0.25);

      punchLight(player.x, player.y, player.torchTimer > 0 ? 295 : 185, 0.96);
      for (const s of structures) {
        if ((s.lightRadius > 0 && (s.maxFuel <= 0 || s.fuel > 2)) || s.hasLantern) {
          const rad = s.lightRadius > 0 ? s.lightRadius * 1.24 : 145;
          punchLight(s.x, s.y, rad, 0.98);
        }
      }

      ctx.drawImage(lc, 0, 0, viewW, viewH);

      // Subtle ember-tip bloom strictly on active fire tongues
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of structures) {
        if (s.lightRadius > 0 && (s.maxFuel <= 0 || s.fuel > 2) && (s.type === 'hearth' || s.type === 'signal_cairn' || s.type === 'watchtower_brazier')) {
          const px = (s.x - camX) * zoom + viewW * 0.5;
          const yLift = s.type === 'watchtower_brazier' ? 62 : s.type === 'signal_cairn' ? 32 : 14;
          const py = ((s.y - yLift) - camY) * zoom + viewH * 0.5;
          const r = 58 * zoom;
          const g = ctx.createRadialGradient(px, py, 4, px, py, r);
          g.addColorStop(0, 'rgba(255, 202, 96, 0.26)');
          g.addColorStop(0.55, 'rgba(255, 130, 42, 0.09)');
          g.addColorStop(1, 'rgba(255, 90, 20, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Crisp slanted Golden-Apricot Morning Sunbeam Shafts
    if (isMorning) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const bx = viewW * (0.04 + i * 0.23);
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 150, 0);
        ctx.lineTo(bx + 455, viewH);
        ctx.lineTo(bx + 265, viewH);
        ctx.closePath();
        const sg = ctx.createLinearGradient(bx, 0, bx + 340, viewH * 0.84);
        sg.addColorStop(0, 'rgba(255, 224, 134, 0.30)');
        sg.addColorStop(0.52, 'rgba(255, 214, 130, 0.11)');
        sg.addColorStop(1, 'rgba(255, 214, 130, 0)');
        ctx.fillStyle = sg;
        ctx.fill();
      }
      ctx.restore();
    }

    // Multi-depth diagonal wind-driven snow streaks (foreground motion-blurred + soft background flurries!)
    const activeFlakes = Math.floor(72 + clock.squallIntensity * 155);
    const windSpeed = clock.weather.windSpeed;
    ctx.save();
    for (let i = 0; i < activeFlakes; i++) {
      const f = snowflakes[i];
      const isFg = i % 4 === 0;
      const drift = Math.sin(state.time * 1.6 + f.phase) * 16;
      const fx = ((f.x * viewW + state.time * (windSpeed * (isFg ? 3.2 : 1.8)) * f.speed + drift) % (viewW + 64)) - 32;
      const fy = ((f.y * viewH + state.time * (52 + windSpeed * (isFg ? 1.45 : 0.85)) * f.speed) % (viewH + 64)) - 32;
      if (clock.squallIntensity > 0.35 && (isFg || i % 3 === 1)) {
        const len = (isFg ? 18 : 9) + clock.squallIntensity * (isFg ? 24 : 11);
        const dy = len * 0.36;
        const grad = ctx.createLinearGradient(fx, fy, fx - len, fy - dy);
        grad.addColorStop(0, `rgba(240, 250, 255, ${isFg ? 0.56 : 0.28})`);
        grad.addColorStop(1, 'rgba(220, 242, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = isFg ? Math.max(1.8, f.size * 0.85) : Math.max(1.0, f.size * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx - len, fy - dy);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(244, 251, 255, ${isFg ? 0.52 : 0.30})`;
        ctx.beginPath();
        ctx.arc(fx, fy, f.size * (isFg ? 1.15 : 0.78), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Icy crystalline FROST VIGNETTE creeping in from corners during Blizzard Squalls
    if (clock.squallIntensity > 0.72) {
      const frostAlpha = Math.min(0.62, (clock.squallIntensity - 0.62) * 1.6);
      const vg = ctx.createRadialGradient(
        viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.32,
        viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.7,
      );
      vg.addColorStop(0, 'rgba(130, 224, 255, 0)');
      vg.addColorStop(0.68, `rgba(104, 212, 248, ${frostAlpha * 0.42})`);
      vg.addColorStop(1, `rgba(186, 242, 255, ${frostAlpha})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.strokeStyle = `rgba(218, 248, 255, ${frostAlpha * 0.85})`;
      ctx.lineWidth = 1.9;
      const corners = [
        [0, 0, 1, 1], [viewW, 0, -1, 1],
        [0, viewH, 1, -1], [viewW, viewH, -1, -1],
      ];
      for (const [cx, cy, sx, sy] of corners) {
        for (let k = 0; k < 6; k++) {
          const ang = 0.14 + k * 0.25;
          const len = 58 + (k % 2) * 34;
          const ex = cx + Math.cos(ang) * len * sx;
          const ey = cy + Math.sin(ang) * len * sy;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          const mx = cx + Math.cos(ang) * len * 0.62 * sx;
          const my = cy + Math.sin(ang) * len * 0.62 * sy;
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + Math.cos(ang + 0.5) * 18 * sx, my + Math.sin(ang + 0.5) * 18 * sy);
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + Math.cos(ang - 0.5) * 18 * sx, my + Math.sin(ang - 0.5) * 18 * sy);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawWorldCalloutsOverlay(ctx, state, camX, camY, viewW, viewH, zoom) {
    const toScreen = (wx, wy) => ({
      x: (wx - camX) * zoom + viewW * 0.5,
      y: (wy - camY) * zoom + viewH * 0.5,
    });

    // Blueprint label cleanly centered directly above structure flame (zero overlap on Hearth/Cauldron!)
    const bp = state.buildMode;
    if (bp && bp.active && bp.structureType) {
      const check = validatePlacement(bp.structureType, bp.worldX, bp.worldY, state.structures, state.world.nodes, state.player);
      const spec = STRUCTURE_SPECS[bp.structureType];
      const liftY = bp.structureType === 'watchtower_brazier' ? -114 : -86;
      const sp = toScreen(bp.worldX, bp.worldY + liftY);
      const text = check.valid
        ? (bp.previewBadge || `${bp.label.toUpperCase()} · ${spec?.counterLabel || 'CLICK TO PLACE'}`)
        : check.reason.toUpperCase();
      drawDiegeticPill(
        ctx,
        Math.min(viewW - 146, sp.x),
        sp.y,
        text,
        check.valid ? '#17754d' : '#8c2828',
        '#fff9ee',
        INK,
        12.5,
      );
    }

    // Creature telegraph pills + Camp Hound alert badge (suppressed in Shot 1 quietCallouts for zero clutter!)
    if (!state.quietCallouts) {
      for (const c of state.creatures) {
        if (c.hostile && c.state === 'telegraph') {
          const yOff = c.type === 'frost_stag' ? -112 : -c.radius - 28;
          const sp = toScreen(c.x, c.y + yOff);
          const txt = c.type === 'frost_stag'
            ? 'FROST SHOCKWAVE!'
            : c.type === 'ice_wraith'
              ? 'DREAD DRAIN!'
              : 'LUNGE!';
          const safeX = (sp.y < 212 && sp.x < 395) ? Math.max(sp.x, 386) : sp.x;
          drawDiegeticPill(ctx, safeX, sp.y, txt, c.type === 'ice_wraith' ? '#2c4fa8' : '#d93434', '#fff7ee', INK, 12.5);
        } else if (c.companion && c.barkAlert) {
          const sp = toScreen(c.x - 10, c.y + 34);
          drawDiegeticPill(ctx, sp.x, sp.y, c.intercepting ? 'HOUND INTERCEPT!' : 'HOUND ALERT!', '#c9781e', '#fff9ea', INK, 11.5);
        }
      }
    }

    // World diegetic badges
    for (const badge of state.worldBadges || []) {
      const sp = toScreen(badge.x, badge.y);
      drawDiegeticPill(ctx, sp.x, sp.y, badge.text, badge.bg, badge.fg || '#fff9ee', INK, badge.fontSize || 13.5);
    }

    // Floating pickup & damage bursts
    for (const f of state.floatingTexts) {
      const a = Math.min(1, (f.life / f.maxLife) * 1.6);
      const sp = toScreen(f.x, f.y);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${Math.round(21 * f.scale)}px "Trebuchet MS", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.strokeText(f.text, sp.x, sp.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sp.x, sp.y);
      ctx.restore();
    }
  }

  return {
    renderWorld(ctx, state, viewW, viewH) {
      const sunLight = getSunLightLevel(state.clock.hour);
      const dusk = getDuskFactor(state.clock.hour);
      const aurora = getAuroraIntensity(state.clock);
      const shakeX = state.shake > 0 ? Math.sin(state.time * 73) * state.shake : 0;
      const shakeY = state.shake > 0 ? Math.cos(state.time * 67) * state.shake : 0;
      const camX = state.camera.x + shakeX;
      const camY = state.camera.y + shakeY;
      const zoom = state.camera.zoom || 1.2;

      const worldViewW = viewW / zoom;
      const worldViewH = viewH / zoom;

      // 1. Painterly snowfield floor, drifts, pine-needle clearings, ground-bounce light & Cracked Tarn
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-worldViewW * 0.5, -worldViewH * 0.5);
      drawTerrainFloor(ctx, state, camX, camY, worldViewW, worldViewH, sunLight, dusk, state.time);
      ctx.restore();

      // 2. Alpine Mountain Skyline, Golden-Hour-Meets-Aurora Dusk & Aurora Curtains
      drawAlpineHorizon(ctx, state, viewW, viewH, sunLight, dusk, aurora, camX);

      // 3. Y-sorted foreground entities, trees, 18 camp structures & VFX
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-worldViewW * 0.5, -worldViewH * 0.5);

      ctx.save();
      ctx.translate(worldViewW * 0.5 - camX, worldViewH * 0.5 - camY);

      const drawables = [];
      const skyLineY = camY - worldViewH * 0.24;
      for (const n of state.world.nodes) {
        if (n.depleted) continue;
        const isTree = n.type === 'cedar' || n.type === 'resin_pine';
        if (!isTree && n.y < skyLineY) continue;
        if (isTree && n.y < skyLineY - 26) continue;
        // Never let a pine trunk peek behind top-right [C] CRAFT / [M] SFX buttons in Craft view!
        if (state.craftDrawerOpen) {
          const sx = (n.x - camX) * zoom + viewW * 0.5;
          const sy = (n.y - camY) * zoom + viewH * 0.5;
          if (sx > viewW - 210 && sy < 268) continue;
        }
        if (Math.abs(n.x - camX) < worldViewW * 0.72 && Math.abs(n.y - camY) < worldViewH * 0.72) {
          drawables.push({ y: n.y, draw: () => drawResourceNode(ctx, n, state.time, sunLight, state.structures) });
        }
      }
      for (const s of state.structures) {
        drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, state.time, sunLight) });
      }
      for (const c of state.creatures) {
        if (c.y < skyLineY - 12 && !c.boss) continue; // Keep ground prey out of upper mountain sky band!
        if (Math.abs(c.x - camX) < worldViewW * 0.76 && Math.abs(c.y - camY) < worldViewH * 0.76) {
          drawables.push({ y: c.y, draw: () => drawCreature(ctx, c, state.time) });
        }
      }
      drawables.push({ y: state.player.y, draw: () => drawSurvivor(ctx, state, state.time) });
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.draw();

      drawBlueprintGhost(ctx, state, sunLight);

      for (const fl of state.impactFlashes || []) {
        drawImpactFlash(ctx, fl);
      }

      for (const p of state.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      ctx.restore();

      // 4. Atmospheric lighting, morning sunbeams, soft snow flurries & frost vignette
      drawLightingAndAtmosphere(ctx, state, camX, camY, viewW, viewH, sunLight, dusk, zoom);

      // 5. Crisp world callout pills & floating damage/pickup numbers
      drawWorldCalloutsOverlay(ctx, state, camX, camY, viewW, viewH, zoom);
    },
  };
}
