// rendererWorld.js — Painterly 2.5D alpine tundra world renderer:
// fortified outpost architecture (North Palisade Wall with live breach cracks, lantern Lean-To,
// 3-layer Hearth with smoke & 24+ embers, Cairn Signal Beacon), Camp Hound companion,
// expressive Survivor, wolves with breath-mist & snow spray, crystalline Night-Stag, and atmospheric lighting.

import { getSunLightLevel, getDuskFactor, getAuroraIntensity } from './dayNightWeather.js';
import { validatePlacement } from './shelterBuilder.js';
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
      size: 1.3 + (i % 4) * 0.85,
      speed: 0.65 + (i % 5) * 0.24,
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

    // Subtle top specular highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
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
    let bestD = 320;
    for (const s of structures) {
      if (s.maxFuel > 0 && s.fuel > 2) {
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
    const fireWarmth = nearFire ? Math.max(0, 1 - nearFire.dist / 320) : 0;

    // Directional grounded alpine shadow (long cool morning shadow or fire-away shadow!)
    let shDx = sunLight > 0.65 ? 20 : 12;
    let shDy = sunLight > 0.65 ? 14 : 11;
    if (nearFire && sunLight <= 0.65) {
      const ang = Math.atan2(node.y - nearFire.fire.y, node.x - nearFire.fire.x);
      shDx = Math.cos(ang) * 18;
      shDy = Math.sin(ang) * 11 + 8;
    }
    ctx.fillStyle = sunLight > 0.65 ? 'rgba(38, 72, 110, 0.28)' : 'rgba(8, 14, 26, 0.44)';
    ctx.beginPath();
    ctx.ellipse(shDx, shDy, node.radius * 1.32, node.radius * 0.58, 0.22, 0, Math.PI * 2);
    ctx.fill();

    const sway = Math.sin(time * 1.8 + node.swayPhase) * 2.2;

    if (node.type === 'cedar' || node.type === 'resin_pine') {
      // Textured cedar trunk with bark shadow
      drawRoundedRect(ctx, -7, 0, 14, 21, 3);
      ctx.fillStyle = node.type === 'resin_pine' ? '#7b4826' : '#5e3820';
      ctx.fill();
      ctx.fillStyle = 'rgba(20, 14, 10, 0.28)';
      ctx.fillRect(0, 1, 6.5, 19);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Rich painterly 4-tiered botanical alpine evergreen boughs!
      const boughs = [
        { y: 7, w: 38, h: 26, base: node.type === 'resin_pine' ? '#1e4a38' : '#163e38', hi: node.type === 'resin_pine' ? '#326e52' : '#256054' },
        { y: -9, w: 31, h: 24, base: node.type === 'resin_pine' ? '#265c45' : '#1e4f47', hi: node.type === 'resin_pine' ? '#3d8260' : '#307464' },
        { y: -24, w: 23, h: 21, base: node.type === 'resin_pine' ? '#2f6e52' : '#266257', hi: node.type === 'resin_pine' ? '#4a946e' : '#3d8875' },
        { y: -38, w: 15, h: 18, base: node.type === 'resin_pine' ? '#3a8260' : '#317668', hi: node.type === 'resin_pine' ? '#5ca880' : '#4fa08a' },
      ];
      for (const b of boughs) {
        // Scalloped evergreen silhouette
        ctx.beginPath();
        ctx.moveTo(sway * 0.7, b.y - b.h);
        ctx.quadraticCurveTo(b.w * 0.58, b.y - b.h * 0.35, b.w + sway * 0.3, b.y + 2);
        ctx.lineTo(b.w * 0.64 + sway * 0.25, b.y + 8);
        ctx.lineTo(b.w * 0.32 + sway * 0.2, b.y + 4);
        ctx.lineTo(0, b.y + 9);
        ctx.lineTo(-b.w * 0.32 + sway * 0.2, b.y + 4);
        ctx.lineTo(-b.w * 0.64 + sway * 0.25, b.y + 8);
        ctx.lineTo(-b.w + sway * 0.3, b.y + 2);
        ctx.quadraticCurveTo(-b.w * 0.58, b.y - b.h * 0.35, sway * 0.7, b.y - b.h);
        ctx.closePath();

        if (node.hitFlash > 0.2) {
          ctx.fillStyle = '#fff0c8';
        } else {
          const fg = ctx.createLinearGradient(-b.w * 0.6, b.y - b.h, b.w * 0.6, b.y + 8);
          fg.addColorStop(0, b.hi);
          fg.addColorStop(1, b.base);
          ctx.fillStyle = fg;
        }
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        // Sculpted snow pillow perched on upper bough with cool shadow underside
        ctx.beginPath();
        ctx.moveTo(sway * 0.7, b.y - b.h + 1.5);
        ctx.quadraticCurveTo(b.w * 0.38, b.y - b.h * 0.52, b.w * 0.64 + sway * 0.35, b.y - b.h * 0.14);
        ctx.quadraticCurveTo(b.w * 0.28, b.y - b.h * 0.02, sway * 0.3, b.y - b.h * 0.22);
        ctx.quadraticCurveTo(-b.w * 0.28, b.y - b.h * 0.02, -b.w * 0.62 + sway * 0.35, b.y - b.h * 0.14);
        ctx.quadraticCurveTo(-b.w * 0.38, b.y - b.h * 0.52, sway * 0.7, b.y - b.h + 1.5);
        ctx.closePath();
        ctx.fillStyle = sunLight > 0.65
          ? '#fbfaf2'
          : fireWarmth > 0.2
            ? `rgba(246, 220, 192, ${0.76 + fireWarmth * 0.2})`
            : '#bfd7ea';
        ctx.fill();

        // Subtle warm firelight bounce rim on fire-facing edge!
        if (fireWarmth > 0.25 && nearFire) {
          const dir = Math.sign(nearFire.fire.x - node.x) || 1;
          ctx.strokeStyle = `rgba(255, 184, 88, ${fireWarmth * 0.62})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(sway * 0.5, b.y - b.h + 3);
          ctx.quadraticCurveTo(dir * b.w * 0.55, b.y - b.h * 0.35, dir * b.w * 0.85, b.y + 1);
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

      // Sunlit / snow-frosted rock facet
      ctx.beginPath();
      ctx.moveTo(-16, -11);
      ctx.lineTo(-2, -23);
      ctx.lineTo(14, -10);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.65 ? '#aec4d6' : '#7b92a8';
      ctx.fill();

      // Frost-lichen patch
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
      // Snow cap flecks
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

    // Soft grounded shadow
    ctx.fillStyle = sunLight > 0.65 ? 'rgba(42, 72, 104, 0.28)' : 'rgba(8, 14, 26, 0.42)';
    ctx.beginPath();
    ctx.ellipse(6, 12, s.radius * 1.24, s.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    if (s.type === 'palisade_wall') {
      // FORTIFIED NORTH TIMBER PALISADE WALL — snow-capped pointed battlements, basalt footing,
      // hanging brass lantern sconce, AND live HP breach cracks + splintered stakes!
      const hpPct = Math.max(0, Math.min(1, s.hp / s.maxHp));
      const damaged = hpPct < 0.85;

      ctx.save();
      ctx.rotate(s.angle || 0);

      // Basalt stone footing + snowdrift cushion banked against outer logs!
      drawRoundedRect(ctx, -60, 2, 120, 14, 5);
      ctx.fillStyle = '#4e5f70';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Snowdrift bank piled along outer base of palisade
      ctx.fillStyle = sunLight > 0.65 ? '#f2f7fb' : '#9bb3cc';
      ctx.beginPath();
      ctx.ellipse(-28, 13, 24, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(26, 13, 22, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 9 heavy vertical pointed palisade timber logs
      const logCount = 9;
      for (let i = 0; i < logCount; i++) {
        const lx = -48 + i * 12;
        const isBreachedLog = damaged && (i === 4 || i === 5);
        const topY = isBreachedLog ? -16 : -34 - ((i % 2) * 3);
        const tilt = isBreachedLog ? (i === 4 ? -0.18 : 0.2) : 0;

        ctx.save();
        ctx.translate(lx, 8);
        ctx.rotate(tilt);

        ctx.beginPath();
        ctx.moveTo(-5.6, 2);
        ctx.lineTo(-5.6, topY + 7);
        ctx.lineTo(0, topY);
        ctx.lineTo(5.6, topY + 7);
        ctx.lineTo(5.6, 2);
        ctx.closePath();
        const lg = ctx.createLinearGradient(-5, 0, 5, 0);
        lg.addColorStop(0, isBreachedLog ? '#734222' : '#8c532c');
        lg.addColorStop(0.55, isBreachedLog ? '#985e36' : '#ba7846');
        lg.addColorStop(1, '#543018');
        ctx.fillStyle = s.hitFlash > 0.2 ? '#ffe0b8' : lg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.stroke();

        // Snow cap perched on intact log tips
        if (!isBreachedLog) {
          ctx.beginPath();
          ctx.moveTo(-4.6, topY + 8);
          ctx.lineTo(0, topY + 1);
          ctx.lineTo(4.6, topY + 8);
          ctx.closePath();
          ctx.fillStyle = sunLight > 0.65 ? '#f8fbfe' : '#d2e2f0';
          ctx.fill();
        }
        ctx.restore();
      }

      // Heavy snow-capped corner bastion watch-posts at both ends!
      for (const px of [-55, 55]) {
        drawRoundedRect(ctx, px - 6.5, -36, 13, 47, 3);
        ctx.fillStyle = '#734222';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();
        // Snow-frosted timber cap
        drawRoundedRect(ctx, px - 8.5, -40, 17, 7, 2.5);
        ctx.fillStyle = sunLight > 0.65 ? '#f8fbfe' : '#c6d8e8';
        ctx.fill();
        ctx.stroke();
      }

      // Heavy horizontal lashed timber crossbeams with forged iron bands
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
        ctx.fillRect(bx - 2, -16, 4, 21);
      }

      // Warm firelight reflection across bottom wall planks
      ctx.strokeStyle = 'rgba(255, 194, 96, 0.55)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-48, 8);
      ctx.lineTo(48, 8);
      ctx.stroke();

      // Jagged breach fracture crack + flying splinters when damaged!
      if (damaged) {
        ctx.strokeStyle = '#10141c';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(2, -18);
        ctx.lineTo(-5, -8);
        ctx.lineTo(7, 1);
        ctx.lineTo(0, 11);
        ctx.stroke();

        ctx.strokeStyle = '#ff7b3b';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(2, -16);
        ctx.lineTo(-4, -8);
        ctx.lineTo(6, 1);
        ctx.stroke();

        // Splintered wood fragments knocked inward
        ctx.fillStyle = '#d49456';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        for (const [sx, sy, rot] of [[-8, 16, 0.4], [10, 18, -0.5], [2, 22, 0.2]]) {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(rot);
          ctx.fillRect(-4, -1.5, 8, 3);
          ctx.strokeRect(-4, -1.5, 8, 3);
          ctx.restore();
        }
      }

      // Hanging brass lantern sconce on left gatepost!
      if (s.hasLantern) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-48, -26);
        ctx.lineTo(-60, -26);
        ctx.lineTo(-60, -18);
        ctx.stroke();

        const lg = ctx.createRadialGradient(-60, -14, 2, -60, -14, 28);
        lg.addColorStop(0, 'rgba(255, 224, 118, 0.85)');
        lg.addColorStop(0.5, 'rgba(255, 152, 46, 0.3)');
        lg.addColorStop(1, 'rgba(255, 120, 30, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(-60, -14, 28, 0, Math.PI * 2);
        ctx.fill();

        drawOutlinedCircle(ctx, -60, -14, 5.2, '#ffe078', INK, 1.8);
      }

      ctx.restore();

      // Live Wall Integrity Bar right below damaged palisade!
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
    } else if (s.type === 'lean_to_shelter') {
      // UPGRADED TIMBER-AND-FUR EXPEDITION LEAN-TO + HANGING LANTERN + STACKED WOODPILE!
      // Dark sheltered interior with glowing hearth-lit bedding roll
      ctx.beginPath();
      ctx.moveTo(-34, 14);
      ctx.lineTo(34, 14);
      ctx.lineTo(20, -14);
      ctx.lineTo(-22, -14);
      ctx.closePath();
      ctx.fillStyle = '#241a15';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Warm hearth light spilling into shelter floor & fur sleeping roll
      const ig = ctx.createRadialGradient(0, 10, 4, 0, 8, 32);
      ig.addColorStop(0, 'rgba(255, 192, 92, 0.56)');
      ig.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(0, 8, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rolled fur bedroll tucked inside
      drawRoundedRect(ctx, -18, 1, 24, 9, 4);
      ctx.fillStyle = '#b6895c';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Heavy timber A-frame poles & cross-rafters
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-40, 16); ctx.lineTo(-20, -32);
      ctx.moveTo(40, 16); ctx.lineTo(22, -32);
      ctx.moveTo(-25, -30); ctx.lineTo(27, -30);
      ctx.stroke();
      ctx.strokeStyle = '#91582b';
      ctx.lineWidth = 4.0;
      ctx.stroke();

      // Stitched ochre canvas & wolf-fur hide roof canopy
      ctx.beginPath();
      ctx.moveTo(-38, 9);
      ctx.lineTo(-20, -30);
      ctx.lineTo(23, -30);
      ctx.lineTo(38, 9);
      ctx.closePath();
      const rg = ctx.createLinearGradient(0, -30, 0, 10);
      rg.addColorStop(0, '#9e6232');
      rg.addColorStop(0.55, '#c78344');
      rg.addColorStop(1, '#e09d58');
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Stitched hide seam lines
      ctx.strokeStyle = 'rgba(54, 28, 14, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8, -28); ctx.lineTo(-12, 8);
      ctx.moveTo(10, -28); ctx.lineTo(14, 8);
      ctx.stroke();

      // Warm golden hearth bounce rim along front eaves
      ctx.strokeStyle = 'rgba(255, 224, 134, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-34, 7);
      ctx.lineTo(34, 7);
      ctx.stroke();

      // Thick snow-laden roof blanket + tiny glistening icicles!
      ctx.beginPath();
      ctx.moveTo(-28, -9);
      ctx.lineTo(-19, -29);
      ctx.lineTo(22, -29);
      ctx.lineTo(30, -8);
      ctx.quadraticCurveTo(10, -2, -2, -8);
      ctx.quadraticCurveTo(-14, -2, -28, -9);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.65 ? '#fafcfe' : '#dbeaf5';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glowing brass lantern dangling from front eave hook!
      const swing = Math.sin(time * 2.6) * 1.4;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-26, -4);
      ctx.lineTo(-26 + swing, 4);
      ctx.stroke();
      const lg = ctx.createRadialGradient(-26 + swing, 8, 2, -26 + swing, 8, 30);
      lg.addColorStop(0, 'rgba(255, 228, 128, 0.82)');
      lg.addColorStop(0.55, 'rgba(255, 152, 48, 0.25)');
      lg.addColorStop(1, 'rgba(255, 130, 30, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(-26 + swing, 8, 30, 0, Math.PI * 2);
      ctx.fill();
      drawOutlinedCircle(ctx, -26 + swing, 8, 4.6, '#ffe580', INK, 1.6);

      // Stacked split-log cordwood pile neatly sheltered beside the Lean-To!
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4 - row; col++) {
          const wx = 36 + col * 6.4 + row * 3.2;
          const wy = 15 - row * 5.2;
          drawOutlinedCircle(ctx, wx, wy, 3.9, '#b86f34', INK, 1.5);
          drawOutlinedCircle(ctx, wx, wy, 2.0, '#f2cc92', INK, 0);
        }
      }
    } else if (s.type === 'hearth') {
      // UPGRADED STONE-RINGED HEARTH — crisp stones, glowing coal bed, 3-layer dancing flames,
      // rising smoke plume curls, and 24+ drifting embers (ZERO blown-out neon haze!)
      const lit = s.fuel > 2;
      if (lit) {
        const pulse = 1 + Math.sin(s.flamePhase * 1.3) * 0.06;
        const glow = ctx.createRadialGradient(0, -4, 8, 0, -4, 68 * pulse);
        glow.addColorStop(0, 'rgba(255, 178, 66, 0.28)');
        glow.addColorStop(0.55, 'rgba(255, 114, 34, 0.12)');
        glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -4, 68 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faceted stone hearth ring catching warm inner firelight
      for (let i = 0; i < 9; i++) {
        const a = (Math.PI * 2 * i) / 9;
        const sx = Math.cos(a) * 24;
        const sy = Math.sin(a) * 16;
        drawOutlinedCircle(ctx, sx, sy, 8.2, '#6d7e8f', INK, 2.1);
        if (lit) {
          ctx.fillStyle = 'rgba(255, 174, 72, 0.45)';
          ctx.beginPath();
          ctx.arc(sx - Math.cos(a) * 2.5, sy - Math.sin(a) * 2.0, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Glowing crimson-amber coal bed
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

      // Crossed charred cedar logs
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
        // Soft rising translucent smoke plume drifting with alpine wind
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
        // Layer 1: Deep crimson-orange outer flame tongues
        ctx.beginPath();
        ctx.moveTo(-17, 4);
        ctx.quadraticCurveTo(-20, -14, -9 + flick * 0.5, -24);
        ctx.quadraticCurveTo(-5, -15, flick * 0.6, -37 - Math.abs(flick));
        ctx.quadraticCurveTo(8, -17, 11 + flick * 0.3, -25);
        ctx.quadraticCurveTo(19, -13, 17, 4);
        ctx.quadraticCurveTo(0, 11, -17, 4);
        ctx.closePath();
        ctx.fillStyle = '#eb4e1e';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        // Layer 2: Bright golden-orange mid flame
        ctx.beginPath();
        ctx.moveTo(-12, 3);
        ctx.quadraticCurveTo(-12, -15, flick * 0.4, -29);
        ctx.quadraticCurveTo(12, -15, 12, 3);
        ctx.quadraticCurveTo(0, 8, -12, 3);
        ctx.closePath();
        ctx.fillStyle = '#ff982e';
        ctx.fill();

        // Layer 3: White-gold radiant core
        ctx.beginPath();
        ctx.moveTo(-6.5, 2);
        ctx.quadraticCurveTo(-4, -10, -flick * 0.3, -19);
        ctx.quadraticCurveTo(6, -10, 6.5, 2);
        ctx.closePath();
        ctx.fillStyle = '#fff3ad';
        ctx.fill();

        // 24 glowing drifting hearth embers & wind-carried sparks!
        for (let i = 0; i < 24; i++) {
          const t = (time * 0.72 + i * 0.043) % 1;
          const ex = Math.sin(time * 2.6 + i * 1.7) * 28 + t * 44;
          const ey = -10 - t * 92 - (i % 3) * 8;
          const r = (1.6 + (i % 3) * 0.75) * (1 - t * 0.4);
          ctx.fillStyle = i % 3 === 0
            ? `rgba(255, 244, 168, ${(1 - t) * 0.98})`
            : i % 3 === 1
              ? `rgba(255, 178, 72, ${(1 - t) * 0.92})`
              : `rgba(255, 108, 42, ${(1 - t) * 0.88})`;
          ctx.beginPath();
          ctx.arc(ex, ey, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (s.type === 'windbreak') {
      ctx.strokeStyle = 'rgba(130, 218, 250, 0.34)';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, s.windShelterRadius * 0.55, -0.8, 0.8);
      ctx.stroke();
      ctx.setLineDash([]);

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
    } else if (s.type === 'signal_brazier') {
      // GLOWING CAIRN SIGNAL BEACON — crisp stacked cairn pedestal + runes + iron bowl + beacon flame!
      const lit = s.fuel > 2;
      if (lit) {
        const pulse = 1 + Math.sin(s.flamePhase * 1.4) * 0.06;
        const glow = ctx.createRadialGradient(0, -24, 8, 0, -24, 72 * pulse);
        glow.addColorStop(0, 'rgba(255, 206, 86, 0.32)');
        glow.addColorStop(0.55, 'rgba(255, 126, 38, 0.12)');
        glow.addColorStop(1, 'rgba(255, 96, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -24, 72 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stacked cairn stones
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

      // Glowing amber cairn rune on stone face
      ctx.strokeStyle = lit ? '#ffda78' : '#7b9ab2';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -5); ctx.lineTo(-6, 4); ctx.lineTo(0, 12); ctx.lineTo(6, 4); ctx.closePath();
      ctx.stroke();

      // Iron brazier cradle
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

        // Rising beacon spark stream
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
    } else if (s.type === 'storage_crate') {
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
    } else if (s.type === 'watch_lantern') {
      // Carved Timber Watch-Lantern Post with angled iron bracket & hanging brass glass lantern!
      drawRoundedRect(ctx, -4, -30, 8, 42, 2.5);
      ctx.fillStyle = '#734423';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      // Snow cap on timber post top
      drawRoundedRect(ctx, -5.5, -33, 11, 5, 2);
      ctx.fillStyle = sunLight > 0.65 ? '#f5f9fc' : '#c8daea';
      ctx.fill();
      ctx.stroke();
      // Forged iron cross-bracket
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(2, -26);
      ctx.lineTo(15, -26);
      ctx.lineTo(15, -20);
      ctx.moveTo(4, -18);
      ctx.lineTo(11, -26);
      ctx.stroke();
      // Hanging glass brass lantern housing
      drawRoundedRect(ctx, 9, -20, 12, 14, 3);
      ctx.fillStyle = '#ffdf78';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      // Brass cap & crossbars
      ctx.fillStyle = '#364454';
      ctx.fillRect(8, -22, 14, 3.2);
      ctx.fillRect(8, -7, 14, 3.0);
      ctx.fillStyle = '#fff9d2';
      ctx.beginPath();
      ctx.arc(15, -13, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawRoundedRect(ctx, -16, -14, 32, 26, 6);
      ctx.fillStyle = s.type === 'stone_kiln' ? '#707e8c' : '#8c5e3a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawOutlinedCircle(ctx, 0, -2, 6, s.type === 'herb_press' ? '#58d49c' : '#ff9c3d', INK, 1.5);
    }

    if (s.maxFuel > 0) {
      const pct = Math.max(0, Math.min(1, s.fuel / s.maxFuel));
      drawRoundedRect(ctx, -21, 24, 42, 6.5, 3);
      ctx.fillStyle = '#151f2b';
      ctx.fill();
      drawRoundedRect(ctx, -20, 25, 40 * pct, 4.5, 2);
      ctx.fillStyle = pct > 0.35 ? '#ffa43b' : '#f25252';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCreature(ctx, c, time) {
    ctx.save();
    ctx.translate(c.x, c.y);

    // Bold crimson lunge telegraph cone
    if (c.hostile && (c.state === 'telegraph' || c.state === 'lunge')) {
      const prog = c.state === 'lunge' ? 1 : c.telegraphProgress;
      const coneLen = c.type === 'night_stag' ? 185 : 126;
      const spread = c.type === 'night_stag' ? 0.36 : 0.28;
      ctx.save();
      ctx.rotate(c.lungeAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, coneLen, -spread, spread);
      ctx.closePath();
      ctx.fillStyle = `rgba(245, 56, 56, ${0.18 + prog * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 96, 78, ${0.72 + prog * 0.28})`;
      ctx.lineWidth = 2.8;
      ctx.setLineDash([8, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, coneLen * prog, -spread, spread);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 70, 56, 0.32)';
      ctx.fill();
      ctx.restore();
    }

    // Night-Stag crystalline ICE-NOVA shockwave rings & frost runes on snow!
    if (c.type === 'night_stag') {
      const pulse = 0.88 + Math.sin(time * 3.5) * 0.12;
      const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, 172 * pulse);
      aura.addColorStop(0, 'rgba(136, 250, 255, 0.5)');
      aura.addColorStop(0.45, 'rgba(72, 206, 255, 0.22)');
      aura.addColorStop(0.75, 'rgba(148, 108, 255, 0.12)');
      aura.addColorStop(1, 'rgba(72, 180, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 172 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Concentric crystalline shockwave rings
      ctx.strokeStyle = 'rgba(154, 250, 255, 0.78)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 8, 102 * pulse, 52 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(196, 152, 255, 0.52)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 8, 134 * pulse, 68 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting floating crystalline ice shards!
      for (let i = 0; i < 6; i++) {
        const a = time * 1.4 + (i * Math.PI) / 3;
        const ix = Math.cos(a) * 68;
        const iy = -24 + Math.sin(a) * 28;
        ctx.fillStyle = 'rgba(192, 252, 255, 0.88)';
        ctx.beginPath();
        ctx.moveTo(ix, iy - 7);
        ctx.lineTo(ix + 4.5, iy);
        ctx.lineTo(ix, iy + 7);
        ctx.lineTo(ix - 4.5, iy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Contact shadow
    ctx.fillStyle = 'rgba(10, 18, 28, 0.36)';
    ctx.beginPath();
    ctx.ellipse(3, 12, c.radius * 1.35, c.radius * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    const facingLeft = Math.cos(c.angle) < -0.15;
    const stride = Math.sin(c.animPhase) * 5;

    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);

    if (c.type === 'camp_hound') {
      // LOYAL ALPINE SLED-DOG / CAMP HOUND COMPANION — fluffy husky coat, amber collar & bark alert!
      ctx.scale(1.16, 1.16);
      const wag = Math.sin(time * 8.5) * 4;

      // Curled fluffy husky tail
      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.quadraticCurveTo(-24, -15 + wag * 0.5, -16, -20 + wag * 0.4);
      ctx.quadraticCurveTo(-8, -14, -9, -1);
      ctx.closePath();
      ctx.fillStyle = '#dde6ee';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Sturdy sled-dog legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 4); ctx.lineTo(-11, 14);
      ctx.moveTo(-3, 5); ctx.lineTo(-3, 15);
      ctx.moveTo(7, 4); ctx.lineTo(8, 14);
      ctx.moveTo(11, 3); ctx.lineTo(15, 13);
      ctx.stroke();

      // Fluffy charcoal-slate back & warm cream belly
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 9, -0.05, 0, Math.PI * 2);
      ctx.fillStyle = '#4a5d73';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(2, 3, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f2eadc';
      ctx.fill();

      // Warm amber expedition collar
      ctx.strokeStyle = '#e86832';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(9, -7);
      ctx.lineTo(13, 4);
      ctx.stroke();

      // Husky head, cream cheek mask & perked ears
      drawOutlinedCircle(ctx, 15, -7, 8.2, '#4a5d73', INK, 2.0);
      ctx.beginPath();
      ctx.ellipse(18, -5, 6.2, 4.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f5eee2';
      ctx.fill();
      drawOutlinedCircle(ctx, 23, -6, 2.0, INK, INK, 0); // nose
      drawOutlinedCircle(ctx, 16.5, -9, 1.8, '#ffe285', INK, 0.8); // alert eye

      // Perked ears
      ctx.beginPath();
      ctx.moveTo(10, -13); ctx.lineTo(11, -21); ctx.lineTo(15, -13);
      ctx.closePath();
      ctx.fillStyle = '#4a5d73';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Cold-air bark vapor & golden warning sound waves when wolves are near!
      if (c.barkAlert) {
        ctx.fillStyle = 'rgba(232, 246, 255, 0.55)';
        ctx.beginPath();
        ctx.arc(28, -9, 4.2, 0, Math.PI * 2);
        ctx.arc(34, -12, 3.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffcf56';
        ctx.lineWidth = 2.2;
        for (const r of [10, 16]) {
          ctx.beginPath();
          ctx.arc(24, -8, r, -0.55, 0.45);
          ctx.stroke();
        }
      }
    } else if (c.type === 'frost_wolf' || c.type === 'alpha_stalker') {
      const isAlpha = c.type === 'alpha_stalker';
      const sc = isAlpha ? 1.4 : 1.22;
      ctx.scale(sc, sc);
      const bodyFill = c.hitFlash > 0.2 ? '#fff4d8' : isAlpha ? '#1e2a38' : '#4a6480';
      const maneFill = isAlpha ? '#93acc4' : '#d6e5f2';

      // Dynamic kicked-up snow spray plumes behind leaping paws!
      ctx.fillStyle = 'rgba(232, 246, 255, 0.62)';
      ctx.beginPath();
      ctx.arc(-23, 13, 5.2, 0, Math.PI * 2);
      ctx.arc(-30, 10, 3.6, 0, Math.PI * 2);
      ctx.arc(-16, 15, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Long flowing bushy wolf tail
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.quadraticCurveTo(-31, -13 + stride * 0.4, -35, -2);
      ctx.quadraticCurveTo(-29, 8, -15, 4);
      ctx.closePath();
      ctx.fillStyle = maneFill;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Dynamic leaping lupine legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-13, 4); ctx.lineTo(-20 - stride * 0.6, 15);
      ctx.moveTo(-7, 5); ctx.lineTo(-10 + stride * 0.5, 16);
      ctx.moveTo(9, 4); ctx.lineTo(15 - stride * 0.5, 15);
      ctx.moveTo(14, 2); ctx.lineTo(24 + stride * 0.6, 12);
      ctx.stroke();

      // Lean arched wolf torso with back fur highlight
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.quadraticCurveTo(-14, -10, 0, -9);
      ctx.quadraticCurveTo(12, -12, 16, -4);
      ctx.quadraticCurveTo(15, 7, 2, 7);
      ctx.quadraticCurveTo(-11, 8, -18, 2);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Frost-tipped dorsal highlight
      ctx.strokeStyle = 'rgba(202, 226, 246, 0.45)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.quadraticCurveTo(-2, -9, 10, -8);
      ctx.stroke();

      // Shaggy frost-mane ruff around shoulders
      ctx.beginPath();
      ctx.moveTo(4, -11);
      ctx.lineTo(10, -14.5);
      ctx.lineTo(14.5, -9);
      ctx.lineTo(18.5, -3);
      ctx.lineTo(11, 7.5);
      ctx.lineTo(4, 3);
      ctx.lineTo(1, -4);
      ctx.closePath();
      ctx.fillStyle = maneFill;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Wolf head, long pointed muzzle & snarling white fangs!
      ctx.beginPath();
      ctx.moveTo(11, -12);
      ctx.lineTo(29.5, -6);
      ctx.lineTo(28.5, -1);
      ctx.lineTo(20, 1);
      ctx.lineTo(25.5, 4);
      ctx.lineTo(12, 4);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(22, -1); ctx.lineTo(23.5, 3.2); ctx.lineTo(25.2, -1);
      ctx.closePath();
      ctx.fill();

      // Cold-air breath-mist vapor puff streaming from snarling jaw!
      const bPulse = Math.sin(time * 4.5 + c.id) * 1.5;
      ctx.fillStyle = 'rgba(220, 242, 255, 0.46)';
      ctx.beginPath();
      ctx.arc(32, -1 + bPulse * 0.4, 4.2, 0, Math.PI * 2);
      ctx.arc(38, -3 + bPulse * 0.6, 5.4, 0, Math.PI * 2);
      ctx.arc(44, -5 + bPulse, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Twin sharp pointed wolf ears
      ctx.beginPath();
      ctx.moveTo(10, -11); ctx.lineTo(11, -21); ctx.lineTo(16, -11);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15, -10); ctx.lineTo(18, -19.5); ctx.lineTo(20, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing predator eye with subtle emissive bloom!
      const eyeColor = isAlpha ? '#ff3838' : '#ffd242';
      ctx.fillStyle = isAlpha ? 'rgba(255, 64, 64, 0.36)' : 'rgba(255, 210, 66, 0.34)';
      ctx.beginPath();
      ctx.arc(19, -7, 6.2, 0, Math.PI * 2);
      ctx.fill();
      drawOutlinedCircle(ctx, 19, -7, 2.8, eyeColor, INK, 1.0);
    } else if (c.type === 'night_stag') {
      // TOWERING CRYSTALLINE HOLLOW-ANTLER NIGHT-STAG APEX SHOWSTOPPER!
      ctx.scale(1.82, 1.82);
      const bodyFill = c.hitFlash > 0.2 ? '#e6fbff' : '#122438';

      // Tall frost-veined legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 5); ctx.lineTo(-17 - stride * 0.5, 24);
      ctx.moveTo(-6, 6); ctx.lineTo(-5 + stride * 0.5, 25);
      ctx.moveTo(10, 5); ctx.lineTo(12 - stride * 0.5, 24);
      ctx.moveTo(16, 4); ctx.lineTo(20 + stride * 0.5, 23);
      ctx.stroke();

      // Regal ethereal dark stag torso with glowing frost ribcage markings
      ctx.beginPath();
      ctx.ellipse(0, 0, 25, 13.5, -0.06, 0, Math.PI * 2);
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = '#7bf0ff';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Ethereal glowing cyan frost ribs
      ctx.strokeStyle = 'rgba(130, 248, 255, 0.72)';
      ctx.lineWidth = 1.6;
      for (const rx of [-11, -4, 3, 10]) {
        ctx.beginPath();
        ctx.moveTo(rx, -7);
        ctx.quadraticCurveTo(rx - 3, 0, rx + 1, 7);
        ctx.stroke();
      }

      // Tall arched neck & frost-bone skull
      ctx.beginPath();
      ctx.moveTo(9, -3);
      ctx.lineTo(17, -26);
      ctx.lineTo(32, -22);
      ctx.lineTo(30, -13);
      ctx.lineTo(18, 4);
      ctx.closePath();
      ctx.fillStyle = '#1b344d';
      ctx.fill();
      ctx.strokeStyle = '#7beeff';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Radiant multi-branched crystalline cyan-and-violet antler crown!
      ctx.save();
      ctx.strokeStyle = 'rgba(98, 246, 255, 0.42)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(17, -25); ctx.lineTo(6, -50); ctx.lineTo(-7, -60);
      ctx.moveTo(10, -40); ctx.lineTo(20, -53);
      ctx.moveTo(12, -33); ctx.lineTo(-2, -40);
      ctx.moveTo(21, -25); ctx.lineTo(30, -51); ctx.lineTo(43, -60);
      ctx.moveTo(26, -38); ctx.lineTo(40, -45);
      ctx.moveTo(24, -44); ctx.lineTo(29, -59);
      ctx.stroke();

      ctx.strokeStyle = '#befdff';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();

      // Radiant cyan eye with halo
      ctx.fillStyle = 'rgba(142, 250, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(24, -20, 7, 0, Math.PI * 2);
      ctx.fill();
      drawOutlinedCircle(ctx, 24, -20, 3.6, '#d6ffff', INK, 1.0);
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
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9d3b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawOutlinedCircle(ctx, -2, -1, 4, '#fff29e', INK, 0);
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
      const tg = ctx.createRadialGradient(18, -8, 6, 18, -8, 155 * pulse);
      tg.addColorStop(0, 'rgba(255, 202, 88, 0.52)');
      tg.addColorStop(0.55, 'rgba(255, 126, 38, 0.2)');
      tg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(18, -8, 155 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Contact shadow
    ctx.fillStyle = 'rgba(10, 18, 28, 0.38)';
    ctx.beginPath();
    ctx.ellipse(3, 16, 23, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weapon swing swoosh
    if (player.swingAnim > 0) {
      const p = player.swingAnim / 0.24;
      ctx.save();
      ctx.rotate(player.swingAngle);
      ctx.strokeStyle = `rgba(255, 234, 170, ${p * 0.92})`;
      ctx.lineWidth = 8 * p;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 62, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    const breathe = Math.sin(time * 3.1) * 0.8;
    const bob = Math.sin(player.walkCycle) * 2.4 + breathe;
    const facingLeft = Math.cos(player.angle) < -0.15;

    ctx.save();
    ctx.scale(1.3, 1.3);
    if (facingLeft) ctx.scale(-1, 1);

    const step = Math.sin(player.walkCycle) * 4.5;
    drawRoundedRect(ctx, -9 + step, 7, 7.5, 9.5, 3);
    ctx.fillStyle = '#3b281e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    drawRoundedRect(ctx, 2 - step, 7, 7.5, 9.5, 3);
    ctx.fillStyle = '#3b281e';
    ctx.fill();
    ctx.stroke();

    // Expedition backpack + rolled fur bedroll + brass buckle
    drawRoundedRect(ctx, -20.5, -12 + bob, 12, 21, 4);
    ctx.fillStyle = '#734b2e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    drawRoundedRect(ctx, -21.5, -16.5 + bob, 13.5, 6.8, 3);
    ctx.fillStyle = '#e0c69a';
    ctx.fill();
    ctx.stroke();

    // Shaded fur-trimmed ochre alpine parka
    ctx.beginPath();
    ctx.moveTo(-13, 9 + bob);
    ctx.lineTo(-10.5, -10.5 + bob);
    ctx.quadraticCurveTo(0, -16.5 + bob, 11.5, -10.5 + bob);
    ctx.lineTo(13.5, 9 + bob);
    ctx.closePath();
    const pg = ctx.createLinearGradient(-12, -12, 12, 8);
    pg.addColorStop(0, player.hurtFlash > 0.2 ? '#ff8a8a' : '#a64d24');
    pg.addColorStop(0.65, player.hurtFlash > 0.2 ? '#ff8a8a' : '#d67038');
    pg.addColorStop(1, '#f0944d');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Warm hearth rim-light highlight along front parka edge!
    ctx.strokeStyle = 'rgba(255, 226, 148, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(9, -10 + bob);
    ctx.lineTo(12, 6 + bob);
    ctx.stroke();

    // Shearling fur hem & collar
    drawRoundedRect(ctx, -13.5, 4 + bob, 27, 6, 3);
    ctx.fillStyle = '#f5e8d0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Hooded head, shearling ruff & expressive face
    drawOutlinedCircle(ctx, 1, -15.5 + bob, 12, '#c85f2c', INK, 2.1);
    drawOutlinedCircle(ctx, 4.2, -15.5 + bob, 8.6, '#f5e8d0', INK, 1.8);
    drawOutlinedCircle(ctx, 6.2, -15.5 + bob, 5.4, '#ebb994', INK, 1.3);
    drawOutlinedCircle(ctx, 8.4, -16.5 + bob, 1.5, INK, INK, 0);

    // Cold-air breath mist vapor puff!
    ctx.fillStyle = 'rgba(228, 244, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(14, -14.5 + bob, 3.2, 0, Math.PI * 2);
    ctx.arc(18.5, -16.5 + bob, 4.1, 0, Math.PI * 2);
    ctx.fill();

    // Held Resin Torch or Flint Cedar Axe
    if (player.torchTimer > 0) {
      ctx.save();
      ctx.translate(16.5, -6 + bob);
      ctx.rotate(0.2);
      drawRoundedRect(ctx, -2.5, -10, 5, 21, 2);
      ctx.fillStyle = '#754423';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const fl = Math.sin(time * 13) * 2.2;
      ctx.beginPath();
      ctx.moveTo(-6.8, -9);
      ctx.quadraticCurveTo(-6, -24, fl, -29);
      ctx.quadraticCurveTo(6.8, -23, 6.8, -9);
      ctx.closePath();
      ctx.fillStyle = '#ff8424';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -15, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff5aa';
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
    const fillColor = check.valid ? 'rgba(68, 230, 150, 0.24)' : 'rgba(242, 88, 88, 0.24)';

    if (bp.structureType === 'signal_brazier' || bp.structureType === 'hearth') {
      ctx.strokeStyle = 'rgba(255, 198, 82, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, bp.structureType === 'signal_brazier' ? 155 : 130, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.globalAlpha = 0.85;
    drawStructure(ctx, {
      type: bp.structureType,
      x: 0,
      y: 0,
      radius: 28,
      hp: 180,
      maxHp: 180,
      fuel: 100,
      maxFuel: 100,
      heatRadius: 120,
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
        ? `rgba(20, 20, 44, ${darkness * 0.68})`
        : isDawn
          ? `rgba(28, 22, 42, ${darkness * 0.56})`
          : `rgba(7, 14, 28, ${Math.min(0.8, darkness)})`;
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

      // Keep upper alpine mountain horizon & aurora clear!
      const hGrad = lctx.createLinearGradient(0, 0, 0, lh * 0.25);
      hGrad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
      hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = hGrad;
      lctx.fillRect(0, 0, lw, lh * 0.25);

      punchLight(player.x, player.y, player.torchTimer > 0 ? 290 : 185, 0.96);
      for (const s of structures) {
        if ((s.lightRadius > 0 && s.fuel > 2) || s.hasLantern) {
          const rad = s.lightRadius > 0 ? s.lightRadius * 1.24 : 135;
          punchLight(s.x, s.y, rad, 0.98);
        }
      }

      ctx.drawImage(lc, 0, 0, viewW, viewH);

      // Tight, subtle ember-tip glow strictly on fire tongues (NEVER bleaching structures or ink lines!)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of structures) {
        if (s.lightRadius > 0 && s.fuel > 2 && (s.type === 'hearth' || s.type === 'signal_brazier')) {
          const px = (s.x - camX) * zoom + viewW * 0.5;
          const py = ((s.y - (s.type === 'signal_brazier' ? 32 : 14)) - camY) * zoom + viewH * 0.5;
          const r = 54 * zoom;
          const g = ctx.createRadialGradient(px, py, 4, px, py, r);
          g.addColorStop(0, 'rgba(255, 198, 92, 0.24)');
          g.addColorStop(0.55, 'rgba(255, 128, 42, 0.08)');
          g.addColorStop(1, 'rgba(255, 90, 20, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Crisp slanted Golden-Apricot Morning Sunbeam Shafts (Shot 03 & clear alpine mornings!)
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

    // Sweeping Blizzard Snow Streaks & Swirling Wind Gusts
    const activeFlakes = Math.floor(46 + clock.squallIntensity * 180);
    const windSpeed = clock.weather.windSpeed;
    ctx.save();
    for (let i = 0; i < activeFlakes; i++) {
      const f = snowflakes[i];
      const fx = ((f.x * viewW + state.time * (windSpeed * 2.5) * f.speed) % (viewW + 44)) - 22;
      const fy = ((f.y * viewH + state.time * (58 + windSpeed * 1.25) * f.speed) % (viewH + 44)) - 22;
      if (clock.squallIntensity > 0.45) {
        ctx.strokeStyle = `rgba(228, 246, 255, ${0.28 + f.size * 0.12})`;
        ctx.lineWidth = Math.max(1.2, f.size * 0.64);
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx - 15 - clock.squallIntensity * 18, fy - 5 - clock.squallIntensity * 5);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(248, 252, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Icy crystalline FROST VIGNETTE creeping in from screen corners during Blizzard Squalls!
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

      // Branched crystalline rime-ice tendrils tucked into all 4 screen corners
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
          // Ice fern side-barbs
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

    // Blueprint label — cleanly lifted ABOVE tall Cairn Signal Brazier flame!
    const bp = state.buildMode;
    if (bp && bp.active && bp.structureType) {
      const check = validatePlacement(bp.structureType, bp.worldX, bp.worldY, state.structures, state.world.nodes, state.player);
      const sp = toScreen(bp.worldX, bp.worldY - 82);
      drawDiegeticPill(
        ctx,
        sp.x,
        sp.y,
        check.valid ? `PLACE ${bp.label.toUpperCase()} [CLICK]` : check.reason.toUpperCase(),
        check.valid ? '#17754d' : '#8c2828',
        '#fff9ee',
        INK,
        15,
      );
    }

    // Creature telegraph pills + Camp Hound alert badge (positioned cleanly below/right off hearth stones!)
    for (const c of state.creatures) {
      if (c.hostile && c.state === 'telegraph') {
        const yOff = c.type === 'night_stag' ? -114 : -c.radius - 28;
        const sp = toScreen(c.x, c.y + yOff);
        drawDiegeticPill(ctx, sp.x, sp.y, c.type === 'night_stag' ? 'FROST CHARGE!' : 'LUNGE!', '#d93434', '#fff7ee', INK, 13.5);
      } else if (c.companion && c.barkAlert) {
        const sp = toScreen(c.x - 10, c.y + 34);
        drawDiegeticPill(ctx, sp.x, sp.y, 'HOUND ALERT!', '#c9781e', '#fff9ea', INK, 11.5);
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

      // 1. Painterly snowfield floor, drifts, ground-bounce firelight & organic cracked glacial tarn
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-worldViewW * 0.5, -worldViewH * 0.5);
      drawTerrainFloor(ctx, state, camX, camY, worldViewW, worldViewH, sunLight, dusk, state.time);
      ctx.restore();

      // 2. Sweeping Alpine Mountain Skyline, Aurora Curtains & Depth Fog framing the upper valley!
      drawAlpineHorizon(ctx, state, viewW, viewH, sunLight, dusk, aurora, camX);

      // 3. Y-sorted foreground entities, trees, fortified outpost structures & VFX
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
        // Never draw floating rocks/nodes up inside the mountain horizon sky band!
        const isTree = n.type === 'cedar' || n.type === 'resin_pine';
        if (!isTree && n.y < skyLineY) continue;
        if (isTree && n.y < skyLineY - 26) continue;
        if (Math.abs(n.x - camX) < worldViewW * 0.72 && Math.abs(n.y - camY) < worldViewH * 0.72) {
          drawables.push({ y: n.y, draw: () => drawResourceNode(ctx, n, state.time, sunLight, state.structures) });
        }
      }
      for (const s of state.structures) {
        drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, state.time, sunLight) });
      }
      for (const c of state.creatures) {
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

      // 4. Atmospheric night lighting, morning sunbeams, blizzard snow streaks & frost corner vignette
      drawLightingAndAtmosphere(ctx, state, camX, camY, viewW, viewH, sunLight, dusk, zoom);

      // 5. Crisp world callout pills & floating pickup/damage numbers ON TOP of snow!
      drawWorldCalloutsOverlay(ctx, state, camX, camY, viewW, viewH, zoom);
    },
  };
}
