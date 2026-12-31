# Gaps in the replay

Only what is still open. Remove an entry when it is done.

Found by reading code, not checked in logs. Sizes and ids are those of Elite Insights. Some gaps are in normal mode too.

## Reported on 31 December

- **Twin Largos, Sea Swell (CM):** the wave is orange to yellow, the bosses spin while they send it, and it only fills the platform, so it is cut to its six corners.
- **All bosses:** the special action key is not shown in the skillbar at bosses that give one.
- **Dagda:** the items that players pick up and throw with the special action key are not shown. In the CM the number mechanic is not seen.
- **Greer, mechanics:** the spread with the red circle (corruption) is not counted.
- **Deimos:** in the last phase there are no damage numbers.
- **Mursaat Overseer:** the blue field mechanic is not shown.
- **Keep Construct:** in the phase with the three green circles the boss has to be gone.
- **Sabir, mechanics:** the updrafts that each player took are not counted.
- **Sabir, arena:** a pillar with a cage stands where there is none in the game, and a platform is missing.

## Causes shared by many effects

- **Areas on agents and turned areas:** `scripts/lib/elite-insights.mjs` sets `onAgent` and the turn only if the connector is written inside the decoration call. Decorations from helpers, casts and buffs are not extracted, radii that are multiplied by a scale come out as 0 or as a fixed size, and an effect without an entry of its own borrows that of another boss.
- **Attacks of minions are hidden:** `replay/build/shapes.ts` counts every effect of an agent with a master as a player skill, so the setting for player skills hides it. The kind of the owner should decide.

## Mount Balrior

- **Decima, areas:** the Aftershock circles (`B4381223`, `FBABC667`, r 200 to 320 by distance) and, in the CM, the Sparkwave cone of the Transcendent Boulder (r 6000, 120°, 1.8 s) are missing.
- **Decima, order and rings:** Foreshock shows its three areas at once instead of one after the other (right 700 ms before the front, left 1967 ms). Seismic Crash and Reposition show one ring instead of 6 (from 300 in steps of 140). Fluxlance has no order numbers 1 to 5.
- **Greer:** Aura of Corruption is missing.

## Vloxx (CM and LCM)

- **Stacks:** Ascension (80368) and Empowered (81002, 80608) are hidden, as `hud/buff-row.ts` drops buffs longer than an hour.
- **False failure:** a "failed" circle (`#454b1b`) shows at every Ascension's Sacrifice.
- **Orbs:** the Ascension orbs on the ground (44 gadgets of species 50542) are not shown.
- **Warnings:** the half circles (`A5962B65`, 180°), the sword swings (`40EF37BF`, `B4868841`, `F2485AEE`) and the shock waves of the teleport (Annihilating Orb: 4 pulses to 1200; 1850 at the blue shields) are missing.
- **Sizes:** the cone of Thousand Strikes is wrong, the areas of the ports of Slice Through Reality have no radius (220), and orbs and red circles are not to scale (180 to 240, 240, 200).
- **Shield and fixation:** the blue shield needs a red ring during the Visions, and Fixation (34508) can hardly be seen.
- **Minor:** the red ring of Cosmic Bulwark (`4CAB3D62`), and the final form with its enrage timer.
- **To check:** whether the hitbox ring shows while he is invulnerable by buff 80608 (not in the list in `replay/build/borders.ts`).

## Strikes

- **Aetherblade Hideout:** the bomb puzzle of the CM (buffs 67820, 67868, 67871, 67852, 67858, 67948; rectangles 2000 × 320); the Electric Blast circles (size 0); the Torment Wave shock wave (to 1200); Focused Destruction (green, r 165, likely missing); the line of Heartpiercer. Death beam phantoms are not checked.
- **Xunlai Jade Junkyard:** Death's Hand is r 380 in the CM, not 300; the Sanctuary Prisms are missing; Reanimated Antipathy has a body only; the stack of Power of the Void is not marked. Drop and pool of the CM are not checked.
- **Kaineng Overlook:** the tether of the sniper ricochet; the numbers of Target Order; the size of Dragon Slash Wave (cone r 1200, 160°); the moving circle of Storm of Swords.
- **Harvest Temple:** the greens of Share the Void (r 180) with success and failure; the sizes of Void Explosion and Influence of the Void.
- **Cosmic Observatory:** in the CM the tether of Purifying Light and Soul Feast; Rain of Comets is likely turned by 90°; the marks of Target Order and Lost Control.
- **Temple of Febe (LCM):** the stacks of Empowered are only in the buff row. The permanent embodiments are not checked.

## Never seen in a log

- The "Blues" of Mursaat Overseer, and Orbital Sweep and Gravity Wave of Cairn.

## Suggested order

1. What misleads: the false failure circle at Vloxx, and the hidden attacks of minions.
2. The shared cause in the extraction of effects, as it may settle many entries at once.
3. Core mechanics of challenge modes: Vloxx stacks, the Aetherblade bomb puzzle (needs a log).
4. The rest.
