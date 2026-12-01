# FROSTCAIRN: LONG NIGHT — Alpine Wilderness Survival Game

[![make.fun competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/NaufalDzz/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/NaufalDzz/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original offline alpine tundra survival game built for the [make.fun Best Survival Game](https://make.fun/bounty/best-survival-game-20261130-2200) competition.

## Highlights

- **Day-Night & Blizzard Survival Loop**: Gather timber, flint, resin, berries, pelts, and herbs across four alpine biomes (Cedar Hollow, Frozen Tarn, Basalt Ridge, Sunken Cairn) by day; defend your fortified North Timber Palisade bastion alongside your loyal Camp Hound against Frost-Wolf packs, Alpha Stalkers, and the Hollow-Antler Night-Stag under emerald-and-magenta aurora blizzards by night.
- **24 Combinatorial Threat-Counter Recipes**: Craft tools, weapons, medicines, Fur Lean-To shelters, Timber Hearths, Timber Palisade Walls, Basalt Windbreaks (`-60% chill`), Spike Palings (`bleed damage`), Snare Traps, and Cairn Signal Braziers across 4 tiers.
- **High-Stakes Survival Dilemmas & Dawn Telemetry**: Make live resource-tradeoff choices during mid-night squalls (`WHITEOUT SQUALL · CHOOSE`) and review your 24-hour 5-curve Vitality, Warmth, Hunger, Wall Integrity, and Threat telemetry chart each dawn while picking 1 of 3 Dawn Boons across a 12-day rescue expedition.
- **100% Offline Static Architecture**: Zero network requests, zero `eval`/`new Function`, procedural Web Audio SFX, and 13 clean single-job ES modules under `game/src/`.

## Play & Verify Locally

```bash
# Play offline in desktop Chrome (http://localhost:8080)
node serve.ts

# Generate deterministic submission bundle (/output or MAKEFUN_OUTPUT_DIR)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](./LICENSE).
