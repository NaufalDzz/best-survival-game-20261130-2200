// creatureAI.js — Five distinct alpine wildlife & predator species with state machines,
// readable lunge telegraph cones, fire/torch warding, trap interactions, and edge threat radar.

import { getDayPhase } from './dayNightWeather.js';

export const CREATURE_SPECS = {
  camp_hound: {
    type: 'camp_hound',
    name: 'Camp Hound',
    hostile: false,
    companion: true,
    radius: 15,
    maxHp: 140,
    speed: 148,
    damage: 0,
    drops: [],
    detectRange: 420,
    lungeRange: 0,
  },
  snow_hare: {
    type: 'snow_hare',
    name: 'Snow Hare',
    hostile: false,
    radius: 13,
    maxHp: 22,
    speed: 122,
    damage: 0,
    drops: [{ item: 'raw_meat', count: 1 }, { item: 'pelt', count: 1 }],
    detectRange: 175,
    lungeRange: 0,
  },
  ember_beetle: {
    type: 'ember_beetle',
    name: 'Ember-Beetle',
    hostile: false,
    radius: 12,
    maxHp: 28,
    speed: 68,
    damage: 0,
    drops: [{ item: 'glow_dust', count: 1 }, { item: 'resin', count: 1 }],
    detectRange: 120,
    lungeRange: 0,
  },
  frost_wolf: {
    type: 'frost_wolf',
    name: 'Frost-Wolf',
    hostile: true,
    radius: 18,
    maxHp: 62,
    speed: 138,
    damage: 16,
    drops: [{ item: 'pelt', count: 1 }, { item: 'raw_meat', count: 1 }],
    detectRange: 390,
    lungeRange: 118,
    telegraphTime: 0.72,
    lungeSpeed: 315,
    wardedByTorch: true,
  },
  alpha_stalker: {
    type: 'alpha_stalker',
    name: 'Alpha Stalker',
    hostile: true,
    radius: 23,
    maxHp: 115,
    speed: 152,
    damage: 24,
    drops: [{ item: 'pelt', count: 2 }, { item: 'raw_meat', count: 2 }],
    detectRange: 460,
    lungeRange: 135,
    telegraphTime: 0.66,
    lungeSpeed: 345,
    wardedByTorch: false,
  },
  night_stag: {
    type: 'night_stag',
    name: 'Hollow-Antler Night-Stag',
    hostile: true,
    radius: 31,
    maxHp: 240,
    speed: 112,
    damage: 30,
    chillAuraRadius: 210,
    drops: [{ item: 'glow_dust', count: 3 }, { item: 'pelt', count: 3 }, { item: 'raw_meat', count: 2 }],
    detectRange: 560,
    lungeRange: 165,
    telegraphTime: 0.92,
    lungeSpeed: 295,
    wardedByTorch: false,
    repelledByBrazier: true,
  },
};

let nextCreatureId = 1;

export function createCreature(type, x, y, angle = 0) {
  const spec = CREATURE_SPECS[type] || CREATURE_SPECS.frost_wolf;
  return {
    id: nextCreatureId++,
    type: spec.type,
    name: spec.name,
    hostile: spec.hostile,
    companion: !!spec.companion,
    barkAlert: false,
    barkTimer: 0,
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
  const beetleSpots = [[240, -255], [-210, -310], [480, -170], [-420, 220]];
  for (const [x, y] of beetleSpots) {
    creatures.push(createCreature('ember_beetle', x, y, rng() * Math.PI * 2));
  }
  const wolfSpots = [[440, -110], [-450, -90], [310, 380], [-340, 390]];
  for (const [x, y] of wolfSpots) {
    creatures.push(createCreature('frost_wolf', x, y, rng() * Math.PI * 2));
  }
  return creatures;
}

export function maintainCreaturePopulation(state, dt, rng) {
  state.spawnTimer = (state.spawnTimer || 8) - dt;
  if (state.spawnTimer > 0) return;

  const phase = getDayPhase(state.clock.hour);
  const hostiles = state.creatures.filter((c) => c.hostile).length;
  const prey = state.creatures.filter((c) => !c.hostile).length;

  const targetHostiles = phase.isNight
    ? Math.min(8, 4 + state.clock.day)
    : phase.id === 'DUSK'
      ? 5
      : 3;

  if (hostiles < targetHostiles) {
    const angle = rng() * Math.PI * 2;
    const dist = 420 + rng() * 260;
    const sx = state.player.x + Math.cos(angle) * dist;
    const sy = state.player.y + Math.sin(angle) * dist;
    let type = 'frost_wolf';
    if (phase.isNight && state.clock.day >= 2 && !state.creatures.some((c) => c.type === 'night_stag')) {
      type = 'night_stag';
    } else if ((phase.isNight || phase.id === 'DUSK') && rng() < 0.28) {
      type = 'alpha_stalker';
    }
    state.creatures.push(createCreature(type, sx, sy, angle + Math.PI));
  }

  if (prey < 7 && !phase.isNight) {
    const angle = rng() * Math.PI * 2;
    const dist = 320 + rng() * 280;
    const type = rng() < 0.7 ? 'snow_hare' : 'ember_beetle';
    state.creatures.push(createCreature(type, state.player.x + Math.cos(angle) * dist, state.player.y + Math.sin(angle) * dist, rng() * Math.PI * 2));
  }

  state.spawnTimer = phase.isNight ? 9.5 : 14.0;
}

export function updateCreatures(state, dt, callbacks) {
  const { player, structures, creatures, clock } = state;
  const phase = getDayPhase(clock.hour);
  const torchLit = player.torchTimer > 0;
  let stagAuraStrength = 0;

  for (let i = creatures.length - 1; i >= 0; i--) {
    const c = creatures[i];
    const spec = CREATURE_SPECS[c.type];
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

    // Night-Stag freezing aura
    if (c.type === 'night_stag' && dist < spec.chillAuraRadius) {
      stagAuraStrength = Math.max(stagAuraStrength, 1 - dist / spec.chillAuraRadius);
    }

    // Ward totem slow multiplier
    let wardSlow = 1.0;
    for (const s of structures) {
      if (s.wardRadius > 0 && Math.hypot(c.x - s.x, c.y - s.y) < s.wardRadius) {
        wardSlow = 0.65;
      }
    }

    // Check active camp traps (Snare catches hares, Jaw Trap stuns predators)
    for (const s of structures) {
      const sd = Math.hypot(c.x - s.x, c.y - s.y);
      if (s.type === 'snare_trap' && s.armed && c.type === 'snow_hare' && sd < s.trapRadius) {
        c.state = 'trapped';
        c.stunTimer = 999;
        c.x = s.x;
        c.y = s.y;
        s.snaredPrey = true;
        s.armed = false;
        callbacks.onSnareCaught(s, c);
        break;
      }
      if (s.type === 'jaw_trap' && s.armed && c.hostile && sd < s.trapRadius) {
        c.hp -= s.trapDamage;
        c.stunTimer = 3.5;
        c.bleedTimer = 4.5;
        c.hitFlash = 1.0;
        s.armed = false;
        callbacks.onTrapSnap(s, c, s.trapDamage);
        break;
      }
    }
    if (c.state === 'trapped') continue;

    // Loyal Camp Hound companion AI — guards hearth & barks toward incoming predators!
    if (c.companion) {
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
      const anchorX = (player.x * 0.55 + hearth.x * 0.45) + 12;
      const anchorY = (player.y * 0.55 + hearth.y * 0.45) + 36;
      const adx = anchorX - c.x;
      const ady = anchorY - c.y;
      const adist = Math.hypot(adx, ady);
      if (adist > 58) {
        const ang = Math.atan2(ady, adx);
        c.vx = Math.cos(ang) * c.speed * 0.85;
        c.vy = Math.sin(ang) * c.speed * 0.85;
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
          c.angle += (Math.sin(c.id * 7.1 + clock.totalHoursElapsed * 3) * 1.4);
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

    // Check firelight / Signal Brazier repelling
    let repelVecX = 0;
    let repelVecY = 0;
    let isRepelled = false;

    for (const s of structures) {
      if (s.maxFuel <= 0 || s.fuel <= 5) continue;
      const fx = c.x - s.x;
      const fy = c.y - s.y;
      const fd = Math.hypot(fx, fy) || 1;
      if (c.type === 'night_stag' && s.repelsStag && fd < 265) {
        repelVecX += fx / fd;
        repelVecY += fy / fd;
        isRepelled = true;
      } else if (c.type === 'frost_wolf' && s.lightRadius > 0 && fd < s.lightRadius * 0.52) {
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

      // Check lunge collision with Spike Palings or Timber Palisade Walls first!
      let hitPaling = false;
      for (const s of structures) {
        if (s.thornsDamage > 0 && Math.hypot(c.x - s.x, c.y - s.y) < s.thornsRadius) {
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
        if (s.wallSegment && s.hp > 0 && Math.hypot(c.x - s.x, c.y - s.y) < s.radius + c.radius + 8) {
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
        // Slight flanking offset so packs fan out cleanly around camp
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

    // Track snow pawprints
    c.stepDist += Math.hypot(c.vx * dt, c.vy * dt);
    if (c.stepDist > 34) {
      c.stepDist = 0;
      callbacks.onBeastStep(c);
    }
  }

  return { stagAuraStrength };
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
      warnings.push({
        id: c.id,
        name: c.type === 'night_stag' ? 'NIGHT-STAG' : c.type === 'alpha_stalker' ? 'ALPHA WOLF' : 'WOLF PACK',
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
