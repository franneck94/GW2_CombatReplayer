# Gaps in the replay

Feedback of the user from 2026-12-27, one entry per gap. All were worked off on the same day, see "Done" in each entry. Tick the box when a gap is done and verified in the replay.

## How to work on an entry

- Read `docs/KNOWLEDGE.md` first. Check in real logs that a thing is there, and only as long as it is there in the game.
- Look at the result in the replay, from the player and the arena camera, and over time.
- `npm run check` and `npm test` must pass. Commit each gap on its own.
- Write what was found out into `docs/KNOWLEDGE.md`, and refresh the pictures in `docs/bosses/` if a model or arena changed.
- No models, textures or maps of the game go into the project.

**Status before** below was checked in the code, and where it names numbers, in one log of the boss (the largest one of the local folder). "Open question" marks what still has to be found out before building.

The screenshot numbers are those of the feedback. The pictures themselves are not in the repository.

## Overview

| # | Where | Gap | Kind |
| --- | --- | --- | --- |
| [G1](#g1-knocked-players) | All | A knocked player is not shown | figure |
| [G2](#g2-phases-in-the-timeline) | 7 bosses | Phases missing or wrong | timeline |
| [V1](#v1-green-circle-countdown) | Vale Guardian | Green circle does not show when it explodes | area |
| [GO1](#go1-debuffs-of-the-dark-orbs) | Gorseval | Debuffs of the blue orbs not counted | mechanics log |
| [SA1](#sa1-bomb-areas) | Sabetha | Bomb areas not seen | area |
| [SL1](#sl1-walls-of-the-cave) | Slothasor | The walls of the cave are missing | arena |
| [SL2](#sl2-mechanics-log) | Slothasor | Eaten mushrooms, knocks and fears not counted | mechanics log |
| [KC1](#kc1-growing-circles-are-bubbles) | Keep Construct | Growing areas look like bubbles | area |
| [X1](#x1-port-in-the-mechanics-log) | Xera | Being ported is not counted | mechanics log |
| [C1](#c1-mechanics-log) | Cairn | Lifted and greens taken | mechanics log |
| [MO1](#mo1-expanding-ring) | Mursaat Overseer | The expanding ring must go | area |
| [S1](#s1-tank-indicator) | Samarog | Purple sign above the tank | sign |
| [S2](#s2-bubble-in-the-add-phases) | Samarog | Big bubble around him in the add phases | area |
| [CA1](#ca1-mechanics-log) | Conjured Amalgamate | Sword uses, collected swords and shields | mechanics log |
| [L1](#l1-areas-before-the-bubbles) | Nikare | Areas that bubble players are missing | area |
| [L2](#l2-water-tornados) | Kenut | Water tornados are missing | effect |
| [Q1](#q1-hydra-attacks-look-like-fire-fields) | Qadim | Hydra attacks look like fire fields | area |
| [AD1](#ad1-projectiles-that-destroy-pillars) | Adina | Her projectiles that destroy pillars | effect |
| [QP1](#qp1-tank-indicator) | Qadim the Peerless | Purple sign above the tank | sign |
| [QP2](#qp2-look-of-the-anomalies) | Qadim the Peerless | Adds look wrong | model |
| [D1](#d1-explosion-of-the-bomb) | Dhuum | No explosion of the bomb | effect |
| [D2](#d2-soul-split) | Dhuum | No animation of the soul split | effect |
| [M1](#m1-mai-trin-despawns) | Mai Trin | She stays in the last phase | actor |
| [DA1](#da1-green-arrow-on-the-ground) | Dagda | The green arrow belongs on the ground | area |

## In general

### G1. Knocked players

- [x] **Wanted:** when a player is knocked (down, back, away, or otherwise thrown off their feet), the figure shows it.
- **Done:** arcdps writes knocks and fears as skills of its own (result 12), which are read into `Actor.controls`. The figure lies, flies or floats, with a star above the head (yellow knock, pink fear). Knocks that Stability stopped are left out.
- **Status before:** figures only know alive, downed and dead (`src/scene/actors/pose.ts`). Knocks are only counted for Cairn and Greer, from hits without stability (`src/encounters/mechanics.ts`).
- **Open question:** what the log says about a knock. Candidates: hits with the result `CrowdControl` (12, `src/evtc/statechange.ts`), the control buffs (stun, daze, fear, launch), and jumps of the path. Check that these are there in the local logs and since which arcdps build.
- **Needed:** a span "knocked" per actor in the replay model, and a pose for it (lying or staggering). The same data serves SL2.

### G2. Phases in the timeline

- [x] **Wanted:** correct phases on the timeline for the seven fights below.
- **Done:** a rule for each of the seven fights, after `docs/PHASES.md`.
- **How:** one rule per boss in `src/encounters/phases/` (most of those files are still empty), after the phases of Elite Insights (`GW2EIEvtcParser/LogLogic`). Helpers: `healthPhases`, `phasesFrom` and `timeAtHealth` in `src/replay/build/phases.ts`. Without a rule, the fight is split where the boss is invulnerable. Each rule gets a test (`tests/phases.test.ts`).

| Done | Fight | Today (one log) | What the log offers | Rules file |
| --- | --- | --- | --- | --- |
| [x] | Dagda | none | health falls, buff 70516 while the Tormented are there | `later-strikes.ts` |
| [x] | Vloxx | none | health falls, the Aspects that come one after the other | `later-strikes.ts` |
| [x] | Cerus | none | health (Petrify at 80, 50 and 10 %), the embodiments | `raids-7-8.ts` |
| [x] | Sabir | none | health, the winds to the next platform (effect `072068C4…`) | `raids-7-8.ts` |
| [x] | Qadim | none | health, hydras, Apocalypse Bringer, wyverns, visits of the lamp | `raids-5-6.ts` |
| [x] | Qadim the Peerless | none | health, his casts that eat a pylon and drop magma (56329) | `raids-7-8.ts` |
| [x] | Twin Largos (Nikare) | **wrong:** "Phase 1 0–71, 2 74–250, 3 253–344", from the invulnerability of Nikare alone | invulnerability of both (Nikare and Kenut have their own), their health | `raids-5-6.ts` |

Also seen while checking, not part of the feedback: Xera only gets "Phase 1 62–120" in the log that was looked at.

## Spirit Vale

### V1. Green circle countdown

- [x] **Wanted (screenshot 4):** the green circle shows when it explodes.
- **Done:** a second circle inside fills until the green goes off.
- **Status before:** a plain green circle for its 6 s, deliberately not filling (`isGrowing: false` for `ValeGuardianDistributedMagic` in `src/encounters/spirit-vale.ts`).
- **Needed:** an inner area that fills until the end of the effect, or an outline that closes in, like the green circles of Cairn (`src/encounters/cairn.ts`).

### GO1. Debuffs of the dark orbs

- [x] **Wanted:** how often each player got the debuff of the blue expanding balls and areas is a column of the mechanics log.
- **Done:** column "Darkness", one for each time the buff is put on.
- **Status before:** orbs and their growing circles are drawn. No column for Gorseval.
- **Data:** buff and hit skill 31498 "Spectral Darkness". The log that was looked at has few of them (one player with the buff, 22 hits), so check in more logs whether applications or stacks are the right count.
- **Needed:** `Gorseval:` entry in `COLUMNS` of `src/encounters/mechanics.ts`.

### SA1. Bomb areas

- [x] **Wanted:** the areas of the bombs that players get are seen.
- **Done:** the areas were there, but the one of the timed bomb ended after 3 of its 4 s. Both now last as long as the buff, with an arrow above the carrier and an explosion at the end.
- **Status before:** the code draws them (`src/encounters/spirit-vale.ts`): time bomb 31485 with r 280 for 3 s, sapper bomb 31473 with r 180. In the log, 28 areas are built for 15 timed and 13 sapper bombs. So the data is there, but the user does not see them.
- **Open question:** why. Check in the replay at the times of the mechanics table: faint (opacity 0.3), hidden below the planks or the decks, or hidden by a setting. Also compare with the effect `SabethaSapperBombGroundAoE` (7 in the log), which is the area on the ground where a thrown bomb lands, and with the Sapper Bomb of the bandit sappers (31561).

## Salvation Pass

### SL1. Walls of the cave

- [x] **Wanted:** the arena is a cave, with walls around it.
- **Done:** the rock stands 2.5 m from the floor instead of 13.
- **Status before:** only scenery around the floor: toadstools and `cliffs` with holes (`src/scene/arena/raid-themes.ts`, Slothasor). The user sees no walls.
- **Needed:** closed rock walls along the edge of the walkable ground, as in `src/scene/arena/ura-wall.ts`. The outline comes from the arena picture of Elite Insights and the positions of players. The camera must still see into the cave (lower walls near the camera, or see-through).

### SL2. Mechanics log

- [x] **Wanted:** columns for the number of eaten mushrooms and the number of knocks and fears.
- **Done:** columns "Shrooms", "Knocked" and "Feared".
- **Status before:** no columns for Slothasor.
- **Data:** the poisonous mushrooms are gadgets (14940 health) with the state `demolish` when eaten. Who ate is not in the state: **open question** whether it is the nearest slubling (buff 34362) at that moment, or a cast or hit of its own. Fears and knocks: find the buffs and hits in the logs (see G1).

## Stronghold of the Faithful

### KC1. Growing circles are bubbles

- [x] **Wanted (first screenshot):** the expanding areas are areas on the ground, not bubbles.
- **Done:** Xera's Fury is a filling circle.
- **Status before:** Xera's Fury (buff 35103, r 550, on players) is drawn with `style: "dome"` (`addAttacks` / `adjust` in `src/encounters/stronghold.ts`). With several players at once this gives the orange half balls of the screenshot.
- **Needed:** a filling circle on the ground instead.

### X1. Port in the mechanics log

- [x] **Wanted:** being ported at Xera counts as a mechanic.
- **Done:** column "Ported".
- **Status before:** only a mark on the timeline (`portMarks`, buff 34997 "Hero's Departure", `src/encounters/mechanics.ts`).
- **Needed:** `Xera:` column with `gained([HEROS_DEPARTURE])`. Check that players who get it once per port are counted once.

## Bastion of the Penitent

### C1. Mechanics log

- [x] **Wanted:** "lifted" and the number of greens that each player took.
- **Done:** column "Greens". "Lifted" was there before and shows in logs with single hits.
- **Status before:** the column "Lifted" exists (hits of the greens on players without stability). **Check** why the user misses it: it needs a log with hits, and the table only shows the columns that were found. No column for greens taken.
- **Data:** the places, sizes and trigger times of all greens are known (`src/encounters/cairn.ts`). "Taken" is a player inside of a circle at the moment it triggers.

### MO1. Expanding ring

- [x] **Wanted (screenshot 2):** the expanding ring of the Mursaat Overseer is not shown.
- **Done:** the ring is not drawn any more.
- **Status before:** the doughnut of `MursaarOverseerShockwave` (r 1800, every 3 s), in `mursaatOverseer` in `src/encounters/bastion.ts`.
- **Needed:** remove it. Also make sure that the generic shapes of the effects do not draw it then (keep the GUID in `effects` of the module). Update the Mursaat section of `docs/KNOWLEDGE.md`.

### S1. Tank indicator

- [x] **Wanted:** a purple sign above the head of who tanks Samarog.
- **Done:** purple diamond over who holds buff 37868.
- **Status before:** nothing. Signs above heads exist (`player.marks`, `src/scene/effects/head-marks.ts`).
- **Open question:** how to tell the tank. The log has no such flag. The buff 37868 "Fixate: Samarog" is a candidate, but it is his special fixation. Other ways: whom he looks at and hits, or the highest toughness of the squad. Verify over several logs. Solve together with QP1.

### S2. Bubble in the add phases

- [x] **Wanted (screenshot 3):** while he is in the western recess and Guldhem and Rigom fight, a large bubble surrounds Samarog.
- **Done:** a dome of 420 while he has buff 762. The size is a guess.
- **Status before:** nothing around him. His invulnerability (buff 762) is known for these times, the spears of the recess are drawn.
- **Needed:** a dome around him while he has 762, like the Invulnerable Barrier of Greer (`src/encounters/greer.ts`). Size estimated from the model.

## Mythwright Gambit and Key of Ahdashim

### CA1. Mechanics log

- [x] **Wanted:** columns for the uses of the sword, the collected swords and the collected shields.
- **Done:** columns "Sword", "Swords" and "Shields".
- **Status before:** no columns for Conjured Amalgamate.
- **Data:** sword use is the cast Conjured Slash 52325 (some are cancelled and have no effect `2276474B…`, count only those with the effect). Collected swords are buff 52667, collected shields 52754: count the gained stacks, not only the first application.

### L1. Areas before the bubbles

- [x] **Wanted:** the areas that put players into a bubble are shown, not only the bubbles afterwards.
- **Done:** a filling circle for effect `CF2C0CD6…` and a burst for `50AE5083…`. The size of 110 is a guess.
- **Status before:** only the bubble (buff 51755, `src/encounters/mythwright.ts`).
- **Data:** Nikare casts 52477 "Aquatic Detainment" (10 times in the log). In the 4 s after it, his effects on the ground are `CF2C0CD6…` and `50AE5083…` (58 each) and `8354F33C…` (10). None of them is in `effects.json`. Find which one is the warning, and its size from where players were caught.

### L2. Water tornados

- [x] **Wanted:** the water tornados of Kenut.
- **Done:** a column of water follows each missile of Aquatic Vortex.
- **Status before:** nothing of their own.
- **Data (to verify):** the missiles of Kenut with skill 52130 "Aquatic Vortex" (38 in the log, some fly for 10 s) have no look, so they are at most a glow. His cast 53018 "Sea Swell" with the effects `9C184036…` and `C9AB077E…` is another candidate. Check which one it is in the game.
- **Needed:** a model of a turning water column that follows the missile.

### Q1. Hydra attacks look like fire fields

- [x] **Wanted (screenshot 1):** what the hydras do is an attack that comes and goes, not burning fields that stay.
- **Done:** the breath of the hydra, drawn as fire before, is a short blast. If the screenshot meant other patches, this entry is open again: the fire circles near Qadim are his own.
- **Status before:** large orange patches in the style "fire" around the hydra. `src/encounters/qadim-attacks.ts` uses this style for effects and for the Elemental Breath.
- **Open question:** which effect the patches of the screenshot are. Candidates during the hydras: `817CC1F6…`, `04FFA412…`, `4214206B…`, `52D6A89C…`, `3B3260F0…`, and casts 52941 "Fiery Meteor", 53013 "Fireball", 52520 "Elemental Breath".
- **Needed:** show them as a short strike (warning, then a burst), not as a field.

### AD1. Projectiles that destroy pillars

- [x] **Wanted:** her projectiles that fly at the pillars and destroy them are shown.
- **Done:** a stone flies from her to each effect `AdinaPillarDestroyedByProjectiles`. The flight is made up, the log only has the hit.
- **Status before:** not shown. The pillars only change their state.
- **Data:** effects `AdinaPillarDestroyedByProjectiles` (24) and `…0ms` (31) are in the log, at the places of destroyed pillars. She casts 56648 "Boulder Barrage", which has 53 missiles. Check whether these missiles fly to the pillars (they may be drawn too small to see) or whether the flight has to be made from her to the effect.

### QP1. Tank indicator

- [x] **Wanted:** a purple sign above the head of the current tank of Qadim the Peerless.
- **Done:** purple diamond over who holds buff 56510.
- **Status before:** nothing.
- **Open question:** as S1. The buff 56510 "Fixated" is on players in the log, check whether it is the tank or another mechanic.

### QP2. Look of the anomalies

- [x] **Wanted:** the adds look more like the Vale Guardian.
- **Done:** violet body of the guardians that the Vale Guardian splits into.
- **Status before:** Entropic Distortion (species 21973) is a smooth white ghost (`src/scene/actors/bosses/peerless.ts`).
- **Needed:** a slim humanoid body like `vale-guardian.ts`. Check the model in the game files (read only) for shape and colors.

## Hall of Chains

### D1. Explosion of the bomb

- [x] **Wanted:** when the bomb of a player goes off, there is an explosion.
- **Done:** burst, ball of fire and shockwave where the player is when buff 47646 ends. The size of 240 is a guess.
- **Status before:** only the countdown above the head (`addBombs` in `src/encounters/hall-of-chains.ts`).
- **Data:** end of buff 47646. No effect of the game marks it in the log, so it is made at the end of the buff: a burst with a flash at the player's place. **Open question:** its size (wiki, Elite Insights).

### D2. Soul split

- [x] **Wanted:** an animation when the soul of a player splits off.
- **Done:** a burst and a braided strand between body and soul at both ends of Mortal Coil. No soul split is visible in the log, so the look is made up.
- **Status before:** the player just flies 45 m above the floor, with the pillar of light in the middle.
- **Data:** buff 48281 "Mortal Coil" starts and ends it. The split is at the green circle of a reaper.
- **Needed:** for example a ghostly copy that rises from the body while the body stays, and a flash on return.

## Strikes

### M1. Mai Trin despawns

- [x] **Wanted (screenshot 5):** in the last phase Captain Mai Trin is gone.
- **Done:** she is gone from the time she gets buff 762.
- **Status before:** her figure stays in the arena while the Echo of Scarlet fights. `src/encounters/cantha.ts` even treats 23826 (Mai Trin later) as a boss.
- **Needed:** end her presence when she is defeated. Check in the log what tells it: untargetable, a buff, or the change of species.

### DA1. Green arrow on the ground

- [x] **Wanted (screenshot 6):** Shooting Stars is only an arrow that lies on the ground.
- **Done:** a flat arrow on the floor from Dagda to the target. The arrow above the head is gone as well.
- **Status before:** a green arrow above the target and a standing link of kind "arrow" from Dagda to it (`showStars` in `src/encounters/observatory.ts`), which looks like a ramp through the squad.
- **Needed:** a flat arrow on the ground from Dagda towards the target. **Open question:** whether the sign above the head stays, the game marks the target (to ask the user if unsure).

## Suggested order

Mechanics before looks, raids before strikes.

1. Small and clear: KC1, MO1, V1, X1, CA1, C1, GO1, M1, DA1.
2. Phases: G2, one fight after the other.
3. Needs research in the logs: SA1, L1, L2, AD1, Q1, S1 and QP1, S2, G1 and SL2.
4. Looks: D1, D2, QP2, SL1.
