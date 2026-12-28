# Gaps in the replay

What is still open. Finished gaps are removed; what was found out about them is in `docs/KNOWLEDGE.md`.

## Skipped fights

These are not needed. Nothing is worked on or listed as a gap for them; what is already built stays.

- Spirit Woods (Spirit Run; the log is named "Ethereal Barrier")
- Bandit Trio
- River of Souls
- The statue fights: Broken King, Eater of Souls, Eyes

## How to work on an entry

- Read `docs/KNOWLEDGE.md` first. Check in real logs that a thing is there, and only as long as it is there in the game.
- Look at the result in the replay, from the player and the arena camera, and over time.
- `npm run check` and `npm test` must pass. Commit each gap on its own.
- Remove an entry from this file when it is done.
- Write what was found out into `docs/KNOWLEDGE.md`, and refresh the pictures in `docs/bosses/` if a model or arena changed.
- No models, textures or maps of the game go into the project.

## Open

- **Xera, phases:** in the log that was looked at, the timeline only has "Phase 1 62–120".
- **Cairn, "Lifted":** the user missed the column. It is there for logs with single hits; why it was not seen is not known.

## Challenge mode audit

Taken from `docs/CM_AUDIT.md`. Its findings were not re-checked in logs and no videos were watched. On 2026-12-27 they were compared with the code, and what had been done since is left out. Sizes and ids are those of the audit. Some gaps are in normal mode too.

### Causes shared by many effects

- **Areas on agents and turned areas:** `scripts/lib/elite-insights.mjs` sets `onAgent` and the turn only if the connector is written inside the decoration call. Decorations from helpers, casts and buffs are not extracted, radii that are multiplied by a scale come out as 0 or as a fixed size, and an effect without an entry of its own borrows that of another boss.
- **Attacks of minions are hidden:** `replay/build/shapes.ts` counts every effect of an agent with a master as a player skill, so the setting for player skills hides it. The kind of the owner should decide.

### Raids

- **Cairn (CM), countdown:** buff 38098 (10 stacks, one per second, then a forced dash) is not shown. `player.countdowns` can hold it.
- **Samarog (CM), Spear Return:** the warning `E4ECA9E294BDAC46A18ABC7537E21332` (138 at once, 2 s) is not drawn.
- **Samarog:** fixation tethers and the stun area of Anguished Bolt (Guldhem) are missing.
- **Keep Construct (CM), border:** the outer edge that pulses for the whole fight is missing. Its radius (about 1000–1100) is a guess and has to be measured.
- **Dhuum, Ender's Echo:** actor 19628 has no ring (r 120), and the players that it holds (buff 49125) are not marked.
- **Dhuum, links:** shackles (47335, 48591, 48042) and the fixation of the messenger (47702) have no tether.
- **Dhuum, own soul:** the soul that a player has to collect (gadget 59513 "Your Soul", buff 48773) has no marker, tether or countdown.
- **Conjured Amalgamate (CM):** the beams of the scepters (missiles 51937) can hardly be seen, and Locked On (buff 53075) is not marked.
- **Twin Largos (CM), Aquatic Domain:** the circle that wipes a platform (r 800, grows for about 5.7 s) is missing.
- **Twin Largos, Sea Swell (53018):** the shock wave (r 1200, after 960 ms, 3 s) is missing.
- **Qadim (CM), Pyre Guardians:** the burning area around them (skill 51879, about r 240) is missing.
- **Qadim the Peerless (CM), safe circle:** effect `1BB84634` (7 s, about r 150) in the south is missing. It belongs to a helper gadget (species 56378 or 50542, 14940 health) that is kept as a hostile stone.
- **Qadim the Peerless, meteors:** a meteor that Unleash destroys (effect `30E3BE75`) is not shown, and the golden orbs (`ED04DA4F`) can hardly be seen.
- **Sabir (CM), minor:** the slow revive (buff 56294, 6 s) on downed players is not shown.
- **All bosses:** the replay does not say that a log is a challenge mode (Elite Insights: more than 23 million health for Adina, 32 for Sabir, 48 for the Peerless).

### Mount Balrior

- **Decima, thunder:** the spreading circles (`BDF70822`, r 285) are not drawn on the players.
- **Decima, areas:** the Aftershock circles (`B4381223`, `FBABC667`, r 200 to 320 by distance) and, in the CM, the Sparkwave cone of the Transcendent Boulder (r 6000, 120°, 1.8 s) are missing.
- **Decima, order and rings:** Foreshock shows its three areas at once instead of one after the other (right 700 ms before the front, left 1967 ms). Seismic Crash and Reposition show one ring instead of 6 (from 300 in steps of 140). Fluxlance has no order numbers 1 to 5.
- **Greer:** the number on a green player (2 or 3) and Aura of Corruption are missing.
- **Ura (LCM):** the warning of Ventshot Pressure Release (`CE91D2D4`) and its circle (r 225) are missing.

### Vloxx (CM and LCM)

- **Stacks:** Ascension (80368) and Empowered (81002, 80608) are hidden, as `hud/buff-row.ts` drops buffs longer than an hour.
- **False failure:** a "failed" circle (`#454b1b`) shows at every Ascension's Sacrifice.
- **Orbs:** the Ascension orbs on the ground (44 gadgets of species 50542) are not shown.
- **Warnings:** the half circles (`A5962B65`, 180°), the sword swings (`40EF37BF`, `B4868841`, `F2485AEE`) and the shock waves of the teleport (Annihilating Orb: 4 pulses to 1200; 1850 at the blue shields) are missing.
- **Sizes:** the cone of Thousand Strikes is wrong, the areas of the ports of Slice Through Reality have no radius (220), and orbs and red circles are not to scale (180 to 240, 240, 200).
- **Shield and fixation:** the blue shield needs a red ring during the Visions, and Fixation (34508) can hardly be seen.
- **Minor:** the red ring of Cosmic Bulwark (`4CAB3D62`), and the final form with its enrage timer.
- **To check:** whether the hitbox ring shows while he is invulnerable by buff 80608 (not in the list in `replay/build/borders.ts`).

### Strikes

These were found by reading code only, not in logs.

- **Aetherblade Hideout:** the bomb puzzle of the CM (buffs 67820, 67868, 67871, 67852, 67858, 67948; rectangles 2000 × 320); the spread of Kaleidoscopic Chaos (r 300 CM, r 200 normal); the Electric Blast circles (size 0); the Torment Wave shock wave (to 1200); Focused Destruction (green, r 165, likely missing); the cones of Nightmare Fusillade and the line of Heartpiercer. Death beam phantoms are not checked.
- **Xunlai Jade Junkyard:** Death's Hand is r 380 in the CM, not 300; the Sanctuary Prisms are missing; Reanimated Antipathy has a body only; the stack of Power of the Void is not marked. Drop and pool of the CM are not checked.
- **Kaineng Overlook:** the tether of the sniper ricochet; the numbers of Target Order; the size of Dragon Slash Wave (cone r 1200, 160°); the cones of Fall of the Axe (r 480); Shared Destruction (green, r 180); the moving circle of Storm of Swords.
- **Harvest Temple:** the Void Pool puddles (selection r 400 or 300, placed r 400 for 240 s or 24 s); the spread of Targeted Expulsion (r 300 or 240); the greens of Share the Void (r 180) with success and failure; the sizes of Void Explosion and Influence of the Void.
- **Old Lion's Court:** the Boiling Aether fields and the cones of Thundering Ultimatum.
- **Cosmic Observatory:** the spread of Demonic Fever (r 285); in the CM the Shared Destruction greens (r 160) and the tether of Purifying Light and Soul Feast; Rain of Comets is likely turned by 90°; the marks of Target Order and Lost Control.
- **Temple of Febe (LCM):** the stacks of Empowered are only in the buff row. The permanent embodiments are not checked.

### Never seen in a log

- The "Blues" of Mursaat Overseer, and Orbital Sweep and Gravity Wave of Cairn.

### Suggested order

1. What misleads: the false failure circle at Vloxx, and the hidden attacks of minions.
2. The shared cause in the extraction of effects, as it may settle many entries at once.
3. Core mechanics of challenge modes: Cairn countdown, Vloxx stacks, Aquatic Domain, the safe circle at the Peerless, Harvest Temple puddles, the Aetherblade bomb puzzle (needs a log).
4. The rest.
