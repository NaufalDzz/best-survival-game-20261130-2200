// shelterBuilder.js — Camp structure placement, heat/light radius math, windbreak shelter cones,
// spike bleed defenses, snare hare traps, drying racks, and Cairn Signal Braziers.

export const STRUCTURE_SPECS = {
  hearth: {
    type: 'hearth',
    name: 'Timber Hearth',
    radius: 26,
    maxHp: 140,
    heatRadius: 215,
    heatPower: 34,
    lightRadius: 265,
    maxFuel: 100,
    fuelBurnPerSec: 0.42,
    blocksMovement: true,
    counterLabel: '+38°C WARMTH',
  },
  windbreak: {
    type: 'windbreak',
    name: 'Basalt Windbreak',
    radius: 30,
    maxHp: 210,
    heatRadius: 0,
    heatPower: 0,
    lightRadius: 0,
    windShelterRadius: 155,
    blocksMovement: true,
    counterLabel: '-60% CHILL',
  },
  spike_palings: {
    type: 'spike_palings',
    name: 'Spike Palings',
    radius: 24,
    maxHp: 130,
    thornsDamage: 22,
    thornsRadius: 46,
    blocksMovement: true,
    counterLabel: 'BLEEDS WOLVES',
  },
  drying_rack: {
    type: 'drying_rack',
    name: 'Drying Rack',
    radius: 22,
    maxHp: 100,
    cureInterval: 22,
    blocksMovement: true,
    counterLabel: 'CURES VENISON',
  },
  snare_trap: {
    type: 'snare_trap',
    name: 'Cedar Snare Trap',
    radius: 16,
    maxHp: 60,
    trapRadius: 48,
    blocksMovement: false,
    counterLabel: 'TRAPS HARES',
  },
  signal_brazier: {
    type: 'signal_brazier',
    name: 'Cairn Signal Brazier',
    radius: 28,
    maxHp: 180,
    heatRadius: 265,
    heatPower: 42,
    lightRadius: 360,
    maxFuel: 120,
    fuelBurnPerSec: 0.36,
    repelsStag: true,
    blocksMovement: true,
    counterLabel: 'REPELS STAG',
  },
  watch_lantern: {
    type: 'watch_lantern',
    name: 'Resin Watch Lantern',
    radius: 14,
    maxHp: 75,
    heatRadius: 75,
    heatPower: 8,
    lightRadius: 250,
    maxFuel: 100,
    fuelBurnPerSec: 0.18,
    blocksMovement: false,
    counterLabel: 'SIGHTLINE',
  },
  storage_crate: {
    type: 'storage_crate',
    name: 'Timber Supply Crate',
    radius: 20,
    maxHp: 120,
    blocksMovement: true,
    counterLabel: 'RESERVES',
  },
  stone_kiln: {
    type: 'stone_kiln',
    name: 'Basalt Ember Kiln',
    radius: 24,
    maxHp: 180,
    heatRadius: 140,
    heatPower: 22,
    lightRadius: 150,
    fuelEfficiencyBonus: 0.45,
    blocksMovement: true,
    counterLabel: '2X FUEL',
  },
  jaw_trap: {
    type: 'jaw_trap',
    name: 'Iron Jaw Trap',
    radius: 15,
    maxHp: 70,
    trapRadius: 42,
    trapDamage: 38,
    blocksMovement: false,
    counterLabel: 'STUNS ALPHA',
  },
  ward_totem: {
    type: 'ward_totem',
    name: 'Resin Ward Totem',
    radius: 16,
    maxHp: 90,
    wardRadius: 220,
    blocksMovement: false,
    counterLabel: 'SLOWS PACK',
  },
  herb_press: {
    type: 'herb_press',
    name: 'Alpine Herb Press',
    radius: 19,
    maxHp: 90,
    blocksMovement: true,
    counterLabel: 'DAILY SALVE',
  },
  lean_to_shelter: {
    type: 'lean_to_shelter',
    name: 'Fur Lean-To Shelter',
    radius: 34,
    maxHp: 220,
    heatRadius: 110,
    heatPower: 14,
    windShelterRadius: 185,
    blocksMovement: true,
    counterLabel: 'SHELTER -65%',
  },
  palisade_wall: {
    type: 'palisade_wall',
    name: 'Timber Palisade Wall',
    radius: 38,
    maxHp: 260,
    heatRadius: 0,
    heatPower: 0,
    lightRadius: 95,
    windShelterRadius: 175,
    wallSegment: true,
    blocksMovement: true,
    counterLabel: 'HOLDS PERIMETER',
  },
};

let nextStructureId = 1;

export function createStructure(type, x, y, angle = 0) {
  const spec = STRUCTURE_SPECS[type] || STRUCTURE_SPECS.hearth;
  return {
    id: nextStructureId++,
    type: spec.type,
    name: spec.name,
    x,
    y,
    angle,
    radius: spec.radius,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    fuel: spec.maxFuel ? spec.maxFuel * 0.85 : 0,
    maxFuel: spec.maxFuel || 0,
    heatRadius: spec.heatRadius || 0,
    heatPower: spec.heatPower || 0,
    lightRadius: spec.lightRadius || 0,
    windShelterRadius: spec.windShelterRadius || 0,
    thornsDamage: spec.thornsDamage || 0,
    thornsRadius: spec.thornsRadius || 0,
    trapRadius: spec.trapRadius || 0,
    trapDamage: spec.trapDamage || 0,
    repelsStag: !!spec.repelsStag,
    wardRadius: spec.wardRadius || 0,
    fuelEfficiencyBonus: spec.fuelEfficiencyBonus || 0,
    wallSegment: !!spec.wallSegment,
    blocksMovement: !!spec.blocksMovement,
    hasLantern: spec.type === 'palisade_wall',
    cureTimer: 0,
    readyItems: type === 'drying_rack' ? 2 : 0,
    snaredPrey: false,
    armed: true,
    hitFlash: 0,
    flamePhase: (nextStructureId * 1.37) % (Math.PI * 2),
  };
}

export function validatePlacement(type, x, y, structures, nodes, player) {
  const spec = STRUCTURE_SPECS[type];
  if (!spec) return { valid: false, reason: 'Unknown blueprint' };
  const distToPlayer = Math.hypot(x - player.x, y - player.y);
  if (distToPlayer > 235) return { valid: false, reason: 'Too far from survivor' };
  if (distToPlayer < spec.radius + 14) return { valid: false, reason: 'Too close to survivor' };

  for (const s of structures) {
    if (Math.hypot(x - s.x, y - s.y) < spec.radius + s.radius + 10) {
      return { valid: false, reason: 'Overlaps camp structure' };
    }
  }
  for (const n of nodes) {
    if (!n.depleted && Math.hypot(x - n.x, y - n.y) < spec.radius + n.radius + 6) {
      return { valid: false, reason: 'Blocked by terrain node' };
    }
  }
  return { valid: true, reason: 'Ready to construct' };
}

export function stokeNearestFire(structures, player, amount = 45) {
  let best = null;
  let bestDist = 115;
  for (const s of structures) {
    if (s.maxFuel <= 0) continue;
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  if (!best) return null;
  best.fuel = Math.min(best.maxFuel, best.fuel + amount);
  return best;
}

export function repairNearestWall(structures, player, amount = 55) {
  let best = null;
  let bestDist = 125;
  for (const s of structures) {
    if (!s.wallSegment && s.type !== 'spike_palings' && s.type !== 'windbreak') continue;
    if (s.hp >= s.maxHp) continue;
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  if (!best) return null;
  best.hp = Math.min(best.maxHp, best.hp + amount);
  return best;
}

export function getWallIntegrityPct(structures) {
  const walls = structures.filter((s) => s.wallSegment || s.type === 'windbreak');
  if (walls.length === 0) return 100;
  let minPct = 100;
  for (const w of walls) {
    if (w.maxHp > 0) {
      minPct = Math.min(minPct, Math.round((Math.max(0, w.hp) / w.maxHp) * 100));
    }
  }
  return minPct;
}

export function getCampWarmthAndShelter(structures, x, y) {
  let warmthBoost = 0;
  let windCut = 0;
  let lightBonus = 0;
  let nearHearth = false;
  let stagRepelled = false;

  for (const s of structures) {
    const d = Math.hypot(x - s.x, y - s.y);
    const fuelFactor = s.maxFuel > 0 ? Math.min(1, s.fuel / (s.maxFuel * 0.25)) : 1;
    if (s.heatRadius > 0 && d < s.heatRadius && fuelFactor > 0.05) {
      const falloff = 1 - d / s.heatRadius;
      warmthBoost += s.heatPower * (0.38 + 0.62 * falloff) * fuelFactor;
      nearHearth = true;
    }
    if (s.lightRadius > 0 && d < s.lightRadius * 1.15 && fuelFactor > 0.05) {
      lightBonus = Math.max(lightBonus, s.lightRadius * 0.55 * fuelFactor);
    }
    if (s.windShelterRadius > 0 && d < s.windShelterRadius) {
      windCut = Math.max(windCut, 0.6);
    }
    if (s.repelsStag && d < 320 && fuelFactor > 0.15) {
      stagRepelled = true;
    }
  }
  return { warmthBoost, windCut, lightBonus, nearHearth, stagRepelled };
}

export function updateStructures(structures, dt, boonFuelMult = 1) {
  const hasKiln = structures.some((s) => s.fuelEfficiencyBonus > 0);
  const burnMult = (hasKiln ? 0.55 : 1.0) * boonFuelMult;

  for (const s of structures) {
    s.flamePhase += dt * 5.2;
    if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 4);
    if (s.maxFuel > 0 && s.fuel > 0) {
      const spec = STRUCTURE_SPECS[s.type];
      s.fuel = Math.max(0, s.fuel - (spec.fuelBurnPerSec || 0.35) * burnMult * dt);
    }
    if (s.type === 'drying_rack' && s.readyItems < 3) {
      s.cureTimer += dt;
      if (s.cureTimer >= 26) {
        s.cureTimer = 0;
        s.readyItems += 1;
      }
    }
  }
}
