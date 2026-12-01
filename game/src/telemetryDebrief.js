// telemetryDebrief.js — Continuous 24-hour 5-curve survival telemetry buffer (Vitality, Warmth,
// Hunger, Resolve, Threat Peak), Night Survived debrief log, Expedition Codex progress, and 1-of-3 Dawn Boons.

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
    detail: 'Double-stitched fur parka lining cuts freezing & blizzard dread across night squalls.',
    apply(player) {
      player.boons.chillResist = Math.min(0.75, player.boons.chillResist + 0.35);
    },
  },
  {
    id: 'ember_tinderbox',
    icon: 'hearth',
    title: 'EMBER TINDERBOX',
    badge: '+50% FIRE & RESOLVE',
    accent: '#ff8a3d',
    detail: 'Hearth fuel burns 35% slower, Torches last 50% longer, and firelight doubles Resolve regen.',
    apply(player) {
      player.boons.fuelMult *= 0.65;
      player.boons.resolveRegenMult = (player.boons.resolveRegenMult || 1) * 1.5;
    },
  },
  {
    id: 'flint_serrations',
    icon: 'flint_spear',
    title: 'FLINT SERRATIONS',
    badge: '+25% DMG + BLEED',
    accent: '#f06c6c',
    detail: 'Every melee strike deals +25% damage and inflicts bleeding on wolves & Frost Stags.',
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
    icon: 'signal_cairn',
    title: 'IRON RESOLVE',
    badge: '+25 MAX HP & WARD',
    accent: '#a896ff',
    detail: 'Gain +25 maximum vitality, steady hearth healing, and +40% resistance to Wraith dread.',
    apply(player) {
      player.maxHp += 25;
      player.hp = Math.min(player.maxHp, player.hp + 25);
      player.boons.hearthHeal = true;
      player.boons.resolveRegenMult = (player.boons.resolveRegenMult || 1) * 1.4;
    },
  },
];

export function createTelemetryState() {
  return {
    samples: [], // { hourLabel, hour, hp, warmth, hunger, resolve, threat }
    events: [], // { sampleIdx, series, label, color, dx, dy }
    boonChoices: [],
    selectedBoonIdx: -1,
    active: false,
    isGameOver: false,
    nightNumber: 1,
    nextForecast: 'NIGHT 4 FORECAST · BLIZZARD -28°C',
  };
}

export function recordTelemetrySample(state) {
  const { player, creatures, clock, telemetry } = state;
  const nearHostiles = creatures.filter((c) => c.hostile && Math.hypot(c.x - player.x, c.y - player.y) < 540);
  const hasStag = nearHostiles.some((c) => c.type === 'frost_stag');
  const hasWraith = nearHostiles.some((c) => c.type === 'ice_wraith');
  const threat = Math.min(100, nearHostiles.length * 20 + (hasStag ? 34 : 0) + (hasWraith ? 18 : 0) + clock.squallIntensity * 24);

  const hourFloor = Math.floor(clock.hour);
  telemetry.samples.push({
    hour: clock.hour,
    hourLabel: `${String(hourFloor).padStart(2, '0')}:00`,
    hp: Math.round((player.hp / player.maxHp) * 100),
    warmth: Math.round(player.warmth),
    hunger: Math.round(player.hunger),
    resolve: Math.round(player.resolve ?? 84),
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
  // Authentic 24-hour 5-curve telemetry: 06:00 Dawn -> 19:00 Wolf Raid -> 00:00 Squall -> 01:00 Frost Stag -> 06:00 Dawn
  const hours   = [6, 8, 10, 12, 14, 16, 18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6];
  const hp      = [96, 98, 98, 95, 92, 94, 91, 86, 82, 78, 74, 70, 66, 62, 68, 74, 80, 84, 88];
  const warm    = [76, 84, 90, 92, 86, 80, 74, 68, 62, 54, 46, 38, 32, 68, 74, 72, 70, 76, 84];
  const hung    = [88, 82, 76, 70, 86, 80, 74, 70, 66, 62, 58, 54, 50, 48, 76, 72, 68, 64, 62];
  const resolve = [94, 96, 96, 95, 94, 92, 88, 82, 76, 68, 60, 52, 46, 56, 72, 78, 84, 88, 92];
  const thrt    = [12, 10, 14, 18, 22, 26, 44, 66, 74, 80, 86, 90, 94, 96, 68, 48, 34, 20, 12];

  const samples = hours.map((h, i) => ({
    hour: h,
    hourLabel: `${String(h).padStart(2, '0')}:00`,
    hp: hp[i],
    warmth: warm[i],
    hunger: hung[i],
    resolve: resolve[i],
    threat: thrt[i],
  }));

  // Clean zero-crossing event pins spaced across the 24h curve
  const events = [
    { sampleIdx: 7, series: 'threat', label: 'WOLF RAID REPELLED', color: '#f5b34c', dx: -48, dy: -28 },
    { sampleIdx: 9, series: 'resolve', label: 'WRAITH WARDED', color: '#a896ff', dx: -44, dy: 24 },
    { sampleIdx: 11, series: 'warmth', label: 'SQUALL SURVIVED', color: '#ff8a3d', dx: -32, dy: 26 },
    { sampleIdx: 13, series: 'threat', label: 'STAG REPELLED 01:00', color: '#6ee4ff', dx: 68, dy: -18 },
  ];
  return { samples, events };
}
