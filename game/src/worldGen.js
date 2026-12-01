// worldGen.js — Seeded alpine tundra world generation across 4 distinct biomes,
// resource veins, terrain contours, frozen tarn sheets, and 12-day expedition cairns.

export const WORLD_RADIUS = 1950;
export const EXPEDITION_DAYS = 12;

export const BIOMES = {
  cedar_hollow: {
    id: 'cedar_hollow',
    name: 'Cedar Hollow',
    subtitle: 'Sheltered timber basin',
    snowTint: '#d8e3ec',
    shadowTint: '#9fb5c8',
    tempOffset: 2,
    dangerBias: 0.75,
  },
  frozen_tarn: {
    id: 'frozen_tarn',
    name: 'Frozen Tarn',
    subtitle: 'Glacial ice shelf & frostberries',
    snowTint: '#cce2ed',
    shadowTint: '#7da5bc',
    tempOffset: -3,
    dangerBias: 1.0,
  },
  basalt_ridge: {
    id: 'basalt_ridge',
    name: 'Basalt Ridge',
    subtitle: 'Volcanic flint outcrops & high wind',
    snowTint: '#cdd5de',
    shadowTint: '#808e9e',
    tempOffset: -5,
    dangerBias: 1.25,
  },
  sunken_cairn: {
    id: 'sunken_cairn',
    name: 'Sunken Cairn',
    subtitle: 'Ancient rescue ridge & apex haunt',
    snowTint: '#c8d4e3',
    shadowTint: '#72829b',
    tempOffset: -7,
    dangerBias: 1.45,
  },
};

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
  if (dist < 420) return BIOMES.cedar_hollow;
  const angle = Math.atan2(y, x);
  if (angle >= -Math.PI * 0.85 && angle < -Math.PI * 0.15) {
    return BIOMES.basalt_ridge;
  }
  if (angle >= -Math.PI * 0.15 && angle < Math.PI * 0.45) {
    return BIOMES.frozen_tarn;
  }
  if (angle >= Math.PI * 0.45 && angle < Math.PI * 0.92) {
    return BIOMES.sunken_cairn;
  }
  return BIOMES.cedar_hollow;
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
      yields: [{ item: 'flint', min: 2, max: 3 }, { item: 'iron_ore', min: 0, max: 1, chance: 0.35 }],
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
      yields: [{ item: 'flint', min: 1, max: 2 }, { item: 'resin', min: 1, max: 2 }, { item: 'herbs', min: 1, max: 1 }],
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
  const cairnLandmarks = [];
  const footprints = [];

  // Frozen Tarn glacial ice plates in the east / southeast sector
  const iceCenters = [
    { x: 540, y: 120, rx: 195, ry: 125, rot: 0.22 },
    { x: 780, y: -40, rx: 165, ry: 110, rot: -0.18 },
    { x: 640, y: 310, rx: 150, ry: 95, rot: 0.45 },
    { x: 350, y: 260, rx: 115, ry: 72, rot: -0.3 },
  ];
  for (const plate of iceCenters) {
    const cracks = [];
    for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2;
      const len = 30 + rng() * 65;
      cracks.push({
        x1: (rng() - 0.5) * plate.rx * 0.7,
        y1: (rng() - 0.5) * plate.ry * 0.7,
        x2: Math.cos(a) * len,
        y2: Math.sin(a) * len,
      });
    }
    iceSheets.push({ ...plate, cracks });
  }

  // Basalt Ridge rock slabs to the north
  for (let i = 0; i < 24; i++) {
    const angle = -Math.PI * 0.85 + rng() * Math.PI * 0.7;
    const dist = 420 + rng() * 1150;
    basaltSlabs.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      rx: 38 + rng() * 58,
      ry: 22 + rng() * 34,
      rot: rng() * Math.PI,
      shade: 0.85 + rng() * 0.3,
    });
  }

  // Sculpted snowdrifts across the alpine floor for painterly depth
  for (let i = 0; i < 160; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 80 + Math.sqrt(rng()) * (WORLD_RADIUS - 140);
    snowdrifts.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      rx: 42 + rng() * 92,
      ry: 16 + rng() * 34,
      rot: -0.35 + rng() * 0.7,
      alpha: 0.22 + rng() * 0.28,
    });
  }

  // Three ancient expedition cairn landmarks for rescue signal progression
  const cairnCoords = [
    { name: 'North Ridge Cairn', x: -160, y: -640 },
    { name: 'Tarn Overlook Cairn', x: 690, y: 210 },
    { name: 'Sunken Pass Cairn', x: -490, y: 580 },
  ];
  for (let i = 0; i < cairnCoords.length; i++) {
    cairnLandmarks.push({
      id: `cairn_${i + 1}`,
      name: cairnCoords[i].name,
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

  // Scatter biome-weighted resource nodes throughout the valley
  const isClearOfIceAndNodes = (x, y, minDist) => {
    if (Math.hypot(x, y) < 175) return false;
    for (const n of nodes) {
      if (Math.hypot(x - n.x, y - n.y) < minDist) return false;
    }
    return true;
  };

  for (let attempt = 0; attempt < 460 && nodes.length < 155; attempt++) {
    const angle = rng() * Math.PI * 2;
    const dist = 240 + Math.sqrt(rng()) * (WORLD_RADIUS - 320);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    if (!isClearOfIceAndNodes(x, y, 68)) continue;

    const biome = getBiomeAt(x, y);
    const roll = rng();
    let type = 'cedar';
    if (biome.id === 'basalt_ridge') {
      type = roll < 0.45 ? 'flint_vein' : roll < 0.65 ? 'resin_pine' : roll < 0.8 ? 'relic_cairn' : 'cedar';
    } else if (biome.id === 'frozen_tarn') {
      type = roll < 0.34 ? 'berry_briar' : roll < 0.56 ? 'herb_tuft' : roll < 0.8 ? 'cedar' : 'flint_vein';
    } else if (biome.id === 'sunken_cairn') {
      type = roll < 0.32 ? 'flint_vein' : roll < 0.54 ? 'relic_cairn' : roll < 0.78 ? 'resin_pine' : 'herb_tuft';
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
    cairnLandmarks,
    footprints,
    droppedLoot: [],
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
