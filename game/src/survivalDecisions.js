// survivalDecisions.js — High-stakes mid-run alpine survival dilemma cards
// forcing asymmetric vital/inventory tradeoffs under blizzard & apex horror pressure.

import { countItem, consumeItems, addItemToInventory } from './craftingRecipes.js';

export const DILEMMA_DECK = [
  {
    id: 'whiteout_squall_fuel',
    eyebrow: 'SURVIVAL DILEMMA · AURORA SQUALL IN 0:40',
    headline: 'WHITEOUT SQUALL · CHOOSE',
    subtitle: 'Frost Stag & Ice Wraith closing ({TEMP}). Spend one vital resource to hold camp.',
    countdownSec: 40,
    choices: [
      {
        id: 'stoke_core',
        title: 'STOKE HEARTH & CAIRN',
        costText: '-4 TIMBER · -2 RESIN',
        gainText: '+64 WARMTH · +26 RESOLVE',
        riskTag: 'SAFE CAMP',
        accent: '#ff9c3d',
        costs: { timber: 4, resin: 2 },
        apply(state) {
          for (const s of state.structures) {
            if (s.maxFuel > 0) s.fuel = s.maxFuel;
          }
          state.player.warmth = Math.min(100, state.player.warmth + 64);
          state.player.resolve = Math.min(100, state.player.resolve + 26);
          state.stats.dilemmaOutcome = 'HEARTH STOKED';
          return 'HEARTH ROARING · +64 WARMTH +26 RESOLVE';
        },
      },
      {
        id: 'brave_ridge_cache',
        title: 'RAID BASALT RIDGE CACHE',
        costText: '-24 WARMTH · -16 RESOLVE',
        gainText: '+4 FLINT · +3 PELTS · +2 IRON',
        riskTag: 'HIGH RISK',
        accent: '#6cc8f5',
        costs: {},
        apply(state) {
          state.player.warmth = Math.max(8, state.player.warmth - 24);
          state.player.resolve = Math.max(10, state.player.resolve - 16);
          addItemToInventory(state.inventory, 'flint', 4);
          addItemToInventory(state.inventory, 'pelt', 3);
          addItemToInventory(state.inventory, 'iron_ore', 2);
          state.stats.dilemmaOutcome = 'RIDGE RAIDED';
          return 'CACHE LOOTED · +4 FLINT +3 PELTS';
        },
      },
      {
        id: 'burn_herbs',
        title: 'BURN GLACIER SAGE WARD',
        costText: '-2 HERBS (NO SALVE)',
        gainText: 'BANISH WRAITH · +38 WARMTH',
        riskTag: 'EMERGENCY',
        accent: '#62db9c',
        costs: { herbs: 2 },
        apply(state) {
          state.player.warmth = Math.min(100, state.player.warmth + 38);
          state.player.resolve = Math.min(100, state.player.resolve + 22);
          for (const c of state.creatures) {
            if (c.hostile) c.state = 'flee';
          }
          state.stats.dilemmaOutcome = 'WRAITH BANISHED';
          return 'SAGE BURNED · WRAITH & PACK RETREAT';
        },
      },
    ],
  },
  {
    id: 'alpha_perimeter_breach',
    eyebrow: 'SURVIVAL DILEMMA · DIREWOLF ASSAULT',
    headline: 'ALPHA PACK AT THE PALISADE',
    subtitle: 'Timber Wolves and an Alpha Direwolf are tearing through the North Bastion.',
    countdownSec: 32,
    choices: [
      {
        id: 'flare_resin_wall',
        title: 'IGNITE RESIN FIREWALL',
        costText: '-3 RESIN · -2 TIMBER',
        gainText: 'REPEL PACK · +22 RESOLVE',
        riskTag: 'DEFEND',
        accent: '#ff8a38',
        costs: { resin: 3, timber: 2 },
        apply(state) {
          state.player.warmth = Math.min(100, state.player.warmth + 20);
          state.player.resolve = Math.min(100, state.player.resolve + 22);
          for (const c of state.creatures) {
            if (c.hostile) {
              c.hp -= 28;
              c.state = 'flee';
            }
          }
          state.stats.wolvesWarded += 3;
          state.stats.dilemmaOutcome = 'FIREWALL LIT';
          return 'FIREWALL IGNITED · PACK SCATTERED';
        },
      },
      {
        id: 'toss_venison_decoy',
        title: 'TOSS VENISON DECOY',
        costText: '-2 SMOKED VENISON',
        gainText: 'ZERO HP LOSS · SAVE FUEL',
        riskTag: 'RATION LOSS',
        accent: '#e8b34a',
        costs: { smoked_venison: 2 },
        apply(state) {
          for (const c of state.creatures) {
            if (c.hostile && c.type !== 'frost_stag') c.state = 'flee';
          }
          state.stats.wolvesWarded += 2;
          state.stats.dilemmaOutcome = 'DECOY TOSSED';
          return 'PACK DISTRACTED BY DECOY';
        },
      },
      {
        id: 'stand_and_spear',
        title: 'HOLD BASTION WITH HOUND',
        costText: '-22 STAMINA · -10 HP',
        gainText: '+3 PELTS · +2 MEAT · +15 RES',
        riskTag: 'COMBAT',
        accent: '#f06868',
        costs: {},
        apply(state) {
          state.player.hp = Math.max(12, state.player.hp - 10);
          state.player.stamina = Math.max(15, state.player.stamina - 22);
          state.player.resolve = Math.min(100, state.player.resolve + 15);
          addItemToInventory(state.inventory, 'pelt', 3);
          addItemToInventory(state.inventory, 'raw_meat', 2);
          state.stats.wolvesWarded += 2;
          state.stats.dilemmaOutcome = 'DIREWOLF SLAIN';
          return 'PACK BROKEN · +3 PELTS +2 MEAT';
        },
      },
    ],
  },
  {
    id: 'night_stag_omen',
    eyebrow: 'SURVIVAL DILEMMA · APEX AURORA BOSS',
    headline: 'FROST STAG SHOCKWAVE',
    subtitle: 'Aurora antlers drain warmth & Resolve across camp. Overcharge the beacon or endure.',
    countdownSec: 35,
    choices: [
      {
        id: 'overcharge_brazier',
        title: 'OVERCHARGE SIGNAL CAIRN',
        costText: '-3 TIMBER · -2 FLINT',
        gainText: 'BANISH STAG · +30 RESOLVE',
        riskTag: 'BEACON',
        accent: '#6be2ff',
        costs: { timber: 3, flint: 2 },
        apply(state) {
          for (const c of state.creatures) {
            if (c.type === 'frost_stag' || c.type === 'ice_wraith') {
              c.hp -= 90;
              c.state = 'flee';
            }
          }
          state.player.resolve = Math.min(100, state.player.resolve + 30);
          state.stats.stagRepelled += 1;
          state.stats.dilemmaOutcome = 'STAG BANISHED';
          return 'SIGNAL CAIRN FLARES · FROST STAG DRIVEN BACK';
        },
      },
      {
        id: 'huddle_under_pelts',
        title: 'SEAL LODGE WITH PELTS',
        costText: '-2 PELTS · -15 HUNGER',
        gainText: 'BLOCK FROST AURA · +28 WARMTH',
        riskTag: 'ENDURE',
        accent: '#d4b58f',
        costs: { pelt: 2 },
        apply(state) {
          state.player.hunger = Math.max(10, state.player.hunger - 15);
          state.player.warmth = Math.min(100, state.player.warmth + 28);
          state.stats.dilemmaOutcome = 'PELT SHELTER';
          return 'FROST AURA BLOCKED · +28 WARMTH';
        },
      },
      {
        id: 'drink_ember_ration',
        title: 'BREW CAULDRON TONIC',
        costText: '-3 BERRIES · -1 RESIN',
        gainText: '+28 WARMTH · +28 RESOLVE',
        riskTag: 'IMPROVISE',
        accent: '#63d997',
        costs: { berries: 3, resin: 1 },
        apply(state) {
          state.player.warmth = Math.min(100, state.player.warmth + 28);
          state.player.resolve = Math.min(100, state.player.resolve + 28);
          state.stats.dilemmaOutcome = 'CAULDRON TONIC';
          return 'WARMED & STEADIED THROUGH THE SQUALL';
        },
      },
    ],
  },
];

export function canAffordChoice(inventory, choice) {
  for (const [itemId, need] of Object.entries(choice.costs || {})) {
    if (countItem(inventory, itemId) < need) return false;
  }
  return true;
}

export function triggerSurvivalDilemma(state, templateId = null) {
  let template = templateId
    ? DILEMMA_DECK.find((d) => d.id === templateId)
    : DILEMMA_DECK[(state.clock.day + state.stats.dilemmasResolved) % DILEMMA_DECK.length];
  if (!template) template = DILEMMA_DECK[0];

  state.activeDilemma = {
    ...template,
    timer: template.countdownSec,
    hoveredIdx: -1,
  };
}

export function resolveSurvivalDilemma(state, choiceIndex) {
  const dilemma = state.activeDilemma;
  if (!dilemma) return null;
  const choice = dilemma.choices[choiceIndex];
  if (!choice) return null;

  if (!canAffordChoice(state.inventory, choice)) {
    return { ok: false, message: 'INSUFFICIENT MATERIALS' };
  }
  if (choice.costs && Object.keys(choice.costs).length > 0) {
    consumeItems(state.inventory, choice.costs);
  }
  const summary = choice.apply(state);
  state.stats.dilemmasResolved += 1;
  state.activeDilemma = null;
  return { ok: true, message: summary };
}
