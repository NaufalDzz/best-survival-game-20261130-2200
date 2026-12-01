// telemetryDebrief.js — Continuous 24-hour survival telemetry buffer (Health, Warmth, Hunger,
// Wall Integrity, Threat Peak), Night Survived debrief log, and Pick 1 of 3 Dawn Boons system.

import { getWallIntegrityPct } from './shelterBuilder.js';

export const DAWN_BOONS = [
  {
    id: 'reinforced_axe',
    icon: 'flint_axe',
    title: 'REINFORCED CEDAR AXE',
    badge: '+40% GATHER YIELD',
    accent: '#e8a848',
    detail: 'Harvest timber, flint & resin 40% faster with +1 bonus drop per felled node.',
    apply(player) {
      player.boons.gatherMult *= 1.4;
      player.boons.extraYield = true;
    },
  },
  {
    id: 'wolf_hide_lining',
    icon: 'wolf_cloak',
    title: 'WOLF-HIDE LINING',
    badge: '-35% BLIZZARD CHILL',
    accent: '#6cc8f5',
    detail: 'Double-stitched fur parka lining cuts freezing rate across night squalls.',
    apply(player) {
      player.boons.chillResist = Math.min(0.75, player.boons.chillResist + 0.35);
    },
  },
  {
    id: 'ember_tinderbox',
    icon: 'hearth',
    title: 'EMBER TINDERBOX',
    badge: '+50% FIRE & TORCH',
    accent: '#ff8a3d',
    detail: 'Hearth fuel burns 35% slower and Resin Torches burn 50% longer in blizzards.',
    apply(player) {
      player.boons.fuelMult *= 0.65;
    },
  },
  {
    id: 'flint_serrations',
    icon: 'flint_spear',
    title: 'FLINT SERRATIONS',
    badge: '+25% DMG + BLEED',
    accent: '#f06c6c',
    detail: 'Every melee strike deals +25% damage and inflicts bleeding on wolves & stags.',
    apply(player) {
      player.boons.damageMult *= 1.25;
      player.boons.bleedOnHit = true;
    },
  },
  {
    id: 'alpine_stride',
    icon: 'tonic_tea',
    title: 'ALPINE SNOWSHOES',
    badge: '+22% SPEED & STAMINA',
    accent: '#6be0b8',
    detail: 'Move swiftly across deep snowdrifts with faster stamina recovery.',
    apply(player) {
      player.boons.speedMult *= 1.22;
      player.boons.staminaRegenMult *= 1.3;
    },
  },
  {
    id: 'hearth_keeper',
    icon: 'signal_brazier',
    title: 'HEARTH KEEPER',
    badge: '+25 MAX HP & REGEN',
    accent: '#7ce08b',
    detail: 'Gain +25 maximum vitality and steady healing whenever sheltered near fire.',
    apply(player) {
      player.maxHp += 25;
      player.hp = Math.min(player.maxHp, player.hp + 25);
      player.boons.hearthHeal = true;
    },
  },
];

export function createTelemetryState() {
  return {
    samples: [], // { hourLabel, hour, hp, warmth, hunger, wall, threat }
    events: [], // { sampleIdx, series, label, color, dx, dy }
    boonChoices: [],
    selectedBoonIdx: -1,
    active: false,
    isGameOver: false,
    nightNumber: 1,
    nextForecast: 'NIGHT 4: BLIZZARD FRONT · -28°C',
  };
}

export function recordTelemetrySample(state) {
  const { player, creatures, clock, telemetry, structures } = state;
  const nearHostiles = creatures.filter((c) => c.hostile && Math.hypot(c.x - player.x, c.y - player.y) < 520);
  const hasStag = nearHostiles.some((c) => c.type === 'night_stag');
  const threat = Math.min(100, nearHostiles.length * 22 + (hasStag ? 34 : 0) + clock.squallIntensity * 26);

  const hourFloor = Math.floor(clock.hour);
  telemetry.samples.push({
    hour: clock.hour,
    hourLabel: `${String(hourFloor).padStart(2, '0')}:00`,
    hp: Math.round((player.hp / player.maxHp) * 100),
    warmth: Math.round(player.warmth),
    hunger: Math.round(player.hunger),
    wall: getWallIntegrityPct(structures),
    threat: Math.round(threat),
  });
  if (telemetry.samples.length > 25) {
    telemetry.samples.shift();
  }
}

export function openDawnDebrief(state, isGameOver = false) {
  const t = state.telemetry;
  t.active = true;
  t.isGameOver = isGameOver;
  t.nightNumber = Math.max(1, state.clock.day - (isGameOver ? 0 : 1));
  t.nextForecast = state.clock.dawnForecast || `NIGHT ${state.clock.day}: BLIZZARD FRONT · -28°C`;
  t.selectedBoonIdx = -1;

  // Deterministic 3 distinct Dawn Boon cards
  const start = ((state.clock.day - 1) * 2) % DAWN_BOONS.length;
  t.boonChoices = [
    DAWN_BOONS[start % DAWN_BOONS.length],
    DAWN_BOONS[(start + 1) % DAWN_BOONS.length],
    DAWN_BOONS[(start + 2) % DAWN_BOONS.length],
  ];
}

export function pickDawnBoon(state, index) {
  const boon = state.telemetry.boonChoices[index];
  if (!boon) return null;
  boon.apply(state.player);
  state.player.claimedBoons.push(boon.title);
  state.telemetry.selectedBoonIdx = index;
  state.telemetry.active = false;
  state.clock.nightSurvivedPending = false;
  return boon;
}

export function buildSampleNightTelemetry() {
  // Authentic 24-hour alpine curve from 06:00 Dawn -> 19:00 Dusk Raid -> 01:00 Stag Peak -> 06:00 Dawn
  const hours = [6, 8, 10, 12, 14, 16, 18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6];
  const hp    = [96, 98, 98, 95, 92, 94, 91, 86, 82, 76, 72, 68, 64, 58, 63, 70, 76, 82, 86];
  const warm  = [76, 84, 90, 92, 86, 80, 74, 68, 62, 54, 46, 38, 32, 68, 74, 72, 70, 74, 82];
  const hung  = [88, 82, 76, 70, 86, 80, 74, 70, 66, 62, 58, 54, 50, 48, 76, 72, 68, 64, 62];
  const wall  = [100, 100, 100, 100, 100, 100, 96, 84, 76, 70, 66, 62, 62, 62, 62, 62, 62, 62, 62];
  const thrt  = [12, 10, 14, 18, 22, 26, 44, 66, 74, 80, 86, 90, 94, 96, 70, 52, 38, 22, 14];

  const samples = hours.map((h, i) => ({
    hour: h,
    hourLabel: `${String(h).padStart(2, '0')}:00`,
    hp: hp[i],
    warmth: warm[i],
    hunger: hung[i],
    wall: wall[i],
    threat: thrt[i],
  }));

  const events = [
    { sampleIdx: 7, series: 'threat', label: 'WOLF RAID REPELLED', color: '#f5b34c', dx: -44, dy: -28 },
    { sampleIdx: 11, series: 'wall', label: 'NORTH WALL 62%', color: '#6be8a8', dx: -40, dy: 24 },
    { sampleIdx: 12, series: 'warmth', label: 'SQUALL SURVIVED', color: '#ff8a3d', dx: 54, dy: 20 },
    { sampleIdx: 13, series: 'threat', label: 'STAG REPELLED 01:00', color: '#6ee4ff', dx: 64, dy: -20 },
  ];
  return { samples, events };
}
