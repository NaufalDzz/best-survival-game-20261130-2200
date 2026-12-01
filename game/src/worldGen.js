// worldGen.js — Seeded alpine tundra world generation across 5 distinct biomes,
// resource veins, pine-needle beds, basalt scree, tarn shoreline reeds, and 12-day expedition cairns.

export const WORLD_RADIUS = 2050;
export const EXPEDITION_DAYS = 12;

export const BIOMES = {
  cedar_hollow: {
    id: 'cedar_hollow',
    name: 'Cedar Hollow',
    subtitle: 'Sheltered timber basin & base camp',
    snowTint: '#dce6ee',
    shadowTint: '#9ab1c6',
    mapColor: '#2d5748',
    tempOffset: 2,
    dangerBias: 0.75,
  },
  cracked_tarn: {
    id: 'cracked_tarn',
    name: 'Cracked Tarn',
    subtitle: 'Glacial ice shelf & frostberry banks',
    snowTint: '#cce3ef',
    shadowTint: '#759fb8',
    mapColor: '#20627d',
    tempOffset: -3,
    dangerBias: 1.0,
  },
  basalt_ridge: {
    id: 'basalt_ridge',
    name: 'Basalt Ridge',
    subtitle: 'Volcanic flint ledges & cave bear dens',
    snowTint: '#cbd4de',
    shadowTint: '#798799',
    mapColor: '#4a5566',
    tempOffset: -5,
    dangerBias: 1.25,
  },
  wolf_timberline: {
    id: 'wolf_timberline',
    name: 'Wolf Timberline',
    subtitle: 'Dense spruce border & pack ambush trails',
    snowTint: '#c8d6e0',
    shadowTint: '#6c8496',
    mapColor: '#263f4d',
    tempOffset: -6,
    dangerBias: 1.35,
  },
  frostcairn_summit: {
    id: 'frostcairn_summit',
    name: 'Frostcairn Summit',
    subtitle: 'High aurora peak & ancient rescue ridge',
    snowTint: '#c4d0e4',
    shadowTint: '#697899',
    mapColor: '#453f69',
    tempOffset: -8,
    dangerBias: 1.55,
  },
};

export const BIOME_LIST = Object.values(BIOMES);

export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getBiomeAt(x, y) {
  const dist = Math.hypot(x, y);
  if (dist < 410) return BIOMES.cedar_hollow;
  const angle = Math.atan2(y, x);
  if (angle >= -Math.PI * 0.78 && angle < -Math.PI * 0.22) {
    return dist > 1050 ? BIOMES.frostcairn_summit : BIOMES.basalt_ridge;
  }
  if (angle >= -Math.PI * 0.22 && angle < Math.PI * 0.36) {
    return BIOMES.cracked_tarn;
  }
  if (angle >= Math.PI * 0.36 && angle < Math.PI * 0.78) {
    return BIOMES.frostcairn_summit;
  }
  return BIOMES.wolf_timberline;
}

export function createResourceNode(id, type, x, y, rng) {
  const specs = {
    cedar: {
      name: 'Alpine Cedar',
      radius: 26,
      maxHp: 45,
      yields: [{ item: 'timber', min: 2, max: 3 }, { item: 'resin', min: 0, max: 1, chance: 0.48 }],
      toolBonus: 'axe',
      scale: 0.88 + rng() * 0.34,
      swayPhase: rng() * Math.PI * 2,
    },
    resin_pine: {
      name: 'Amber Resin Pine',
      radius: 24,
      maxHp: 40,
      yields: [{ item: 'timber', min: 1, max: 2 }, { item: 'resin', min: 1, max: 2 }],
      toolBonus: 'axe',
      scale: 0.85 + rng() * 0.3,
      swayPhase: rng() * Math.PI * 2,
    },
    flint_vein: {
      name: 'Basalt Flint Vein',
      radius: 24,
      maxHp: 52,
      yields: [{ item: 'flint', min: 2, max: 3 }, { item: 'iron_ore', min: 0, max: 1, chance: 0.4 }],
      toolBonus: 'pick',
      scale: 0.88 + rng() * 0.3,
      swayPhase: rng() * Math.PI * 2,
    },
    berry_briar: {
      name: 'Frostberry Briar',
      radius: 18,
      maxHp: 20,
      yields: [{ item: 'berries', min: 2, max: 3 }],
      toolBonus: 'any',
      scale: 0.9 + rng() * 0.25,
      swayPhase: rng() * Math.PI * 2,
    },
    herb_tuft: {
      name: 'Glacier Sage',
      radius: 15,
      maxHp: 16,
      yields: [{ item: 'herbs', min: 1, max: 2 }],
      toolBonus: 'any',
      scale: 0.9 + rng() * 0.2,
      swayPhase: rng() * Math.PI * 2,
    },
    relic_cairn: {
      name: 'Supply Cache Cairn',
      radius: 22,
      maxHp: 35,
      yields: [{ item: 'flint', min: 1, max: 2 }, { item: 'resin', min: 1, max: 2 }, { item: 'glow_dust', min: 1, max: 1 }],
      toolBonus: 'pick',
      scale: 1.0,
      swayPhase: rng() * Math.PI * 2,
    },
  };
  const spec = specs[type] || specs.cedar;
  return {
    id,
    type,
    name: spec.name,
    x,
    y,
    radius: spec.radius,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    yields: spec.yields,
    toolBonus: spec.toolBonus,
    scale: spec.scale,
    swayPhase: spec.swayPhase,
    hitFlash: 0,
    shakeTimer: 0,
    respawnTimer: 0,
    depleted: false,
  };
}

export function generateAlpineWorld(seed = 1) {
  const rng = createRng(seed);
  const nodes = [];
  const snowdrifts = [];
  const iceSheets = [];
  const basaltSlabs = [];
  const screePatches = [];
  const tarnReeds = [];
  const alpineRocks = [];
  const fallenLogs = [];
  const cairnLandmarks = [];
  const footprints = [];

  // Organic multi-lobed Cracked Tarn glacial ice shelf in the east / southeast sector
  const iceCenters = [
    { x: 545, y: 128, rx: 215, ry: 138, rot: 0.18 },
    { x: 780, y: -35, rx: 175, ry: 118, rot: -0.22 },
    { x: 645, y: 310, rx: 168, ry: 105, rot: 0.36 },
    { x: 358, y: 274, rx: 126, ry: 78, rot: -0.26 },
  ];
  for (let pIdx = 0; pIdx < iceCenters.length; pIdx++) {
    const plate = iceCenters[pIdx];
    const outline = [];
    const verts = 18;
    for (let v = 0; v < verts; v++) {
      const a = (Math.PI * 2 * v) / verts;
      const wobble = 0.85 + Math.sin(a * 3 + pIdx * 1.9) * 0.11 + Math.cos(a * 5 - pIdx * 1.3) * 0.07 + (rng() - 0.5) * 0.07;
      outline.push({
        x: Math.cos(a) * plate.rx * wobble,
        y: Math.sin(a) * plate.ry * wobble,
      });
    }
    const cracks = [];
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2;
      const len = 36 + rng() * 88;
      const sx = (rng() - 0.5) * plate.rx * 0.68;
      const sy = (rng() - 0.5) * plate.ry * 0.68;
      const mx = sx + Math.cos(a) * len * 0.52 + (rng() - 0.5) * 15;
      const my = sy + Math.sin(a) * len * 0.52 + (rng() - 0.5) * 15;
      const ex = sx + Math.cos(a) * len;
      const ey = sy + Math.sin(a) * len;
      const ba = a + (rng() > 0.5 ? 0.65 : -0.65);
      const blen = len * (0.28 + rng() * 0.28);
      cracks.push({
        x1: sx, y1: sy, mx, my, x2: ex, y2: ey,
        bx: mx + Math.cos(ba) * blen,
        by: my + Math.sin(ba) * blen,
        bright: i % 2 === 0,
      });
    }
    iceSheets.push({ ...plate, outline, cracks });

    // Snow-crusted shoreline reeds & rocks tucked along the frozen tarn rim
    for (let rIdx = 0; rIdx < 7; rIdx++) {
      const a = (Math.PI * 2 * rIdx) / 7 + rng() * 0.35;
      const cosR = Math.cos(plate.rot);
      const sinR = Math.sin(plate.rot);
      const lx = Math.cos(a) * plate.rx * 0.98;
      const ly = Math.sin(a) * plate.ry * 0.98;
      tarnReeds.push({
        x: plate.x + lx * cosR - ly * sinR,
        y: plate.y + lx * sinR + ly * cosR,
        stalks: 3 + (rIdx % 3),
        tilt: (rng() - 0.5) * 0.35,
        hasRock: rIdx % 2 === 0,
      });
    }
  }

  const isOnIce = (x, y, pad = 34) => {
    for (const plate of iceSheets) {
      const dx = x - plate.x;
      const dy = y - plate.y;
      const c = Math.cos(-plate.rot);
      const s = Math.sin(-plate.rot);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      const nx = lx / (plate.rx + pad);
      const ny = ly / (plate.ry + pad);
      if (nx * nx + ny * ny <= 1.05) return true;
    }
    return false;
  };

  // Basalt Ridge rock slabs & scree fields across northern & western cliffs (never on glacial ice!)
  for (let i = 0; i < 34; i++) {
    const angle = -Math.PI * 0.98 + rng() * Math.PI * 0.92;
    const dist = 360 + rng() * 1200;
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    if (isOnIce(x, y, 48)) continue;
    basaltSlabs.push({
      x,
      y,
      rx: 36 + rng() * 56,
      ry: 20 + rng() * 32,
      rot: rng() * Math.PI,
      shade: 0.85 + rng() * 0.3,
    });
  }

  // Exposed dark basalt scree & frost-heave pebble patches near ridges and camp perimeter
  for (let i = 0; i < 42; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 175 + Math.sqrt(rng()) * (WORLD_RADIUS - 320);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    if (isOnIce(x, y, 44)) continue;
    const stones = [];
    const count = 4 + Math.floor(rng() * 5);
    for (let s = 0; s < count; s++) {
      stones.push({
        ox: (rng() - 0.5) * 42,
        oy: (rng() - 0.5) * 24,
        r: 2.5 + rng() * 5.2,
      });
    }
    screePatches.push({ x, y, rx: 28 + rng() * 26, ry: 14 + rng() * 14, rot: (rng() - 0.5) * 0.6, stones });
  }

  // Scattered lichen-dusted alpine rocks & snow-covered fallen timber for ground depth (never on ice!)
  for (let i = 0; i < 72; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 160 + Math.sqrt(rng()) * (WORLD_RADIUS - 260);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    if (isOnIce(x, y, 36)) continue;
    alpineRocks.push({
      x,
      y,
      r: 5 + rng() * 11,
      rot: rng() * Math.PI,
      hasLichen: rng() < 0.65,
      lichenHue: rng() < 0.5 ? '#5e9e86' : '#c9a156',
    });
  }
  for (let i = 0; i < 28; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 205 + Math.sqrt(rng()) * (WORLD_RADIUS - 360);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    if (isOnIce(x, y, 42)) continue;
    fallenLogs.push({
      x,
      y,
      len: 26 + rng() * 24,
      rot: -0.6 + rng() * 1.2,
    });
  }

  // Wind-sculpted crescent snowdrifts across the alpine basin (multi-scale, non-uniform!)
  for (let i = 0; i < 190; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 75 + Math.sqrt(rng()) * (WORLD_RADIUS - 140);
    snowdrifts.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      rx: 34 + rng() * 88,
      ry: 13 + rng() * 30,
      rot: -0.45 + rng() * 0.9,
      curve: (rng() - 0.5) * 0.7,
      alpha: 0.2 + rng() * 0.28,
    });
  }

  // Three ancient expedition cairn landmarks for rescue signal progression
  const cairnCoords = [
    { name: 'Basalt Ridge Cairn', x: -160, y: -640, biome: 'basalt_ridge' },
    { name: 'Cracked Tarn Cairn', x: 690, y: 210, biome: 'cracked_tarn' },
    { name: 'Frostcairn Summit Cairn', x: -490, y: 580, biome: 'frostcairn_summit' },
  ];
  for (let i = 0; i < cairnCoords.length; i++) {
    cairnLandmarks.push({
      id: `cairn_${i + 1}`,
      name: cairnCoords[i].name,
      biome: cairnCoords[i].biome,
      x: cairnCoords[i].x,
      y: cairnCoords[i].y,
      lit: false,
      radius: 34,
    });
  }

  // Guaranteed balanced starter ring around camp clearing (dist 170..390)
  const guaranteed = [
    { type: 'cedar', x: -215, y: -125 },
    { type: 'cedar', x: -255, y: 95 },
    { type: 'cedar', x: -145, y: 215 },
    { type: 'resin_pine', x: 220, y: -145 },
    { type: 'flint_vein', x: 165, y: -210 },
    { type: 'flint_vein', x: -120, y: -245 },
    { type: 'berry_briar', x: 195, y: 120 },
    { type: 'berry_briar', x: -195, y: 175 },
    { type: 'herb_tuft', x: 120, y: 215 },
    { type: 'cedar', x: 285, y: -15 },
    { type: 'resin_pine', x: -290, y: -25 },
  ];
  let nodeId = 1;
  for (const g of guaranteed) {
    nodes.push(createResourceNode(nodeId++, g.type, g.x, g.y, rng));
  }

  // Scatter biome-weighted resource nodes throughout the 5 alpine regions (never on glacial ice!)
  const isClearOfIceAndNodes = (x, y, minDist) => {
    if (Math.hypot(x, y) < 175) return false;
    if (isOnIce(x, y, 42)) return false;
    for (const n of nodes) {
      if (Math.hypot(x - n.x, y - n.y) < minDist) return false;
    }
    return true;
  };

  for (let attempt = 0; attempt < 500 && nodes.length < 168; attempt++) {
    const angle = rng() * Math.PI * 2;
    const dist = 240 + Math.sqrt(rng()) * (WORLD_RADIUS - 320);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    if (!isClearOfIceAndNodes(x, y, 66)) continue;

    const biome = getBiomeAt(x, y);
    const roll = rng();
    let type = 'cedar';
    if (biome.id === 'basalt_ridge') {
      type = roll < 0.46 ? 'flint_vein' : roll < 0.66 ? 'resin_pine' : roll < 0.82 ? 'relic_cairn' : 'cedar';
    } else if (biome.id === 'cracked_tarn') {
      type = roll < 0.34 ? 'berry_briar' : roll < 0.58 ? 'herb_tuft' : roll < 0.82 ? 'cedar' : 'flint_vein';
    } else if (biome.id === 'wolf_timberline') {
      type = roll < 0.52 ? 'cedar' : roll < 0.8 ? 'resin_pine' : roll < 0.9 ? 'berry_briar' : 'flint_vein';
    } else if (biome.id === 'frostcairn_summit') {
      type = roll < 0.34 ? 'flint_vein' : roll < 0.62 ? 'relic_cairn' : roll < 0.82 ? 'resin_pine' : 'herb_tuft';
    } else {
      type = roll < 0.46 ? 'cedar' : roll < 0.68 ? 'resin_pine' : roll < 0.84 ? 'berry_briar' : roll < 0.93 ? 'flint_vein' : 'herb_tuft';
    }
    nodes.push(createResourceNode(nodeId++, type, x, y, rng));
  }

  return {
    seed,
    radius: WORLD_RADIUS,
    nodes,
    snowdrifts,
    iceSheets,
    basaltSlabs,
    screePatches,
    tarnReeds,
    alpineRocks,
    fallenLogs,
    cairnLandmarks,
    footprints,
    droppedLoot: [],
    stumps: [],
  };
}

export function findNearestNode(nodes, x, y, maxDist = 92) {
  let best = null;
  let bestDist = maxDist;
  for (const node of nodes) {
    if (node.depleted) continue;
    const d = Math.hypot(node.x - x, node.y - y) - node.radius;
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

export function addFootprint(world, x, y, angle, isBeast = false) {
  world.footprints.push({
    x,
    y,
    angle,
    isBeast,
    life: 16,
    maxLife: 16,
  });
  if (world.footprints.length > 160) {
    world.footprints.shift();
  }
}

export function updateWorldResources(world, dt) {
  for (const node of world.nodes) {
    if (node.hitFlash > 0) node.hitFlash = Math.max(0, node.hitFlash - dt * 4.5);
    if (node.shakeTimer > 0) node.shakeTimer = Math.max(0, node.shakeTimer - dt * 5);
    if (node.depleted) {
      node.respawnTimer -= dt;
      if (node.respawnTimer <= 0) {
        node.depleted = false;
        node.hp = node.maxHp;
      }
    }
  }
  for (let i = world.footprints.length - 1; i >= 0; i--) {
    world.footprints[i].life -= dt;
    if (world.footprints[i].life <= 0) world.footprints.splice(i, 1);
  }
}
