// shelterBuilder.js — 18 distinct buildable alpine camp structures + starter A-frame cabin,
// heat/light/resolve aura math, windbreak shelter cones, spike bleed defenses, pitfall & snare traps,
// watchtower braziers, boiling cauldrons, stone bastion gates, and aurora resonators.

export const BUILDABLE_STRUCTURES = [
  'hearth',
  'windbreak',
  'spike_palings',
  'drying_rack',
  'palisade_wall',
  'stone_kiln',
  'watchtower_brazier',
  'pitfall_trap',
  'ice_still',
  'smoke_totem',
  'tanning_frame',
  'snowshoe_rack',
  'supply_cache',
  'lantern_post',
  'boiling_cauldron',
  'signal_cairn',
  'bastion_gate',
  'aurora_resonator',
];

export const STRUCTURE_SPECS = {
  hearth: {
    type: 'hearth',
    name: 'Timber Hearth',
    radius: 26,
    maxHp: 140,
    heatRadius: 225,
    heatPower: 36,
    lightRadius: 275,
    resolveAura: 2.2,
    maxFuel: 100,
    fuelBurnPerSec: 0.42,
    blocksMovement: true,
    counterLabel: '+38°C WARMTH',
  },
  windbreak: {
    type: 'windbreak',
    name: 'Basalt Windbreak',
    radius: 30,
    maxHp: 220,
    windShelterRadius: 165,
    blocksMovement: true,
    counterLabel: '-60% CHILL',
  },
  spike_palings: {
    type: 'spike_palings',
    name: 'Spike Palings',
    radius: 24,
    maxHp: 140,
    thornsDamage: 22,
    thornsRadius: 48,
    blocksMovement: true,
    counterLabel: 'BLEEDS WOLVES',
  },
  drying_rack: {
    type: 'drying_rack',
    name: 'Drying Rack',
    radius: 22,
    maxHp: 105,
    cureInterval: 22,
    blocksMovement: true,
    counterLabel: 'CURES VENISON',
  },
  palisade_wall: {
    type: 'palisade_wall',
    name: 'Timber Palisade Wall',
    radius: 38,
    maxHp: 260,
    lightRadius: 95,
    windShelterRadius: 175,
    wallSegment: true,
    blocksMovement: true,
    counterLabel: 'HOLDS PERIMETER',
  },
  stone_kiln: {
    type: 'stone_kiln',
    name: 'Basalt Ember Kiln',
    radius: 25,
    maxHp: 195,
    heatRadius: 155,
    heatPower: 26,
    lightRadius: 165,
    resolveAura: 1.0,
    fuelEfficiencyBonus: 0.45,
    wardsStalker: true,
    blocksMovement: true,
    counterLabel: '2X FUEL',
  },
  watchtower_brazier: {
    type: 'watchtower_brazier',
    name: 'Watchtower Brazier',
    radius: 28,
    maxHp: 210,
    heatRadius: 215,
    heatPower: 28,
    lightRadius: 380,
    visionBonus: 140,
    resolveAura: 2.5,
    maxFuel: 130,
    fuelBurnPerSec: 0.34,
    wardsWraith: true,
    blocksMovement: true,
    counterLabel: '+140m VISION · WARDS WRAITHS',
  },
  pitfall_trap: {
    type: 'pitfall_trap',
    name: 'Wolf Pitfall Trap',
    radius: 18,
    maxHp: 80,
    trapRadius: 46,
    trapDamage: 42,
    blocksMovement: false,
    counterLabel: 'STUNS ALPHA',
  },
  ice_still: {
    type: 'ice_still',
    name: 'Ice-Catcher Still',
    radius: 20,
    maxHp: 110,
    staminaAuraBonus: 0.3,
    blocksMovement: true,
    counterLabel: '+30% STAMINA',
  },
  smoke_totem: {
    type: 'smoke_totem',
    name: 'Smoke Ward Totem',
    radius: 17,
    maxHp: 100,
    wardRadius: 245,
    resolveAura: 1.4,
    wardsWraith: true,
    wardsBear: true,
    blocksMovement: false,
    counterLabel: 'WARDS BEAR & WRAITH',
  },
  tanning_frame: {
    type: 'tanning_frame',
    name: 'Pelt Tanning Frame',
    radius: 21,
    maxHp: 110,
    coldResistBonus: 0.18,
    blocksMovement: true,
    counterLabel: '+18% COLD RESIST',
  },
  snowshoe_rack: {
    type: 'snowshoe_rack',
    name: 'Snowshoe Rack',
    radius: 18,
    maxHp: 95,
    speedAuraBonus: 0.2,
    blocksMovement: false,
    counterLabel: '+20% SNOW SPEED',
  },
  supply_cache: {
    type: 'supply_cache',
    name: 'Supply Cache',
    radius: 21,
    maxHp: 150,
    blocksOwl: true,
    blocksMovement: true,
    counterLabel: 'BLOCKS OWLS',
  },
  lantern_post: {
    type: 'lantern_post',
    name: 'Lantern Post',
    radius: 14,
    maxHp: 85,
    heatRadius: 85,
    heatPower: 10,
    lightRadius: 255,
    resolveAura: 1.5,
    maxFuel: 100,
    fuelBurnPerSec: 0.18,
    blocksMovement: false,
    counterLabel: 'REVEALS LYNX',
  },
  boiling_cauldron: {
    type: 'boiling_cauldron',
    name: 'Boiling Cauldron',
    radius: 22,
    maxHp: 130,
    heatRadius: 130,
    heatPower: 18,
    lightRadius: 120,
    resolveAura: 1.2,
    cureInterval: 28,
    blocksMovement: true,
    counterLabel: 'SIMMERS BROTH',
  },
  signal_cairn: {
    type: 'signal_cairn',
    name: 'Signal Cairn',
    radius: 28,
    maxHp: 195,
    heatRadius: 265,
    heatPower: 42,
    lightRadius: 365,
    resolveAura: 3.0,
    maxFuel: 125,
    fuelBurnPerSec: 0.35,
    repelsStag: true,
    blocksMovement: true,
    counterLabel: 'REPELS STAG',
  },
  bastion_gate: {
    type: 'bastion_gate',
    name: 'Stone Bastion Gate',
    radius: 40,
    maxHp: 380,
    windShelterRadius: 195,
    wallSegment: true,
    blocksMovement: true,
    counterLabel: '380 HP GATE',
  },
  aurora_resonator: {
    type: 'aurora_resonator',
    name: 'Aurora Resonator',
    radius: 24,
    maxHp: 175,
    lightRadius: 295,
    resolveAura: 3.4,
    repelsStag: true,
    wardsStalker: true,
    wardsWraith: true,
    blocksMovement: true,
    counterLabel: 'SHATTERS APEX',
  },
  // Starter Camp Timber A-Frame Lodge & Field Snare Trap
  lean_to_shelter: {
    type: 'lean_to_shelter',
    name: 'Alpine A-Frame Lodge',
    radius: 36,
    maxHp: 250,
    heatRadius: 125,
    heatPower: 16,
    lightRadius: 145,
    resolveAura: 1.6,
    windShelterRadius: 200,
    blocksMovement: true,
    counterLabel: 'SHELTER -65%',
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
};

// Backwards-compatible aliases
STRUCTURE_SPECS.signal_brazier = STRUCTURE_SPECS.signal_cairn;
STRUCTURE_SPECS.watch_lantern = STRUCTURE_SPECS.lantern_post;
STRUCTURE_SPECS.ward_totem = STRUCTURE_SPECS.smoke_totem;
STRUCTURE_SPECS.jaw_trap = STRUCTURE_SPECS.pitfall_trap;
STRUCTURE_SPECS.storage_crate = STRUCTURE_SPECS.supply_cache;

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
    fuel: spec.maxFuel ? spec.maxFuel * 0.88 : 0,
    maxFuel: spec.maxFuel || 0,
    heatRadius: spec.heatRadius || 0,
    heatPower: spec.heatPower || 0,
    lightRadius: spec.lightRadius || 0,
    resolveAura: spec.resolveAura || 0,
    windShelterRadius: spec.windShelterRadius || 0,
    thornsDamage: spec.thornsDamage || 0,
    thornsRadius: spec.thornsRadius || 0,
    trapRadius: spec.trapRadius || 0,
    trapDamage: spec.trapDamage || 0,
    repelsStag: !!spec.repelsStag,
    wardsWraith: !!spec.wardsWraith,
    wardsBear: !!spec.wardsBear,
    wardsStalker: !!spec.wardsStalker,
    blocksOwl: !!spec.blocksOwl,
    wardRadius: spec.wardRadius || 0,
    fuelEfficiencyBonus: spec.fuelEfficiencyBonus || 0,
    coldResistBonus: spec.coldResistBonus || 0,
    speedAuraBonus: spec.speedAuraBonus || 0,
    staminaAuraBonus: spec.staminaAuraBonus || 0,
    wallSegment: !!spec.wallSegment,
    blocksMovement: !!spec.blocksMovement,
    hasLantern: spec.type === 'palisade_wall' || spec.type === 'bastion_gate' || spec.type === 'lean_to_shelter',
    cureTimer: 0,
    readyItems: spec.type === 'drying_rack' ? 2 : spec.type === 'boiling_cauldron' ? 1 : 0,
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
  if (distToPlayer > 255) return { valid: false, reason: 'Too far from survivor' };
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
  let bestDist = 135;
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
  let resolveBoost = 0;
  let coldResistBonus = 0;
  let speedBonus = 0;
  let staminaBonus = 0;
  let nearHearth = false;
  let stagRepelled = false;
  let wraithWarded = false;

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
    if (s.resolveAura > 0 && d < 280 && fuelFactor > 0.1) {
      resolveBoost += s.resolveAura * fuelFactor;
    }
    if (s.windShelterRadius > 0 && d < s.windShelterRadius) {
      windCut = Math.max(windCut, 0.65);
    }
    if (s.repelsStag && d < 340 && fuelFactor > 0.15) {
      stagRepelled = true;
    }
    if (s.wardsWraith && d < 320 && fuelFactor > 0.15) {
      wraithWarded = true;
    }
    if (s.coldResistBonus > 0 && d < 420) coldResistBonus = Math.max(coldResistBonus, s.coldResistBonus);
    if (s.speedAuraBonus > 0 && d < 460) speedBonus = Math.max(speedBonus, s.speedAuraBonus);
    if (s.staminaAuraBonus > 0 && d < 380) staminaBonus = Math.max(staminaBonus, s.staminaAuraBonus);
  }
  return {
    warmthBoost,
    windCut,
    lightBonus,
    resolveBoost,
    coldResistBonus,
    speedBonus,
    staminaBonus,
    nearHearth,
    stagRepelled,
    wraithWarded,
  };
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
    if ((s.type === 'drying_rack' || s.type === 'boiling_cauldron') && s.readyItems < 3) {
      s.cureTimer += dt;
      if (s.cureTimer >= 26) {
        s.cureTimer = 0;
        s.readyItems += 1;
      }
    }
  }
}
