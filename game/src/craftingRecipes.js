// craftingRecipes.js — 24 combinatorial survival crafting & building recipes across 4 tiers,
// where every single crafted tool, shelter, food, or beacon explicitly counters a wilderness danger.

export const ITEMS = {
  timber: { id: 'timber', name: 'Cedar Timber', short: 'TIMBER', color: '#c4834b', stack: 30, kind: 'material' },
  flint: { id: 'flint', name: 'Basalt Flint', short: 'FLINT', color: '#8fa3b5', stack: 25, kind: 'material' },
  resin: { id: 'resin', name: 'Amber Resin', short: 'RESIN', color: '#f2a43b', stack: 20, kind: 'material' },
  berries: { id: 'berries', name: 'Frostberries', short: 'BERRIES', color: '#e04f6b', stack: 20, kind: 'food', hunger: 14, hp: 4, warmth: 2 },
  herbs: { id: 'herbs', name: 'Glacier Sage', short: 'HERBS', color: '#61c98d', stack: 15, kind: 'material' },
  pelt: { id: 'pelt', name: 'Wolf Pelt', short: 'PELT', color: '#b8a99a', stack: 15, kind: 'material' },
  raw_meat: { id: 'raw_meat', name: 'Raw Venison', short: 'RAW MEAT', color: '#cc5252', stack: 12, kind: 'food', hunger: 16, hp: -4, warmth: 0 },
  iron_ore: { id: 'iron_ore', name: 'Cold Iron', short: 'IRON', color: '#9ab4cc', stack: 15, kind: 'material' },
  glow_dust: { id: 'glow_dust', name: 'Ember Dust', short: 'EMBER', color: '#ffbd4a', stack: 15, kind: 'material' },

  // Crafted Tools & Weapons
  resin_torch: { id: 'resin_torch', name: 'Resin Torch', short: 'TORCH', color: '#ff9638', stack: 6, kind: 'tool', torchDuration: 85 },
  flint_axe: { id: 'flint_axe', name: 'Flint Cedar Axe', short: 'FLINT AXE', color: '#a8bac9', stack: 1, kind: 'weapon', damage: 22, gatherMult: 1.55 },
  flint_spear: { id: 'flint_spear', name: 'Flint Hunting Spear', short: 'SPEAR', color: '#c5d6e4', stack: 1, kind: 'weapon', damage: 30, rangeBonus: 26 },
  silver_spear: { id: 'silver_spear', name: 'Cairn Silver Spear', short: 'CAIRN SPEAR', color: '#78e0ff', stack: 1, kind: 'weapon', damage: 44, stagBonus: 2.0 },
  iron_pick: { id: 'iron_pick', name: 'Basalt Pickaxe', short: 'PICKAXE', color: '#9bb3c7', stack: 1, kind: 'tool', gatherMult: 1.85 },
  wolf_cloak: { id: 'wolf_cloak', name: 'Wolf-Hide Cloak', short: 'CLOAK', color: '#cbb9a6', stack: 1, kind: 'gear', coldResist: 0.42 },

  // Crafted Sustenance & Medicine
  smoked_venison: { id: 'smoked_venison', name: 'Smoked Venison', short: 'VENISON', color: '#d96b38', stack: 10, kind: 'food', hunger: 44, hp: 16, warmth: 18 },
  spiced_stew: { id: 'spiced_stew', name: 'Pine-Sage Broth', short: 'BROTH', color: '#e8a848', stack: 8, kind: 'food', hunger: 32, hp: 22, warmth: 36 },
  frost_salve: { id: 'frost_salve', name: 'Frostbite Salve', short: 'SALVE', color: '#58d49c', stack: 8, kind: 'med', hp: 38, warmth: 24, curesFrost: true },
  berry_pemmican: { id: 'berry_pemmican', name: 'Alpine Pemmican', short: 'PEMMICAN', color: '#b84b68', stack: 10, kind: 'food', hunger: 52, hp: 10, warmth: 14 },
  ember_flask: { id: 'ember_flask', name: 'Ember-Resin Flask', short: 'FLASK', color: '#ff8a2b', stack: 6, kind: 'med', warmth: 55, stamina: 45 },
  tonic_tea: { id: 'tonic_tea', name: 'Glacier Tonic Tea', short: 'TONIC', color: '#6ee0c8', stack: 8, kind: 'med', hp: 26, stamina: 60, warmth: 22 },
};

export const RECIPE_CATEGORIES = [
  { id: 'tools', label: 'TOOLS', count: 6, accent: '#e8a94c' },
  { id: 'shelter', label: 'SHELTER', count: 6, accent: '#6ec4e8' },
  { id: 'sustenance', label: 'MEDICINE', count: 6, accent: '#62d191' },
  { id: 'beacons', label: 'BEACONS', count: 6, accent: '#ff7d47' },
];

export const CRAFTING_RECIPES = [
  // === TIER 1: TOOLS & WEAPONS (6) ===
  {
    id: 'craft_resin_torch',
    category: 'tools',
    name: 'Resin Torch',
    kind: 'item',
    outputItem: 'resin_torch',
    outputCount: 1,
    costs: { timber: 2, resin: 1 },
    counterBadge: 'WARDS FROST-WOLVES',
    counterTone: '#ff9b3d',
    detail: '85s portable firelight; keeps wolves from lunging.',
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
    counterBadge: 'PIERCES ALPHA STALKER',
    counterTone: '#f06c6c',
    detail: 'Extended reach + 30 damage melee thrust.',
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
    detail: 'Shatters basalt veins for iron & double flint.',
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
    detail: 'Passive insulated parka; cuts cold drain sharply.',
  },
  {
    id: 'craft_silver_spear',
    category: 'tools',
    name: 'Cairn Silver Spear',
    kind: 'item',
    outputItem: 'silver_spear',
    outputCount: 1,
    costs: { timber: 3, iron_ore: 2, glow_dust: 2 },
    counterBadge: '2X VS NIGHT-STAG',
    counterTone: '#69e4ff',
    detail: 'Rune-etched pike that breaks Night-Stag frost aura.',
  },

  // === TIER 2: SHELTER & DEFENSES (6) ===
  {
    id: 'build_hearth',
    category: 'shelter',
    name: 'Timber Hearth',
    kind: 'structure',
    structureType: 'hearth',
    costs: { timber: 4, flint: 3 },
    counterBadge: '+38°C WARMTH ZONE',
    counterTone: '#ff9b3d',
    detail: 'Stone-ringed campfire; melts chill & lights night.',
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
    detail: 'Heavy stacked wall blocking gale chill & flankers.',
  },
  {
    id: 'build_spike_palings',
    category: 'shelter',
    name: 'Spike Palings',
    kind: 'structure',
    structureType: 'spike_palings',
    costs: { timber: 4, flint: 2 },
    counterBadge: 'BLEEDS LUNGING WOLVES',
    counterTone: '#f26666',
    detail: 'Sharpened timber stakes dealing 22 thorns + bleed.',
  },
  {
    id: 'build_drying_rack',
    category: 'shelter',
    name: 'Drying Rack',
    kind: 'structure',
    structureType: 'drying_rack',
    costs: { timber: 4, resin: 1 },
    counterBadge: 'CURES SMOKED VENISON',
    counterTone: '#e8a84a',
    detail: 'Slow-smokes raw meat into warm expedition rations.',
  },
  {
    id: 'build_palisade_wall',
    category: 'shelter',
    name: 'Timber Palisade Wall',
    kind: 'structure',
    structureType: 'palisade_wall',
    costs: { timber: 5, flint: 2 },
    counterBadge: 'HOLDS PERIMETER',
    counterTone: '#8ce6a2',
    detail: 'Reinforced snow-capped log battlement blocking wolf packs.',
  },
  {
    id: 'build_stone_kiln',
    category: 'shelter',
    name: 'Basalt Ember Kiln',
    kind: 'structure',
    structureType: 'stone_kiln',
    costs: { flint: 5, timber: 3, resin: 2 },
    counterBadge: '2X FUEL EFFICIENCY',
    counterTone: '#ffaa4a',
    detail: 'Slows hearth fuel burn by 45% across camp.',
  },

  // === TIER 3: SUSTENANCE & MEDICINE (6) ===
  {
    id: 'craft_smoked_venison',
    category: 'sustenance',
    name: 'Smoked Venison',
    kind: 'item',
    outputItem: 'smoked_venison',
    outputCount: 2,
    costs: { raw_meat: 1, timber: 1 },
    counterBadge: '+44 HUNGER +18 WARMTH',
    counterTone: '#ff9f4d',
    detail: 'High-calorie hearth-smoked cut for long nights.',
  },
  {
    id: 'craft_spiced_stew',
    category: 'sustenance',
    name: 'Pine-Sage Broth',
    kind: 'item',
    outputItem: 'spiced_stew',
    outputCount: 1,
    costs: { berries: 2, herbs: 1, raw_meat: 1 },
    counterBadge: '+36 WARMTH +22 HP',
    counterTone: '#6ee09f',
    detail: 'Steaming alpine broth that reverses hypothermia.',
  },
  {
    id: 'craft_frost_salve',
    category: 'sustenance',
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
    id: 'craft_berry_pemmican',
    category: 'sustenance',
    name: 'Alpine Pemmican',
    kind: 'item',
    outputItem: 'berry_pemmican',
    outputCount: 2,
    costs: { raw_meat: 1, berries: 3 },
    counterBadge: '+52 HUNGER RATION',
    counterTone: '#f06c8e',
    detail: 'Dense travel ration that never freezes in blizzards.',
  },
  {
    id: 'craft_ember_flask',
    category: 'sustenance',
    name: 'Ember-Resin Flask',
    kind: 'item',
    outputItem: 'ember_flask',
    outputCount: 1,
    costs: { resin: 2, glow_dust: 1 },
    counterBadge: '+55 INSTANT WARMTH',
    counterTone: '#ff8a3d',
    detail: 'Emergency chemical hand-warmer during whiteouts.',
  },
  {
    id: 'craft_tonic_tea',
    category: 'sustenance',
    name: 'Glacier Tonic Tea',
    kind: 'item',
    outputItem: 'tonic_tea',
    outputCount: 1,
    costs: { herbs: 1, berries: 2 },
    counterBadge: '+60 STAMINA SURGE',
    counterTone: '#6ee6d8',
    detail: 'Restores dodge stamina for prolonged wolf fights.',
  },

  // === TIER 4: BEACONS & TRAPS (6) ===
  {
    id: 'build_snare_trap',
    category: 'beacons',
    name: 'Cedar Snare Trap',
    kind: 'structure',
    structureType: 'snare_trap',
    costs: { timber: 3, berries: 1 },
    counterBadge: 'AUTO-TRAPS SNOW HARES',
    counterTone: '#7be098',
    detail: 'Baited loop catching hares for pelts & meat.',
  },
  {
    id: 'build_watch_lantern',
    category: 'beacons',
    name: 'Resin Watch Lantern',
    kind: 'structure',
    structureType: 'watch_lantern',
    costs: { timber: 2, resin: 2, flint: 1 },
    counterBadge: 'REVEALS STALKERS EARLY',
    counterTone: '#ffcf5c',
    detail: 'Extends camp sightline to spot wolves before lunge.',
  },
  {
    id: 'build_signal_brazier',
    category: 'beacons',
    name: 'Cairn Signal Brazier',
    kind: 'structure',
    structureType: 'signal_brazier',
    costs: { timber: 5, flint: 4, resin: 2 },
    counterBadge: 'REPELS NIGHT-STAG',
    counterTone: '#ff7d40',
    detail: 'Roaring rescue beacon that drives back apex threats.',
  },
  {
    id: 'build_frost_snare',
    category: 'beacons',
    name: 'Iron Jaw Trap',
    kind: 'structure',
    structureType: 'jaw_trap',
    costs: { flint: 3, iron_ore: 1, timber: 2 },
    counterBadge: 'STUNS ALPHA WOLVES',
    counterTone: '#f26b6b',
    detail: 'Snaps shut for 38 dmg + 3.5s root on predators.',
  },
  {
    id: 'build_ward_totem',
    category: 'beacons',
    name: 'Resin Ward Totem',
    kind: 'structure',
    structureType: 'ward_totem',
    costs: { timber: 3, pelt: 2, glow_dust: 1 },
    counterBadge: 'SLOWS PACK RAIDS -35%',
    counterTone: '#91d4ff',
    detail: 'Ember-scented ward disrupting wolf pack coordination.',
  },
  {
    id: 'build_herb_press',
    category: 'beacons',
    name: 'Alpine Herb Press',
    kind: 'structure',
    structureType: 'herb_press',
    costs: { timber: 4, flint: 2, herbs: 2 },
    counterBadge: 'BREWS DAILY SALVE',
    counterTone: '#5ce0a8',
    detail: 'Generates 1 Frostbite Salve every dawn survived.',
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
