# Gaps in the replay

Only what is still open. Remove an entry when it is done.

Found by reading code, not checked in logs. Sizes and ids are those of Elite Insights. Some gaps are in normal mode too.

## Reported on 31 December

- **Mursaat Overseer:** the blue tiles of the CM are not in logs. They follow from the fixed times and from where a player stood at the explosion, so who died in it has none shown for that time.

## Causes shared by many effects

- **Not read from Elite Insights:** areas that follow a cast or a buff instead of an effect, shock waves and rings (`AddShockwave`, `AddContrenticRings`), and sizes that depend on the skill or the mode. `scripts/lib/elite-insights.mjs` skips them, so their effects only glow.
- **Borrowed areas:** an effect without an entry of its own takes the first area of another boss. Its size can be wrong, as bosses use the same effect in different sizes.

## Mount Balrior

- **Decima, to check:** that she strikes with the right hand for Mainshock, spins for Earthrend and holds up both arms for Flux Nova is chosen by the length of the movement and the time of the hits, not seen. How she moves when conduits appear (74805, 75015, 75311, CM 75691) and for the pulses of the last phase (74816, CM 75508, 75568) is not known.
- **Conjured Amalgamate, to check:** the fire in its cracks is only after one picture, as the model of the game has none. Its flying swords, shields and scepters still have our own shapes. The sweeps and the stun of the model are left out, as no log has them.
- **Greer:** Aura of Corruption is missing.
- **Ura, to check:** that she aims with the pod for the geysers near players (74640, 74811) and how she moves for Pressure Blast are chosen by the length of the movement, not seen.
- **Ventshots:** they have no movements of their own for their attacks, as no local log is of the challenge mode.

## Vloxx (CM and LCM)

- **Stacks:** Ascension (80368) and Empowered (81002, 80608) are hidden, as `hud/buff-row.ts` drops buffs longer than an hour.
- **To check:** the circle of a failed Ascension's Sacrifice follows Elite Insights, but nobody failed it in our log.
- **Orbs:** the Ascension orbs on the ground (44 gadgets of species 50542) are not shown.
- **Warnings:** the sword swings (`40EF37BF`, `B4868841`, `F2485AEE`) and the shock waves of the teleport (Annihilating Orb: 4 pulses to 1200; 1850 at the blue shields) are missing.
- **Sizes:** the areas of the ports of Slice Through Reality have no radius (220), and orbs and red circles are not to scale (180 to 240, 240, 200).
- **Shield and fixation:** the blue shield needs a red ring during the Visions, and Fixation (34508) can hardly be seen.
- **Minor:** the red ring of Cosmic Bulwark (`4CAB3D62`), and the final form with its enrage timer.
- **To check:** whether the hitbox ring shows while he is invulnerable by buff 80608 (not in the list in `replay/build/borders.ts`).

## Guardian's Glade

- **Kela, to check:** which of the two Tantrum skills (79452, 79398) is which side, to which side she steps (79462, 79515), and the shout (79481) are chosen by the length of the movement, not seen. What she does when she is driven off at the end is not known.
- **Sizes:** the red arrow of the wave is estimated from a video. The area of the crocodiles' tackle (79443) is missing, as its size is not known.
- **Challenge mode:** the sand that pulls in and shrinks, and the rest of the challenge mode, are not checked, as no local log has it.
- **Burrow:** her body is under the ground up to 1.5 s before the disc of sand shows, as the disc follows the buff (79509).

## Strikes

- **Aetherblade Hideout:** the bomb puzzle of the CM (buffs 67820, 67868, 67871, 67852, 67858, 67948; rectangles 2000 × 320); the Electric Blast circles (size 0); the Torment Wave shock wave (to 1200); the line of Heartpiercer. Death beam phantoms are not checked.
- **Xunlai Jade Junkyard:** Death's Hand is r 380 in the CM, not 300; the Sanctuary Prisms are missing; Reanimated Antipathy has a body only; the stack of Power of the Void is not marked. Drop and pool of the CM are not checked.
- **Kaineng Overlook:** the tether of the sniper ricochet; the numbers of Target Order; the moving circle of Storm of Swords.
- **Harvest Temple:** the sizes of Void Explosion and Influence of the Void.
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
- [ ] Kaineng Overlook: the bosses and the mech do not move like in the game for their attacks. The Enforcer has one blade, and the colors of the spirits are not checked against a clear picture of the fight
- [ ] Sizes and timing against the game. Elite Insights calls several of its ring sizes estimates
- [ ] Looks of Mai Trin, the prototypes of Old Lion's Court and the five arenas against real pictures
- [ ] Pictures in `docs/bosses/tool_pics` of the models of Minister Li and the prototypes

### Secrets of the Obscure

Cosmic Observatory (Dagda) and Temple of Febe (Cerus).

- [ ] Dagda, challenge mode: check the sizes, also of the shared green circle, and find attacks that only happen there. There are two logs, not looked at yet
- [ ] **Challenge mode logs** of Cerus
- [ ] The attacks of the Tormented (Claw Rush, Tornado of Torment) have no area on the ground. Elite Insights draws none either, so their sizes would have to be read from hits
- [ ] Sizes and timing against the game

## Never seen in a log

- Orbital Sweep and Gravity Wave of Cairn.

## Boss phases

- [ ] **Deimos:** the second row shows Demonic Realm. Is that wanted?
- [ ] **Keep Construct:** no number of orbs shows at a burn, as the logs tried only mark the orbs once per burn
- [ ] **Xunlai Jade Junkyard (Ankka):** "Phase 40-0%" shows twice, before and after the second ritual
- [ ] **Voice and Claw of the Fallen:** "Voice and Claw n" is in none of our two logs, only covered by a test
- [ ] **Whisper of Jormag:** no log to try the phases on
- [ ] **End of Dragons strikes:** tried on normal mode logs only. At Old Lion's Court the shared phases at the end of the challenge mode are only covered by a test

## Suggested order

1. Core mechanics of challenge modes: Vloxx stacks, the Aetherblade bomb puzzle (needs a log).
2. Shock waves and rings, as they are missing at many bosses.
3. The rest.
