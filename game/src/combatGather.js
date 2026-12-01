// combatGather.js — Responsive melee swings, torch arc sweeps, resource harvesting, hitstop,
// screen shake, floating pickup/damage callouts, particle bursts, dodge roll, and item consumption.

import { ITEMS, addItemToInventory, countItem } from './craftingRecipes.js';

export function spawnFloatingText(state, x, y, text, color = '#fff2d2', scale = 1.0) {
  state.floatingTexts.push({
    x,
    y,
    vy: -36,
    text,
    color,
    scale,
    life: 1.55,
    maxLife: 1.55,
  });
}

export function spawnParticles(state, x, y, count, color, speed = 110, size = 3.5, gravity = 0) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (state.rng() - 0.5) * 0.65;
    const spd = speed * (0.45 + state.rng() * 0.75);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: size * (0.65 + state.rng() * 0.7),
      color,
      life: 0.35 + state.rng() * 0.45,
      maxLife: 0.8,
      gravity,
    });
  }
}

export function getBestWeaponStats(player, inventory) {
  let damage = 18;
  let range = 74;
  let gatherMult = 1.0;
  let stagMult = 1.0;

  if (countItem(inventory, 'silver_spear') > 0) {
    damage = 46;
    range = 106;
    stagMult = 2.0;
  } else if (countItem(inventory, 'flint_spear') > 0) {
    damage = 32;
    range = 98;
  } else if (countItem(inventory, 'flint_axe') > 0) {
    damage = 22;
    range = 82;
  }

  if (countItem(inventory, 'flint_axe') > 0) gatherMult = Math.max(gatherMult, 1.55);
  if (countItem(inventory, 'iron_pick') > 0) gatherMult = Math.max(gatherMult, 1.85);

  damage = Math.round(damage * (player.boons.damageMult || 1));
  gatherMult *= player.boons.gatherMult || 1;
  return { damage, range, gatherMult, stagMult };
}

export function performSwingAction(state, aimAngle, audio) {
  const { player, creatures, world, inventory } = state;
  if (player.swingCooldown > 0 || player.stamina < 8) return false;

  const stats = getBestWeaponStats(player, inventory);
  player.swingCooldown = 0.34;
  player.swingAnim = 0.24;
  player.swingAngle = aimAngle;
  player.stamina = Math.max(0, player.stamina - 8);

  let hitSomething = false;

  // 1. Check hostile/prey creature hits inside forward arc (never hit Camp Hound!)
  for (const c of creatures) {
    if (c.companion) continue;
    const dx = c.x - player.x;
    const dy = c.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > stats.range + c.radius) continue;
    const angDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
    if (angDiff > 1.08) continue;

    const isApex = c.type === 'frost_stag' || c.type === 'glaciation_stalker';
    const dmg = Math.round(stats.damage * (isApex ? stats.stagMult : 1));
    c.hp -= dmg;
    c.hitFlash = 1.0;
    const push = 165;
    c.x += Math.cos(aimAngle) * push * 0.14;
    c.y += Math.sin(aimAngle) * push * 0.14;
    if (player.boons.bleedOnHit) c.bleedTimer = 3.5;

    state.hitstop = 0.045;
    state.shake = Math.max(state.shake, 7);
    spawnParticles(state, c.x, c.y, 10, player.torchTimer > 0 ? '#ff9d3b' : '#f25c5c', 150, 4);
    spawnFloatingText(state, c.x, c.y - 24, `-${dmg}`, '#ff7866', 1.15);
    audio.playHit();
    hitSomething = true;
  }

  // 2. Check resource node harvesting in forward arc
  if (!hitSomething) {
    for (const node of world.nodes) {
      if (node.depleted) continue;
      const dx = node.x - player.x;
      const dy = node.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > stats.range + node.radius + 8) continue;
      const angDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle)));
      if (angDiff > 1.15) continue;

      const harvestDmg = Math.round(18 * stats.gatherMult);
      node.hp -= harvestDmg;
      node.hitFlash = 1.0;
      node.shakeTimer = 1.0;
      state.hitstop = 0.032;
      state.shake = Math.max(state.shake, 4.5);

      const chipColor = node.type === 'flint_vein'
        ? '#b8d0e6'
        : node.type === 'berry_briar'
          ? '#eb5472'
          : node.type === 'herb_tuft'
            ? '#64d492'
            : '#c78348';
      spawnParticles(state, node.x, node.y, 9, chipColor, 130, 3.8);
      audio.playChop(node.type === 'flint_vein');

      if (node.hp <= 0) {
        node.depleted = true;
        node.respawnTimer = 85;
        const gainedParts = [];
        for (const yld of node.yields) {
          if (yld.chance !== undefined && state.rng() > yld.chance) continue;
          const bonus = player.boons.extraYield ? 1 : 0;
          const qty = yld.min + Math.floor(state.rng() * (yld.max - yld.min + 1)) + bonus;
          if (qty > 0) {
            addItemToInventory(inventory, yld.item, qty);
            gainedParts.push(`+${qty} ${ITEMS[yld.item].short}`);
            state.stats.resourcesGathered += qty;
          }
        }
        if (gainedParts.length > 0) {
          spawnFloatingText(state, node.x, node.y - 26, gainedParts.join('  '), '#ffe48f', 1.2);
          audio.playPickup();
        }
      } else {
        const firstYield = node.yields[0];
        if (firstYield && node.hp <= node.maxHp * 0.55 && node.hp + harvestDmg > node.maxHp * 0.55) {
          addItemToInventory(inventory, firstYield.item, 1);
          spawnFloatingText(state, node.x, node.y - 22, `+1 ${ITEMS[firstYield.item].short}`, '#ffe48f', 1.05);
          state.stats.resourcesGathered += 1;
        }
      }
      hitSomething = true;
      break;
    }
  }

  return hitSomething;
}

export function performDodgeRoll(state, moveX, moveY, audio) {
  const { player } = state;
  if (player.dodgeTimer > 0 || player.dodgeCooldown > 0 || player.stamina < 24) return false;
  const angle = Math.hypot(moveX, moveY) > 0.1 ? Math.atan2(moveY, moveX) : player.angle;
  player.dodgeTimer = 0.24;
  player.dodgeCooldown = 0.95;
  player.dodgeAngle = angle;
  player.invulnTimer = 0.3;
  player.stamina = Math.max(0, player.stamina - 24);
  spawnParticles(state, player.x, player.y, 8, '#dce9f5', 95, 4);
  audio.playStep();
  return true;
}

export function useInventorySlot(state, slotIdx, audio) {
  const slot = state.inventory[slotIdx];
  if (!slot || slot.count <= 0) return false;
  const def = ITEMS[slot.item];
  if (!def) return false;

  if (def.id === 'resin_torch') {
    slot.count -= 1;
    if (slot.count <= 0) state.inventory[slotIdx] = null;
    state.player.torchTimer = def.torchDuration * (state.player.boons.fuelMult ? 1.5 : 1.0);
    state.player.resolve = Math.min(100, (state.player.resolve || 80) + 12);
    spawnFloatingText(state, state.player.x, state.player.y - 32, 'RESIN TORCH LIT', '#ffae47', 1.15);
    audio.playFireIgnite();
    return true;
  }

  if (def.kind === 'food' || def.kind === 'med') {
    slot.count -= 1;
    if (slot.count <= 0) state.inventory[slotIdx] = null;
    if (def.hunger) state.player.hunger = Math.min(100, state.player.hunger + def.hunger);
    if (def.hp) state.player.hp = Math.max(1, Math.min(state.player.maxHp, state.player.hp + def.hp));
    if (def.warmth) state.player.warmth = Math.min(100, state.player.warmth + def.warmth);
    if (def.stamina) state.player.stamina = Math.min(100, state.player.stamina + def.stamina);
    if (def.resolve) state.player.resolve = Math.min(100, (state.player.resolve || 80) + def.resolve);
    if (def.curesFrost) state.player.frostbite = false;
    if (def.wardBurst) {
      for (const c of state.creatures) {
        if (c.hostile && Math.hypot(c.x - state.player.x, c.y - state.player.y) < 340) {
          c.state = 'flee';
        }
      }
      spawnParticles(state, state.player.x, state.player.y - 12, 24, '#ffae47', 190, 4.5);
    }

    const tags = [];
    if (def.hunger) tags.push(`+${def.hunger} HUNGER`);
    if (def.warmth) tags.push(`+${def.warmth} WARMTH`);
    if (def.resolve) tags.push(`+${def.resolve} RESOLVE`);
    if (def.hp && def.hp > 0) tags.push(`+${def.hp} HP`);
    spawnFloatingText(state, state.player.x, state.player.y - 34, tags.slice(0, 2).join(' '), '#79e8a8', 1.12);
    audio.playPickup();
    return true;
  }
  return false;
}

export function updateCombatEffects(state, dt) {
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const f = state.floatingTexts[i];
    f.life -= dt;
    f.y += f.vy * dt;
    f.vy *= 0.93;
    if (f.life <= 0) state.floatingTexts.splice(i, 1);
  }
}
