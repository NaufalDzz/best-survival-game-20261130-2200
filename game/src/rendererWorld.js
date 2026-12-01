// rendererWorld.js — Illustrated 2.5D top-down alpine tundra renderer with woodcut ink outlines,
// sculpted snowdrifts, glacial shorelines, pitched lean-to shelter, leaping wolf silhouettes,
// towering Night-Stag, volumetric firelight pools, aurora pillars, and crisp Z-ordered callouts.

import { getSunLightLevel, getDuskFactor, getAuroraIntensity } from './dayNightWeather.js';
import { validatePlacement } from './shelterBuilder.js';

const INK = '#121b26';

function drawOutlinedCircle(ctx, x, y, r, fill, stroke = INK, lineWidth = 2.2) {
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
  for (let i = 0; i < 210; i++) {
    snowflakes.push({
      x: ((i * 7919) % 1000) / 1000,
      y: ((i * 6271) % 1000) / 1000,
      size: 1.4 + (i % 4) * 0.85,
      speed: 0.65 + (i % 5) * 0.22,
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

  function drawDiegeticPill(ctx, x, y, text, bg, fg = '#fff7e8', border = INK, fontSize = 13) {
    ctx.save();
    ctx.font = `900 ${fontSize}px "Trebuchet MS", "Segoe UI", sans-serif`;
    const w = ctx.measureText(text).width + 22;
    const h = fontSize + 13;
    // Drop shadow
    drawRoundedRect(ctx, x - w * 0.5 + 2, y - h * 0.5 + 2, w, h, 7);
    ctx.fillStyle = 'rgba(8, 12, 18, 0.48)';
    ctx.fill();

    drawRoundedRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 7);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawTerrain(ctx, state, camX, camY, viewW, viewH, sunLight, dusk) {
    const { world } = state;

    // Rich illustrated alpine snowfield base gradient (warm golden sunlit alpine morning, deep twilight cobalt at dusk)
    const bgGrad = ctx.createLinearGradient(0, 0, viewW, viewH);
    if (sunLight > 0.7) {
      bgGrad.addColorStop(0, '#f0e7d4');
      bgGrad.addColorStop(0.48, '#d4e2ec');
      bgGrad.addColorStop(1, '#abc7dc');
    } else if (dusk > 0.35) {
      bgGrad.addColorStop(0, '#687ea1');
      bgGrad.addColorStop(0.55, '#556c8e');
      bgGrad.addColorStop(1, '#415778');
    } else {
      bgGrad.addColorStop(0, '#2a3d58');
      bgGrad.addColorStop(0.55, '#21334b');
      bgGrad.addColorStop(1, '#17263b');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW * 0.5 - camX, viewH * 0.5 - camY);

    // Painterly elevation contour ripples across the basin
    ctx.strokeStyle = sunLight > 0.65 ? 'rgba(98, 134, 166, 0.34)' : 'rgba(18, 30, 48, 0.25)';
    ctx.lineWidth = 2.4;
    for (const r of [240, 430, 640, 880]) {
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.25) {
        const wob = Math.sin(a * 3 + r * 0.01) * 28 + Math.cos(a * 5 - r * 0.007) * 16;
        const px = Math.cos(a) * (r + wob);
        const py = Math.sin(a) * (r * 0.74 + wob);
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Warm packed camp dirt/snow clearing underfoot
    const campGrad = ctx.createRadialGradient(0, 12, 16, 0, 12, 215);
    campGrad.addColorStop(0, sunLight > 0.6 ? 'rgba(222, 206, 182, 0.58)' : 'rgba(166, 146, 124, 0.28)');
    campGrad.addColorStop(0.65, sunLight > 0.6 ? 'rgba(232, 224, 208, 0.28)' : 'rgba(110, 126, 148, 0.14)');
    campGrad.addColorStop(1, 'rgba(220, 220, 220, 0)');
    ctx.fillStyle = campGrad;
    ctx.beginPath();
    ctx.arc(0, 12, 215, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted wind-carved snowdrift ridges (crescent shaded dunes with crisp bright snow crests)
    for (const d of world.snowdrifts) {
      if (Math.abs(d.x - camX) > viewW * 0.68 || Math.abs(d.y - camY) > viewH * 0.68) continue;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);

      // Windward shaded underside
      ctx.beginPath();
      ctx.moveTo(-d.rx, 4);
      ctx.quadraticCurveTo(0, -d.ry * 1.15, d.rx, 4);
      ctx.quadraticCurveTo(0, d.ry * 0.9, -d.rx, 4);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.65
        ? `rgba(154, 182, 208, ${Math.min(0.62, d.alpha * 1.45)})`
        : `rgba(20, 32, 52, ${Math.min(0.55, d.alpha * 1.35)})`;
      ctx.fill();

      // Sunlit / moonlit snow crest ribbon
      ctx.beginPath();
      ctx.moveTo(-d.rx * 0.92, 0);
      ctx.quadraticCurveTo(0, -d.ry * 1.12, d.rx * 0.92, 0);
      ctx.quadraticCurveTo(0, -d.ry * 0.18, -d.rx * 0.92, 0);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.65
        ? `rgba(252, 250, 242, ${Math.min(0.92, d.alpha * 2.1)})`
        : `rgba(182, 208, 234, ${Math.min(0.42, d.alpha * 0.95)})`;
      ctx.fill();
      ctx.restore();
    }

    // Frozen Tarn glacial ice plates with raised snowbanks & turquoise depth gradient!
    for (const plate of world.iceSheets) {
      if (Math.abs(plate.x - camX) > viewW * 0.78 || Math.abs(plate.y - camY) > viewH * 0.78) continue;
      ctx.save();
      ctx.translate(plate.x, plate.y);
      ctx.rotate(plate.rot);

      // Raised snowbank shoreline collar
      ctx.beginPath();
      ctx.ellipse(0, 3, plate.rx + 14, plate.ry + 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = sunLight > 0.6 ? '#eef5fa' : '#6c85a3';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Deep-to-shallow glacial turquoise gradient
      const ig = ctx.createRadialGradient(-plate.rx * 0.15, -plate.ry * 0.15, 10, 0, 0, plate.rx);
      if (sunLight > 0.6) {
        ig.addColorStop(0, '#3a90ad');
        ig.addColorStop(0.65, '#6ec0d6');
        ig.addColorStop(1, '#b6e6f2');
      } else {
        ig.addColorStop(0, '#18445c');
        ig.addColorStop(0.65, '#2b6b88');
        ig.addColorStop(1, '#5fa3bf');
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, plate.rx, plate.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = ig;
      ctx.fill();
      ctx.strokeStyle = sunLight > 0.6 ? '#f2fbff' : '#8fd0e6';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Diagonal specular ice reflections
      ctx.fillStyle = 'rgba(240, 252, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-plate.rx * 0.24, -plate.ry * 0.24, plate.rx * 0.42, plate.ry * 0.18, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(plate.rx * 0.18, plate.ry * 0.2, plate.rx * 0.26, plate.ry * 0.1, -0.22, 0, Math.PI * 2);
      ctx.fill();

      // Crisp etched glacial cracks
      ctx.strokeStyle = 'rgba(18, 46, 66, 0.55)';
      ctx.lineWidth = 1.6;
      for (const cr of plate.cracks) {
        ctx.beginPath();
        ctx.moveTo(cr.x1, cr.y1);
        ctx.lineTo(cr.x1 + cr.x2 * 0.5, cr.y1 + cr.y2 * 0.5 - 6);
        ctx.lineTo(cr.x1 + cr.x2, cr.y1 + cr.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Craggy alpine basalt cliff ledges with snow caps
    for (const slab of world.basaltSlabs) {
      if (Math.abs(slab.x - camX) > viewW * 0.72 || Math.abs(slab.y - camY) > viewH * 0.72) continue;
      ctx.save();
      ctx.translate(slab.x, slab.y);
      ctx.rotate(slab.rot);
      const rx = slab.rx * 0.66;
      const ry = slab.ry * 0.62;
      ctx.beginPath();
      ctx.moveTo(-rx, ry * 0.3);
      ctx.lineTo(-rx * 0.62, -ry * 0.82);
      ctx.lineTo(0, -ry * 1.05);
      ctx.lineTo(rx * 0.65, -ry * 0.68);
      ctx.lineTo(rx, ry * 0.2);
      ctx.lineTo(rx * 0.42, ry * 0.92);
      ctx.lineTo(-rx * 0.55, ry * 0.82);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.6 ? '#6b7a8c' : '#354457';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Facet ridge highlight & snow shelf
      ctx.beginPath();
      ctx.moveTo(-rx * 0.58, -ry * 0.75);
      ctx.lineTo(0, -ry * 1.0);
      ctx.lineTo(rx * 0.6, -ry * 0.62);
      ctx.lineTo(rx * 0.2, -ry * 0.08);
      ctx.lineTo(-rx * 0.4, -ry * 0.14);
      ctx.closePath();
      ctx.fillStyle = sunLight > 0.6 ? '#e9f2f8' : '#7b93ad';
      ctx.fill();
      ctx.restore();
    }

    // Snow footprints (boot prints & wolf paw prints)
    for (const fp of world.footprints) {
      if (Math.abs(fp.x - camX) > viewW * 0.65 || Math.abs(fp.y - camY) > viewH * 0.65) continue;
      const a = Math.min(0.65, (fp.life / fp.maxLife) * 0.65);
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.fillStyle = `rgba(22, 38, 58, ${a})`;
      if (fp.isBeast) {
        ctx.beginPath();
        ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
        ctx.arc(5, -3, 1.8, 0, Math.PI * 2);
        ctx.arc(5, 3, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(0, -4.2, 5.2, 2.6, 0, 0, Math.PI * 2);
        ctx.ellipse(5, 4.2, 5.2, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Fresh felled cedar stumps with rings & wood chips
    for (const stump of world.stumps || []) {
      drawFelledStump(ctx, stump);
    }

    // Fresh gathered timber/berry ground bundles
    for (const drop of world.droppedLoot) {
      if (Math.abs(drop.x - camX) > viewW * 0.65 || Math.abs(drop.y - camY) > viewH * 0.65) continue;
      drawGroundLoot(ctx, drop);
    }

    ctx.restore();
  }

  function drawFelledStump(ctx, stump) {
    ctx.save();
    ctx.translate(stump.x, stump.y);
    // Shadow
    ctx.fillStyle = 'rgba(12, 20, 30, 0.34)';
    ctx.beginPath();
    ctx.ellipse(3, 8, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bark base
    drawRoundedRect(ctx, -13, -3, 26, 14, 4);
    ctx.fillStyle = '#6b3e22';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Freshly cut golden wood top with tree rings
    ctx.beginPath();
    ctx.ellipse(0, -3, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ecc288';
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#a86b36';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -3, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Scattered fresh wood chips around stump
    ctx.fillStyle = '#f2cc92';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    for (const [cx, cy, rot] of [[-18, 8, 0.4], [17, 6, -0.3], [-12, 14, -0.5], [14, -6, 0.7], [4, 15, 0.2]]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillRect(-3.5, -1.6, 7, 3.2);
      ctx.strokeRect(-3.5, -1.6, 7, 3.2);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawGroundLoot(ctx, drop) {
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.fillStyle = 'rgba(255, 224, 128, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 21, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    if (drop.item === 'timber') {
      for (const [ox, oy, rot] of [[-6, 3, -0.22], [5, 0, 0.16], [0, -6, -0.04]]) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        drawRoundedRect(ctx, -14, -4.5, 28, 9, 3.5);
        ctx.fillStyle = '#c47a3e';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        drawOutlinedCircle(ctx, 11, 0, 4.1, '#f2cc94', INK, 1.6);
        ctx.restore();
      }
    } else if (drop.item === 'berries') {
      for (const [ox, oy] of [[-6, 2], [5, 3], [0, -5]]) {
        drawOutlinedCircle(ctx, ox, oy, 5.4, '#eb486b', INK, 1.8);
      }
    } else if (drop.item === 'flint') {
      ctx.beginPath();
      ctx.moveTo(-11, 5);
      ctx.lineTo(-3, -9);
      ctx.lineTo(11, -3);
      ctx.lineTo(6, 8);
      ctx.closePath();
      ctx.fillStyle = '#9bb5ca';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else {
      drawOutlinedCircle(ctx, 0, 0, 7, '#f5a83e', INK, 2);
    }
    ctx.restore();
  }

  function drawResourceNode(ctx, node, time, sunLight) {
    if (node.depleted) return;
    ctx.save();
    const shakeX = node.shakeTimer > 0 ? Math.sin(time * 55) * 4.5 * node.shakeTimer : 0;
    ctx.translate(node.x + shakeX, node.y);
    ctx.scale(node.scale, node.scale);

    // Long angled alpine shadow
    ctx.fillStyle = sunLight > 0.6 ? 'rgba(30, 54, 78, 0.25)' : 'rgba(8, 14, 24, 0.42)';
    ctx.beginPath();
    ctx.ellipse(16, 14, node.radius * 1.25, node.radius * 0.6, 0.24, 0, Math.PI * 2);
    ctx.fill();

    const sway = Math.sin(time * 1.8 + node.swayPhase) * 2.5;

    if (node.type === 'cedar' || node.type === 'resin_pine') {
      // Sturdy cedar trunk
      drawRoundedRect(ctx, -7, 0, 14, 20, 3);
      ctx.fillStyle = node.type === 'resin_pine' ? '#7d4a28' : '#633c23';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Four scalloped multi-tiered snow-laden evergreen boughs!
      const boughs = [
        { y: 6, w: 35, h: 25, c: node.type === 'resin_pine' ? '#24523f' : '#1b473f' },
        { y: -9, w: 29, h: 23, c: node.type === 'resin_pine' ? '#2e664d' : '#23594e' },
        { y: -23, w: 22, h: 21, c: node.type === 'resin_pine' ? '#3a7a5c' : '#2e6f60' },
        { y: -36, w: 14, h: 17, c: node.type === 'resin_pine' ? '#478f6c' : '#3a8472' },
      ];
      for (const b of boughs) {
        ctx.beginPath();
        ctx.moveTo(sway * 0.7, b.y - b.h);
        ctx.lineTo(b.w + sway * 0.3, b.y + 3);
        ctx.lineTo(b.w * 0.55 + sway * 0.3, b.y + 8);
        ctx.lineTo(0, b.y + 5);
        ctx.lineTo(-b.w * 0.55 + sway * 0.3, b.y + 8);
        ctx.lineTo(-b.w + sway * 0.3, b.y + 3);
        ctx.closePath();
        ctx.fillStyle = node.hitFlash > 0.2 ? '#fff0c8' : b.c;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Thick creamy snow cushion perched on upper branch
        ctx.beginPath();
        ctx.moveTo(sway * 0.7, b.y - b.h + 1);
        ctx.lineTo(b.w * 0.62 + sway * 0.4, b.y - b.h * 0.16);
        ctx.quadraticCurveTo(b.w * 0.25, b.y - b.h * 0.04, sway * 0.3, b.y - b.h * 0.22);
        ctx.quadraticCurveTo(-b.w * 0.25, b.y - b.h * 0.04, -b.w * 0.6 + sway * 0.4, b.y - b.h * 0.16);
        ctx.closePath();
        ctx.fillStyle = sunLight > 0.6 ? '#f4f9fc' : '#d2e4f2';
        ctx.fill();
      }

      if (node.type === 'resin_pine') {
        drawOutlinedCircle(ctx, -5, 5, 4.2, '#ffae38', INK, 1.6);
        drawOutlinedCircle(ctx, 6, -4, 3.8, '#ffca58', INK, 1.6);
      }
    } else if (node.type === 'flint_vein') {
      ctx.beginPath();
      ctx.moveTo(-24, 11);
      ctx.lineTo(-18, -13);
      ctx.lineTo(-2, -23);
      ctx.lineTo(16, -11);
      ctx.lineTo(24, 10);
      ctx.lineTo(6, 16);
      ctx.lineTo(-15, 15);
      ctx.closePath();
      ctx.fillStyle = node.hitFlash > 0.2 ? '#fff4d6' : '#56677a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-15, -10);
      ctx.lineTo(-2, -21);
      ctx.lineTo(13, -9);
      ctx.lineTo(0, 2);
      ctx.closePath();
      ctx.fillStyle = '#92a8bc';
      ctx.fill();

      drawOutlinedCircle(ctx, 8, -4, 4.5, '#c2e9ff', INK, 1.5);
      drawOutlinedCircle(ctx, -8, 2, 3.8, '#d4f0ff', INK, 1.5);
    } else if (node.type === 'berry_briar') {
      for (const [ox, oy, r] of [[-10, 4, 13], [10, 4, 13], [0, -5, 14]]) {
        drawOutlinedCircle(ctx, ox, oy, r, '#2f5e50', INK, 2.2);
      }
      for (const [ox, oy] of [[-9, -1], [0, -9], [9, 0], [-2, 5], [7, -6]]) {
        drawOutlinedCircle(ctx, ox, oy, 4.3, '#f04668', INK, 1.6);
      }
    } else if (node.type === 'herb_tuft') {
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * 0.36);
        ctx.beginPath();
        ctx.ellipse(0, -9, 4.5, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#4cc884';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.restore();
      }
      drawOutlinedCircle(ctx, 0, -4, 4, '#c0ffe4', INK, 1.4);
    } else if (node.type === 'relic_cairn') {
      for (const [y, rx, ry] of [[8, 20, 9], [0, 15, 7], [-7, 10, 5]]) {
        ctx.beginPath();
        ctx.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#6c7c8e';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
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

  function drawStructure(ctx, s, time) {
    ctx.save();
    ctx.translate(s.x, s.y);

    // Contact shadow
    ctx.fillStyle = 'rgba(10, 18, 28, 0.36)';
    ctx.beginPath();
    ctx.ellipse(4, 10, s.radius * 1.15, s.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    if (s.type === 'lean_to_shelter') {
      // Pitched Fur-and-Canvas Lean-To Expedition Shelter + Stacked Firewood Pile!
      // Warm interior shelter mouth facing hearth
      ctx.beginPath();
      ctx.moveTo(-28, 12);
      ctx.lineTo(28, 12);
      ctx.lineTo(16, -12);
      ctx.lineTo(-18, -12);
      ctx.closePath();
      ctx.fillStyle = '#2d221c';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Warm hearth light bounce along shelter opening & front roof eaves!
      ctx.fillStyle = 'rgba(255, 178, 76, 0.36)';
      ctx.beginPath();
      ctx.ellipse(2, 7, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Timber A-frame ridge poles
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-34, 14); ctx.lineTo(-16, -28);
      ctx.moveTo(34, 14); ctx.lineTo(18, -28);
      ctx.moveTo(-20, -26); ctx.lineTo(22, -26);
      ctx.stroke();
      ctx.strokeStyle = '#8d562b';
      ctx.lineWidth = 3.8;
      ctx.stroke();

      // Stitched ochre hide/canvas roof canopy
      ctx.beginPath();
      ctx.moveTo(-32, 8);
      ctx.lineTo(-17, -26);
      ctx.lineTo(20, -26);
      ctx.lineTo(32, 8);
      ctx.closePath();
      ctx.fillStyle = '#bd7d42';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Subtle warm golden firelight rim along bottom front eave
      ctx.strokeStyle = 'rgba(255, 206, 112, 0.75)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-28, 6);
      ctx.lineTo(28, 6);
      ctx.stroke();

      // Stitched fur hide patch & snow cap resting on roof ridge
      ctx.beginPath();
      ctx.moveTo(-22, -10);
      ctx.lineTo(-15, -25);
      ctx.lineTo(18, -25);
      ctx.lineTo(24, -9);
      ctx.quadraticCurveTo(0, -4, -22, -10);
      ctx.closePath();
      ctx.fillStyle = '#ebf4fa';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Neatly stacked cordwood pile beside the shelter!
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3 - row; col++) {
          const wx = 32 + col * 6.5 + row * 3;
          const wy = 14 - row * 5.5;
          drawOutlinedCircle(ctx, wx, wy, 4, '#c47b3d', INK, 1.6);
          drawOutlinedCircle(ctx, wx, wy, 2.2, '#f0cb93', INK, 0);
        }
      }
    } else if (s.type === 'hearth') {
      const lit = s.fuel > 2;
      if (lit) {
        const pulse = 1 + Math.sin(s.flamePhase * 1.3) * 0.08;
        const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, s.heatRadius * 0.8 * pulse);
        glow.addColorStop(0, 'rgba(255, 184, 72, 0.5)');
        glow.addColorStop(0.55, 'rgba(255, 118, 36, 0.2)');
        glow.addColorStop(1, 'rgba(255, 100, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, s.heatRadius * 0.8 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stone hearth ring
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        drawOutlinedCircle(ctx, Math.cos(a) * 22, Math.sin(a) * 15, 7.6, '#7e8f9e', INK, 2.3);
      }

      // Crossed charred logs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-13, -5); ctx.lineTo(13, 6);
      ctx.moveTo(13, -5); ctx.lineTo(-13, 6);
      ctx.stroke();
      ctx.strokeStyle = '#784424';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      if (lit) {
        const flick = Math.sin(s.flamePhase * 2.1) * 3.5;
        ctx.beginPath();
        ctx.moveTo(-14, 3);
        ctx.quadraticCurveTo(-14, -18, flick * 0.6, -31 - Math.abs(flick));
        ctx.quadraticCurveTo(14, -17, 14, 3);
        ctx.quadraticCurveTo(0, 10, -14, 3);
        ctx.closePath();
        ctx.fillStyle = '#ff7624';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-8, 2);
        ctx.quadraticCurveTo(-5, -11, -flick * 0.4, -21);
        ctx.quadraticCurveTo(7, -11, 8, 2);
        ctx.closePath();
        ctx.fillStyle = '#ffe87c';
        ctx.fill();

        // Drifting golden hearth embers & rising sparks
        for (let i = 0; i < 12; i++) {
          const t = (time * 0.85 + i * 0.13) % 1;
          const ex = Math.sin(time * 2.4 + i * 1.9) * 26 + t * 22;
          const ey = -10 - t * 68;
          ctx.fillStyle = i % 2 === 0
            ? `rgba(255, 232, 130, ${(1 - t) * 0.98})`
            : `rgba(255, 162, 66, ${(1 - t) * 0.92})`;
          ctx.beginPath();
          ctx.arc(ex, ey, 2.8 * (1 - t * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (s.type === 'windbreak') {
      ctx.strokeStyle = 'rgba(130, 218, 250, 0.34)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, s.windShelterRadius * 0.55, -0.8, 0.8);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.rotate(s.angle || -0.35);
      drawRoundedRect(ctx, -36, -12, 72, 23, 5);
      ctx.fillStyle = '#6c7d8e';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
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
      ctx.fillStyle = '#edf6fc';
      ctx.fill();
      ctx.restore();
    } else if (s.type === 'spike_palings') {
      ctx.save();
      ctx.rotate(s.angle || 0.25);
      drawRoundedRect(ctx, -30, 0, 60, 8.5, 3);
      ctx.fillStyle = '#7d4a26';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      for (const sx of [-24, -12, 0, 12, 24]) {
        ctx.beginPath();
        ctx.moveTo(sx - 4.4, 11);
        ctx.lineTo(sx, -20);
        ctx.lineTo(sx + 4.4, 11);
        ctx.closePath();
        ctx.fillStyle = '#c27e46';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - 2.6, -11);
        ctx.lineTo(sx, -20);
        ctx.lineTo(sx + 2.6, -11);
        ctx.closePath();
        ctx.fillStyle = '#eb5858';
        ctx.fill();
      }
      ctx.restore();
    } else if (s.type === 'drying_rack') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, 13); ctx.lineTo(-17, -19);
      ctx.moveTo(24, 13); ctx.lineTo(17, -19);
      ctx.moveTo(-24, -16); ctx.lineTo(24, -16);
      ctx.stroke();
      ctx.strokeStyle = '#a36535';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      for (const hx of [-11, 0, 11]) {
        ctx.beginPath();
        ctx.ellipse(hx, -4, 5.2, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#cc5036';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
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
      drawOutlinedCircle(ctx, 1, 2, 4.2, '#f04668', INK, 1.5);
    } else if (s.type === 'signal_brazier') {
      const lit = s.fuel > 2;
      if (lit) {
        const pulse = 1 + Math.sin(s.flamePhase * 1.4) * 0.08;
        const glow = ctx.createRadialGradient(0, -10, 12, 0, -10, 180 * pulse);
        glow.addColorStop(0, 'rgba(255, 206, 82, 0.58)');
        glow.addColorStop(0.5, 'rgba(255, 126, 38, 0.24)');
        glow.addColorStop(1, 'rgba(255, 96, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -10, 180 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      drawRoundedRect(ctx, -22, -2, 44, 19, 6);
      ctx.fillStyle = '#627385';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-19, -15); ctx.lineTo(19, -15); ctx.lineTo(14, 0); ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fillStyle = '#2d3742';
      ctx.fill();
      ctx.stroke();

      if (lit) {
        const f = Math.sin(s.flamePhase * 2.4) * 4;
        ctx.beginPath();
        ctx.moveTo(-15, -15);
        ctx.quadraticCurveTo(-16, -38, f * 0.5, -52 - Math.abs(f));
        ctx.quadraticCurveTo(16, -37, 15, -15);
        ctx.closePath();
        ctx.fillStyle = '#ff8426';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-8, -15);
        ctx.quadraticCurveTo(-6, -30, -f * 0.3, -39);
        ctx.quadraticCurveTo(7, -30, 8, -15);
        ctx.closePath();
        ctx.fillStyle = '#fff29c';
        ctx.fill();
      }
    } else if (s.type === 'storage_crate') {
      drawRoundedRect(ctx, -19, -14, 38, 27, 4);
      ctx.fillStyle = '#b9773f';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = '#3b4754';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-19, -3); ctx.lineTo(19, -3);
      ctx.stroke();
      drawOutlinedCircle(ctx, 0, -3, 3.8, '#f5c656', INK, 1.5);
    } else if (s.type === 'watch_lantern') {
      drawRoundedRect(ctx, -3.5, -26, 7, 38, 2);
      ctx.fillStyle = '#7e4e2a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawOutlinedCircle(ctx, 0, -26, 9.5, '#ffda6b', INK, 2.2);
    } else {
      drawRoundedRect(ctx, -16, -14, 32, 26, 6);
      ctx.fillStyle = s.type === 'stone_kiln' ? '#707e8c' : '#8c5e3a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawOutlinedCircle(ctx, 0, -2, 6, s.type === 'herb_press' ? '#58d49c' : '#ff9c3d', INK, 1.6);
    }

    if (s.maxFuel > 0) {
      const pct = Math.max(0, Math.min(1, s.fuel / s.maxFuel));
      drawRoundedRect(ctx, -21, 23, 42, 6.5, 3);
      ctx.fillStyle = '#151f2b';
      ctx.fill();
      drawRoundedRect(ctx, -20, 24, 40 * pct, 4.5, 2);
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
      const coneLen = c.type === 'night_stag' ? 175 : 124;
      const spread = c.type === 'night_stag' ? 0.36 : 0.28;
      ctx.save();
      ctx.rotate(c.lungeAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, coneLen, -spread, spread);
      ctx.closePath();
      ctx.fillStyle = `rgba(245, 56, 56, ${0.18 + prog * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 96, 78, ${0.7 + prog * 0.3})`;
      ctx.lineWidth = 3;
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

    // Night-Stag crystalline frost shockwave rings on snow!
    if (c.type === 'night_stag') {
      const pulse = 0.88 + Math.sin(time * 3.5) * 0.12;
      const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, 142 * pulse);
      aura.addColorStop(0, 'rgba(116, 244, 255, 0.42)');
      aura.addColorStop(0.55, 'rgba(72, 200, 255, 0.18)');
      aura.addColorStop(1, 'rgba(72, 180, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 142 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(132, 246, 255, 0.65)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 6, 86 * pulse, 44 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Contact shadow
    ctx.fillStyle = 'rgba(10, 18, 28, 0.36)';
    ctx.beginPath();
    ctx.ellipse(3, 12, c.radius * 1.35, c.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const facingLeft = Math.cos(c.angle) < -0.15;
    const stride = Math.sin(c.animPhase) * 5;

    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);

    if (c.type === 'frost_wolf' || c.type === 'alpha_stalker') {
      const isAlpha = c.type === 'alpha_stalker';
      const sc = isAlpha ? 1.38 : 1.18;
      ctx.scale(sc, sc);
      const bodyFill = c.hitFlash > 0.2 ? '#fff4d8' : isAlpha ? '#24303e' : '#526b85';
      const maneFill = isAlpha ? '#93acc4' : '#d2e2f0';

      // Snow-kick puffs behind back paws
      ctx.fillStyle = 'rgba(232, 245, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(-22, 13, 4.5, 0, Math.PI * 2);
      ctx.arc(-28, 10, 3, 0, Math.PI * 2);
      ctx.fill();

      // Long flowing bushy wolf tail
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.quadraticCurveTo(-30, -13 + stride * 0.4, -34, -2);
      ctx.quadraticCurveTo(-28, 8, -15, 4);
      ctx.closePath();
      ctx.fillStyle = maneFill;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Dynamic leaping lupine legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-13, 4); ctx.lineTo(-20 - stride * 0.6, 15);
      ctx.moveTo(-7, 5); ctx.lineTo(-10 + stride * 0.5, 16);
      ctx.moveTo(9, 4); ctx.lineTo(15 - stride * 0.5, 15);
      ctx.moveTo(14, 2); ctx.lineTo(24 + stride * 0.6, 12);
      ctx.stroke();

      // Lean arched wolf torso & muscular haunch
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
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Shaggy frost-mane ruff around shoulders
      ctx.beginPath();
      ctx.moveTo(4, -11);
      ctx.lineTo(10, -14);
      ctx.lineTo(14, -9);
      ctx.lineTo(18, -3);
      ctx.lineTo(11, 7);
      ctx.lineTo(4, 3);
      ctx.lineTo(1, -4);
      ctx.closePath();
      ctx.fillStyle = maneFill;
      ctx.fill();
      ctx.stroke();

      // Wolf head, long pointed muzzle & bared white fangs!
      ctx.beginPath();
      ctx.moveTo(11, -12);
      ctx.lineTo(29, -6);
      ctx.lineTo(28, -1);
      ctx.lineTo(20, 1);
      ctx.lineTo(25, 4);
      ctx.lineTo(12, 4);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.stroke();

      // White fangs in snarling jaw
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(22, -1); ctx.lineTo(23.5, 3); ctx.lineTo(25, -1);
      ctx.closePath();
      ctx.fill();

      // Twin sharp pointed wolf ears
      ctx.beginPath();
      ctx.moveTo(10, -11); ctx.lineTo(11, -21); ctx.lineTo(16, -11);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15, -10); ctx.lineTo(18, -19); ctx.lineTo(20, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing amber (Frost-Wolf) or crimson (Alpha Stalker) predator eye
      drawOutlinedCircle(ctx, 19, -7, 2.8, isAlpha ? '#ff3d3d' : '#ffcb38', INK, 1.1);
    } else if (c.type === 'night_stag') {
      // TOWERING 1.85x Hollow-Antler Night-Stag apex threat!
      ctx.scale(1.68, 1.68);
      const bodyFill = c.hitFlash > 0.2 ? '#e6fbff' : '#162738';

      // Tall frost-veined legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 5); ctx.lineTo(-17 - stride * 0.5, 23);
      ctx.moveTo(-6, 6); ctx.lineTo(-5 + stride * 0.5, 24);
      ctx.moveTo(10, 5); ctx.lineTo(12 - stride * 0.5, 23);
      ctx.moveTo(16, 4); ctx.lineTo(20 + stride * 0.5, 22);
      ctx.stroke();

      // Regal dark stag torso with glowing frost rib markings
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 13, -0.06, 0, Math.PI * 2);
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = '#6feaff';
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Tall arched neck & frost-bone skull
      ctx.beginPath();
      ctx.moveTo(9, -3);
      ctx.lineTo(17, -25);
      ctx.lineTo(31, -21);
      ctx.lineTo(29, -13);
      ctx.lineTo(18, 4);
      ctx.closePath();
      ctx.fillStyle = '#20374d';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Radiant crystalline cyan antler halo
      ctx.save();
      ctx.strokeStyle = 'rgba(98, 242, 255, 0.35)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(17, -24); ctx.lineTo(7, -48); ctx.lineTo(-4, -56);
      ctx.moveTo(11, -38); ctx.lineTo(20, -49);
      ctx.moveTo(21, -24); ctx.lineTo(29, -48); ctx.lineTo(40, -56);
      ctx.moveTo(25, -36); ctx.lineTo(38, -42);
      ctx.stroke();

      // Crisp bright crystalline teal antlers!
      ctx.strokeStyle = '#9cf8ff';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.restore();

      drawOutlinedCircle(ctx, 24, -20, 3.6, '#a6fbff', INK, 1.2);
    } else if (c.type === 'snow_hare') {
      const hopY = c.state === 'trapped' ? 0 : -Math.abs(Math.sin(c.animPhase)) * 5;
      ctx.translate(0, hopY);
      drawOutlinedCircle(ctx, -11, 1, 5, '#ffffff', INK, 1.7);
      ctx.beginPath();
      ctx.ellipse(0, 1, 11, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f6fbff';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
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
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawOutlinedCircle(ctx, -2, -1, 4, '#fff29e', INK, 0);
    }

    ctx.restore();

    if (c.hp < c.maxHp) {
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
      const tg = ctx.createRadialGradient(18, -8, 6, 18, -8, 148 * pulse);
      tg.addColorStop(0, 'rgba(255, 198, 82, 0.48)');
      tg.addColorStop(0.55, 'rgba(255, 126, 38, 0.18)');
      tg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(18, -8, 148 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Contact shadow
    ctx.fillStyle = 'rgba(10, 18, 28, 0.38)';
    ctx.beginPath();
    ctx.ellipse(2, 16, 22, 11, 0, 0, Math.PI * 2);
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

    const bob = Math.sin(player.walkCycle) * 2.4;
    const facingLeft = Math.cos(player.angle) < -0.15;

    ctx.save();
    ctx.scale(1.28, 1.28); // 1.3x expressive hero silhouette!
    if (facingLeft) ctx.scale(-1, 1);

    const step = Math.sin(player.walkCycle) * 4.5;
    drawRoundedRect(ctx, -9 + step, 7, 7.5, 9.5, 3);
    ctx.fillStyle = '#3b281e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRect(ctx, 2 - step, 7, 7.5, 9.5, 3);
    ctx.fillStyle = '#3b281e';
    ctx.fill();
    ctx.stroke();

    // Expedition backpack + rolled bedroll
    drawRoundedRect(ctx, -20, -12 + bob, 11.5, 21, 4);
    ctx.fillStyle = '#7c5334';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    drawRoundedRect(ctx, -21, -16 + bob, 13, 6.5, 3);
    ctx.fillStyle = '#dec496';
    ctx.fill();
    ctx.stroke();

    // Fur-trimmed ochre alpine parka
    ctx.beginPath();
    ctx.moveTo(-13, 9 + bob);
    ctx.lineTo(-10.5, -10.5 + bob);
    ctx.quadraticCurveTo(0, -16.5 + bob, 11.5, -10.5 + bob);
    ctx.lineTo(13.5, 9 + bob);
    ctx.closePath();
    ctx.fillStyle = player.hurtFlash > 0.2 ? '#ff8a8a' : '#d16b36';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Warm hearth rim-light highlight along front parka edge!
    ctx.strokeStyle = 'rgba(255, 220, 140, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(9, -10 + bob);
    ctx.lineTo(12, 6 + bob);
    ctx.stroke();

    // Shearling fur hem & collar
    drawRoundedRect(ctx, -13.5, 4 + bob, 27, 6, 3);
    ctx.fillStyle = '#f2e5cd';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hooded head & face
    drawOutlinedCircle(ctx, 1, -15.5 + bob, 12, '#c85f2c', INK, 2.3);
    drawOutlinedCircle(ctx, 4.2, -15.5 + bob, 8.6, '#f2e5cd', INK, 2);
    drawOutlinedCircle(ctx, 6.2, -15.5 + bob, 5.4, '#ebb994', INK, 1.4);
    drawOutlinedCircle(ctx, 8.4, -16.5 + bob, 1.5, INK, INK, 0);

    // Held Resin Torch or Flint Cedar Axe
    if (player.torchTimer > 0) {
      ctx.save();
      ctx.translate(16, -6 + bob);
      ctx.rotate(0.2);
      drawRoundedRect(ctx, -2.5, -10, 5, 21, 2);
      ctx.fillStyle = '#754423';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      const fl = Math.sin(time * 13) * 2.2;
      ctx.beginPath();
      ctx.moveTo(-6.5, -9);
      ctx.quadraticCurveTo(-6, -23, fl, -28);
      ctx.quadraticCurveTo(6.5, -22, 6.5, -9);
      ctx.closePath();
      ctx.fillStyle = '#ff8424';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -15, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#fff29e';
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
      ctx.lineWidth = 1.8;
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
    ctx.strokeStyle = '#ff5436';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawBlueprintGhost(ctx, state) {
    const bp = state.buildMode;
    if (!bp || !bp.active || !bp.structureType) return;
    const check = validatePlacement(bp.structureType, bp.worldX, bp.worldY, state.structures, state.world.nodes, state.player);
    ctx.save();
    ctx.translate(bp.worldX, bp.worldY);

    const ringColor = check.valid ? '#58e89e' : '#f25858';
    const fillColor = check.valid ? 'rgba(88, 232, 158, 0.24)' : 'rgba(242, 88, 88, 0.24)';

    if (bp.structureType === 'signal_brazier' || bp.structureType === 'hearth') {
      ctx.strokeStyle = 'rgba(255, 198, 88, 0.6)';
      ctx.lineWidth = 2.4;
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
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.globalAlpha = 0.82;
    drawStructure(ctx, {
      type: bp.structureType,
      x: 0,
      y: 0,
      radius: 26,
      fuel: 100,
      maxFuel: 100,
      heatRadius: 120,
      flamePhase: state.time * 4,
      angle: 0,
    }, state.time);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawLightingAndAurora(ctx, state, camX, camY, viewW, viewH, sunLight, dusk, zoom = 1.18) {
    const { structures, player, clock } = state;

    const darkness = Math.max(0, (1 - sunLight) * 0.76);
    if (darkness > 0.04) {
      const { lightCanvas: lc, lightCtx: lctx, lw, lh } = ensureLightLayer(viewW, viewH);
      const sx = lw / viewW;
      const sy = lh / viewH;

      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, lw, lh);
      lctx.fillStyle = dusk > 0.35
        ? `rgba(14, 24, 46, ${darkness * 0.78})`
        : `rgba(7, 15, 30, ${Math.min(0.8, darkness)})`;
      lctx.fillRect(0, 0, lw, lh);

      lctx.globalCompositeOperation = 'destination-out';
      const punchLight = (wx, wy, radius, intensity = 1) => {
        const px = ((wx - camX) * zoom + viewW * 0.5) * sx;
        const py = ((wy - camY) * zoom + viewH * 0.5) * sy;
        const r = radius * zoom * sx;
        const g = lctx.createRadialGradient(px, py, r * 0.14, px, py, r);
        g.addColorStop(0, `rgba(0, 0, 0, ${intensity})`);
        g.addColorStop(0.55, `rgba(0, 0, 0, ${intensity * 0.68})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(px, py, r, 0, Math.PI * 2);
        lctx.fill();
      };

      punchLight(player.x, player.y, player.torchTimer > 0 ? 280 : 175, 0.96);
      for (const s of structures) {
        if (s.lightRadius > 0 && s.fuel > 2) {
          const fuelScale = 0.55 + 0.45 * Math.min(1, s.fuel / (s.maxFuel * 0.4));
          punchLight(s.x, s.y, s.lightRadius * 1.2 * fuelScale, 0.98);
        }
      }

      ctx.drawImage(lc, 0, 0, viewW, viewH);

      // Warm golden-amber volumetric camp firelight bloom
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of structures) {
        if (s.lightRadius > 0 && s.fuel > 2) {
          const px = (s.x - camX) * zoom + viewW * 0.5;
          const py = (s.y - camY) * zoom + viewH * 0.5;
          const r = s.lightRadius * 0.98 * zoom;
          const g = ctx.createRadialGradient(px, py, 10, px, py, r);
          g.addColorStop(0, 'rgba(255, 172, 58, 0.3)');
          g.addColorStop(0.55, 'rgba(255, 114, 34, 0.11)');
          g.addColorStop(1, 'rgba(255, 90, 20, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Intense Emerald-Teal Aurora Borealis Curtains + Shimmering Light Pillars at Night!
    const aurora = getAuroraIntensity(clock);
    if (aurora > 0.08) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let band = 0; band < 4; band++) {
        ctx.beginPath();
        const baseY = 76 + band * 48;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= viewW; x += 36) {
          const wave = Math.sin(x * 0.005 + clock.auroraPhase + band * 1.3) * 38
            + Math.cos(x * 0.011 - clock.auroraPhase * 0.7 + band) * 20;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(viewW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, 0, 0, baseY + 86);
        ag.addColorStop(0, `rgba(42, 255, 194, ${Math.min(0.62, aurora * (0.48 - band * 0.08))})`);
        ag.addColorStop(0.55, `rgba(54, 218, 255, ${Math.min(0.45, aurora * (0.34 - band * 0.05))})`);
        ag.addColorStop(1, 'rgba(40, 180, 220, 0)');
        ctx.fillStyle = ag;
        ctx.fill();
      }
      // Vertical shimmering aurora light rays
      for (let i = 0; i < 14; i++) {
        const rx = ((i * 97 + clock.auroraPhase * 28) % viewW);
        const rw = 22 + (i % 3) * 14;
        const rg = ctx.createLinearGradient(rx, 0, rx, 220);
        rg.addColorStop(0, `rgba(82, 255, 210, ${aurora * 0.24})`);
        rg.addColorStop(1, 'rgba(82, 255, 210, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(rx, 0, rw, 220);
      }
      ctx.restore();
    }

    // Golden Alpine Morning Sunlight Beams & Warm Wash
    if (sunLight > 0.75) {
      ctx.save();
      const sg = ctx.createLinearGradient(0, 0, viewW * 0.78, viewH * 0.65);
      sg.addColorStop(0, 'rgba(255, 222, 138, 0.28)');
      sg.addColorStop(0.55, 'rgba(255, 234, 174, 0.12)');
      sg.addColorStop(1, 'rgba(255, 238, 174, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    // Blizzard Snow Streaks & Flakes
    const activeFlakes = Math.floor(42 + clock.squallIntensity * 150);
    const windSpeed = clock.weather.windSpeed;
    ctx.save();
    for (let i = 0; i < activeFlakes; i++) {
      const f = snowflakes[i];
      const fx = ((f.x * viewW + state.time * (windSpeed * 2.4) * f.speed) % (viewW + 40)) - 20;
      const fy = ((f.y * viewH + state.time * (55 + windSpeed * 1.2) * f.speed) % (viewH + 40)) - 20;
      if (clock.squallIntensity > 0.45) {
        ctx.strokeStyle = `rgba(232, 246, 255, ${0.3 + f.size * 0.11})`;
        ctx.lineWidth = Math.max(1.2, f.size * 0.62);
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx - 12 - clock.squallIntensity * 14, fy - 4 - clock.squallIntensity * 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(246, 252, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawWorldCalloutsOverlay(ctx, state, camX, camY, viewW, viewH, zoom) {
    // Drawn AFTER snow streaks & lighting so NO snow line EVER cuts through any label!
    const toScreen = (wx, wy) => ({
      x: (wx - camX) * zoom + viewW * 0.5,
      y: (wy - camY) * zoom + viewH * 0.5,
    });

    // Blueprint label (extra-bold 15.5px so it pops at 252x160!)
    const bp = state.buildMode;
    if (bp && bp.active && bp.structureType) {
      const check = validatePlacement(bp.structureType, bp.worldX, bp.worldY, state.structures, state.world.nodes, state.player);
      const sp = toScreen(bp.worldX, bp.worldY - 58);
      drawDiegeticPill(
        ctx,
        sp.x,
        sp.y,
        check.valid ? `PLACE ${bp.label.toUpperCase()} [CLICK]` : check.reason.toUpperCase(),
        check.valid ? '#17754d' : '#8c2828',
        '#fff9ee',
        INK,
        15.5,
      );
    }

    // Creature telegraph pills (LUNGE! / FROST CHARGE!)
    for (const c of state.creatures) {
      if (c.hostile && c.state === 'telegraph') {
        const yOff = c.type === 'night_stag' ? -102 : -c.radius - 28;
        const sp = toScreen(c.x, c.y + yOff);
        drawDiegeticPill(ctx, sp.x, sp.y, c.type === 'night_stag' ? 'FROST CHARGE!' : 'LUNGE!', '#d93434', '#fff7ee', INK, 13.5);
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
      const shakeX = state.shake > 0 ? Math.sin(state.time * 73) * state.shake : 0;
      const shakeY = state.shake > 0 ? Math.cos(state.time * 67) * state.shake : 0;
      const camX = state.camera.x + shakeX;
      const camY = state.camera.y + shakeY;
      const zoom = state.camera.zoom || 1.2;

      const worldViewW = viewW / zoom;
      const worldViewH = viewH / zoom;

      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-worldViewW * 0.5, -worldViewH * 0.5);

      drawTerrain(ctx, state, camX, camY, worldViewW, worldViewH, sunLight, dusk);

      ctx.save();
      ctx.translate(worldViewW * 0.5 - camX, worldViewH * 0.5 - camY);

      const drawables = [];
      for (const n of state.world.nodes) {
        if (!n.depleted && Math.abs(n.x - camX) < worldViewW * 0.72 && Math.abs(n.y - camY) < worldViewH * 0.72) {
          drawables.push({ y: n.y, draw: () => drawResourceNode(ctx, n, state.time, sunLight) });
        }
      }
      for (const s of state.structures) {
        drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, state.time) });
      }
      for (const c of state.creatures) {
        if (Math.abs(c.x - camX) < worldViewW * 0.74 && Math.abs(c.y - camY) < worldViewH * 0.74) {
          drawables.push({ y: c.y, draw: () => drawCreature(ctx, c, state.time) });
        }
      }
      drawables.push({ y: state.player.y, draw: () => drawSurvivor(ctx, state, state.time) });
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.draw();

      drawBlueprintGhost(ctx, state);

      // Combat starburst impact flashes!
      for (const fl of state.impactFlashes || []) {
        drawImpactFlash(ctx, fl);
      }

      // Particles (sparks, woodchips, snow puffs)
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

      // Atmospheric lighting, aurora borealis, and snow streaks
      drawLightingAndAurora(ctx, state, camX, camY, viewW, viewH, sunLight, dusk, zoom);

      // World callout pills & floating pickup/damage numbers ON TOP of snow streaks!
      drawWorldCalloutsOverlay(ctx, state, camX, camY, viewW, viewH, zoom);
    },
  };
}
