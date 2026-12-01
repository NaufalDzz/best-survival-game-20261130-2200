// rendererTerrain.js — Painterly multi-layered alpine terrain renderer:
// seamless undulating mountain horizon & foothills, sweeping emerald/magenta aurora curtains,
// atmospheric valley mist, sculpted sastrugi snowdrifts, camp trails, organic cracked turquoise tarn,
// and controlled warm ground-bounce firelight strictly beneath entities.

const INK = '#16202e';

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
  const horizonH = Math.min(184, Math.max(134, viewH * 0.215));
  const parallax = (camX || 0) * 0.06;

  // Helper for organic curved foothill y-profile (ZERO ruler-straight horizontal seam!)
  const foothillY = (x) => (
    horizonH
    + Math.sin(x * 0.0052 + 0.6) * 16
    + Math.cos(x * 0.0115 - 0.8) * 8
  );

  ctx.save();
  // 1. Alpine sky gradient clipped smoothly ABOVE the curved undulating foothill valley line!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(viewW, 0);
  for (let x = viewW; x >= 0; x -= 28) {
    ctx.lineTo(x, foothillY(x) + 12);
  }
  ctx.closePath();
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonH + 22);
  if (isDawn) {
    skyGrad.addColorStop(0, '#222142');
    skyGrad.addColorStop(0.4, '#7a3f59');
    skyGrad.addColorStop(0.76, '#e68c5a');
    skyGrad.addColorStop(1, '#f4c082');
  } else if (isMorning) {
    skyGrad.addColorStop(0, '#3a6f9e');
    skyGrad.addColorStop(0.45, '#72add2');
    skyGrad.addColorStop(0.84, '#dfeadc');
    skyGrad.addColorStop(1, '#f4e7c6');
  } else if (isDusk) {
    skyGrad.addColorStop(0, '#181c38');
    skyGrad.addColorStop(0.32, '#493159');
    skyGrad.addColorStop(0.66, '#b85746');
    skyGrad.addColorStop(0.9, '#ed9c58');
    skyGrad.addColorStop(1, '#d88c68');
  } else {
    skyGrad.addColorStop(0, '#050e1c');
    skyGrad.addColorStop(0.55, '#0c2038');
    skyGrad.addColorStop(1, '#16354f');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, horizonH + 34);

  // Alpenglow / Sun orb in upper alpine sky
  if (isDusk || isDawn || isMorning) {
    const sunX = isMorning ? viewW * 0.22 : viewW * 0.72;
    const sunY = isMorning ? horizonH * 0.36 : horizonH * 0.56;
    const glowR = isMorning ? 230 : 280;
    const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, glowR);
    if (isMorning) {
      sg.addColorStop(0, 'rgba(255, 248, 206, 0.85)');
      sg.addColorStop(0.38, 'rgba(255, 222, 144, 0.36)');
      sg.addColorStop(1, 'rgba(255, 220, 140, 0)');
    } else {
      sg.addColorStop(0, 'rgba(255, 204, 120, 0.72)');
      sg.addColorStop(0.42, 'rgba(235, 110, 70, 0.32)');
      sg.addColorStop(1, 'rgba(164, 68, 96, 0)');
    }
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, viewW, horizonH + 40);
  }

  // Far towering jagged snow-capped alpine peaks
  const farPeaks = [
    [-0.06, 0.85], [0.05, 0.22], [0.14, 0.55], [0.24, 0.12], [0.34, 0.52],
    [0.44, 0.26], [0.54, 0.56], [0.64, 0.14], [0.74, 0.48], [0.85, 0.19],
    [0.95, 0.52], [1.06, 0.26], [1.14, 0.90],
  ];
  ctx.beginPath();
  ctx.moveTo(-40, horizonH + 30);
  for (const [fx, fy] of farPeaks) {
    ctx.lineTo(fx * viewW - parallax * 0.45, fy * horizonH);
  }
  ctx.lineTo(viewW + 40, horizonH + 30);
  ctx.closePath();
  ctx.fillStyle = isMorning ? '#5c81a8' : isDusk ? '#383358' : isDawn ? '#4c3b60' : '#0f233b';
  ctx.fill();

  // Lit sunlit / alpenglow / aurora ridge facets on far alpine peaks
  for (let i = 1; i < farPeaks.length - 1; i += 2) {
    const [px, py] = farPeaks[i];
    const [lx, ly] = farPeaks[i - 1];
    const [rx, ry] = farPeaks[i + 1];
    const tipX = px * viewW - parallax * 0.45;
    const tipY = py * horizonH;
    const midY = tipY + (Math.max(ly, ry) - py) * horizonH * 0.66;
    const litRight = !isMorning;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    if (litRight) {
      ctx.lineTo(rx * viewW - parallax * 0.45, ry * horizonH);
      ctx.lineTo(tipX + 20, midY);
      ctx.lineTo(tipX - 8, midY * 0.9);
    } else {
      ctx.lineTo(lx * viewW - parallax * 0.45, ly * horizonH);
      ctx.lineTo(tipX - 16, midY);
      ctx.lineTo(tipX + 10, midY * 0.88);
    }
    ctx.closePath();
    ctx.fillStyle = isMorning
      ? 'rgba(255, 249, 224, 0.86)'
      : isDusk
        ? 'rgba(252, 168, 114, 0.52)'
        : isDawn
          ? 'rgba(255, 192, 146, 0.54)'
          : 'rgba(104, 236, 226, 0.34)';
    ctx.fill();
  }

  // Mid basalt cliff ridge
  const nearRidge = [
    [-0.04, 0.92], [0.09, 0.54], [0.19, 0.74], [0.31, 0.46], [0.43, 0.68],
    [0.57, 0.56], [0.71, 0.72], [0.83, 0.46], [0.94, 0.66], [1.06, 0.52],
  ];
  ctx.beginPath();
  ctx.moveTo(-40, horizonH + 34);
  for (const [fx, fy] of nearRidge) {
    ctx.lineTo(fx * viewW - parallax, fy * horizonH + 14);
  }
  ctx.lineTo(viewW + 40, horizonH + 34);
  ctx.closePath();
  ctx.fillStyle = isMorning ? '#456a8c' : isDusk ? '#262b46' : isDawn ? '#322b48' : '#0b192b';
  ctx.fill();

  ctx.restore(); // end sky clip

  // 2. Lush sweeping Emerald-Teal + Violet-Magenta Aurora Borealis Curtains (Night / Shot 02!)
  if (aurora > 0.08) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const ribbons = [
      { yBase: 54, h: 138, amp: 28, phase: 0.0, topC: [188, 72, 255], midC: [48, 222, 255], botC: [42, 255, 186], a: 0.72 },
      { yBase: 86, h: 124, amp: 32, phase: 1.8, topC: [148, 64, 248], midC: [36, 248, 196], botC: [110, 255, 168], a: 0.58 },
      { yBase: 118, h: 98, amp: 22, phase: 3.4, topC: [216, 86, 242], midC: [62, 206, 255], botC: [46, 255, 208], a: 0.44 },
    ];
    for (let r = 0; r < ribbons.length; r++) {
      const rb = ribbons[r];
      ctx.beginPath();
      const topPts = [];
      const botPts = [];
      for (let x = -20; x <= viewW + 24; x += 22) {
        const w = Math.sin(x * 0.0046 + clock.auroraPhase * 0.85 + rb.phase) * rb.amp
          + Math.cos(x * 0.0105 - clock.auroraPhase * 0.55 + r) * (rb.amp * 0.48);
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
      ag.addColorStop(0.24, `rgba(${rb.topC[0]}, ${rb.topC[1]}, ${rb.topC[2]}, ${aurora * rb.a * 0.65})`);
      ag.addColorStop(0.58, `rgba(${rb.midC[0]}, ${rb.midC[1]}, ${rb.midC[2]}, ${aurora * rb.a})`);
      ag.addColorStop(0.84, `rgba(${rb.botC[0]}, ${rb.botC[1]}, ${rb.botC[2]}, ${aurora * rb.a * 0.9})`);
      ag.addColorStop(1, `rgba(${rb.botC[0]}, ${rb.botC[1]}, ${rb.botC[2]}, 0)`);
      ctx.fillStyle = ag;
      ctx.fill();
    }

    // Luminous vertical shimmering curtain rays sweeping across sky
    for (let i = 0; i < 26; i++) {
      const rx = ((i * 59 + clock.auroraPhase * 18) % (viewW + 40)) - 20;
      const rw = 8 + (i % 4) * 7;
      const rh = 148 + (i % 4) * 28;
      const isMag = i % 3 === 1;
      const rg = ctx.createLinearGradient(rx, 0, rx, rh);
      rg.addColorStop(0, isMag ? `rgba(210, 96, 255, ${aurora * 0.28})` : `rgba(82, 255, 208, ${aurora * 0.34})`);
      rg.addColorStop(0.55, isMag ? `rgba(98, 224, 255, ${aurora * 0.22})` : `rgba(54, 224, 255, ${aurora * 0.24})`);
      rg.addColorStop(1, 'rgba(40, 180, 220, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, 0, rw, rh);
    }
    ctx.restore();
  }

  // 3. Organic curved distant alpine evergreen treeline hugging the curved foothill contour!
  ctx.fillStyle = isMorning ? '#345870' : isDusk ? '#1e283e' : isDawn ? '#282640' : '#0a1828';
  for (let x = -10; x < viewW + 24; x += 14) {
    const h = 12 + ((Math.abs(x * 37 + 19)) % 15);
    const yb = foothillY(x) + 10;
    ctx.beginPath();
    ctx.moveTo(x - 7.5, yb + 7);
    ctx.lineTo(x, yb - h);
    ctx.lineTo(x + 7.5, yb + 7);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Organic undulating snowy foothill banks + layered drifting valley mist (ZERO straight seam!)
  ctx.beginPath();
  ctx.moveTo(-20, foothillY(-20) + 10);
  for (let x = 0; x <= viewW + 24; x += 24) {
    ctx.lineTo(x, foothillY(x) + 8);
  }
  for (let x = viewW + 24; x >= -20; x -= 24) {
    ctx.lineTo(x, foothillY(x) + 52 + Math.sin(x * 0.009) * 14);
  }
  ctx.closePath();
  const footGrad = ctx.createLinearGradient(0, horizonH - 12, 0, horizonH + 72);
  if (isMorning) {
    footGrad.addColorStop(0, 'rgba(244, 236, 212, 0.94)');
    footGrad.addColorStop(0.42, 'rgba(224, 235, 240, 0.72)');
    footGrad.addColorStop(1, 'rgba(218, 232, 242, 0)');
  } else if (isDusk) {
    footGrad.addColorStop(0, 'rgba(138, 102, 126, 0.78)');
    footGrad.addColorStop(0.45, 'rgba(94, 104, 134, 0.56)');
    footGrad.addColorStop(1, 'rgba(72, 88, 120, 0)');
  } else if (isDawn) {
    footGrad.addColorStop(0, 'rgba(196, 134, 126, 0.68)');
    footGrad.addColorStop(0.45, 'rgba(102, 102, 132, 0.48)');
    footGrad.addColorStop(1, 'rgba(64, 78, 108, 0)');
  } else {
    footGrad.addColorStop(0, 'rgba(34, 76, 104, 0.76)');
    footGrad.addColorStop(0.45, 'rgba(26, 54, 82, 0.55)');
    footGrad.addColorStop(1, 'rgba(22, 42, 66, 0)');
  }
  ctx.fillStyle = footGrad;
  ctx.fill();

  // Soft wispy drifting alpine valley mist puffs breaking up the foothill base
  for (let i = 0; i < 8; i++) {
    const mx = (i + 0.5) * (viewW / 8) + Math.sin(i * 2.1) * 32;
    const my = foothillY(mx) + 18 + (i % 2) * 10;
    const mr = 95 + (i % 3) * 32;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, mr);
    if (isMorning) {
      mg.addColorStop(0, 'rgba(252, 248, 234, 0.44)');
      mg.addColorStop(1, 'rgba(252, 248, 234, 0)');
    } else if (isDusk) {
      mg.addColorStop(0, 'rgba(176, 128, 144, 0.3)');
      mg.addColorStop(1, 'rgba(116, 98, 128, 0)');
    } else {
      mg.addColorStop(0, 'rgba(66, 152, 182, 0.24)');
      mg.addColorStop(1, 'rgba(24, 52, 78, 0)');
    }
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(mx, my, mr, mr * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawTerrainFloor(ctx, state, camX, camY, viewW, viewH, sunLight, dusk, time) {
  const { world, structures, player } = state;
  const isDawn = state.clock.hour >= 5.2 && state.clock.hour < 7.8;
  const isMorning = sunLight > 0.68 && !isDawn;
  const isDusk = dusk > 0.35 && !isDawn;

  // 1. Rich painterly alpine snowfield base
  const bgGrad = ctx.createLinearGradient(0, 0, viewW * 0.85, viewH);
  if (isMorning) {
    // Crisp sunlit warm gold-cream fading into vibrant glacial cobalt snow shadows
    bgGrad.addColorStop(0, '#f5e4bc');
    bgGrad.addColorStop(0.28, '#e3ebea');
    bgGrad.addColorStop(0.65, '#b6d2e8');
    bgGrad.addColorStop(1, '#84b0d4');
  } else if (isDusk) {
    // Rich twilight amber-violet dusk spilling down into cool deep glacial indigo snow
    bgGrad.addColorStop(0, '#6e6488');
    bgGrad.addColorStop(0.32, '#536287');
    bgGrad.addColorStop(0.7, '#3c4f73');
    bgGrad.addColorStop(1, '#293a5c');
  } else if (isDawn) {
    bgGrad.addColorStop(0, '#886478');
    bgGrad.addColorStop(0.45, '#4e5d7e');
    bgGrad.addColorStop(1, '#2a3854');
  } else {
    bgGrad.addColorStop(0, '#19354d');
    bgGrad.addColorStop(0.48, '#162b45');
    bgGrad.addColorStop(1, '#0f1e33');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(viewW * 0.5 - camX, viewH * 0.5 - camY);

  // 2. Broad undulating alpine snowbank contour dunes (rich sunlit/twilight crests + deep cobalt troughs!)
  for (const band of [
    { x: -300, y: -60, rx: 320, ry: 120, rot: -0.22 },
    { x: -250, y: 175, rx: 350, ry: 125, rot: 0.16 },
    { x: 185, y: -120, rx: 280, ry: 105, rot: 0.14 },
    { x: 240, y: 155, rx: 290, ry: 110, rot: -0.2 },
    { x: -45, y: 245, rx: 360, ry: 105, rot: -0.06 },
  ]) {
    ctx.save();
    ctx.translate(band.x, band.y);
    ctx.rotate(band.rot);
    const sg = ctx.createLinearGradient(0, -band.ry, 0, band.ry);
    if (isMorning) {
      sg.addColorStop(0, 'rgba(255, 244, 210, 0.56)');
      sg.addColorStop(0.46, 'rgba(216, 234, 246, 0.12)');
      sg.addColorStop(1, 'rgba(72, 118, 166, 0.44)');
    } else if (isDusk) {
      sg.addColorStop(0, 'rgba(232, 156, 114, 0.24)');
      sg.addColorStop(0.48, 'rgba(84, 102, 142, 0.08)');
      sg.addColorStop(1, 'rgba(18, 28, 56, 0.48)');
    } else {
      sg.addColorStop(0, 'rgba(98, 204, 224, 0.18)');
      sg.addColorStop(0.5, 'rgba(24, 48, 78, 0.06)');
      sg.addColorStop(1, 'rgba(8, 16, 32, 0.46)');
    }
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, band.rx, band.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle etched snow elevation contour lines
  ctx.strokeStyle = isMorning
    ? 'rgba(74, 118, 158, 0.28)'
    : isDusk
      ? 'rgba(18, 26, 50, 0.28)'
      : 'rgba(86, 174, 204, 0.16)';
  ctx.lineWidth = 2.0;
  for (const r of [245, 435, 650, 890]) {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.12; a += 0.24) {
      const wob = Math.sin(a * 3 + r * 0.01) * 28 + Math.cos(a * 5 - r * 0.007) * 15;
      const px = Math.cos(a) * (r + wob);
      const py = Math.sin(a) * (r * 0.72 + wob);
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 3. Sculpted wind-carved sastrugi snowdrift ridges (deep cobalt/indigo troughs + bright warm crests!)
  for (const d of world.snowdrifts) {
    if (Math.abs(d.x - camX) > viewW * 0.68 || Math.abs(d.y - camY) > viewH * 0.68) continue;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);

    // Leeward shaded indigo/cobalt slope
    ctx.beginPath();
    ctx.moveTo(-d.rx, 4);
    ctx.quadraticCurveTo(0, -d.ry * 1.15, d.rx, 4);
    ctx.quadraticCurveTo(0, d.ry * 1.0, -d.rx, 4);
    ctx.closePath();
    ctx.fillStyle = isMorning
      ? `rgba(104, 148, 190, ${Math.min(0.62, d.alpha * 1.65)})`
      : isDusk
        ? `rgba(22, 32, 62, ${Math.min(0.6, d.alpha * 1.6)})`
        : `rgba(10, 20, 40, ${Math.min(0.62, d.alpha * 1.55)})`;
    ctx.fill();

    // Windward sunlit gold-cream / dusk-apricot / moonlit snow crest ribbon
    ctx.beginPath();
    ctx.moveTo(-d.rx * 0.94, 0);
    ctx.quadraticCurveTo(0, -d.ry * 1.18, d.rx * 0.94, 0);
    ctx.quadraticCurveTo(0, -d.ry * 0.14, -d.rx * 0.94, 0);
    ctx.closePath();
    ctx.fillStyle = isMorning
      ? `rgba(255, 248, 224, ${Math.min(0.95, d.alpha * 2.35)})`
      : isDusk
        ? `rgba(238, 184, 152, ${Math.min(0.46, d.alpha * 1.25)})`
        : `rgba(132, 208, 232, ${Math.min(0.36, d.alpha * 1.05)})`;
    ctx.fill();
    ctx.restore();
  }

  // 4. Packed-earth & thawed snow camp clearing + winding expedition sled-track trail!
  const hearth = structures.find((s) => s.type === 'hearth') || { x: 10, y: 20 };

  // Winding worn expedition sled-runner tracks curving out from camp into the left cedar hollow!
  ctx.save();
  ctx.strokeStyle = isMorning ? 'rgba(92, 132, 168, 0.34)' : 'rgba(18, 28, 48, 0.36)';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  for (const off of [-8, 8]) {
    ctx.beginPath();
    ctx.moveTo(-460, 178 + off);
    ctx.bezierCurveTo(-340, 146 + off, -250, 92 + off, -175, 58 + off);
    ctx.bezierCurveTo(-110, 32 + off, -48, 36 + off, hearth.x - 24, hearth.y + 12 + off * 0.6);
    ctx.stroke();
  }
  ctx.restore();

  const campGrad = ctx.createRadialGradient(hearth.x - 10, hearth.y, 18, hearth.x - 10, hearth.y, 248);
  if (isMorning) {
    campGrad.addColorStop(0, 'rgba(176, 138, 98, 0.56)');
    campGrad.addColorStop(0.48, 'rgba(208, 186, 152, 0.32)');
    campGrad.addColorStop(1, 'rgba(220, 220, 220, 0)');
  } else {
    campGrad.addColorStop(0, 'rgba(148, 106, 70, 0.44)');
    campGrad.addColorStop(0.54, 'rgba(96, 88, 108, 0.22)');
    campGrad.addColorStop(1, 'rgba(54, 66, 88, 0)');
  }
  ctx.fillStyle = campGrad;
  ctx.beginPath();
  ctx.ellipse(hearth.x - 10, hearth.y, 248, 198, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // CONTROLLED Warm Amber-Copper Ground-Bounce Light Pool strictly UNDER structures & characters!
  // Illuminates snow warmly without bleaching any ink linework or detail!
  for (const s of structures) {
    const isLit = (s.maxFuel > 0 && s.fuel > 2) || s.hasLantern;
    if (!isLit) continue;
    const pulse = 1 + Math.sin(time * 4.2 + (s.flamePhase || 0)) * 0.04;
    const bounceR = s.type === 'signal_brazier'
      ? 210 * pulse
      : s.type === 'hearth'
        ? 230 * pulse
        : 105 * pulse;
    const alphaMult = isMorning ? 0.34 : 0.78;
    const bg = ctx.createRadialGradient(s.x, s.y + 4, 14, s.x, s.y + 4, bounceR);
    bg.addColorStop(0, `rgba(255, 168, 62, ${0.42 * alphaMult})`);
    bg.addColorStop(0.42, `rgba(235, 114, 42, ${0.24 * alphaMult})`);
    bg.addColorStop(0.76, `rgba(196, 78, 38, ${0.1 * alphaMult})`);
    bg.addColorStop(1, 'rgba(180, 68, 30, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 4, bounceR, bounceR * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (player.torchTimer > 0) {
    const tg = ctx.createRadialGradient(player.x + 12, player.y + 4, 8, player.x + 12, player.y + 4, 130);
    tg.addColorStop(0, 'rgba(255, 174, 72, 0.28)');
    tg.addColorStop(0.6, 'rgba(232, 108, 38, 0.1)');
    tg.addColorStop(1, 'rgba(220, 90, 20, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(player.x + 12, player.y + 4, 130, 100, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Organic sculpted cracked turquoise Glacial Tarn ice
  for (const plate of world.iceSheets) {
    if (Math.abs(plate.x - camX) > viewW * 0.82 || Math.abs(plate.y - camY) > viewH * 0.82) continue;
    ctx.save();
    ctx.translate(plate.x, plate.y);
    ctx.rotate(plate.rot);

    const pts = plate.outline;
    if (pts && pts.length >= 6) {
      traceSmoothClosedLoop(ctx, pts, 1.11, 5, 7);
      ctx.fillStyle = isMorning ? 'rgba(72, 114, 154, 0.34)' : 'rgba(10, 18, 34, 0.42)';
      ctx.fill();

      traceSmoothClosedLoop(ctx, pts, 1.07, 0, 2);
      ctx.fillStyle = isMorning ? '#f4f8fb' : isDusk ? '#758aa6' : '#35536e';
      ctx.fill();
      ctx.strokeStyle = isMorning ? 'rgba(66, 106, 142, 0.55)' : 'rgba(16, 26, 42, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      traceSmoothClosedLoop(ctx, pts, 1.0, 0, 0);
      ctx.save();
      ctx.clip();

      const ig = ctx.createRadialGradient(-plate.rx * 0.16, -plate.ry * 0.18, 12, 0, 0, plate.rx * 1.08);
      if (isMorning) {
        ig.addColorStop(0, '#1c6b8c');
        ig.addColorStop(0.5, '#42a1be');
        ig.addColorStop(0.82, '#84d4e6');
        ig.addColorStop(1, '#d4f3fb');
      } else if (isDusk) {
        ig.addColorStop(0, '#0f324a');
        ig.addColorStop(0.55, '#1e5876');
        ig.addColorStop(0.85, '#428aa6');
        ig.addColorStop(1, '#82bcd4');
      } else {
        ig.addColorStop(0, '#082034');
        ig.addColorStop(0.55, '#12425c');
        ig.addColorStop(0.85, '#2b7490');
        ig.addColorStop(1, '#5ca8be');
      }
      ctx.fillStyle = ig;
      ctx.fillRect(-plate.rx * 1.2, -plate.ry * 1.2, plate.rx * 2.4, plate.ry * 2.4);

      ctx.fillStyle = isMorning ? 'rgba(14, 66, 92, 0.34)' : 'rgba(6, 20, 36, 0.46)';
      ctx.beginPath();
      ctx.ellipse(-plate.rx * 0.12, plate.ry * 0.06, plate.rx * 0.48, plate.ry * 0.38, 0.18, 0, Math.PI * 2);
      ctx.fill();

      const sheen = ctx.createLinearGradient(-plate.rx, -plate.ry, plate.rx * 0.7, plate.ry * 0.5);
      if (isMorning) {
        sheen.addColorStop(0, 'rgba(255, 248, 218, 0.5)');
        sheen.addColorStop(0.45, 'rgba(210, 248, 255, 0.18)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else if (isDusk) {
        sheen.addColorStop(0, 'rgba(248, 174, 120, 0.28)');
        sheen.addColorStop(0.5, 'rgba(130, 198, 232, 0.14)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        sheen.addColorStop(0, 'rgba(84, 246, 206, 0.26)');
        sheen.addColorStop(0.55, 'rgba(92, 186, 232, 0.1)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.ellipse(-plate.rx * 0.18, -plate.ry * 0.22, plate.rx * 0.62, plate.ry * 0.24, -0.24, 0, Math.PI * 2);
      ctx.fill();

      for (const cr of plate.cracks) {
        ctx.strokeStyle = cr.bright
          ? (isMorning ? 'rgba(240, 252, 255, 0.74)' : 'rgba(166, 234, 250, 0.52)')
          : 'rgba(10, 34, 52, 0.58)';
        ctx.lineWidth = cr.bright ? 1.45 : 1.9;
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
      ctx.strokeStyle = isMorning ? 'rgba(248, 253, 255, 0.94)' : 'rgba(146, 214, 236, 0.68)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 6. Craggy alpine basalt cliff ledges (strictly below upper sky strip!)
  const minVisibleY = camY - viewH * 0.24;
  for (const slab of world.basaltSlabs) {
    if (slab.y < minVisibleY) continue;
    if (Math.abs(slab.x - camX) > viewW * 0.72 || Math.abs(slab.y - camY) > viewH * 0.72) continue;
    ctx.save();
    ctx.translate(slab.x, slab.y);
    ctx.rotate(slab.rot);
    const rx = slab.rx * 0.66;
    const ry = slab.ry * 0.62;
    ctx.fillStyle = isMorning ? 'rgba(42, 74, 110, 0.28)' : 'rgba(10, 16, 28, 0.42)';
    ctx.beginPath();
    ctx.ellipse(9, 10, rx * 1.04, ry * 0.85, 0, 0, Math.PI * 2);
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
    ctx.fillStyle = isMorning ? '#5c6e82' : '#2d3b4f';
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
    ctx.fillStyle = isMorning ? 'rgba(30, 48, 70, 0.3)' : 'rgba(10, 16, 28, 0.38)';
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

  // 7. Scattered lichen-dusted alpine rocks & snow-dusted windfall logs (never in sky strip!)
  for (const rk of world.alpineRocks || []) {
    if (rk.y < minVisibleY) continue;
    if (Math.abs(rk.x - camX) > viewW * 0.68 || Math.abs(rk.y - camY) > viewH * 0.68) continue;
    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.rotate(rk.rot);
    ctx.fillStyle = isMorning ? 'rgba(48, 82, 116, 0.24)' : 'rgba(10, 16, 28, 0.36)';
    ctx.beginPath();
    ctx.ellipse(3, 4, rk.r * 1.15, rk.r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isMorning ? '#6d8094' : '#3a4a60';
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
    ctx.fillStyle = 'rgba(14, 22, 34, 0.28)';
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

  // 8. Snow footprints (bootprints & wolf pawprints)
  for (const fp of world.footprints) {
    if (Math.abs(fp.x - camX) > viewW * 0.65 || Math.abs(fp.y - camY) > viewH * 0.65) continue;
    const a = Math.min(0.62, (fp.life / fp.maxLife) * 0.62);
    ctx.save();
    ctx.translate(fp.x, fp.y);
    ctx.rotate(fp.angle);
    ctx.fillStyle = isMorning ? `rgba(54, 90, 126, ${a * 0.72})` : `rgba(16, 28, 46, ${a})`;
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

  // 9. Fresh felled cedar stumps & ground loot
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
    ctx.lineWidth = 2.0;
    ctx.stroke();
  } else {
    drawOutlinedCircle(ctx, 0, 0, 7, '#f5a83e', INK, 1.8);
  }
  ctx.restore();
}
