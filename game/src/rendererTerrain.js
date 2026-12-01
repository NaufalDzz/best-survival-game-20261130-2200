// rendererTerrain.js — High-craft painterly multi-layered alpine terrain renderer:
// golden-hour-meets-aurora dusk sky, radiant rose-gold dawn sunrise, sweeping aurora curtains,
// wind-sculpted high-contrast snowdrifts (warm firelit crests vs cool indigo leeward troughs),
// packed-earth camp courtyard & trodden footpaths linking structures, layered basalt rock shelves,
// pine-needle clearings, and Cracked Tarn translucent ice with dramatic aurora reflections & reeds.

const INK = '#151e2c';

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

function traceSmoothClosedLoop(ctx, pts, scale = 1.0, offsetX = 0, offsetY = 0) {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  const firstMidX = ((pts[n - 1].x + pts[0].x) * 0.5) * scale + offsetX;
  const firstMidY = ((pts[n - 1].y + pts[0].y) * 0.5) * scale + offsetY;
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const next = pts[(i + 1) % n];
    const midX = ((p.x + next.x) * 0.5) * scale + offsetX;
    const midY = ((p.y + next.y) * 0.5) * scale + offsetY;
    ctx.quadraticCurveTo(p.x * scale + offsetX, p.y * scale + offsetY, midX, midY);
  }
  ctx.closePath();
}

export function drawAlpineHorizon(ctx, state, viewW, viewH, sunLight, dusk, aurora, camX) {
  const { clock } = state;
  const isDawn = clock.hour >= 5.2 && clock.hour < 7.8;
  const isMorning = sunLight > 0.68 && !isDawn;
  const isDusk = dusk > 0.35 && !isDawn;
  const horizonH = Math.min(188, Math.max(138, viewH * 0.22));
  const parallax = (camX || 0) * 0.06;

  const foothillY = (x) => (
    horizonH
    + Math.sin(x * 0.0052 + 0.6) * 16
    + Math.cos(x * 0.0115 - 0.8) * 8
  );

  ctx.save();
  // 1. Sky gradient clipped smoothly above curved foothill contour
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(viewW, 0);
  for (let x = viewW; x >= 0; x -= 28) {
    ctx.lineTo(x, foothillY(x) + 12);
  }
  ctx.closePath();
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(0, 0, viewW, horizonH + 18);
  if (isDawn) {
    // Radiant golden-rose triumphant alpine sunrise (Shot 04!)
    skyGrad.addColorStop(0, '#2a2248');
    skyGrad.addColorStop(0.32, '#994664');
    skyGrad.addColorStop(0.68, '#f09458');
    skyGrad.addColorStop(1, '#ffe09c');
  } else if (isMorning) {
    skyGrad.addColorStop(0, '#24588a');
    skyGrad.addColorStop(0.45, '#5d9bc6');
    skyGrad.addColorStop(0.84, '#d0e2e8');
    skyGrad.addColorStop(1, '#f8e6bd');
  } else if (isDusk) {
    // DRAMATIC GOLDEN-HOUR-MEETS-AURORA DUSK: fiery sunset left/center melting into deep aurora indigo right!
    skyGrad.addColorStop(0, '#c85b3a');
    skyGrad.addColorStop(0.28, '#944358');
    skyGrad.addColorStop(0.55, '#2b2856');
    skyGrad.addColorStop(0.82, '#0e1f3f');
    skyGrad.addColorStop(1, '#091830');
  } else {
    skyGrad.addColorStop(0, '#030a16');
    skyGrad.addColorStop(0.55, '#0a1c34');
    skyGrad.addColorStop(1, '#143450');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, horizonH + 34);

  // Warm molten alpenglow band along left/center alpine horizon at dusk
  if (isDusk) {
    const duskGlow = ctx.createRadialGradient(viewW * 0.24, horizonH * 0.88, 18, viewW * 0.24, horizonH * 0.82, viewW * 0.44);
    duskGlow.addColorStop(0, 'rgba(255, 198, 96, 0.94)');
    duskGlow.addColorStop(0.36, 'rgba(246, 114, 58, 0.62)');
    duskGlow.addColorStop(0.72, 'rgba(156, 56, 94, 0.26)');
    duskGlow.addColorStop(1, 'rgba(28, 32, 72, 0)');
    ctx.fillStyle = duskGlow;
    ctx.fillRect(0, 0, viewW, horizonH + 34);
  }

  // Crisp alpine stars twinkling in dusk/night upper sky
  if (!isMorning) {
    ctx.fillStyle = isDusk ? 'rgba(255, 246, 224, 0.72)' : isDawn ? 'rgba(255, 232, 210, 0.4)' : 'rgba(218, 246, 255, 0.78)';
    for (let i = 0; i < 46; i++) {
      const sx = ((i * 197 + 41) % Math.max(1, Math.floor(viewW)));
      const sy = 8 + ((i * 73) % Math.max(1, Math.floor(horizonH * 0.52)));
      if (isDusk && sx < viewW * 0.34) continue; // Keep stars crisp in the darker indigo aurora half
      const sr = (i % 3 === 0) ? 1.6 : 1.05;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Radiant Sun / Alpenglow / Rose-Gold Sunrise Bloom
  if (isDawn || isMorning) {
    const sunX = isMorning ? viewW * 0.22 : viewW * 0.5;
    const sunY = isMorning ? horizonH * 0.36 : horizonH * 0.68;
    const glowR = isDawn ? 420 : 250;
    const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, glowR);
    if (isMorning) {
      sg.addColorStop(0, 'rgba(255, 250, 212, 0.92)');
      sg.addColorStop(0.38, 'rgba(255, 224, 148, 0.42)');
      sg.addColorStop(1, 'rgba(255, 220, 140, 0)');
    } else {
      sg.addColorStop(0, 'rgba(255, 236, 166, 0.95)');
      sg.addColorStop(0.35, 'rgba(255, 162, 104, 0.62)');
      sg.addColorStop(0.7, 'rgba(216, 94, 118, 0.28)');
      sg.addColorStop(1, 'rgba(140, 62, 108, 0)');
    }
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, viewW, horizonH + 40);
  }

  // Sweeping Emerald-Cyan + Magenta Aurora Borealis Curtains (vivid on right dusk sky & across full night!)
  const effectiveAurora = isDusk ? Math.max(aurora, 0.82) : aurora;
  if (effectiveAurora > 0.08 && !isMorning && !isDawn) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const xStart = isDusk ? Math.round(viewW * 0.44) : -20;
    const ribbons = isDusk
      ? [
        { yBase: 52, h: 122, amp: 24, phase: 0.4, topC: [168, 78, 255], midC: [42, 240, 226], botC: [68, 255, 188], a: 0.84 },
        { yBase: 86, h: 96, amp: 20, phase: 2.1, topC: [112, 198, 255], midC: [52, 252, 200], botC: [134, 255, 174], a: 0.64 },
      ]
      : [
        { yBase: 52, h: 146, amp: 28, phase: 0.0, topC: [188, 72, 255], midC: [48, 222, 255], botC: [42, 255, 186], a: 0.82 },
        { yBase: 86, h: 128, amp: 32, phase: 1.8, topC: [148, 64, 248], midC: [36, 248, 196], botC: [110, 255, 168], a: 0.66 },
        { yBase: 118, h: 100, amp: 22, phase: 3.4, topC: [216, 86, 242], midC: [62, 206, 255], botC: [46, 255, 208], a: 0.5 },
      ];
    for (let r = 0; r < ribbons.length; r++) {
      const rb = ribbons[r];
      ctx.beginPath();
      const topPts = [];
      const botPts = [];
      for (let x = xStart; x <= viewW + 24; x += 22) {
        const w = Math.sin(x * 0.0048 + clock.auroraPhase * 0.85 + rb.phase) * rb.amp
          + Math.cos(x * 0.011 - clock.auroraPhase * 0.55 + r) * (rb.amp * 0.48);
        const by = rb.yBase + w;
        botPts.push([x, by + rb.h * 0.52]);
        topPts.push([x, Math.max(0, by - rb.h * 0.52)]);
      }
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      for (const [tx, ty] of topPts) ctx.lineTo(tx, ty);
      for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
      ctx.closePath();

      const ag = ctx.createLinearGradient(0, Math.max(0, rb.yBase - 62), 0, rb.yBase + rb.h * 0.65);
      ag.addColorStop(0, `rgba(${rb.topC[0]}, ${rb.topC[1]}, ${rb.topC[2]}, 0)`);
      ag.addColorStop(0.24, `rgba(${rb.topC[0]}, ${rb.topC[1]}, ${rb.topC[2]}, ${effectiveAurora * rb.a * 0.65})`);
      ag.addColorStop(0.58, `rgba(${rb.midC[0]}, ${rb.midC[1]}, ${rb.midC[2]}, ${effectiveAurora * rb.a})`);
      ag.addColorStop(0.84, `rgba(${rb.botC[0]}, ${rb.botC[1]}, ${rb.botC[2]}, ${effectiveAurora * rb.a * 0.9})`);
      ag.addColorStop(1, `rgba(${rb.botC[0]}, ${rb.botC[1]}, ${rb.botC[2]}, 0)`);
      ctx.fillStyle = ag;
      ctx.fill();
    }

    const rayCount = isDusk ? 18 : 30;
    for (let i = 0; i < rayCount; i++) {
      const span = viewW - xStart + 40;
      const rx = xStart + ((i * 53 + clock.auroraPhase * 18) % span);
      const rw = 8 + (i % 4) * 7;
      const rh = (isDusk ? 128 : 156) + (i % 4) * 24;
      const isMag = i % 3 === 1;
      const rg = ctx.createLinearGradient(rx, 0, rx, rh);
      rg.addColorStop(0, isMag ? `rgba(210, 96, 255, ${effectiveAurora * 0.34})` : `rgba(82, 255, 208, ${effectiveAurora * 0.42})`);
      rg.addColorStop(0.55, isMag ? `rgba(98, 224, 255, ${effectiveAurora * 0.24})` : `rgba(54, 224, 255, ${effectiveAurora * 0.28})`);
      rg.addColorStop(1, 'rgba(40, 180, 220, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, 0, rw, rh);
    }
    ctx.restore();
  }

  // Far jagged snow-capped alpine peaks
  const farPeaks = [
    [-0.06, 0.85], [0.05, 0.22], [0.14, 0.55], [0.24, 0.11], [0.34, 0.52],
    [0.44, 0.25], [0.54, 0.56], [0.64, 0.13], [0.74, 0.48], [0.85, 0.18],
    [0.95, 0.52], [1.06, 0.25], [1.14, 0.90],
  ];
  ctx.beginPath();
  ctx.moveTo(-40, horizonH + 30);
  for (const [fx, fy] of farPeaks) {
    ctx.lineTo(fx * viewW - parallax * 0.45, fy * horizonH);
  }
  ctx.lineTo(viewW + 40, horizonH + 30);
  ctx.closePath();
  ctx.fillStyle = isMorning ? '#4d739b' : isDusk ? '#312b52' : isDawn ? '#5c3c5c' : '#0c1f36';
  ctx.fill();

  for (let i = 1; i < farPeaks.length - 1; i += 2) {
    const [px, py] = farPeaks[i];
    const [lx, ly] = farPeaks[i - 1];
    const [rx, ry] = farPeaks[i + 1];
    const tipX = px * viewW - parallax * 0.45;
    const tipY = py * horizonH;
    const midY = tipY + (Math.max(ly, ry) - py) * horizonH * 0.68;
    const litRight = isDusk ? (px > 0.52) : !isMorning;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    if (litRight) {
      ctx.lineTo(rx * viewW - parallax * 0.45, ry * horizonH);
      ctx.lineTo(tipX + 22, midY);
      ctx.lineTo(tipX - 8, midY * 0.9);
    } else {
      ctx.lineTo(lx * viewW - parallax * 0.45, ly * horizonH);
      ctx.lineTo(tipX - 18, midY);
      ctx.lineTo(tipX + 10, midY * 0.88);
    }
    ctx.closePath();
    ctx.fillStyle = isMorning
      ? 'rgba(255, 248, 222, 0.9)'
      : isDusk
        ? (px > 0.52 ? 'rgba(92, 246, 218, 0.52)' : 'rgba(255, 186, 108, 0.78)')
        : isDawn
          ? 'rgba(255, 212, 152, 0.72)'
          : 'rgba(104, 240, 228, 0.38)';
    ctx.fill();
  }

  // Mid basalt cliff ridge
  const nearRidge = [
    [-0.04, 0.92], [0.09, 0.52], [0.19, 0.74], [0.31, 0.45], [0.43, 0.68],
    [0.57, 0.54], [0.71, 0.72], [0.83, 0.45], [0.94, 0.65], [1.06, 0.52],
  ];
  ctx.beginPath();
  ctx.moveTo(-40, horizonH + 34);
  for (const [fx, fy] of nearRidge) {
    ctx.lineTo(fx * viewW - parallax, fy * horizonH + 14);
  }
  ctx.lineTo(viewW + 40, horizonH + 34);
  ctx.closePath();
  ctx.fillStyle = isMorning ? '#3a5f82' : isDusk ? '#212642' : isDawn ? '#3d2c4b' : '#091626';
  ctx.fill();

  ctx.restore(); // end sky clip

  // 2. Distant evergreen treeline along undulating foothill contour
  ctx.fillStyle = isMorning ? '#2b4f69' : isDusk ? '#172238' : isDawn ? '#2c253d' : '#071424';
  for (let x = -10; x < viewW + 24; x += 12) {
    const h = 11 + ((Math.abs(x * 37 + 19)) % 17);
    const yb = foothillY(x) + 10;
    ctx.beginPath();
    ctx.moveTo(x - 7.5, yb + 7);
    ctx.lineTo(x, yb - h);
    ctx.lineTo(x + 7.5, yb + 7);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Snowy foothill mist transition
  ctx.beginPath();
  ctx.moveTo(-20, foothillY(-20) + 10);
  for (let x = 0; x <= viewW + 24; x += 24) ctx.lineTo(x, foothillY(x) + 8);
  for (let x = viewW + 24; x >= -20; x -= 24) ctx.lineTo(x, foothillY(x) + 56 + Math.sin(x * 0.009) * 14);
  ctx.closePath();
  const footGrad = ctx.createLinearGradient(0, horizonH - 12, 0, horizonH + 74);
  if (isMorning) {
    footGrad.addColorStop(0, 'rgba(246, 232, 202, 0.92)');
    footGrad.addColorStop(0.45, 'rgba(202, 224, 240, 0.65)');
    footGrad.addColorStop(1, 'rgba(182, 210, 234, 0)');
  } else if (isDusk) {
    footGrad.addColorStop(0, 'rgba(162, 108, 126, 0.78)');
    footGrad.addColorStop(0.45, 'rgba(84, 96, 134, 0.52)');
    footGrad.addColorStop(1, 'rgba(56, 72, 108, 0)');
  } else if (isDawn) {
    footGrad.addColorStop(0, 'rgba(242, 162, 128, 0.82)');
    footGrad.addColorStop(0.45, 'rgba(146, 104, 128, 0.52)');
    footGrad.addColorStop(1, 'rgba(64, 78, 108, 0)');
  } else {
    footGrad.addColorStop(0, 'rgba(36, 86, 114, 0.78)');
    footGrad.addColorStop(0.45, 'rgba(24, 54, 82, 0.54)');
    footGrad.addColorStop(1, 'rgba(20, 40, 64, 0)');
  }
  ctx.fillStyle = footGrad;
  ctx.fill();

  ctx.restore();
}

export function drawTerrainFloor(ctx, state, camX, camY, viewW, viewH, sunLight, dusk, time) {
  const { world, structures, player } = state;
  const isDawn = state.clock.hour >= 5.2 && state.clock.hour < 7.8;
  const isMorning = sunLight > 0.68 && !isDawn;
  const isDusk = dusk > 0.35 && !isDawn;

  // 1. Rich high-craft snowfield base (NEVER blinding flat white in morning or uniform grey in dusk!)
  const bgGrad = ctx.createLinearGradient(0, 0, viewW * 0.75, viewH);
  if (isMorning) {
    bgGrad.addColorStop(0, '#ebd8b0');
    bgGrad.addColorStop(0.28, '#cfe0ec');
    bgGrad.addColorStop(0.66, '#9fc2de');
    bgGrad.addColorStop(1, '#79a4ca');
  } else if (isDusk) {
    bgGrad.addColorStop(0, '#6c5a82');
    bgGrad.addColorStop(0.28, '#46557d');
    bgGrad.addColorStop(0.65, '#2d3f66');
    bgGrad.addColorStop(1, '#1d2d4e');
  } else if (isDawn) {
    bgGrad.addColorStop(0, '#a86b78');
    bgGrad.addColorStop(0.42, '#5c5e82');
    bgGrad.addColorStop(1, '#2a3856');
  } else {
    bgGrad.addColorStop(0, '#16344e');
    bgGrad.addColorStop(0.48, '#12253e');
    bgGrad.addColorStop(1, '#0b182c');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(viewW * 0.5 - camX, viewH * 0.5 - camY);

  // 2. High-contrast sculpted alpine snow-basin dunes (warm sunlit/firelit ridges + deep indigo/cobalt hollows!)
  const hearth = structures.find((s) => s.type === 'hearth') || { x: 0, y: 30 };
  for (const swell of [
    { x: -320, y: -55, rx: 320, ry: 122, rot: -0.24 },
    { x: -230, y: 190, rx: 340, ry: 118, rot: 0.18 },
    { x: 200, y: -115, rx: 280, ry: 108, rot: 0.16 },
    { x: 255, y: 170, rx: 295, ry: 112, rot: -0.22 },
    { x: -25, y: 265, rx: 360, ry: 108, rot: -0.05 },
    { x: 425, y: -35, rx: 250, ry: 98, rot: -0.3 },
  ]) {
    ctx.save();
    ctx.translate(swell.x, swell.y);
    ctx.rotate(swell.rot);
    const sg = ctx.createLinearGradient(0, -swell.ry, 0, swell.ry);
    if (isMorning) {
      sg.addColorStop(0, 'rgba(255, 246, 218, 0.76)');
      sg.addColorStop(0.45, 'rgba(216, 232, 246, 0.18)');
      sg.addColorStop(1, 'rgba(58, 102, 152, 0.46)');
    } else if (isDusk) {
      sg.addColorStop(0, 'rgba(246, 174, 120, 0.30)');
      sg.addColorStop(0.46, 'rgba(72, 92, 138, 0.08)');
      sg.addColorStop(1, 'rgba(12, 22, 48, 0.52)');
    } else {
      sg.addColorStop(0, 'rgba(92, 224, 238, 0.20)');
      sg.addColorStop(0.5, 'rgba(20, 44, 74, 0.06)');
      sg.addColorStop(1, 'rgba(5, 12, 26, 0.48)');
    }
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, swell.rx, swell.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Sculpted wind-carved sastrugi snowdrifts — camp-facing warm crests + rich slate-indigo leeward troughs!
  for (const d of world.snowdrifts) {
    if (Math.abs(d.x - camX) > viewW * 0.68 || Math.abs(d.y - camY) > viewH * 0.68) continue;
    const distToCamp = Math.hypot(d.x - hearth.x, d.y - hearth.y);
    const fireFace = Math.max(0, 1 - distToCamp / 360);
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    const cv = d.curve || 0;

    // Deep indigo / cobalt leeward trough
    ctx.beginPath();
    ctx.moveTo(-d.rx, 4);
    ctx.bezierCurveTo(-d.rx * 0.4, -d.ry * (1.12 + cv * 0.3), d.rx * 0.4, -d.ry * (0.95 - cv * 0.3), d.rx, 4);
    ctx.bezierCurveTo(d.rx * 0.35, d.ry * 0.9, -d.rx * 0.35, d.ry * 0.98, -d.rx, 4);
    ctx.closePath();
    ctx.fillStyle = isMorning
      ? `rgba(68, 114, 166, ${Math.min(0.46, d.alpha * 1.4)})`
      : isDusk
        ? `rgba(14, 24, 52, ${Math.min(0.58, d.alpha * 1.65)})`
        : `rgba(6, 15, 34, ${Math.min(0.58, d.alpha * 1.6)})`;
    ctx.fill();

    // Crisp windward crest — catches golden firelight near camp, sunlit cream in morning, aurora cyan at night!
    ctx.beginPath();
    ctx.moveTo(-d.rx * 0.92, 1);
    ctx.bezierCurveTo(-d.rx * 0.38, -d.ry * (1.16 + cv * 0.3), d.rx * 0.38, -d.ry * (1.0 - cv * 0.3), d.rx * 0.92, 1);
    ctx.bezierCurveTo(d.rx * 0.32, -d.ry * 0.14, -d.rx * 0.32, -d.ry * 0.18, -d.rx * 0.92, 1);
    ctx.closePath();
    ctx.fillStyle = isMorning
      ? `rgba(255, 250, 230, ${Math.min(0.92, d.alpha * 2.25)})`
      : isDusk
        ? (fireFace > 0.2
          ? `rgba(255, 198, 134, ${Math.min(0.62, d.alpha * 1.6 + fireFace * 0.25)})`
          : `rgba(222, 178, 156, ${Math.min(0.44, d.alpha * 1.25)})`)
        : `rgba(128, 220, 242, ${Math.min(0.38, d.alpha * 1.1)})`;
    ctx.fill();
    ctx.restore();
  }

  // 4. Pine-needle & thawed-moss beds pooled under every evergreen tree
  const minVisibleY = camY - viewH * 0.24;
  for (const n of world.nodes) {
    if (n.depleted) continue;
    if (n.type !== 'cedar' && n.type !== 'resin_pine') continue;
    if (n.y < minVisibleY - 22) continue;
    if (Math.abs(n.x - camX) > viewW * 0.72 || Math.abs(n.y - camY) > viewH * 0.72) continue;

    const nr = n.radius * n.scale * 1.65;
    const ng = ctx.createRadialGradient(n.x, n.y + 12, 4, n.x, n.y + 12, nr);
    if (isMorning) {
      ng.addColorStop(0, 'rgba(94, 72, 48, 0.5)');
      ng.addColorStop(0.55, 'rgba(62, 92, 74, 0.26)');
      ng.addColorStop(1, 'rgba(62, 92, 74, 0)');
    } else {
      ng.addColorStop(0, 'rgba(38, 30, 24, 0.56)');
      ng.addColorStop(0.58, 'rgba(22, 46, 46, 0.28)');
      ng.addColorStop(1, 'rgba(18, 32, 42, 0)');
    }
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.ellipse(n.x, n.y + 12, nr, nr * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Exposed layered basalt scree patches
  for (const sc of world.screePatches || []) {
    if (sc.y < minVisibleY) continue;
    if (Math.abs(sc.x - camX) > viewW * 0.68 || Math.abs(sc.y - camY) > viewH * 0.68) continue;
    ctx.save();
    ctx.translate(sc.x, sc.y);
    ctx.rotate(sc.rot);
    const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, sc.rx);
    sg.addColorStop(0, isMorning ? 'rgba(78, 92, 110, 0.42)' : 'rgba(20, 28, 42, 0.5)');
    sg.addColorStop(1, 'rgba(42, 54, 70, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, sc.rx, sc.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const st of sc.stones) {
      ctx.fillStyle = isMorning ? '#5c6e82' : '#2c3a4e';
      ctx.beginPath();
      ctx.ellipse(st.ox, st.oy, st.r, st.r * 0.68, st.ox * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. PACKED WARM-OCHRE CAMP COURTYARD + TRODDEN FOOTPATHS LINKING CABIN -> HEARTH -> TOWER -> PALISADE -> TARN!
  const cabin = structures.find((s) => s.type === 'lean_to_shelter');
  const palisade = structures.find((s) => s.type === 'palisade_wall' || s.type === 'bastion_gate');
  const tower = structures.find((s) => s.type === 'watchtower_brazier' || s.type === 'signal_cairn');

  // Trodden warm-earth/compacted-snow footpaths connecting key camp hubs!
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const drawPath = (x1, y1, cx, cy, x2, y2, width = 22) => {
    ctx.strokeStyle = isMorning ? 'rgba(138, 114, 86, 0.34)' : 'rgba(92, 72, 56, 0.36)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();

    ctx.strokeStyle = isMorning ? 'rgba(182, 152, 116, 0.28)' : 'rgba(146, 108, 76, 0.24)';
    ctx.lineWidth = width * 0.52;
    ctx.stroke();
  };
  if (cabin) drawPath(cabin.x, cabin.y + 16, (cabin.x + hearth.x) * 0.5 - 12, (cabin.y + hearth.y) * 0.5 + 8, hearth.x, hearth.y + 6, 26);
  if (tower) drawPath(tower.x, tower.y + 16, (tower.x + hearth.x) * 0.5, (tower.y + hearth.y) * 0.5 + 12, hearth.x, hearth.y + 6, 22);
  if (palisade) drawPath(hearth.x, hearth.y, (hearth.x + palisade.x) * 0.5 + 14, (hearth.y + palisade.y) * 0.5, palisade.x, palisade.y + 14, 22);
  // Trail leading east toward Cracked Tarn shore & west toward timberline
  drawPath(hearth.x + 12, hearth.y + 10, hearth.x + 120, hearth.y + 38, hearth.x + 260, hearth.y + 72, 20);
  drawPath(-440, 174, -240, 96, hearth.x - 18, hearth.y + 10, 18);
  ctx.restore();

  // Warm packed-earth & gravel camp courtyard around Hearth
  const campGrad = ctx.createRadialGradient(hearth.x, hearth.y + 4, 16, hearth.x, hearth.y + 4, 245);
  if (isMorning) {
    campGrad.addColorStop(0, 'rgba(156, 118, 78, 0.62)');
    campGrad.addColorStop(0.45, 'rgba(186, 156, 118, 0.36)');
    campGrad.addColorStop(0.78, 'rgba(164, 156, 146, 0.14)');
    campGrad.addColorStop(1, 'rgba(200, 210, 220, 0)');
  } else {
    campGrad.addColorStop(0, 'rgba(152, 104, 62, 0.54)');
    campGrad.addColorStop(0.48, 'rgba(98, 78, 78, 0.28)');
    campGrad.addColorStop(1, 'rgba(42, 54, 78, 0)');
  }
  ctx.fillStyle = campGrad;
  ctx.beginPath();
  ctx.ellipse(hearth.x, hearth.y + 4, 245, 184, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Subtle gravel pebbles & thawed hearth-ring dirt flecks inside camp courtyard
  ctx.fillStyle = isMorning ? 'rgba(96, 76, 56, 0.42)' : 'rgba(42, 32, 28, 0.45)';
  for (let i = 0; i < 24; i++) {
    const a = i * 2.399;
    const rad = 28 + (i * 7.5);
    ctx.beginPath();
    ctx.ellipse(hearth.x + Math.cos(a) * rad, hearth.y + Math.sin(a) * rad * 0.72, 2.4 + (i % 3), 1.5 + (i % 2), a, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. REAL WARM RADIAL GROUND-BOUNCE FIRELIGHT POOLS cast on snow beneath structures!
  for (const s of structures) {
    const isLit = (s.maxFuel > 0 && s.fuel > 2)
      || s.hasLantern
      || s.type === 'stone_kiln'
      || s.type === 'boiling_cauldron'
      || s.type === 'aurora_resonator';
    if (!isLit) continue;

    const pulse = 1 + Math.sin(time * 4.2 + (s.flamePhase || 0)) * 0.04;
    const isAurora = s.type === 'aurora_resonator';
    const bounceR = s.type === 'watchtower_brazier'
      ? 250 * pulse
      : s.type === 'signal_cairn'
        ? 225 * pulse
        : s.type === 'hearth'
          ? 248 * pulse
          : s.type === 'stone_kiln' || s.type === 'boiling_cauldron' || s.type === 'lean_to_shelter'
            ? 152 * pulse
            : 128 * pulse;
    const alphaMult = isMorning ? 0.34 : 0.9;
    const bg = ctx.createRadialGradient(s.x, s.y + 4, 14, s.x, s.y + 4, bounceR);
    if (isAurora) {
      bg.addColorStop(0, `rgba(110, 246, 255, ${0.42 * alphaMult})`);
      bg.addColorStop(0.45, `rgba(92, 188, 255, ${0.22 * alphaMult})`);
      bg.addColorStop(1, 'rgba(72, 140, 255, 0)');
    } else {
      bg.addColorStop(0, `rgba(255, 184, 72, ${0.48 * alphaMult})`);
      bg.addColorStop(0.42, `rgba(242, 122, 42, ${0.27 * alphaMult})`);
      bg.addColorStop(0.76, `rgba(198, 78, 36, ${0.11 * alphaMult})`);
      bg.addColorStop(1, 'rgba(180, 68, 30, 0)');
    }
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 4, bounceR, bounceR * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (player.torchTimer > 0) {
    const tg = ctx.createRadialGradient(player.x + 14, player.y + 4, 8, player.x + 14, player.y + 4, 155);
    tg.addColorStop(0, 'rgba(255, 190, 82, 0.36)');
    tg.addColorStop(0.55, 'rgba(236, 112, 38, 0.14)');
    tg.addColorStop(1, 'rgba(220, 90, 20, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(player.x + 14, player.y + 4, 155, 114, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Multi-depth translucent Cracked Tarn ice shelf with DRAMATIC AURORA REFLECTIONS!
  for (const plate of world.iceSheets) {
    if (Math.abs(plate.x - camX) > viewW * 0.84 || Math.abs(plate.y - camY) > viewH * 0.84) continue;
    ctx.save();
    ctx.translate(plate.x, plate.y);
    ctx.rotate(plate.rot);

    const pts = plate.outline;
    if (pts && pts.length >= 6) {
      traceSmoothClosedLoop(ctx, pts, 1.12, 5, 7);
      ctx.fillStyle = isMorning ? 'rgba(62, 104, 148, 0.36)' : 'rgba(8, 16, 32, 0.48)';
      ctx.fill();

      traceSmoothClosedLoop(ctx, pts, 1.07, 0, 2);
      ctx.fillStyle = isMorning ? '#f4f8fc' : isDusk ? '#7c92ae' : '#3a5975';
      ctx.fill();
      ctx.strokeStyle = isMorning ? 'rgba(66, 106, 142, 0.55)' : 'rgba(16, 26, 42, 0.74)';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      traceSmoothClosedLoop(ctx, pts, 1.0, 0, 0);
      ctx.save();
      ctx.clip();

      const ig = ctx.createRadialGradient(-plate.rx * 0.16, -plate.ry * 0.18, 12, 0, 0, plate.rx * 1.1);
      if (isMorning) {
        ig.addColorStop(0, '#104e6e');
        ig.addColorStop(0.45, '#2b89ac');
        ig.addColorStop(0.78, '#72cae2');
        ig.addColorStop(1, '#d8f4fc');
      } else if (isDusk) {
        ig.addColorStop(0, '#09243b');
        ig.addColorStop(0.48, '#174e6e');
        ig.addColorStop(0.82, '#3d8aa8');
        ig.addColorStop(1, '#8cc4dc');
      } else {
        ig.addColorStop(0, '#06182a');
        ig.addColorStop(0.48, '#0f3c58');
        ig.addColorStop(0.82, '#287494');
        ig.addColorStop(1, '#66b8ce');
      }
      ctx.fillStyle = ig;
      ctx.fillRect(-plate.rx * 1.2, -plate.ry * 1.2, plate.rx * 2.4, plate.ry * 2.4);

      ctx.fillStyle = isMorning ? 'rgba(10, 56, 82, 0.36)' : 'rgba(4, 16, 32, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-plate.rx * 0.12, plate.ry * 0.08, plate.rx * 0.5, plate.ry * 0.38, 0.18, 0, Math.PI * 2);
      ctx.fill();

      // DRAMATIC SWEEPING AURORA & ALPENGLOW REFLECTION RIBBONS IN FROZEN TARN ICE!
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const aurRef = ctx.createLinearGradient(-plate.rx * 0.85, -plate.ry * 0.75, plate.rx * 0.85, plate.ry * 0.65);
      if (isMorning) {
        aurRef.addColorStop(0, 'rgba(255, 248, 212, 0.55)');
        aurRef.addColorStop(0.5, 'rgba(182, 242, 255, 0.25)');
        aurRef.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else if (isDusk) {
        aurRef.addColorStop(0, 'rgba(255, 162, 92, 0.44)');
        aurRef.addColorStop(0.42, 'rgba(72, 244, 216, 0.32)');
        aurRef.addColorStop(0.74, 'rgba(186, 98, 248, 0.22)');
        aurRef.addColorStop(1, 'rgba(72, 180, 220, 0)');
      } else {
        aurRef.addColorStop(0, 'rgba(66, 255, 208, 0.46)');
        aurRef.addColorStop(0.48, 'rgba(176, 92, 255, 0.30)');
        aurRef.addColorStop(1, 'rgba(54, 180, 232, 0)');
      }
      ctx.fillStyle = aurRef;
      ctx.beginPath();
      ctx.moveTo(-plate.rx * 0.85, -plate.ry * 0.25);
      ctx.bezierCurveTo(-plate.rx * 0.2, -plate.ry * 0.65, plate.rx * 0.25, plate.ry * 0.25, plate.rx * 0.88, -plate.ry * 0.12);
      ctx.bezierCurveTo(plate.rx * 0.42, plate.ry * 0.58, -plate.rx * 0.3, plate.ry * 0.18, -plate.rx * 0.85, plate.ry * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Trapped subsurface frost bubbles
      ctx.fillStyle = isMorning ? 'rgba(224, 248, 255, 0.42)' : 'rgba(160, 236, 252, 0.28)';
      for (let b = 0; b < 8; b++) {
        const bx = Math.cos(b * 1.7) * plate.rx * 0.48;
        const by = Math.sin(b * 2.1) * plate.ry * 0.44;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2 + (b % 3) * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Multi-depth ice pressure fractures
      for (const cr of plate.cracks) {
        ctx.strokeStyle = 'rgba(6, 26, 44, 0.56)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cr.x1 + 2, cr.y1 + 2.5);
        ctx.lineTo(cr.mx + 2, cr.my + 2.5);
        ctx.lineTo(cr.x2 + 2, cr.y2 + 2.5);
        ctx.stroke();

        ctx.strokeStyle = cr.bright
          ? (isMorning ? 'rgba(244, 253, 255, 0.86)' : 'rgba(182, 244, 255, 0.68)')
          : 'rgba(14, 42, 62, 0.64)';
        ctx.lineWidth = cr.bright ? 1.5 : 1.9;
        ctx.beginPath();
        ctx.moveTo(cr.x1, cr.y1);
        ctx.lineTo(cr.mx, cr.my);
        ctx.lineTo(cr.x2, cr.y2);
        ctx.moveTo(cr.mx, cr.my);
        ctx.lineTo(cr.bx, cr.by);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(14, 42, 66, 0.45)';
      ctx.lineWidth = 6;
      traceSmoothClosedLoop(ctx, pts, 0.99, 0, 3);
      ctx.stroke();
      ctx.restore();

      traceSmoothClosedLoop(ctx, pts, 1.0, 0, 0);
      ctx.strokeStyle = isMorning ? 'rgba(248, 253, 255, 0.95)' : 'rgba(154, 224, 246, 0.76)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Snow-crusted tarn shoreline reeds & boulders
  for (const reed of world.tarnReeds || []) {
    if (reed.y < minVisibleY) continue;
    if (Math.abs(reed.x - camX) > viewW * 0.72 || Math.abs(reed.y - camY) > viewH * 0.72) continue;
    ctx.save();
    ctx.translate(reed.x, reed.y);
    if (reed.hasRock) {
      ctx.fillStyle = isMorning ? '#5c7288' : '#2d3f54';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(5, 3, 9, 5.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isMorning ? '#f5fafd' : '#a8c2d8';
      ctx.beginPath();
      ctx.ellipse(4, 0.5, 6, 2.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let s = 0; s < reed.stalks; s++) {
      const ox = (s - 1) * 4.5;
      const sway = Math.sin(time * 2.2 + reed.x * 0.05 + s) * 1.8;
      ctx.strokeStyle = isMorning ? '#7a6845' : '#4a4e5c';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(ox, 2);
      ctx.quadraticCurveTo(ox + reed.tilt * 8, -8, ox + reed.tilt * 14 + sway, -16 - (s % 2) * 5);
      ctx.stroke();
      ctx.fillStyle = isMorning ? '#dbeaf2' : '#96b4cc';
      ctx.beginPath();
      ctx.ellipse(ox + reed.tilt * 13 + sway, -14 - (s % 2) * 5, 2.2, 4.2, reed.tilt, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Craggy alpine basalt cliff shelves
  for (const slab of world.basaltSlabs) {
    if (slab.y < minVisibleY) continue;
    if (Math.abs(slab.x - camX) > viewW * 0.72 || Math.abs(slab.y - camY) > viewH * 0.72) continue;
    ctx.save();
    ctx.translate(slab.x, slab.y);
    ctx.rotate(slab.rot);
    const rx = slab.rx * 0.68;
    const ry = slab.ry * 0.64;
    ctx.fillStyle = isMorning ? 'rgba(42, 74, 110, 0.32)' : 'rgba(10, 16, 28, 0.46)';
    ctx.beginPath();
    ctx.ellipse(10, 11, rx * 1.06, ry * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-rx, ry * 0.3);
    ctx.lineTo(-rx * 0.64, -ry * 0.84);
    ctx.lineTo(0, -ry * 1.08);
    ctx.lineTo(rx * 0.68, -ry * 0.66);
    ctx.lineTo(rx, ry * 0.22);
    ctx.lineTo(rx * 0.42, ry * 0.94);
    ctx.lineTo(-rx * 0.56, ry * 0.82);
    ctx.closePath();
    ctx.fillStyle = isMorning ? '#56697e' : '#2a384c';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -ry * 1.05);
    ctx.lineTo(rx * 0.66, -ry * 0.64);
    ctx.lineTo(rx, ry * 0.22);
    ctx.lineTo(rx * 0.4, ry * 0.92);
    ctx.lineTo(0, ry * 0.12);
    ctx.closePath();
    ctx.fillStyle = isMorning ? 'rgba(28, 46, 68, 0.34)' : 'rgba(10, 16, 28, 0.44)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-rx * 0.58, -ry * 0.76);
    ctx.lineTo(0, -ry * 1.02);
    ctx.lineTo(rx * 0.58, -ry * 0.6);
    ctx.lineTo(rx * 0.16, -ry * 0.08);
    ctx.lineTo(-rx * 0.42, -ry * 0.15);
    ctx.closePath();
    ctx.fillStyle = isMorning ? '#f7fafc' : isDusk ? '#9baac2' : '#58728c';
    ctx.fill();

    ctx.fillStyle = isMorning ? 'rgba(102, 164, 132, 0.55)' : 'rgba(72, 134, 118, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.25, ry * 0.35, rx * 0.22, ry * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 10. Lichen-dusted rocks & fallen logs
  for (const rk of world.alpineRocks || []) {
    if (rk.y < minVisibleY) continue;
    if (Math.abs(rk.x - camX) > viewW * 0.68 || Math.abs(rk.y - camY) > viewH * 0.68) continue;
    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.rotate(rk.rot);
    ctx.fillStyle = isMorning ? 'rgba(48, 82, 116, 0.26)' : 'rgba(10, 16, 28, 0.38)';
    ctx.beginPath();
    ctx.ellipse(3, 4, rk.r * 1.15, rk.r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isMorning ? '#6a7d92' : '#3a4a60';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rk.r, rk.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (rk.hasLichen) {
      ctx.fillStyle = rk.lichenHue;
      ctx.globalAlpha = isMorning ? 0.65 : 0.42;
      ctx.beginPath();
      ctx.arc(-rk.r * 0.24, -rk.r * 0.1, rk.r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  for (const lg of world.fallenLogs || []) {
    if (lg.y < minVisibleY) continue;
    if (Math.abs(lg.x - camX) > viewW * 0.68 || Math.abs(lg.y - camY) > viewH * 0.68) continue;
    ctx.save();
    ctx.translate(lg.x, lg.y);
    ctx.rotate(lg.rot);
    ctx.fillStyle = 'rgba(14, 22, 34, 0.3)';
    ctx.beginPath();
    ctx.ellipse(2, 5, lg.len * 0.52, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawRoundedRect(ctx, -lg.len * 0.5, -4.5, lg.len, 9, 4);
    ctx.fillStyle = isMorning ? '#7a4d2c' : '#4a3122';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    drawRoundedRect(ctx, -lg.len * 0.42, -5.2, lg.len * 0.84, 3.6, 2);
    ctx.fillStyle = isMorning ? '#f2f7fb' : '#96acc4';
    ctx.fill();
    ctx.restore();
  }

  // 11. Footprints in snow
  for (const fp of world.footprints) {
    if (Math.abs(fp.x - camX) > viewW * 0.65 || Math.abs(fp.y - camY) > viewH * 0.65) continue;
    const a = Math.min(0.65, (fp.life / fp.maxLife) * 0.65);
    ctx.save();
    ctx.translate(fp.x, fp.y);
    ctx.rotate(fp.angle);
    ctx.fillStyle = isMorning ? `rgba(54, 90, 126, ${a * 0.72})` : `rgba(14, 24, 42, ${a})`;
    if (fp.isBeast) {
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.arc(5, -3, 1.7, 0, Math.PI * 2);
      ctx.arc(5, 3, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, -4.0, 5.0, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(5, 4.0, 5.0, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 12. Felled stumps & ground loot
  for (const stump of world.stumps || []) {
    drawFelledStump(ctx, stump);
  }
  for (const drop of world.droppedLoot) {
    if (Math.abs(drop.x - camX) > viewW * 0.65 || Math.abs(drop.y - camY) > viewH * 0.65) continue;
    drawGroundLoot(ctx, drop);
  }

  ctx.restore();
}

function drawFelledStump(ctx, stump) {
  ctx.save();
  ctx.translate(stump.x, stump.y);
  ctx.fillStyle = 'rgba(12, 20, 30, 0.34)';
  ctx.beginPath();
  ctx.ellipse(4, 8, 19, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedRect(ctx, -13, -3, 26, 14, 4);
  ctx.fillStyle = '#6b3e22';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -3, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#efc58a';
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#a86b36';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -3, 7, 3.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f2cc92';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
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
  ctx.fillStyle = 'rgba(255, 224, 128, 0.36)';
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
      ctx.lineWidth = 2.0;
      ctx.stroke();
      drawOutlinedCircle(ctx, 11, 0, 4.0, '#f2cc94', INK, 1.4);
      ctx.restore();
    }
  } else if (drop.item === 'berries') {
    for (const [ox, oy] of [[-6, 2], [5, 3], [0, -5]]) {
      drawOutlinedCircle(ctx, ox, oy, 5.2, '#eb486b', INK, 1.6);
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(-4, -9);
    ctx.lineTo(10, -4);
    ctx.lineTo(7, 8);
    ctx.closePath();
    ctx.fillStyle = '#9db4c8';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
  }
  ctx.restore();
}
