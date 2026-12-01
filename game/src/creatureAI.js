// creatureAI.js — 12 distinct alpine fauna & night horrors with modular state machines,
// explicit counter-tactic specs, readable lunge telegraph cones, Resolve dread auras,
// fire/brazier warding, trap interactions, Camp Hound intercept, and edge threat radar.

import { getDayPhase } from './dayNightWeather.js';

export const CREATURE_SPECS = {
  // 1. Companion
  camp_hound: {
    type: 'camp_hound',
    name: 'Camp Hound',
    threatClass: 'COMPANION',
    biomeHome: 'cedar_hollow',
    counterTactic: 'Boosts Resolve (+Hound Bond), warns of Snow Lynx & intercepts wolves',
    hostile: false,
    companion: true,
    radius: 15,
    maxHp: 160,
    speed: 156,
    damage: 14,
    drops: [],
    detectRange: 460,
    lungeRange: 0,
    resolveAura: 2.2,
  },
  // 2. Prey — Snow Hare
  snow_hare: {
    type: 'snow_hare',
    name: 'Snow Hare',
    threatClass: 'PREY',
    biomeHome: 'cedar_hollow',
    counterTactic: 'Capture automatically with Cedar Snare Trap for pelts & meat',
    hostile: false,
    radius: 13,
    maxHp: 22,
    speed: 124,
    damage: 0,
    drops: [{ item: 'raw_meat', count: 1 }, { item: 'pelt', count: 1 }],
    detectRange: 175,
    lungeRange: 0,
  },
  // 3. Prey — Caribou
  caribou: {
    type: 'caribou',
    name: 'Caribou',
    threatClass: 'HERD PREY',
    biomeHome: 'cracked_tarn',
    counterTactic: 'Ambush with Flint Hunting Spear for heavy venison & pelts',
    hostile: false,
    radius: 22,
    maxHp: 75,
    speed: 132,
    damage: 0,
    drops: [{ item: 'raw_meat', count: 3 }, { item: 'pelt', count: 2 }],
    detectRange: 210,
    lungeRange: 0,
  },
  // 4. Prey — Ptarmigan
  ptarmigan: {
    type: 'ptarmigan',
    name: 'Ptarmigan',
    threatClass: 'PREY',
    biomeHome: 'basalt_ridge',
    counterTactic: 'Catch in Cedar Snare Trap or rush before takeoff',
    hostile: false,
    radius: 11,
    maxHp: 16,
    speed: 144,
    damage: 0,
    drops: [{ item: 'raw_meat', count: 1 }, { item: 'herbs', count: 1 }],
    detectRange: 155,
    lungeRange: 0,
  },
  // 5. Predator — Timber Wolf
  timber_wolf: {
    type: 'timber_wolf',
    name: 'Timber Wolf',
    threatClass: 'PACK FLANKER',
    biomeHome: 'wolf_timberline',
    counterTactic: 'Repel with Resin Torch Ward & bleed on Spike Palings',
    hostile: true,
    radius: 18,
    maxHp: 62,
    speed: 140,
    damage: 16,
    drops: [{ item: 'pelt', count: 1 }, { item: 'raw_meat', count: 1 }],
    detectRange: 400,
    lungeRange: 120,
    telegraphTime: 0.72,
    lungeSpeed: 318,
    wardedByTorch: true,
  },
  // 6. Predator — Alpha Direwolf
  alpha_direwolf: {
    type: 'alpha_direwolf',
    name: 'Alpha Direwolf',
    threatClass: 'WALL BREAKER',
    biomeHome: 'wolf_timberline',
    counterTactic: 'Root with Wolf Pitfall Trap & pierce with Flint Spear',
    hostile: true,
    radius: 23,
    maxHp: 120,
    speed: 152,
    damage: 25,
    drops: [{ item: 'pelt', count: 2 }, { item: 'raw_meat', count: 2 }],
    detectRange: 470,
    lungeRange: 138,
    telegraphTime: 0.65,
    lungeSpeed: 348,
    wardedByTorch: false,
    resolveDrain: 0.55,
  },
  // 7. Predator — Cave Bear
  cave_bear: {
    type: 'cave_bear',
    name: 'Cave Bear',
    threatClass: 'HEAVY BRUISER',
    biomeHome: 'basalt_ridge',
    counterTactic: 'Deter with Smoke Ward Totem & strike with Cairn Silver Spear',
    hostile: true,
    radius: 27,
    maxHp: 185,
    speed: 118,
    damage: 32,
    drops: [{ item: 'pelt', count: 3 }, { item: 'raw_meat', count: 3 }],
    detectRange: 340,
    lungeRange: 128,
    telegraphTime: 0.85,
    lungeSpeed: 280,
    wardedBySmoke: true,
  },
  // 8. Predator — Snow Lynx
  snow_lynx: {
    type: 'snow_lynx',
    name: 'Snow Lynx',
    threatClass: 'SILENT STALKER',
    biomeHome: 'wolf_timberline',
    counterTactic: 'Expose early with Lantern Post & Camp Hound Alert',
    hostile: true,
    radius: 16,
    maxHp: 74,
    speed: 172,
    damage: 20,
    drops: [{ item: 'pelt', count: 2 }, { item: 'raw_meat', count: 1 }],
    detectRange: 420,
    lungeRange: 142,
    telegraphTime: 0.56,
    lungeSpeed: 375,
    wardedByTorch: true,
  },
  // 9. Night Horror — Ice Wraith
  ice_wraith: {
    type: 'ice_wraith',
    name: 'Ice Wraith',
    threatClass: 'RESOLVE HORROR',
    biomeHome: 'cracked_tarn',
    counterTactic: 'Banish with Watchtower Brazier & Smoke Ward Totem',
    hostile: true,
    ethereal: true,
    radius: 20,
    maxHp: 96,
    speed: 126,
    damage: 18,
    chillAuraRadius: 170,
    resolveDrain: 2.1,
    drops: [{ item: 'glow_dust', count: 2 }, { item: 'resin', count: 1 }],
    detectRange: 490,
    lungeRange: 130,
    telegraphTime: 0.78,
    lungeSpeed: 295,
    repelledByWatchtower: true,
  },
  // 10. Night Harrier — Ravener Owl
  ravener_owl: {
    type: 'ravener_owl',
    name: 'Ravener Owl',
    threatClass: 'RATION THIEF',
    biomeHome: 'cedar_hollow',
    counterTactic: 'Protect food in Supply Cache & swat with Torch swing',
    hostile: true,
    flying: true,
    radius: 15,
    maxHp: 48,
    speed: 178,
    damage: 12,
    drops: [{ item: 'raw_meat', count: 1 }, { item: 'herbs', count: 1 }],
    detectRange: 450,
    lungeRange: 150,
    telegraphTime: 0.62,
    lungeSpeed: 360,
    wardedByTorch: true,
  },
  // 11. Summit Horror — Glaciation Stalker
  glaciation_stalker: {
    type: 'glaciation_stalker',
    name: 'Glaciation Stalker',
    threatClass: 'SUMMIT HORROR',
    biomeHome: 'frostcairn_summit',
    counterTactic: 'Disrupt with Basalt Ember Kiln & Aurora Resonator',
    hostile: true,
    radius: 24,
    maxHp: 155,
    speed: 146,
    damage: 27,
    chillAuraRadius: 165,
    resolveDrain: 1.6,
    drops: [{ item: 'glow_dust', count: 2 }, { item: 'iron_ore', count: 2 }],
    detectRange: 510,
    lungeRange: 145,
    telegraphTime: 0.7,
    lungeSpeed: 335,
    repelledByKiln: true,
  },
  // 12. Apex Boss — Frost Stag Boss
  frost_stag: {
    type: 'frost_stag',
    name: 'Frost Stag Boss',
    threatClass: 'APEX AURORA BOSS',
    biomeHome: 'frostcairn_summit',
    counterTactic: 'Repel with Signal Cairn & shatter with Aurora Resonator',
    hostile: true,
    boss: true,
    radius: 32,
    maxHp: 260,
    speed: 114,
    damage: 32,
    chillAuraRadius: 220,
    resolveDrain: 2.6,
    drops: [{ item: 'glow_dust', count: 3 }, { item: 'pelt', count: 3 }, { item: 'raw_meat', count: 2 }],
    detectRange: 580,
    lungeRange: 170,
    telegraphTime: 0.9,
    lungeSpeed: 300,
    wardedByTorch: false,
    repelledByBrazier: true,
  },
};

export const FAUNA_CODEX_LIST = Object.values(CREATURE_SPECS);

// Compatibility aliases for any legacy lookup
const TYPE_ALIAS = {
  frost_wolf: 'timber_wolf',
  alpha_stalker: 'alpha_direwolf',
  night_stag: 'frost_stag',
  ember_beetle: 'ptarmigan',
};

let nextCreatureId = 1;

export function createCreature(rawType, x, y, angle = 0) {
  const type = TYPE_ALIAS[rawType] || rawType;
  const spec = CREATURE_SPECS[type] || CREATURE_SPECS.timber_wolf;
  return {
    id: nextCreatureId++,
    type: spec.type,
    name: spec.name,
    threatClass: spec.threatClass,
    hostile: spec.hostile,
    companion: !!spec.companion,
    boss: !!spec.boss,
    barkAlert: false,
    barkTimer: 0,
    intercepting: false,
    x,
    y,
    vx: 0,
    vy: 0,
    angle,
    radius: spec.radius,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    speed: spec.speed,
    damage: spec.damage,
    drops: spec.drops,
    state: 'patrol', // patrol | stalk | telegraph | lunge | recover | flee | trapped
    stateTimer: 0,
    telegraphDuration: spec.telegraphTime || 0.75,
    telegraphProgress: 0,
    lungeAngle: angle,
    hitFlash: 0,
    bleedTimer: 0,
    bleedTick: 0,
    stunTimer: 0,
    animPhase: (nextCreatureId * 1.13) % (Math.PI * 2),
    homeX: x,
    homeY: y,
    stepDist: 0,
    attackHitDone: false,
  };
}

export function spawnInitialWildlife(rng) {
  const creatures = [];
  creatures.push(createCreature('camp_hound', -12, 46, 0.2));
  const hareSpots = [
    [-280, 145], [295, 165], [160, -290], [-360, -180], [420, 60], [-140, 360],
  ];
  for (const [x, y] of hareSpots) {
    creatures.push(createCreature('snow_hare', x, y, rng() * Math.PI * 2));
  }
  const caribouSpots = [[490, 240], [-420, 310]];
  for (const [x, y] of caribouSpots) {
    creatures.push(createCreature('caribou', x, y, rng() * Math.PI * 2));
  }
  const ptarmiganSpots = [[240, -255], [-210, -310], [480, -170]];
  for (const [x, y] of ptarmiganSpots) {
    creatures.push(createCreature('ptarmigan', x, y, rng() * Math.PI * 2));
  }
  const wolfSpots = [[440, -110], [-450, -90], [310, 380], [-340, 390]];
  for (const [x, y] of wolfSpots) {
    creatures.push(createCreature('timber_wolf', x, y, rng() * Math.PI * 2));
  }
  creatures.push(createCreature('cave_bear', -220, -680, 1.1));
  creatures.push(createCreature('snow_lynx', -620, 90, 0.2));
  return creatures;
}

export function maintainCreaturePopulation(state, dt, rng) {
  state.spawnTimer = (state.spawnTimer || 8) - dt;
  if (state.spawnTimer > 0) return;

  const phase = getDayPhase(state.clock.hour);
  const hostiles = state.creatures.filter((c) => c.hostile).length;
  const prey = state.creatures.filter((c) => !c.hostile && !c.companion).length;

  const targetHostiles = phase.isNight
    ? Math.min(9, 4 + state.clock.day)
    : phase.id === 'DUSK'
      ? 5
      : 3;

  if (hostiles < targetHostiles) {
    const angle = rng() * Math.PI * 2;
    const dist = 420 + rng() * 260;
    const sx = state.player.x + Math.cos(angle) * dist;
    const sy = state.player.y + Math.sin(angle) * dist;
    let type = 'timber_wolf';
    const roll = rng();
    if (phase.isNight && state.clock.day >= 2 && !state.creatures.some((c) => c.type === 'frost_stag')) {
      type = 'frost_stag';
    } else if (phase.isNight && roll < 0.24) {
      type = 'ice_wraith';
    } else if (phase.isNight && roll < 0.38) {
      type = 'ravener_owl';
    } else if (phase.isNight && state.clock.day >= 3 && roll < 0.5) {
      type = 'glaciation_stalker';
    } else if ((phase.isNight || phase.id === 'DUSK') && roll < 0.72) {
      type = 'alpha_direwolf';
    } else if (roll < 0.85) {
      type = 'snow_lynx';
    }
    state.creatures.push(createCreature(type, sx, sy, angle + Math.PI));
  }

  if (prey < 8 && !phase.isNight) {
    const angle = rng() * Math.PI * 2;
    const dist = 320 + rng() * 280;
    const roll = rng();
    const type = roll < 0.5 ? 'snow_hare' : roll < 0.8 ? 'ptarmigan' : 'caribou';
    state.creatures.push(createCreature(type, state.player.x + Math.cos(angle) * dist, state.player.y + Math.sin(angle) * dist, rng() * Math.PI * 2));
  }

  state.spawnTimer = phase.isNight ? 9.0 : 13.5;
}

export function updateCreatures(state, dt, callbacks) {
  const { player, structures, creatures, clock } = state;
  const phase = getDayPhase(clock.hour);
  const torchLit = player.torchTimer > 0;
  let stagAuraStrength = 0;
  let resolveThreatDrain = 0;
  let houndBondActive = false;

  for (let i = creatures.length - 1; i >= 0; i--) {
    const c = creatures[i];
    const spec = CREATURE_SPECS[c.type] || CREATURE_SPECS.timber_wolf;
    c.animPhase += dt * (c.state === 'lunge' ? 14 : 6.5);
    if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt * 5);

    // Bleed DoT from Spike Palings or Flint Serrations
    if (c.bleedTimer > 0) {
      c.bleedTimer -= dt;
      c.bleedTick += dt;
      if (c.bleedTick >= 0.75) {
        c.bleedTick = 0;
        c.hp -= 5;
        c.hitFlash = 0.6;
        callbacks.onBleedTick(c, 5);
      }
    }

    if (c.hp <= 0) {
      callbacks.onCreatureKilled(c);
      creatures.splice(i, 1);
      continue;
    }

    if (c.stunTimer > 0) {
      c.stunTimer -= dt;
      c.vx *= 0.85;
      c.vy *= 0.85;
      continue;
    }

    const dx = player.x - c.x;
    const dy = player.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;

    // Apex Frost Stag / Ice Wraith / Glaciation Stalker freezing & Resolve dread aura
    if (spec.chillAuraRadius && dist < spec.chillAuraRadius) {
      const strength = 1 - dist / spec.chillAuraRadius;
      stagAuraStrength = Math.max(stagAuraStrength, strength);
    }
    if (spec.resolveDrain && dist < 310) {
      resolveThreatDrain += spec.resolveDrain * (1 - dist / 330);
    }

    // Smoke Ward Totem slow multiplier
    let wardSlow = 1.0;
    for (const s of structures) {
      if (s.wardRadius > 0 && Math.hypot(c.x - s.x, c.y - s.y) < s.wardRadius) {
        wardSlow = 0.62;
      }
    }

    // Active camp traps (Snare catches hares/ptarmigans, Wolf Pitfall Trap stuns predators)
    for (const s of structures) {
      const sd = Math.hypot(c.x - s.x, c.y - s.y);
      if (s.type === 'snare_trap' && s.armed && (c.type === 'snow_hare' || c.type === 'ptarmigan') && sd < s.trapRadius) {
        c.state = 'trapped';
        c.stunTimer = 999;
        c.x = s.x;
        c.y = s.y;
        s.snaredPrey = true;
        s.armed = false;
        callbacks.onSnareCaught(s, c);
        break;
      }
      if (s.type === 'pitfall_trap' && s.armed && c.hostile && !spec.flying && !spec.ethereal && sd < s.trapRadius) {
        c.hp -= s.trapDamage;
        c.stunTimer = 3.8;
        c.bleedTimer = 4.5;
        c.hitFlash = 1.0;
        s.armed = false;
        callbacks.onTrapSnap(s, c, s.trapDamage);
        break;
      }
    }
    if (c.state === 'trapped') continue;

    // Loyal Camp Hound companion AI — grants Hound Bond Resolve aura, warns & intercepts wolves!
    if (c.companion) {
      if (dist < 280) houndBondActive = true;
      let nearestThreat = null;
      let nearestThreatDist = spec.detectRange;
      for (const other of creatures) {
        if (!other.hostile) continue;
        const td = Math.hypot(other.x - c.x, other.y - c.y);
        if (td < nearestThreatDist) {
          nearestThreatDist = td;
          nearestThreat = other;
        }
      }
      const hearth = structures.find((s) => s.type === 'hearth') || player;
      let anchorX = (player.x * 0.55 + hearth.x * 0.45) + 18;
      let anchorY = (player.y * 0.55 + hearth.y * 0.45) + 34;
      c.intercepting = false;
      if (nearestThreat && nearestThreatDist < 220) {
        anchorX = player.x + (nearestThreat.x - player.x) * 0.48;
        anchorY = player.y + (nearestThreat.y - player.y) * 0.48;
        c.intercepting = true;
      }
      const adx = anchorX - c.x;
      const ady = anchorY - c.y;
      const adist = Math.hypot(adx, ady);
      if (adist > 36) {
        const ang = Math.atan2(ady, adx);
        c.vx = Math.cos(ang) * c.speed * (c.intercepting ? 1.05 : 0.85);
        c.vy = Math.sin(ang) * c.speed * (c.intercepting ? 1.05 : 0.85);
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.angle = ang;
      } else {
        c.vx *= 0.8;
        c.vy *= 0.8;
      }
      if (nearestThreat) {
        c.angle = Math.atan2(nearestThreat.y - c.y, nearestThreat.x - c.x);
        c.barkAlert = true;
        c.barkTimer += dt;
      } else {
        c.barkAlert = false;
        c.barkTimer = 0;
      }
      continue;
    }

    // Passive prey AI
    if (!c.hostile) {
      if (dist < spec.detectRange) {
        const awayAngle = Math.atan2(-dy, -dx);
        c.angle = awayAngle;
        c.vx = Math.cos(awayAngle) * c.speed;
        c.vy = Math.sin(awayAngle) * c.speed;
        c.state = 'flee';
      } else {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.angle += Math.sin(c.id * 7.1 + clock.totalHoursElapsed * 3) * 1.4;
          c.stateTimer = 1.6 + (c.id % 3) * 0.7;
        }
        c.vx = Math.cos(c.angle) * c.speed * 0.32;
        c.vy = Math.sin(c.angle) * c.speed * 0.32;
        c.state = 'patrol';
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      continue;
    }

    // Check structure counter-repulsion (Signal Cairn, Watchtower Brazier, Smoke Totem, Kiln, Supply Cache)
    let repelVecX = 0;
    let repelVecY = 0;
    let isRepelled = false;

    for (const s of structures) {
      const lit = s.maxFuel <= 0 || s.fuel > 5;
      if (!lit) continue;
      const fx = c.x - s.x;
      const fy = c.y - s.y;
      const fd = Math.hypot(fx, fy) || 1;
      if (spec.repelledByBrazier && s.repelsStag && fd < 270) {
        repelVecX += fx / fd;
        repelVecY += fy / fd;
        isRepelled = true;
      } else if (spec.repelledByWatchtower && s.wardsWraith && fd < 260) {
        repelVecX += fx / fd;
        repelVecY += fy / fd;
        isRepelled = true;
      } else if (spec.wardedBySmoke && s.wardsBear && fd < 240) {
        repelVecX += fx / fd;
        repelVecY += fy / fd;
        isRepelled = true;
      } else if (spec.repelledByKiln && s.wardsStalker && fd < 220) {
        repelVecX += fx / fd;
        repelVecY += fy / fd;
        isRepelled = true;
      } else if (c.type === 'ravener_owl' && s.blocksOwl && fd < 230) {
        repelVecX += fx / fd;
        repelVecY += fy / fd;
        isRepelled = true;
      } else if (c.type === 'timber_wolf' && s.lightRadius > 0 && fd < s.lightRadius * 0.48) {
        repelVecX += fx / fd;
        repelVecY += fy / fd;
        isRepelled = true;
      }
    }
    if (spec.wardedByTorch && torchLit && dist < 135 && c.state !== 'lunge') {
      repelVecX += -dx / dist;
      repelVecY += -dy / dist;
      isRepelled = true;
    }

    // Hostile state machine
    if (c.state === 'telegraph') {
      c.stateTimer += dt;
      c.telegraphProgress = Math.min(1, c.stateTimer / c.telegraphDuration);
      c.vx *= 0.75;
      c.vy *= 0.75;
      if (c.stateTimer >= c.telegraphDuration) {
        c.state = 'lunge';
        c.stateTimer = 0.34;
        c.attackHitDone = false;
        c.vx = Math.cos(c.lungeAngle) * spec.lungeSpeed * wardSlow;
        c.vy = Math.sin(c.lungeAngle) * spec.lungeSpeed * wardSlow;
        callbacks.onPredatorLunge(c);
      }
    } else if (c.state === 'lunge') {
      c.stateTimer -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      let hitPaling = false;
      for (const s of structures) {
        if (s.thornsDamage > 0 && !spec.flying && Math.hypot(c.x - s.x, c.y - s.y) < s.thornsRadius) {
          c.hp -= s.thornsDamage;
          c.bleedTimer = 4.2;
          c.hitFlash = 1.0;
          s.hp = Math.max(0, s.hp - 12);
          s.hitFlash = 0.8;
          c.state = 'recover';
          c.stateTimer = 0.9;
          callbacks.onPalingThorns(s, c, s.thornsDamage);
          hitPaling = true;
          break;
        }
        if (s.wallSegment && s.hp > 0 && !spec.flying && Math.hypot(c.x - s.x, c.y - s.y) < s.radius + c.radius + 8) {
          s.hp = Math.max(0, s.hp - Math.round(c.damage * 0.9));
          s.hitFlash = 1.0;
          c.state = 'recover';
          c.stateTimer = 0.95;
          if (callbacks.onWallHit) callbacks.onWallHit(s, c, Math.round(c.damage * 0.9));
          hitPaling = true;
          break;
        }
      }

      if (!hitPaling && !c.attackHitDone && Math.hypot(player.x - c.x, player.y - c.y) < player.radius + c.radius + 8) {
        c.attackHitDone = true;
        callbacks.onPlayerHit(c, c.damage);
      }

      if (c.stateTimer <= 0) {
        c.state = 'recover';
        c.stateTimer = 0.85;
      }
    } else if (c.state === 'recover') {
      c.stateTimer -= dt;
      c.vx *= 0.88;
      c.vy *= 0.88;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.stateTimer <= 0) {
        c.state = 'stalk';
      }
    } else if (isRepelled) {
      const ra = Math.atan2(repelVecY, repelVecX);
      c.angle = ra;
      c.state = 'flee';
      c.vx = Math.cos(ra) * c.speed * 0.92;
      c.vy = Math.sin(ra) * c.speed * 0.92;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
    } else if (dist < spec.detectRange * (phase.isNight ? 1.25 : 0.95)) {
      const toPlayer = Math.atan2(dy, dx);
      c.angle = toPlayer;
      if (dist <= spec.lungeRange) {
        c.state = 'telegraph';
        c.stateTimer = 0;
        c.telegraphProgress = 0;
        c.lungeAngle = toPlayer;
      } else {
        c.state = 'stalk';
        const flank = (c.id % 2 === 0 ? 0.24 : -0.24) * (dist > 180 ? 1 : 0.25);
        c.vx = Math.cos(toPlayer + flank) * c.speed * wardSlow;
        c.vy = Math.sin(toPlayer + flank) * c.speed * wardSlow;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      }
    } else {
      c.state = 'patrol';
      c.stateTimer -= dt;
      if (c.stateTimer <= 0) {
        c.angle += Math.sin(c.id * 3.7 + clock.totalHoursElapsed) * 1.1;
        c.stateTimer = 2.2;
      }
      c.vx = Math.cos(c.angle) * c.speed * 0.35;
      c.vy = Math.sin(c.angle) * c.speed * 0.35;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
    }

    // Track snow pawprints (non-flying / non-ethereal)
    if (!spec.flying && !spec.ethereal) {
      c.stepDist += Math.hypot(c.vx * dt, c.vy * dt);
      if (c.stepDist > 34) {
        c.stepDist = 0;
        callbacks.onBeastStep(c);
      }
    }
  }

  return { stagAuraStrength, resolveThreatDrain, houndBondActive };
}

export function getOffscreenThreatWarnings(creatures, camera, viewW, viewH) {
  const warnings = [];
  const zoom = camera.zoom || 1.18;
  const halfW = viewW * 0.5;
  const halfH = viewH * 0.5;

  for (const c of creatures) {
    if (!c.hostile) continue;
    const sx = (c.x - camera.x) * zoom + halfW;
    const sy = (c.y - camera.y) * zoom + halfH;
    const dist = Math.hypot(c.x - camera.x, c.y - camera.y);
    if (dist > 780) continue;

    const onScreen = sx >= 56 && sx <= viewW - 56 && sy >= 56 && sy <= viewH - 56;
    if (!onScreen || c.state === 'telegraph') {
      const angle = Math.atan2(c.y - camera.y, c.x - camera.x);
      let label = 'WOLF PACK';
      if (c.type === 'frost_stag') label = 'FROST STAG';
      else if (c.type === 'alpha_direwolf') label = 'DIREWOLF';
      else if (c.type === 'ice_wraith') label = 'ICE WRAITH';
      else if (c.type === 'cave_bear') label = 'CAVE BEAR';
      else if (c.type === 'glaciation_stalker') label = 'STALKER';
      warnings.push({
        id: c.id,
        name: label,
        type: c.type,
        angle,
        distanceMeters: Math.max(4, Math.round(dist / 12)),
        urgent: c.state === 'telegraph' || dist < 340,
        offScreen: !onScreen,
      });
    }
  }
  return warnings.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 4);
}
