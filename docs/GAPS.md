# Gaps in the replay

Only what is still open. Remove an entry when it is done.

Found by reading code, not checked in logs. Sizes and ids are those of Elite Insights. Some gaps are in normal mode too.

## Reported on 31 December

- **Mursaat Overseer:** in CM, the tile that lights up blue and has to be stood on is not shown. CM logs have no effect, gadget state or hit for it that could be found. A log with the time of a blue tile, and a picture of it, are needed.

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

### Icebrood Saga

#### All of them

- [ ] The sizes of the attacks are read from where players were hit. Compare in game
- [ ] Compare the models of Voice and Claw and Whisper of Jormag, and the five arenas, with real pictures. There is one of Voice and Claw (`docs/bosses/real_pics`), none of Whisper of Jormag
- [ ] Pictures in `docs/bosses/tool_pics` of the Voice and Claw models and of Whisper of Jormag

#### Boneskinner

- [ ] Crushing Cruelty: the circle is written from Elite Insights, our log has no cast to check it with
- [ ] Charge towards a torch (not cast in our log)
- [ ] Burning torches. The log says when a torch goes out (gadget state "off") but never when it is lit again, so a flame would often be wrong
- [ ] Barrage of the wisps in the Mechanics tab, if wanted

#### Fraenir of Jormag

- [ ] Effects whose meaning is open: `9451839B` (a row of warnings before Icequake), `81C9A66E` (stays for 4 s after it), `06D99BBB` (in front of it after a dagger strike)
- [ ] Frozen players in their block of ice, the bound ice elementals

#### Voice and Claw of the Fallen

- [ ] Teleport: who goes where
- [ ] The merged "Voice and Claw" with its breakbar is in none of our two logs
- [ ] Effect `B40BEE8C`, which stays for 10 s after Arrows of the Fallen: what it is is open

#### Whisper of Jormag

- [ ] Needs a log first. Elite Insights has sizes and times for nearly every attack: Spreading Ice, Lethal Coalescence, Chains of Frost, Ice Shatter, Ice Tempest, Falling Ice, Icy Slash, Vicious Slam, Slithering Rime

### End of Dragons

Aetherblade Hideout, Xunlai Jade Junkyard, Kaineng Overlook, Harvest Temple and Old Lion's Court.

- [ ] **Challenge mode logs** of any of the five: all of ours are normal mode. The challenge mode sizes are written from Elite Insights and untested, and attacks that only happen there have not been searched for
- [ ] Aetherblade Hideout, challenge mode: the three coloured bombs and their beams, the ferrous bombs
- [ ] Harvest Temple: the claw wave of the Void Obliterator was not looked at in a log
- [ ] Kaineng Overlook: the red circles during Dragon Slash Burst and the circle of the Enforcer in the middle, which have no look in Elite Insights
- [ ] Sizes and timing against the game. Elite Insights calls several of its ring sizes estimates
- [ ] Looks of Mai Trin, Minister Li, the prototypes of Old Lion's Court and the five arenas against real pictures
- [ ] Pictures in `docs/bosses/tool_pics` of the models of Minister Li and the prototypes

### Secrets of the Obscure

Cosmic Observatory (Dagda) and Temple of Febe (Cerus).

- [ ] Dagda, challenge mode: check the sizes, also of the shared green circle, and find attacks that only happen there. There are two logs, not looked at yet
- [ ] **Challenge mode logs** of Cerus
- [ ] The attacks of the Tormented (Claw Rush, Tornado of Torment) have no area on the ground. Elite Insights draws none either, so their sizes would have to be read from hits
- [ ] Sizes and timing against the game

## Never seen in a log

- The "Blues" of Mursaat Overseer, and Orbital Sweep and Gravity Wave of Cairn.

## Boss phases

- [ ] **Deimos:** the second row shows Demonic Realm. Is that wanted?
- [ ] **Keep Construct:** no number of orbs shows at a burn, as the logs tried only mark the orbs once per burn
- [ ] **Xunlai Jade Junkyard (Ankka):** "Phase 40-0%" shows twice, before and after the second ritual
- [ ] **Voice and Claw of the Fallen:** "Voice and Claw n" is in none of our two logs, only covered by a test
- [ ] **Whisper of Jormag:** no log to try the phases on
- [ ] **End of Dragons strikes:** tried on normal mode logs only. At Old Lion's Court the shared phases at the end of the challenge mode are only covered by a test

## Suggested order

1. What misleads: the false failure circle at Vloxx, and the hidden attacks of minions.
2. The shared cause in the extraction of effects, as it may settle many entries at once.
3. Core mechanics of challenge modes: Vloxx stacks, the Aetherblade bomb puzzle (needs a log).
4. The rest.
