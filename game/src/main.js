// main.js — FROSTCAIRN: LONG NIGHT v3 entry point, fixed-step 5-vital survival loop,
// 36-recipe / 18-structure crafting & placement, 12-fauna AI, 5-biome exploration, and 4 shot presets.

import { createRng, generateAlpineWorld, createResourceNode, getBiomeAt, addFootprint, updateWorldResources } from './worldGen.js';
import { createDayNightState, updateDayNightWeather, getAmbientTemperature, getDayPhase } from './dayNightWeather.js';
import {
  ITEMS,
  CRAFTING_RECIPES,
  createInitialInventory,
  addItemToInventory,
  consumeItems,
  canCraftRecipe,
  countItem,
} from './craftingRecipes.js';
import {
  STRUCTURE_SPECS,
  createStructure,
  validatePlacement,
  stokeNearestFire,
  repairNearestWall,
  getCampWarmthAndShelter,
  updateStructures,
} from './shelterBuilder.js';
import {
  createCreature,
  spawnInitialWildlife,
  maintainCreaturePopulation,
  updateCreatures,
} from './creatureAI.js';
import { triggerSurvivalDilemma, resolveSurvivalDilemma } from './survivalDecisions.js';
import {
  performSwingAction,
  performDodgeRoll,
  useInventorySlot,
  spawnFloatingText,
  spawnParticles,
  updateCombatEffects,
} from './combatGather.js';
import {
  createTelemetryState,
  recordTelemetrySample,
  openDawnDebrief,
  pickDawnBoon,
  buildSampleNightTelemetry,
} from './telemetryDebrief.js';
import { createWorldRenderer } from './rendererWorld.js';
import { renderHud } from './rendererHud.js';
import { createAudioSynth } from './audioSynth.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('sr-status');

const worldRenderer = createWorldRenderer();
const audio = createAudioSynth();

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed')) || 1;
const autostart = params.get('autostart') === '1' || shotParam !== null;

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let hitRegions = [];

const keys = new Set();
const pointer = { x: viewW * 0.5, y: viewH * 0.5, worldX: 0, worldY: 0, down: false };

function resizeCanvas() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function createGameState(seed = 1) {
  const rng = createRng(seed);
  const world = generateAlpineWorld(seed);
  const clock = createDayNightState(1, 8.5, 'CLEAR');
  const inventory = createInitialInventory();

  const structures = [
    createStructure('hearth', 35, -18, 0),
    createStructure('lean_to_shelter', -68, -74, 0),
    createStructure('palisade_wall', 58, -112, 0.16),
    createStructure('drying_rack', -82, 58, 0),
    createStructure('boiling_cauldron', 78, 12, 0),
  ];

  const creatures = spawnInitialWildlife(rng);
  const telemetry = createTelemetryState();

  return {
    seed,
    rng,
    time: 0,
    hitstop: 0,
    shake: 0,
    pausedForShot: false,
    titleOpen: !autostart,
    audioMuted: false,
    world,
    clock,
    inventory,
    structures,
    creatures,
    telemetry,
    activeDilemma: null,
    craftDrawerOpen: false,
    craftCategory: 'beacons',
    buildMode: {
      active: false,
      recipeId: null,
      structureType: null,
      label: '',
      previewBadge: '',
      angle: 0,
      worldX: 0,
      worldY: 0,
    },
    player: {
      x: -24,
      y: 12,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: 16,
      hp: 100,
      maxHp: 100,
      hunger: 92,
      warmth: 88,
      stamina: 100,
      resolve: 92,
      houndBond: true,
      torchArc: false,
      selectedSlot: 0,
      torchTimer: 0,
      swingCooldown: 0,
      swingAnim: 0,
      swingAngle: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      dodgeAngle: 0,
      invulnTimer: 0,
      hurtFlash: 0,
      walkCycle: 0,
      stepDist: 0,
      frostbite: false,
      shelterState: { warmthBoost: 24, windCut: 0, lightBonus: 140, resolveBoost: 2.2, nearHearth: true, stagRepelled: false },
      boons: {
        gatherMult: 1,
        extraYield: false,
        chillResist: 0,
        fuelMult: 1,
        damageMult: 1,
        bleedOnHit: false,
        speedMult: 1,
        staminaRegenMult: 1,
        resolveRegenMult: 1,
        hearthHeal: false,
      },
      claimedBoons: [],
    },
    camera: { x: 0, y: 0, zoom: 1.18 },
    particles: [],
    floatingTexts: [],
    worldBadges: [],
    impactFlashes: [],
    toast: null,
    spawnTimer: 10,
    dilemmaCooldown: 55,
    stats: {
      resourcesGathered: 0,
      wolvesWarded: 0,
      stagRepelled: 0,
      dilemmasResolved: 0,
      dilemmaOutcome: 'HEARTH STOKED',
      cairnsLit: 0,
    },
  };
}

let state = createGameState(seedParam);

function setToast(text) {
  state.toast = { text, timer: 2.6 };
  if (statusEl) statusEl.textContent = text;
}

function clearNodesNear(world, points, minDist = 66) {
  for (const node of world.nodes) {
    for (const pt of points) {
      if (Math.hypot(node.x - pt.x, node.y - pt.y) < minDist) {
        node.depleted = true;
      }
    }
  }
}

function addScenicForestRing(world, spots, rng) {
  let id = 900;
  for (const [type, x, y] of spots) {
    world.nodes.push(createResourceNode(id++, type, x, y, rng));
  }
}

function applyShotPreset(s, shot) {
  s.titleOpen = false;
  s.pausedForShot = true;

  if (shot === '1' || shot === 'cover') {
    // SHOT 01 (HERO 768x480 COVER): Golden-Hour-Meets-Aurora Alpine Fortress Dusk —
    // Rich framing pines on all edges, glowing A-frame cabin, hearth, simmering cauldron, basalt ember kiln,
    // Watchtower Brazier, curved fortified North Palisade Bastion (62% · REPAIR), Spike Palings,
    // dramatic raid moment (Timber Wolf + Alpha Direwolf lunging while survivor swings flaming torch arc
    // & Camp Hound intercepts), crisp 5-vital HUD, 24h weather strip, 5-biome minimap, 36-recipe hotbar!
    s.clock = createDayNightState(3, 19.65, 'SNOWFALL');
    s.clock.auroraPhase = 1.4;
    s.time = 14.4;
    s.player.x = 46;
    s.player.y = 32;
    s.player.angle = -0.04;
    s.player.hp = 86;
    s.player.hunger = 74;
    s.player.warmth = 78;
    s.player.stamina = 92;
    s.player.resolve = 84;
    s.player.houndBond = true;
    s.player.torchTimer = 64;
    s.player.torchArc = true;
    s.player.selectedSlot = 6;
    s.player.shelterState = { warmthBoost: 36, windCut: 0.65, lightBonus: 215, resolveBoost: 3.4, nearHearth: true, stagRepelled: false };
    s.camera.x = 22;
    s.camera.y = -2;
    s.camera.zoom = 1.18;
    s.stats.cairnsLit = 1;

    const nwWall = createStructure('palisade_wall', -12, -134, -0.18);
    nwWall.hp = nwWall.maxHp;
    nwWall.hasLantern = false;

    const northWall = createStructure('palisade_wall', 102, -124, 0.22);
    northWall.hp = Math.round(northWall.maxHp * 0.62); // PALISADE 62% · REPAIR
    northWall.hasLantern = true;

    const tower = createStructure('watchtower_brazier', -182, -64, 0);
    tower.fuel = 112;

    const kiln = createStructure('stone_kiln', -154, 18, 0);
    const cauldron = createStructure('boiling_cauldron', -86, 44, 0);
    const lantern = createStructure('lantern_post', -12, 148, 0);

    s.structures = [
      createStructure('hearth', -26, 40, 0),
      createStructure('lean_to_shelter', -52, -70, 0),
      nwWall,
      northWall,
      tower,
      kiln,
      cauldron,
      createStructure('drying_rack', -116, 152, 0),
      lantern,
      createStructure('spike_palings', 162, -14, 0.32),
      createStructure('spike_palings', 158, 114, -0.32),
      createStructure('snare_trap', -236, 146, 0),
    ];
    s.structures[0].fuel = 88;

    s.quietCallouts = true;
    s.world.stumps = [{ x: -234, y: 54 }];
    s.world.droppedLoot = [
      { item: 'timber', x: -194, y: 66 },
      { item: 'berries', x: -214, y: 108 },
    ];
    // Clean 4-callout budget: PALISADE 62% · REPAIR, PALINGS -22, HEARTH +14°C, WOLF PACK · 53m!
    s.floatingTexts = [
      { x: 162, y: -68, vy: 0, text: 'PALINGS -22', color: '#ff8a78', scale: 1.0, life: 1.35, maxLife: 1.55 },
    ];
    s.worldBadges = [
      { x: -26, y: -14, text: 'HEARTH +14°C', bg: '#b85a1c', fontSize: 12.5 },
      { x: 108, y: -176, text: 'PALISADE 62% · REPAIR', bg: '#bd2626', fontSize: 13 },
    ];
    s.impactFlashes = [
      { x: 184, y: -20, radius: 22, color: '#ffe97d' },
    ];

    s.world.footprints = [
      { x: -194, y: 48, angle: 0.05, isBeast: false, life: 14, maxLife: 16 },
      { x: -156, y: 46, angle: 0.05, isBeast: false, life: 14, maxLife: 16 },
      { x: -116, y: 44, angle: 0.05, isBeast: false, life: 15, maxLife: 16 },
      { x: -24, y: 36, angle: -0.1, isBeast: false, life: 14, maxLife: 16 },
      { x: 96, y: 4, angle: -0.35, isBeast: false, life: 13, maxLife: 16 },
      { x: 312, y: -42, angle: 3.0, isBeast: true, life: 15, maxLife: 16 },
      { x: 278, y: -36, angle: 3.0, isBeast: true, life: 15, maxLife: 16 },
    ];

    // Camp Hound intercepting incoming Timber Wolf & Alpha Direwolf!
    const hound = createCreature('camp_hound', 74, 92, -0.05);
    hound.barkAlert = true;
    hound.intercepting = true;

    const w1 = createCreature('timber_wolf', 262, -34, Math.PI - 0.12);
    w1.state = 'telegraph';
    w1.telegraphProgress = 0.74;
    w1.lungeAngle = Math.PI - 0.12;
    w1.hp = 40;

    const alpha = createCreature('alpha_direwolf', 268, 126, Math.PI + 0.22);
    alpha.state = 'telegraph';
    alpha.telegraphProgress = 0.62;
    alpha.lungeAngle = Math.PI + 0.22;

    const w2 = createCreature('timber_wolf', 386, 44, Math.PI);
    w2.state = 'stalk';

    const offWolf = createCreature('timber_wolf', 660, -56, Math.PI);
    offWolf.state = 'stalk';

    s.creatures = [hound, w1, alpha, w2, offWolf];
    clearNodesNear(s.world, [
      ...s.structures,
      ...s.creatures,
      ...s.world.droppedLoot,
      ...s.world.stumps,
      s.player,
      { x: -222, y: 8 },
      { x: 108, y: -176 },
      { x: 180, y: -68 },
      { x: 74, y: 120 },
    ], 86);

    // Rich lush alpine evergreens framing all outer edges (pine-needle beds underneath!)
    addScenicForestRing(s.world, [
      ['cedar', -404, 18],
      ['resin_pine', -340, 122],
      ['cedar', -424, 196],
      ['flint_vein', -362, 232],
      ['cedar', -278, 240],
      ['flint_vein', -454, 62],
      ['cedar', -252, -138],
      ['resin_pine', 260, -146],
      ['cedar', 368, -138],
      ['cedar', 432, -96],
      ['cedar', 444, 188],
      ['berry_briar', -54, 214],
      ['herb_tuft', 88, 212],
      ['cedar', -26, 256],
    ], s.rng);

    spawnParticles(s, -220, 44, 16, '#f0be74', 65, 4.4);
    spawnParticles(s, 170, -24, 22, '#ff8e3b', 95, 4.2);
    spawnParticles(s, 108, -110, 16, '#ffbe58', 75, 3.6);
    spawnParticles(s, 14, 18, 22, '#ffd05c', 56, 4.0);
  } else if (shot === '2' || shot === 'night') {
    // SHOT 02: Intense Aurora Whiteout Siege — towering Frost Stag Boss charging with aurora shockwave +
    // Ice Wraith drifting in + Alpha Direwolf + glowing hearth/lodge/brazier + razor-sharp SURVIVAL DILEMMA card!
    s.clock = createDayNightState(3, 1.33, 'WHITEOUT_SQUALL');
    s.clock.auroraPhase = 1.9;
    s.time = 29.2;
    s.player.x = -260;
    s.player.y = 66;
    s.player.angle = -0.35;
    s.player.hp = 68;
    s.player.hunger = 58;
    s.player.warmth = 41;
    s.player.stamina = 76;
    s.player.resolve = 52;
    s.player.houndBond = true;
    s.player.torchTimer = 42;
    s.player.torchArc = false;
    s.player.shelterState = { warmthBoost: 28, windCut: 0.65, lightBonus: 215, resolveBoost: 2.8, nearHearth: true, stagRepelled: true };
    s.camera.x = -14;
    s.camera.y = 6;
    s.camera.zoom = 1.16;

    const pal = createStructure('palisade_wall', -154, -46, 0.34);
    pal.hp = Math.round(pal.maxHp * 0.62);

    s.structures = [
      createStructure('hearth', -196, 68, 0),
      createStructure('signal_cairn', -372, -18, 0),
      createStructure('lean_to_shelter', -354, 110, 0),
      pal,
      createStructure('spike_palings', -132, 34, 0.45),
    ];
    s.structures[0].fuel = 26;
    s.structures[1].fuel = 92;

    const hound = createCreature('camp_hound', -286, 152, -1.0);
    hound.barkAlert = true;

    const stag = createCreature('frost_stag', -254, -104, 1.55);
    stag.state = 'telegraph';
    stag.telegraphProgress = 0.68;
    stag.lungeAngle = 1.62;

    const wraith = createCreature('ice_wraith', -472, 106, 0.25);
    wraith.state = 'telegraph';
    wraith.telegraphProgress = 0.55;
    wraith.lungeAngle = 0.12;

    const w2 = createCreature('alpha_direwolf', -184, 198, -1.9);
    w2.state = 'telegraph';
    w2.telegraphProgress = 0.58;
    w2.lungeAngle = -1.9;

    s.creatures = [hound, stag, wraith, w2];
    s.worldBadges = [
      { x: -358, y: 16, text: 'SIGNAL CAIRN LIT', bg: '#b85c1b', fontSize: 12 },
    ];
    clearNodesNear(s.world, [
      ...s.structures,
      ...s.creatures,
      s.player,
      { x: -254, y: -104 },
      { x: -250, y: 10 },
    ], 115);
    addScenicForestRing(s.world, [
      ['cedar', -482, -78],
      ['cedar', -466, 158],
      ['resin_pine', -442, 238],
    ], s.rng);
    spawnParticles(s, -196, 32, 20, '#ffd468', 58, 3.8);
    spawnParticles(s, -372, -56, 18, '#ffab42', 64, 3.6);
    triggerSurvivalDilemma(s, 'whiteout_squall_fuel');
  } else if (shot === '3' || shot === 'craft') {
    // SHOT 03: Crisp Sunlit Alpine Morning Camp Expansion — Open 36-Recipe / 18-Structure Crafting Ledger
    // (6 tabs, TIER 3 · 27/36), live WATCHTOWER BRAZIER blueprint preview (+140m VISION · WARDS WRAITHS)
    // with radial light-zone ring, active Snare catch, simmering Boiling Cauldron, Ember Kiln & Bastion Gate!
    s.clock = createDayNightState(4, 9.58, 'CLEAR');
    s.time = 8.4;
    s.player.x = 132;
    s.player.y = 54;
    s.player.angle = 0.15;
    s.player.hp = 94;
    s.player.hunger = 84;
    s.player.warmth = 91;
    s.player.stamina = 98;
    s.player.resolve = 96;
    s.player.houndBond = true;
    s.player.torchTimer = 0;
    s.player.torchArc = false;
    s.player.shelterState = { warmthBoost: 24, windCut: 0.65, lightBonus: 120, resolveBoost: 3.0, nearHearth: true, stagRepelled: false };
    s.inventory = [
      { item: 'timber', count: 14 },
      { item: 'flint', count: 9 },
      { item: 'resin', count: 6 },
      { item: 'berries', count: 8 },
      { item: 'pelt', count: 5 },
      { item: 'smoked_venison', count: 4 },
      { item: 'herbs', count: 4 },
      { item: 'flint_spear', count: 1 },
    ];
    s.camera.x = -26;
    s.camera.y = 8;
    s.camera.zoom = 1.15;

    const pal = createStructure('bastion_gate', 252, -132, 0.1);
    pal.hp = pal.maxHp;

    s.structures = [
      createStructure('hearth', 148, -74, 0),
      createStructure('lean_to_shelter', 66, -108, 0),
      pal,
      createStructure('boiling_cauldron', 202, -52, 0),
      createStructure('stone_kiln', 88, 18, 0),
      createStructure('drying_rack', 194, 150, 0),
      createStructure('snare_trap', 368, 120, 0),
      createStructure('lantern_post', 366, -108, 0),
    ];

    const hound = createCreature('camp_hound', 84, 124, 0.25);
    hound.barkAlert = false;
    const hare = createCreature('snow_hare', 376, 114, 2.8);
    hare.state = 'trapped';
    const ptarmigan = createCreature('ptarmigan', 428, -32, 1.2);
    s.creatures = [hound, hare, ptarmigan];

    s.world.stumps = [{ x: 118, y: 108 }];
    s.world.droppedLoot = [
      { item: 'timber', x: 158, y: 102 },
      { item: 'flint', x: 198, y: 38 },
    ];
    s.worldBadges = [
      { x: 368, y: 78, text: 'SNARE CAUGHT HARE!', bg: '#1b6e47', fontSize: 14 },
    ];

    s.craftDrawerOpen = true;
    s.craftCategory = 'beacons';
    s.buildMode = {
      active: true,
      recipeId: 'build_watchtower_brazier',
      structureType: 'watchtower_brazier',
      label: 'Watchtower Brazier',
      previewBadge: 'WATCHTOWER · +140m VISION',
      angle: 0,
      worldX: 342,
      worldY: 56,
    };
    clearNodesNear(s.world, [
      ...s.structures,
      s.player,
      { x: 338, y: 56 },
      { x: 368, y: 120 },
      { x: 420, y: -140 },
    ], 94);
    addScenicForestRing(s.world, [
      ['cedar', 168, -206],
      ['berry_briar', 138, 214],
      ['flint_vein', 44, -204],
      ['cedar', -22, -162],
    ], s.rng);
  } else if (shot === '4' || shot === 'debrief') {
    // SHOT 04: Dawn Debrief & Career Chronicle — 5-curve 24h telemetry graph
    // (VITALITY, WARMTH, HUNGER, RESOLVE, THREAT), 4 night summary cards, Expedition Codex strip,
    // and PICK 1 OF 3 DAWN BOONS!
    s.clock = createDayNightState(4, 6.25, 'CLEAR');
    s.time = 41.0;
    s.camera.zoom = 1.18;
    s.player.hp = 88;
    s.player.hunger = 62;
    s.player.warmth = 84;
    s.player.stamina = 94;
    s.player.resolve = 92;
    const nw = createStructure('palisade_wall', 96, -110, 0.2);
    nw.hp = Math.round(nw.maxHp * 0.62);
    s.structures = [
      createStructure('hearth', 0, 0, 0),
      createStructure('lean_to_shelter', -90, -56, 0),
      nw,
      createStructure('spike_palings', 110, -20, 0.3),
      createStructure('drying_rack', -100, 90, 0),
      createStructure('snare_trap', 140, 110, 0),
      createStructure('signal_cairn', 20, -135, 0),
      createStructure('watchtower_brazier', -120, 10, 0),
    ];
    s.stats.wolvesWarded = 6;
    s.stats.cairnsLit = 2;
    s.stats.dilemmaOutcome = 'HEARTH STOKED';

    const sample = buildSampleNightTelemetry();
    s.telemetry.samples = sample.samples;
    s.telemetry.events = sample.events;
    openDawnDebrief(s, false);
    s.telemetry.nightNumber = 3;
    s.telemetry.nextForecast = 'NIGHT 4 FORECAST · BLIZZARD -28°C';
  }
}

if (shotParam) {
  applyShotPreset(state, shotParam);
}

// =========================================================================
// INPUT & INTERACTION HANDLERS
// =========================================================================

function updatePointerWorld() {
  const zoom = state.camera.zoom || 1.18;
  pointer.worldX = (pointer.x - viewW * 0.5) / zoom + state.camera.x;
  pointer.worldY = (pointer.y - viewH * 0.5) / zoom + state.camera.y;
  if (state.buildMode.active) {
    state.buildMode.worldX = pointer.worldX;
    state.buildMode.worldY = pointer.worldY;
  }
}

function handleCraftRecipeClick(recipe) {
  if (!canCraftRecipe(state.inventory, recipe)) {
    setToast(`NEED MORE MATERIALS FOR ${recipe.name.toUpperCase()}`);
    return;
  }
  if (recipe.kind === 'structure') {
    state.buildMode = {
      active: true,
      recipeId: recipe.id,
      structureType: recipe.structureType,
      label: recipe.name,
      previewBadge: `${recipe.name.toUpperCase()} · ${recipe.counterBadge}`,
      angle: 0,
      worldX: state.player.x + 88,
      worldY: state.player.y,
    };
    state.craftDrawerOpen = false;
    setToast(`PLACING ${recipe.name.toUpperCase()} — CLICK SNOW TO BUILD`);
    return;
  }
  if (consumeItems(state.inventory, recipe.costs)) {
    addItemToInventory(state.inventory, recipe.outputItem, recipe.outputCount || 1);
    spawnFloatingText(state, state.player.x, state.player.y - 34, `CRAFTED ${recipe.name.toUpperCase()}`, '#8cf2b8', 1.15);
    audio.playBuild();
    setToast(`CRAFTED ${recipe.name.toUpperCase()} (${recipe.counterBadge})`);
  }
}

function tryPlaceBlueprint() {
  const bp = state.buildMode;
  if (!bp.active || !bp.structureType) return false;
  const recipe = CRAFTING_RECIPES.find((r) => r.id === bp.recipeId);
  if (!recipe || !canCraftRecipe(state.inventory, recipe)) {
    setToast('INSUFFICIENT MATERIALS');
    bp.active = false;
    return false;
  }
  const check = validatePlacement(bp.structureType, bp.worldX, bp.worldY, state.structures, state.world.nodes, state.player);
  if (!check.valid) {
    setToast(check.reason.toUpperCase());
    return false;
  }
  consumeItems(state.inventory, recipe.costs);
  const built = createStructure(bp.structureType, bp.worldX, bp.worldY, bp.angle);
  state.structures.push(built);
  if (bp.structureType === 'signal_cairn' || bp.structureType === 'watchtower_brazier') {
    state.stats.cairnsLit = Math.min(3, state.stats.cairnsLit + 1);
  }
  spawnParticles(state, built.x, built.y, 14, '#f0c574', 120, 4);
  spawnFloatingText(state, built.x, built.y - 28, `BUILT ${built.name.toUpperCase()}`, '#ffe68a', 1.2);
  audio.playBuild();
  setToast(`BUILT ${built.name.toUpperCase()} (${STRUCTURE_SPECS[bp.structureType].counterLabel})`);
  bp.active = false;
  return true;
}

function interactCamp() {
  for (const s of state.structures) {
    const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
    if (d > 105) continue;
    if (s.type === 'snare_trap' && s.snaredPrey) {
      s.snaredPrey = false;
      s.armed = true;
      addItemToInventory(state.inventory, 'raw_meat', 2);
      addItemToInventory(state.inventory, 'pelt', 1);
      const idx = state.creatures.findIndex((c) => c.state === 'trapped' && Math.hypot(c.x - s.x, c.y - s.y) < 30);
      if (idx >= 0) state.creatures.splice(idx, 1);
      spawnFloatingText(state, s.x, s.y - 24, '+2 RAW MEAT  +1 PELT', '#ffe285', 1.15);
      audio.playPickup();
      return;
    }
    if (s.type === 'drying_rack' && s.readyItems > 0) {
      const qty = s.readyItems;
      s.readyItems = 0;
      addItemToInventory(state.inventory, 'smoked_venison', qty);
      spawnFloatingText(state, s.x, s.y - 24, `+${qty} SMOKED VENISON`, '#ffbe70', 1.15);
      audio.playPickup();
      return;
    }
    if (s.type === 'boiling_cauldron' && s.readyItems > 0) {
      const qty = s.readyItems;
      s.readyItems = 0;
      addItemToInventory(state.inventory, 'spiced_stew', qty);
      spawnFloatingText(state, s.x, s.y - 24, `+${qty} PINE-SAGE BROTH`, '#7ef2a8', 1.15);
      audio.playPickup();
      return;
    }
  }

  if (countItem(state.inventory, 'timber') >= 1) {
    const repaired = repairNearestWall(state.structures, state.player, 60);
    if (repaired) {
      consumeItems(state.inventory, { timber: 1 });
      spawnParticles(state, repaired.x, repaired.y - 6, 12, '#e8be78', 110, 3.8);
      spawnFloatingText(state, repaired.x, repaired.y - 34, `PALISADE ${Math.round((repaired.hp / repaired.maxHp) * 100)}%`, '#78f0a8', 1.15);
      audio.playBuild();
      return;
    }
    const fire = stokeNearestFire(state.structures, state.player, 42);
    if (fire) {
      consumeItems(state.inventory, { timber: 1 });
      spawnParticles(state, fire.x, fire.y - 8, 12, '#ffae42', 110, 4);
      spawnFloatingText(state, fire.x, fire.y - 32, 'STOKED +42 FUEL', '#ffba52', 1.15);
      audio.playFireIgnite();
      return;
    }
  }
  setToast('MOVE NEAR HEARTH OR PALISADE WITH TIMBER [E]');
}

canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = e.clientX - rect.left;
  pointer.y = e.clientY - rect.top;
  updatePointerWorld();
});

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  const rect = canvas.getBoundingClientRect();
  pointer.x = e.clientX - rect.left;
  pointer.y = e.clientY - rect.top;
  updatePointerWorld();

  for (let i = hitRegions.length - 1; i >= 0; i--) {
    const r = hitRegions[i];
    if (pointer.x >= r.x && pointer.x <= r.x + r.w && pointer.y >= r.y && pointer.y <= r.y + r.h) {
      if (r.id === 'start_game') {
        state.titleOpen = false;
        audio.playFireIgnite();
        return;
      }
      if (r.id === 'toggle_craft') {
        state.craftDrawerOpen = !state.craftDrawerOpen;
        return;
      }
      if (r.id === 'close_craft') {
        state.craftDrawerOpen = false;
        return;
      }
      if (r.id === 'toggle_audio') {
        state.audioMuted = audio.toggleMute();
        return;
      }
      if (r.id === 'craft_tab') {
        state.craftCategory = r.category;
        return;
      }
      if (r.id === 'craft_recipe') {
        handleCraftRecipeClick(r.recipe);
        return;
      }
      if (r.id === 'inv_slot') {
        state.player.selectedSlot = r.index;
        useInventorySlot(state, r.index, audio);
        return;
      }
      if (r.id === 'dilemma_choice') {
        const res = resolveSurvivalDilemma(state, r.index);
        if (res) {
          setToast(res.message);
          if (res.ok) audio.playFireIgnite();
        }
        return;
      }
      if (r.id === 'pick_boon') {
        const boon = pickDawnBoon(state, r.index);
        if (boon) {
          setToast(`BOON CLAIMED: ${boon.title}`);
          audio.playDawnChord();
        }
        return;
      }
      if (r.id === 'restart_run') {
        state = createGameState(state.seed + 1);
        state.titleOpen = false;
        return;
      }
    }
  }

  if (state.titleOpen) {
    state.titleOpen = false;
    return;
  }
  if (state.activeDilemma || state.telemetry.active || state.craftDrawerOpen) return;

  if (state.buildMode.active) {
    tryPlaceBlueprint();
    return;
  }

  const aimAngle = Math.atan2(pointer.worldY - state.player.y, pointer.worldX - state.player.x);
  state.player.angle = aimAngle;
  performSwingAction(state, aimAngle, audio);
});

window.addEventListener('keydown', (e) => {
  audio.unlock();
  const code = e.code;
  keys.add(code);

  if (state.titleOpen && (code === 'Enter' || code === 'Space')) {
    state.titleOpen = false;
    return;
  }

  if (state.activeDilemma) {
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      const idx = Number(code.slice(5)) - 1;
      const res = resolveSurvivalDilemma(state, idx);
      if (res) setToast(res.message);
    }
    return;
  }

  if (state.telemetry.active) {
    if (!state.telemetry.isGameOver && (code === 'Digit1' || code === 'Digit2' || code === 'Digit3')) {
      const idx = Number(code.slice(5)) - 1;
      const boon = pickDawnBoon(state, idx);
      if (boon) {
        setToast(`BOON CLAIMED: ${boon.title}`);
        audio.playDawnChord();
      }
    } else if (state.telemetry.isGameOver && code === 'Enter') {
      state = createGameState(state.seed + 1);
      state.titleOpen = false;
    }
    return;
  }

  if (code === 'KeyC') {
    state.craftDrawerOpen = !state.craftDrawerOpen;
    state.buildMode.active = false;
  } else if (code === 'KeyB') {
    state.craftDrawerOpen = true;
    state.craftCategory = 'shelter';
  } else if (code === 'KeyE') {
    interactCamp();
  } else if (code === 'KeyM') {
    state.audioMuted = audio.toggleMute();
  } else if (code === 'KeyR' && state.buildMode.active) {
    state.buildMode.angle += Math.PI * 0.25;
  } else if (code === 'Escape') {
    state.craftDrawerOpen = false;
    state.buildMode.active = false;
  } else if (code === 'Space') {
    e.preventDefault();
    const mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const my = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    performDodgeRoll(state, mx, my, audio);
  } else if (code.startsWith('Digit')) {
    const idx = Number(code.slice(5)) - 1;
    if (idx >= 0 && idx < 8) {
      state.player.selectedSlot = idx;
      useInventorySlot(state, idx, audio);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

// =========================================================================
// MAIN SIMULATION STEP (5 INTERLOCKING VITALS)
// =========================================================================

function stepSimulation(dt) {
  state.time += dt;
  if (state.toast) {
    state.toast.timer -= dt;
    if (state.toast.timer <= 0) state.toast = null;
  }

  if (state.pausedForShot || state.titleOpen || state.telemetry.active) return;

  if (state.activeDilemma) {
    state.activeDilemma.timer -= dt;
    if (state.activeDilemma.timer <= 0) {
      const res = resolveSurvivalDilemma(state, 1);
      if (res) setToast(res.message);
    }
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    return;
  }

  const p = state.player;
  updateDayNightWeather(state.clock, dt, state.rng);
  updateWorldResources(state.world, dt);
  updateStructures(state.structures, dt, p.boons.fuelMult);
  updateCombatEffects(state, dt);
  audio.updateAmbience(state.clock.squallIntensity);

  const curHour = Math.floor(state.clock.hour);
  if (curHour !== state.clock.lastSampleHour) {
    state.clock.lastSampleHour = curHour;
    recordTelemetrySample(state);
  }

  if (state.clock.nightSurvivedPending) {
    openDawnDebrief(state, false);
    audio.playDawnChord();
    return;
  }

  const phase = getDayPhase(state.clock.hour);
  state.dilemmaCooldown -= dt;
  if ((phase.isNight || phase.id === 'DUSK') && state.dilemmaCooldown <= 0) {
    triggerSurvivalDilemma(state);
    state.dilemmaCooldown = 115;
    audio.playWolfHowl();
    return;
  }

  const mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const my = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  const mag = Math.hypot(mx, my);

  if (p.swingCooldown > 0) p.swingCooldown = Math.max(0, p.swingCooldown - dt);
  if (p.swingAnim > 0) p.swingAnim = Math.max(0, p.swingAnim - dt);
  if (p.dodgeCooldown > 0) p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  if (p.torchTimer > 0) p.torchTimer = Math.max(0, p.torchTimer - dt);

  if (p.dodgeTimer > 0) {
    p.dodgeTimer = Math.max(0, p.dodgeTimer - dt);
    p.vx = Math.cos(p.dodgeAngle) * 380;
    p.vy = Math.sin(p.dodgeAngle) * 380;
  } else if (mag > 0.01) {
    const rackBoost = 1 + (p.shelterState.speedBonus || 0);
    const baseSpeed = 186 * p.boons.speedMult * rackBoost * (1 - state.clock.squallIntensity * 0.14);
    p.vx = (mx / mag) * baseSpeed;
    p.vy = (my / mag) * baseSpeed;
    p.walkCycle += dt * 11;
    p.angle = Math.atan2(p.vy, p.vx);
  } else {
    p.vx *= 0.78;
    p.vy *= 0.78;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  const r = Math.hypot(p.x, p.y);
  if (r > state.world.radius - 60) {
    const scale = (state.world.radius - 60) / r;
    p.x *= scale;
    p.y *= scale;
  }

  p.stepDist += Math.hypot(p.vx * dt, p.vy * dt);
  if (p.stepDist > 28) {
    p.stepDist = 0;
    addFootprint(state.world, p.x, p.y + 8, p.angle, false);
  }

  maintainCreaturePopulation(state, dt, state.rng);
  const { stagAuraStrength, resolveThreatDrain, houndBondActive } = updateCreatures(state, dt, {
    onBleedTick(c, dmg) {
      spawnFloatingText(state, c.x, c.y - 20, `-${dmg}`, '#f26666', 0.9);
    },
    onCreatureKilled(c) {
      for (const drop of c.drops) {
        addItemToInventory(state.inventory, drop.item, drop.count);
      }
      if (c.hostile) state.stats.wolvesWarded += 1;
      if (c.type === 'frost_stag') state.stats.stagRepelled += 1;
      const txt = c.drops.map((d) => `+${d.count} ${ITEMS[d.item].short}`).join(' ');
      spawnFloatingText(state, c.x, c.y - 26, txt, '#ffe68c', 1.15);
      spawnParticles(state, c.x, c.y, 14, '#e6eef5', 140, 4.2);
      audio.playPickup();
    },
    onSnareCaught(s) {
      spawnFloatingText(state, s.x, s.y - 24, 'SNARE CAUGHT HARE!', '#72f0a8', 1.1);
      audio.playPickup();
    },
    onTrapSnap(s, c, dmg) {
      spawnFloatingText(state, c.x, c.y - 26, `PITFALL -${dmg}!`, '#ff8066', 1.2);
      audio.playHit();
    },
    onPredatorLunge() {
      audio.playWolfHowl();
    },
    onPalingThorns(s, c, dmg) {
      spawnFloatingText(state, c.x, c.y - 24, `PALINGS -${dmg}`, '#ff7866', 1.15);
      spawnParticles(state, s.x, s.y, 10, '#e85a5a', 130, 3.8);
      audio.playHit();
    },
    onWallHit(s, c, dmg) {
      const pct = Math.round((s.hp / s.maxHp) * 100);
      state.shake = Math.max(state.shake, 7);
      spawnFloatingText(state, s.x, s.y - 34, `PALISADE ${pct}% (-${dmg})`, '#ff8668', 1.15);
      spawnParticles(state, s.x, s.y, 12, '#d89452', 135, 3.8);
      audio.playHit();
    },
    onPlayerHit(c, dmg) {
      if (p.invulnTimer > 0) return;
      p.hp = Math.max(0, p.hp - dmg);
      p.resolve = Math.max(0, p.resolve - 6);
      p.hurtFlash = 1.0;
      p.invulnTimer = 0.65;
      state.shake = Math.max(state.shake, 11);
      spawnFloatingText(state, p.x, p.y - 30, `-${dmg} HP`, '#ff5858', 1.25);
      spawnParticles(state, p.x, p.y, 12, '#ff4d4d', 150, 4.2);
      audio.playHurt();
    },
    onBeastStep(c) {
      addFootprint(state.world, c.x, c.y + 6, c.angle, true);
    },
  });

  // 5-Vital Interlocking Survival Model: HEALTH, HUNGER, WARMTH, STAMINA, RESOLVE
  const biome = getBiomeAt(p.x, p.y);
  const ambientTemp = getAmbientTemperature(state.clock, biome);
  p.shelterState = getCampWarmthAndShelter(state.structures, p.x, p.y);
  p.houndBond = houndBondActive;

  const cloakResist = countItem(state.inventory, 'wolf_cloak') > 0 ? 0.42 : 0;
  const totalChillResist = Math.min(0.84, p.boons.chillResist + cloakResist + (p.shelterState.coldResistBonus || 0) + p.shelterState.windCut * 0.45);
  const dreadPenalty = p.resolve < 25 ? 1.25 : 1.0;
  const coldPressure = Math.max(0, (-ambientTemp - 2) * 0.085) * state.clock.weather.chillMult * (1 - totalChillResist) * dreadPenalty;
  const torchWarmth = p.torchTimer > 0 ? 1.8 : 0;
  const campWarmth = p.shelterState.warmthBoost * 0.16;
  const stagDrain = stagAuraStrength * 3.8;

  p.warmth = Math.max(0, Math.min(100, p.warmth + (campWarmth + torchWarmth - coldPressure - stagDrain) * dt));
  p.hunger = Math.max(0, p.hunger - 0.38 * dt);

  const staminaBonus = 1 + (p.shelterState.staminaBonus || 0) + (p.resolve > 70 ? 0.15 : 0);
  p.stamina = Math.min(100, p.stamina + 18 * p.boons.staminaRegenMult * staminaBonus * dt);

  // RESOLVE vital: dark blizzards & night horrors drain Resolve; Hearth, Cairns, Lanterns & Hound restore it!
  const nightDarkDrain = phase.isNight ? (p.shelterState.nearHearth || p.torchTimer > 0 ? 0.15 : 1.15) : 0;
  const weatherResolveDrain = state.clock.weather.resolveDrain || 0;
  const whistleMult = countItem(state.inventory, 'hound_whistle') > 0 ? 1.5 : 1.0;
  const houndRestore = houndBondActive ? 1.6 * whistleMult : 0;
  const campResolveRestore = (p.shelterState.resolveBoost || 0) * (p.boons.resolveRegenMult || 1);
  p.resolve = Math.max(0, Math.min(100, p.resolve + (campResolveRestore + houndRestore - nightDarkDrain - weatherResolveDrain - resolveThreatDrain) * dt));

  if (p.warmth <= 1 || p.hunger <= 1) {
    p.hp = Math.max(0, p.hp - 2.4 * dt);
  } else if (p.shelterState.nearHearth && p.boons.hearthHeal && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 1.4 * dt);
  }

  if (p.hp <= 0) {
    recordTelemetrySample(state);
    openDawnDebrief(state, true);
    return;
  }

  let leadX = (pointer.x - viewW * 0.5) * 0.14;
  let leadY = (pointer.y - viewH * 0.5) * 0.14;
  for (const c of state.creatures) {
    if (c.hostile && (c.state === 'telegraph' || c.state === 'stalk')) {
      const dist = Math.hypot(c.x - p.x, c.y - p.y);
      if (dist < 380) {
        leadX += (c.x - p.x) * 0.16;
        leadY += (c.y - p.y) * 0.16;
        break;
      }
    }
  }
  const targetCamX = p.x + Math.max(-110, Math.min(110, leadX));
  const targetCamY = p.y + Math.max(-80, Math.min(80, leadY));
  state.camera.x += (targetCamX - state.camera.x) * Math.min(1, dt * 6.5);
  state.camera.y += (targetCamY - state.camera.y) * Math.min(1, dt * 6.5);
  updatePointerWorld();
}

let lastTs = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;

  stepSimulation(dt);
  worldRenderer.renderWorld(ctx, state, viewW, viewH);
  hitRegions = renderHud(ctx, state, viewW, viewH);

  requestAnimationFrame(frame);
}

window.__FROSTCAIRN__ = {
  getState: () => state,
  setShot: (id) => {
    state = createGameState(seedParam);
    applyShotPreset(state, String(id));
  },
};

requestAnimationFrame(frame);
