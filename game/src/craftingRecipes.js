// craftingRecipes.js — 36 combinatorial survival crafting & building recipes across 6 categories
// (TOOLS, SHELTER, DEFENSE, COOKING, MEDICINE, BEACONS) including 18 distinct buildable camp structures,
// where every single recipe explicitly counters a wilderness danger or vital drain.

export const ITEMS = {
  // Raw Alpine Materials
  timber: { id: 'timber', name: 'Cedar Timber', short: 'TIMBER', color: '#c4834b', stack: 30, kind: 'material' },
  flint: { id: 'flint', name: 'Basalt Flint', short: 'FLINT', color: '#8fa3b5', stack: 25, kind: 'material' },
  resin: { id: 'resin', name: 'Amber Resin', short: 'RESIN', color: '#f2a43b', stack: 20, kind: 'material' },
  berries: { id: 'berries', name: 'Frostberries', short: 'BERRIES', color: '#e04f6b', stack: 20, kind: 'food', hunger: 14, hp: 4, warmth: 2, resolve: 4 },
  herbs: { id: 'herbs', name: 'Glacier Sage', short: 'HERBS', color: '#61c98d', stack: 15, kind: 'material' },
  pelt: { id: 'pelt', name: 'Wolf Pelt', short: 'PELT', color: '#b8a99a', stack: 15, kind: 'material' },
  raw_meat: { id: 'raw_meat', name: 'Raw Venison', short: 'RAW MEAT', color: '#cc5252', stack: 12, kind: 'food', hunger: 16, hp: -4, warmth: 0 },
  iron_ore: { id: 'iron_ore', name: 'Cold Iron', short: 'IRON', color: '#9ab4cc', stack: 15, kind: 'material' },
  glow_dust: { id: 'glow_dust', name: 'Aurora Shard', short: 'SHARD', color: '#78f0ff', stack: 15, kind: 'material' },

  // Crafted Tools & Weapons (6)
  resin_torch: { id: 'resin_torch', name: 'Resin Torch', short: 'TORCH', color: '#ff9638', stack: 6, kind: 'tool', torchDuration: 85 },
  flint_axe: { id: 'flint_axe', name: 'Flint Cedar Axe', short: 'FLINT AXE', color: '#a8bac9', stack: 1, kind: 'weapon', damage: 22, gatherMult: 1.55 },
  flint_spear: { id: 'flint_spear', name: 'Flint Hunting Spear', short: 'SPEAR', color: '#c5d6e4', stack: 1, kind: 'weapon', damage: 32, rangeBonus: 26 },
  silver_spear: { id: 'silver_spear', name: 'Cairn Silver Spear', short: 'CAIRN SPEAR', color: '#78e0ff', stack: 1, kind: 'weapon', damage: 46, stagBonus: 2.0 },
  iron_pick: { id: 'iron_pick', name: 'Basalt Pickaxe', short: 'PICKAXE', color: '#9bb3c7', stack: 1, kind: 'tool', gatherMult: 1.85 },
  wolf_cloak: { id: 'wolf_cloak', name: 'Wolf-Hide Cloak', short: 'CLOAK', color: '#cbb9a6', stack: 1, kind: 'gear', coldResist: 0.42 },

  // Crafted Cooking Rations
  smoked_venison: { id: 'smoked_venison', name: 'Smoked Venison', short: 'VENISON', color: '#d96b38', stack: 10, kind: 'food', hunger: 44, hp: 16, warmth: 18, resolve: 10 },
  spiced_stew: { id: 'spiced_stew', name: 'Pine-Sage Broth', short: 'BROTH', color: '#e8a848', stack: 8, kind: 'food', hunger: 32, hp: 22, warmth: 36, resolve: 18 },
  berry_pemmican: { id: 'berry_pemmican', name: 'Alpine Pemmican', short: 'PEMMICAN', color: '#b84b68', stack: 10, kind: 'food', hunger: 54, hp: 12, warmth: 14, resolve: 10 },

  // Crafted Medicine & Resolve Remedies (6)
  frost_salve: { id: 'frost_salve', name: 'Frostbite Salve', short: 'SALVE', color: '#58d49c', stack: 8, kind: 'med', hp: 38, warmth: 24, curesFrost: true },
  ember_flask: { id: 'ember_flask', name: 'Ember-Resin Flask', short: 'FLASK', color: '#ff8a2b', stack: 6, kind: 'med', warmth: 55, stamina: 45 },
  tonic_tea: { id: 'tonic_tea', name: 'Glacier Tonic Tea', short: 'TONIC', color: '#6ee0c8', stack: 8, kind: 'med', hp: 26, stamina: 60, warmth: 22, resolve: 14 },
  resolve_draught: { id: 'resolve_draught', name: 'Hearthfire Draught', short: 'DRAUGHT', color: '#9b8aff', stack: 6, kind: 'med', resolve: 46, warmth: 18, stamina: 25 },
  cedar_poultice: { id: 'cedar_poultice', name: 'Cedar Poultice', short: 'POULTICE', color: '#58e096', stack: 8, kind: 'med', hp: 50, curesFrost: true },
  aurora_tincture: { id: 'aurora_tincture', name: 'Aurora Tincture', short: 'TINCTURE', color: '#78e8ff', stack: 6, kind: 'med', resolve: 38, warmth: 28, hp: 22 },

  // Expedition Beacon Gear
  flare_bolt: { id: 'flare_bolt', name: 'Resin Signal Flare', short: 'FLARE', color: '#ff9036', stack: 6, kind: 'med', resolve: 30, warmth: 20, wardBurst: true },
  hound_whistle: { id: 'hound_whistle', name: 'Bone Hound Whistle', short: 'WHISTLE', color: '#f2d085', stack: 2, kind: 'gear', houndBoost: true },
  snare_kit: { id: 'snare_kit', name: 'Cedar Snare Kit', short: 'SNARE', color: '#d4a86e', stack: 6, kind: 'tool' },
};

export const RECIPE_CATEGORIES = [
  { id: 'tools', label: 'TOOLS', count: 6, accent: '#e8a94c' },
  { id: 'shelter', label: 'SHELTER', count: 6, accent: '#6ec4e8' },
  { id: 'defense', label: 'DEFENSE', count: 6, accent: '#f26c6c' },
  { id: 'cooking', label: 'COOKING', count: 6, accent: '#f09d42' },
  { id: 'medicine', label: 'MEDICINE', count: 6, accent: '#62d191' },
  { id: 'beacons', label: 'BEACONS', count: 6, accent: '#a88bff' },
];

export const CRAFTING_RECIPES = [
  // =========================================================================
  // 1. TOOLS & WEAPONS (6)
  // =========================================================================
  {
    id: 'craft_resin_torch',
    category: 'tools',
    name: 'Resin Torch',
    kind: 'item',
    outputItem: 'resin_torch',
    outputCount: 1,
    costs: { timber: 2, resin: 1 },
    counterBadge: 'WARDS TIMBER WOLVES',
    counterTone: '#ff9b3d',
    detail: '85s portable firelight; keeps wolves from lunging & restores Resolve.',
  },
  {
    id: 'craft_flint_axe',
    category: 'tools',
    name: 'Flint Cedar Axe',
    kind: 'item',
    outputItem: 'flint_axe',
    outputCount: 1,
    costs: { timber: 3, flint: 2 },
    counterBadge: '+55% TIMBER HARVEST',
    counterTone: '#7cc6f0',
    detail: 'Fells alpine cedars fast before blizzard dusk.',
  },
  {
    id: 'craft_flint_spear',
    category: 'tools',
    name: 'Flint Hunting Spear',
    kind: 'item',
    outputItem: 'flint_spear',
    outputCount: 1,
    costs: { timber: 3, flint: 3, resin: 1 },
    counterBadge: 'PIERCES ALPHA DIREWOLF',
    counterTone: '#f06c6c',
    detail: 'Extended reach + 32 damage melee thrust vs armored predators.',
  },
  {
    id: 'craft_iron_pick',
    category: 'tools',
    name: 'Basalt Pickaxe',
    kind: 'item',
    outputItem: 'iron_pick',
    outputCount: 1,
    costs: { timber: 3, flint: 3, iron_ore: 1 },
    counterBadge: 'MINES COLD IRON',
    counterTone: '#9ab9d4',
    detail: 'Shatters basalt ledges for cold iron & double flint yield.',
  },
  {
    id: 'craft_wolf_cloak',
    category: 'tools',
    name: 'Wolf-Hide Cloak',
    kind: 'item',
    outputItem: 'wolf_cloak',
    outputCount: 1,
    costs: { pelt: 3, resin: 1, herbs: 1 },
    counterBadge: '-42% BLIZZARD CHILL',
    counterTone: '#6be0b8',
    detail: 'Passive insulated parka; sharply reduces cold drain.',
  },
  {
    id: 'craft_silver_spear',
    category: 'tools',
    name: 'Cairn Silver Spear',
    kind: 'item',
    outputItem: 'silver_spear',
    outputCount: 1,
    costs: { timber: 3, iron_ore: 2, glow_dust: 2 },
    counterBadge: '2X VS FROST STAG',
    counterTone: '#69e4ff',
    detail: 'Rune-etched pike shattering Frost Stag & Glaciation Stalker armor.',
  },

  // =========================================================================
  // 2. SHELTER (6 Buildable Camp Structures: #1–#6)
  // =========================================================================
  {
    id: 'build_hearth',
    category: 'shelter',
    name: 'Timber Hearth',
    kind: 'structure',
    structureType: 'hearth',
    costs: { timber: 4, flint: 3 },
    counterBadge: '+38°C WARMTH & RESOLVE',
    counterTone: '#ff9b3d',
    detail: 'Stone-ringed campfire; melts blizzard chill & steadies Resolve.',
  },
  {
    id: 'build_windbreak',
    category: 'shelter',
    name: 'Basalt Windbreak',
    kind: 'structure',
    structureType: 'windbreak',
    costs: { timber: 4, flint: 4 },
    counterBadge: 'CUTS BLIZZARD -60%',
    counterTone: '#6cc8f5',
    detail: 'Heavy stacked basalt shelter blocking gale chill & snowdrifts.',
  },
  {
    id: 'build_stone_kiln',
    category: 'shelter',
    name: 'Basalt Ember Kiln',
    kind: 'structure',
    structureType: 'stone_kiln',
    costs: { flint: 5, timber: 3, resin: 2 },
    counterBadge: '2X FUEL · WARDS STALKER',
    counterTone: '#ffaa4a',
    detail: 'Cuts camp fuel burn 45% and radiates intense ember heat.',
  },
  {
    id: 'build_tanning_frame',
    category: 'shelter',
    name: 'Pelt Tanning Frame',
    kind: 'structure',
    structureType: 'tanning_frame',
    costs: { timber: 4, pelt: 2 },
    counterBadge: '+18% COLD RESIST',
    counterTone: '#d9b584',
    detail: 'Cures thick pelts to reinforce expedition parkas & bedding.',
  },
  {
    id: 'build_snowshoe_rack',
    category: 'shelter',
    name: 'Snowshoe Rack',
    kind: 'structure',
    structureType: 'snowshoe_rack',
    costs: { timber: 3, pelt: 1, resin: 1 },
    counterBadge: '+20% DEEP SNOW SPEED',
    counterTone: '#6be6c2',
    detail: 'Stores rawhide snowshoes countering blizzard movement drag.',
  },
  {
    id: 'build_supply_cache',
    category: 'shelter',
    name: 'Supply Cache',
    kind: 'structure',
    structureType: 'supply_cache',
    costs: { timber: 5, flint: 2 },
    counterBadge: 'BLOCKS RAVENER OWLS',
    counterTone: '#e8c26b',
    detail: 'Iron-bound food vault preventing Ravener Owl ration raids.',
  },

  // =========================================================================
  // 3. DEFENSE (6 Buildable Camp Structures: #7–#12)
  // =========================================================================
  {
    id: 'build_palisade_wall',
    category: 'defense',
    name: 'Timber Palisade Wall',
    kind: 'structure',
    structureType: 'palisade_wall',
    costs: { timber: 5, flint: 2 },
    counterBadge: 'HOLDS PERIMETER',
    counterTone: '#8ce6a2',
    detail: 'Reinforced snow-capped log battlement stopping wolf packs.',
  },
  {
    id: 'build_spike_palings',
    category: 'defense',
    name: 'Spike Palings',
    kind: 'structure',
    structureType: 'spike_palings',
    costs: { timber: 4, flint: 2 },
    counterBadge: 'BLEEDS LUNGING WOLVES',
    counterTone: '#f26666',
    detail: 'Sharpened timber stakes dealing 22 thorns + bleed on impact.',
  },
  {
    id: 'build_bastion_gate',
    category: 'defense',
    name: 'Stone Bastion Gate',
    kind: 'structure',
    structureType: 'bastion_gate',
    costs: { flint: 5, timber: 5 },
    counterBadge: '380 HP FORTIFIED GATE',
    counterTone: '#9ab9d4',
    detail: 'Armored stone-and-iron chokepoint holding Alpha Direwolves.',
  },
  {
    id: 'build_pitfall_trap',
    category: 'defense',
    name: 'Wolf Pitfall Trap',
    kind: 'structure',
    structureType: 'pitfall_trap',
    costs: { timber: 4, flint: 2, resin: 1 },
    counterBadge: 'STUNS ALPHA DIREWOLF',
    counterTone: '#f2785c',
    detail: 'Camouflaged snow pit dealing 42 dmg + 3.8s root on predators.',
  },
  {
    id: 'build_smoke_totem',
    category: 'defense',
    name: 'Smoke Ward Totem',
    kind: 'structure',
    structureType: 'smoke_totem',
    costs: { timber: 3, herbs: 2, resin: 2 },
    counterBadge: 'WARDS BEAR & WRAITHS',
    counterTone: '#78e0ff',
    detail: 'Curling sage-resin incense slowing packs & warding Cave Bears.',
  },
  {
    id: 'build_lantern_post',
    category: 'defense',
    name: 'Lantern Post',
    kind: 'structure',
    structureType: 'lantern_post',
    costs: { timber: 2, resin: 2, flint: 1 },
    counterBadge: 'REVEALS SNOW LYNX',
    counterTone: '#ffcf5c',
    detail: 'Warm perimeter light pool exposing stalkers & restoring Resolve.',
  },

  // =========================================================================
  // 4. COOKING (3 Buildable Camp Structures #13–#15 + 3 Warm Rations)
  // =========================================================================
  {
    id: 'build_drying_rack',
    category: 'cooking',
    name: 'Drying Rack',
    kind: 'structure',
    structureType: 'drying_rack',
    costs: { timber: 4, resin: 1 },
    counterBadge: 'CURES SMOKED VENISON',
    counterTone: '#e8a84a',
    detail: 'Slow-smokes raw meat into long-keeping expedition rations.',
  },
  {
    id: 'build_boiling_cauldron',
    category: 'cooking',
    name: 'Boiling Cauldron',
    kind: 'structure',
    structureType: 'boiling_cauldron',
    costs: { flint: 4, timber: 3, herbs: 1 },
    counterBadge: 'SIMMERS HOT BROTH',
    counterTone: '#ff9d42',
    detail: 'Iron kettle over hearth coals brewing warmth & Resolve stews.',
  },
  {
    id: 'build_ice_still',
    category: 'cooking',
    name: 'Ice-Catcher Still',
    kind: 'structure',
    structureType: 'ice_still',
    costs: { timber: 3, flint: 3, resin: 1 },
    counterBadge: '+30% STAMINA RECOVERY',
    counterTone: '#6ee4ff',
    detail: 'Melts glacial snow into pure water for camp tea & stamina.',
  },
  {
    id: 'craft_smoked_venison',
    category: 'cooking',
    name: 'Smoked Venison',
    kind: 'item',
    outputItem: 'smoked_venison',
    outputCount: 2,
    costs: { raw_meat: 1, timber: 1 },
    counterBadge: '+44 HUNGER +18 WARMTH',
    counterTone: '#ff9f4d',
    detail: 'High-calorie hearth-smoked cut for long blizzard nights.',
  },
  {
    id: 'craft_spiced_stew',
    category: 'cooking',
    name: 'Pine-Sage Broth',
    kind: 'item',
    outputItem: 'spiced_stew',
    outputCount: 1,
    costs: { berries: 2, herbs: 1, raw_meat: 1 },
    counterBadge: '+36 WARMTH +18 RESOLVE',
    counterTone: '#6ee09f',
    detail: 'Steaming cauldron broth reversing hypothermia & dread.',
  },
  {
    id: 'craft_berry_pemmican',
    category: 'cooking',
    name: 'Alpine Pemmican',
    kind: 'item',
    outputItem: 'berry_pemmican',
    outputCount: 2,
    costs: { raw_meat: 1, berries: 3 },
    counterBadge: '+54 HUNGER RATION',
    counterTone: '#f06c8e',
    detail: 'Dense travel ration that never freezes in whiteout squalls.',
  },

  // =========================================================================
  // 5. MEDICINE & RESOLVE (6)
  // =========================================================================
  {
    id: 'craft_frost_salve',
    category: 'medicine',
    name: 'Frostbite Salve',
    kind: 'item',
    outputItem: 'frost_salve',
    outputCount: 1,
    costs: { herbs: 2, resin: 1 },
    counterBadge: 'CURES FROSTBITE +38 HP',
    counterTone: '#52e0a8',
    detail: 'Heals deep lacerations and clears frostbite debuff.',
  },
  {
    id: 'craft_ember_flask',
    category: 'medicine',
    name: 'Ember-Resin Flask',
    kind: 'item',
    outputItem: 'ember_flask',
    outputCount: 1,
    costs: { resin: 2, flint: 1 },
    counterBadge: '+55 INSTANT WARMTH',
    counterTone: '#ff8a3d',
    detail: 'Emergency chemical hand-warmer during -34°C whiteouts.',
  },
  {
    id: 'craft_tonic_tea',
    category: 'medicine',
    name: 'Glacier Tonic Tea',
    kind: 'item',
    outputItem: 'tonic_tea',
    outputCount: 1,
    costs: { herbs: 1, berries: 2 },
    counterBadge: '+60 STAMINA SURGE',
    counterTone: '#6ee6d8',
    detail: 'Restores dodge stamina for prolonged direwolf fights.',
  },
  {
    id: 'craft_resolve_draught',
    category: 'medicine',
    name: 'Hearthfire Draught',
    kind: 'item',
    outputItem: 'resolve_draught',
    outputCount: 1,
    costs: { herbs: 2, berries: 2, resin: 1 },
    counterBadge: '+46 RESOLVE · CALMS',
    counterTone: '#a896ff',
    detail: 'Counteracts Ice Wraith dread and Long Night isolation.',
  },
  {
    id: 'craft_cedar_poultice',
    category: 'medicine',
    name: 'Cedar Poultice',
    kind: 'item',
    outputItem: 'cedar_poultice',
    outputCount: 1,
    costs: { herbs: 2, timber: 1, pelt: 1 },
    counterBadge: '+50 HP · STOPS BLEED',
    counterTone: '#68e89e',
    detail: 'Thick herbal compress binding Cave Bear & Alpha maulings.',
  },
  {
    id: 'craft_aurora_tincture',
    category: 'medicine',
    name: 'Aurora Tincture',
    kind: 'item',
    outputItem: 'aurora_tincture',
    outputCount: 1,
    costs: { herbs: 2, glow_dust: 1 },
    counterBadge: '+38 RESOLVE +28 WARMTH',
    counterTone: '#78e8ff',
    detail: 'Luminous summit elixir shielding mind and body against frost.',
  },

  // =========================================================================
  // 6. BEACONS & EXPEDITION (3 Buildable Camp Structures #16–#18 + 3 Kits)
  // =========================================================================
  {
    id: 'build_watchtower_brazier',
    category: 'beacons',
    name: 'Watchtower Brazier',
    kind: 'structure',
    structureType: 'watchtower_brazier',
    costs: { timber: 5, flint: 3, resin: 2 },
    counterBadge: '+140m VISION · WARDS WRAITHS',
    counterTone: '#ffad42',
    detail: 'Elevated stilt firebasket piercing blizzards & banishing Ice Wraiths.',
  },
  {
    id: 'build_signal_cairn',
    category: 'beacons',
    name: 'Signal Cairn',
    kind: 'structure',
    structureType: 'signal_cairn',
    costs: { timber: 5, flint: 4, resin: 2 },
    counterBadge: 'RESCUE BEACON · REPELS STAG',
    counterTone: '#ff7d40',
    detail: 'Roaring alpine stone beacon guiding rescue & repelling Frost Stag.',
  },
  {
    id: 'build_aurora_resonator',
    category: 'beacons',
    name: 'Aurora Resonator',
    kind: 'structure',
    structureType: 'aurora_resonator',
    costs: { flint: 4, resin: 2, herbs: 2 },
    counterBadge: 'SHATTERS STALKER & STAG',
    counterTone: '#78eaff',
    detail: 'Harmonic crystal spire restoring Resolve & disrupting apex horrors.',
  },
  {
    id: 'build_snare_trap',
    category: 'beacons',
    name: 'Cedar Snare Trap',
    kind: 'structure',
    structureType: 'snare_trap',
    costs: { timber: 3, berries: 1 },
    counterBadge: 'TRAPS HARE & PTARMIGAN',
    counterTone: '#7be098',
    detail: 'Baited loop automatically catching Snow Hares & Ptarmigans.',
  },
  {
    id: 'craft_flare_bolt',
    category: 'beacons',
    name: 'Resin Signal Flare',
    kind: 'item',
    outputItem: 'flare_bolt',
    outputCount: 2,
    costs: { timber: 2, resin: 2, flint: 1 },
    counterBadge: 'FLASH-WARDS PACK +30 RES',
    counterTone: '#ff9c42',
    detail: 'Blinding rescue flare scattering nearby wolves & lifting Resolve.',
  },
  {
    id: 'craft_hound_whistle',
    category: 'beacons',
    name: 'Bone Hound Whistle',
    kind: 'item',
    outputItem: 'hound_whistle',
    outputCount: 1,
    costs: { timber: 2, pelt: 2 },
    counterBadge: '2X HOUND BOND & ALERT',
    counterTone: '#f5d27a',
    detail: 'Extends Camp Hound early-warning range & boosts Resolve aura.',
  },
];

export function createInitialInventory() {
  return [
    { item: 'timber', count: 6 },
    { item: 'flint', count: 4 },
    { item: 'berries', count: 5 },
    { item: 'resin', count: 3 },
    { item: 'pelt', count: 2 },
    { item: 'smoked_venison', count: 2 },
    { item: 'resin_torch', count: 2 },
    { item: 'herbs', count: 2 },
  ];
}

export function countItem(inventory, itemId) {
  let total = 0;
  for (const slot of inventory) {
    if (slot && slot.item === itemId) total += slot.count;
  }
  return total;
}

export function addItemToInventory(inventory, itemId, amount = 1) {
  const def = ITEMS[itemId];
  if (!def || amount <= 0) return 0;
  let remaining = amount;

  for (const slot of inventory) {
    if (slot && slot.item === itemId && slot.count < def.stack) {
      const add = Math.min(remaining, def.stack - slot.count);
      slot.count += add;
      remaining -= add;
      if (remaining <= 0) return amount;
    }
  }

  for (let i = 0; i < inventory.length; i++) {
    if (!inventory[i]) {
      const add = Math.min(remaining, def.stack);
      inventory[i] = { item: itemId, count: add };
      remaining -= add;
      if (remaining <= 0) return amount;
    }
  }
  return amount - remaining;
}

export function consumeItems(inventory, costs) {
  for (const [itemId, need] of Object.entries(costs)) {
    if (countItem(inventory, itemId) < need) return false;
  }
  for (const [itemId, need] of Object.entries(costs)) {
    let left = need;
    for (let i = 0; i < inventory.length && left > 0; i++) {
      const slot = inventory[i];
      if (slot && slot.item === itemId) {
        const take = Math.min(left, slot.count);
        slot.count -= take;
        left -= take;
        if (slot.count <= 0) inventory[i] = null;
      }
    }
  }
  return true;
}

export function canCraftRecipe(inventory, recipe) {
  for (const [itemId, need] of Object.entries(recipe.costs)) {
    if (countItem(inventory, itemId) < need) return false;
  }
  return true;
}

export function getRecipesByCategory(categoryId) {
  return CRAFTING_RECIPES.filter((r) => r.category === categoryId);
}
