# FROSTCAIRN: LONG NIGHT v3 — Alpine Wilderness Survival Game

[![make.fun competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/NaufalDzz/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/NaufalDzz/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original offline 2.5D alpine wilderness survival game built for the [make.fun Best Survival Game](https://make.fun/bounty/best-survival-game-20261130-2200) competition.

## Highlights (v3)

- **5 Interlocking Vitals & 24h Alpine Weather Forecast**: Manage `HEALTH`, `HUNGER`, `WARMTH`, `STAMINA`, and `RESOLVE` (with live `HEARTH SHELTER`, `HOUND BOND`, `TORCH WARD`, and `BLIZZARD CHILL` status pills) while planning ahead using the live 24h weather strip (`DUSK -18°C → SQUALL -34°C → AURORA -29°C → DAWN -8°C`).
- **36 Craftable Recipes across 6 Categories & 18 Buildable Camp Structures**: Craft tools, weapons, rations, medicines, and 18 distinct structures across `TOOLS (6)`, `SHELTER (6)`, `DEFENSE (6)`, `COOKING (6)`, `MEDICINE (6)`, and `BEACONS (6)` — including Timber Hearth, Basalt Windbreak, Spike Palings, Drying Rack, Timber Palisade Wall, Basalt Ember Kiln, Watchtower Brazier, Wolf Pitfall Trap, Ice-Catcher Still, Smoke Ward Totem, Pelt Tanning Frame, Snowshoe Rack, Supply Cache, Lantern Post, Boiling Cauldron, Signal Cairn, Stone Bastion Gate, and Aurora Resonator.
- **5 Distinct Alpine Biomes & 12 Fauna / Night Horrors**: Explore `CEDAR HOLLOW`, `CRACKED TARN`, `BASALT RIDGE`, `WOLF TIMBERLINE`, and `FROSTCAIRN SUMMIT` on the tactical 5-biome minimap while countering 12 distinct species (`Timber Wolf`, `Alpha Direwolf`, `Frost Stag Boss`, `Snow Hare`, `Caribou`, `Ptarmigan`, `Cave Bear`, `Snow Lynx`, `Ice Wraith`, `Ravener Owl`, `Glaciation Stalker`, and your loyal `Camp Hound`).
- **High-Stakes Survival Dilemmas & Dawn Career Chronicle**: Resolve asymmetric blizzard tradeoff dilemmas during aurora whiteout sieges, then review your 24-hour 5-curve telemetry graph (`VITALITY`, `WARMTH`, `HUNGER`, `RESOLVE`, `THREAT`), Expedition Codex progress, and Pick 1 of 3 Dawn Boons across a 12-day rescue expedition.
- **100% Offline Static Architecture**: Zero network requests, zero `eval`/`new Function`, procedural Web Audio SFX, and 13 modular ES files under `game/src/`.

## Play & Verify Locally

```bash
# Play offline in desktop Chrome (http://localhost:8080)
node serve.ts

# Generate deterministic submission bundle (/output or MAKEFUN_OUTPUT_DIR)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](./LICENSE).
