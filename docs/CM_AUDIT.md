# Challenge mode audit (2026-12-27)

Which challenge mode mechanics the replay shows. Written by one agent per group from local logs, Elite Insights and guides. Findings are not re-checked. No videos were watched. Part E is from code only. Part F is Vloxx. Times and log names refer to the local logs.

---

# CM audit A: Keep Construct, Cairn, Mursaat Overseer, Samarog, Deimos

Method: EI source (LogLogic/Raids/RaidWings/W3, W4), our replay as data for CM and NM logs, screenshots (folder a/), guides (hardstuck.gg, dulfyreborn.net; wiki refused fetches). No video was watched. Times are seconds in our replay.

## Keep Construct CM (hardstuck: the only difference is that the pulsing border of the core phase stays for the whole fight)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Pulsing arena border for the whole fight | MISSING | No code in encounters/stronghold.ts; no shape or effect in CM log 20261012-211653. No CM-only effect over 7 CM vs 7 NM logs stands for it. Guide only. Player positions support a smaller space: CM p99 radius at most about 950 from the middle, NM up to 1149 (arena radius in special-plans.ts is 1236); suggestive, not proof. | Draw an outer danger ring in CM. Radius must be measured first (about 1000-1100 is a guess) |
| Blades, Xera's Fury, Tower Drop, phantasms, core and rifts, orbs, statues | SHOWN (same as NM) | shapes in 20261012-211653 (77 blade pies, 20 fury domes, 4x r400), 12 statue fixtures. Core phase not in that log, not re-checked | - |
| Hail of Fury (both modes) | SHOWN | 120 warnings r150 from 207 s | - |

## Cairn CM
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Countdown (buff 38098, 10 stacks, one per second; forced dash at 0) | MISSING | All 10 players have it in all 5 CM logs, none in NM. Nothing over heads in screenshot a/cairn48.png (20261008-185522). cairn.ts does not use it. In the data stacks run 10..0 and restart at each dash | Fill player.countdowns from buff 38098 (mechanism exists, hall-of-chains.ts:105, hud/labels.ts) |
| Orange teleport fields (both modes) | SHOWN | 54 circles r90 = effect 7798B97E | - |
| Green circles | SHOWN | 37629/38074/37673/37642 at their times; same as NM. Player count of a green is not shown (both modes) | - |
| Shared Agony, Meteor Swarm | SHOWN | r200 circles, 135 missiles | - |
| Petrify at 99 Unseen Burden | NOT CHECKED | no occurrence looked for; status only, no area | - |
| Orbital Sweep, Gravity Wave | NOT CHECKED | in no sample log (EI Cairn.cs draws them, our code follows) | - |

## Mursaat Overseer CM (30M vs 22M HP, Jade Soldiers about double HP)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| HP of boss and soldiers, more scouts | SHOWN | 30,000,000 / 475,000 from the log | - |
| Spike tiles (4, 7, 10, 12, faster in CM) | SHOWN | spikes fixtures 20261120-195521: groups at 15.5..164 s; a/mo60.png | - |
| Claimed tiles, shockwave, scout shield and explosion, Protect | SHOWN | grates, 55 shockwaves, 6 domes, 4x r1200, dome at 59 s | - |
| "Blues": four tiles every 30 s, death outside (hardstuck only) | NOT CHECKED (no trace) | no CM-only effect (5 CM, 4 NM logs), no extra gadget state, no extra damage skill 37000-39000. Claim is not confirmed by any log | Confirm in game before building anything |

## Samarog CM (40M vs 30M; no new mechanics, but spears every 5 s, greens from start)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Spear Impact every 5 s with red warning, pulses | SHOWN | 20261126-223846: 80 warnings DB716FE8 at 5, 10, 15 s; 15 spears alive at 64 s | - |
| Spear Return warning (red arrows) | MISSING | effect E4ECA9E294BDAC46A18ABC7537E21332: 138 at once, 2 s, at 65, 130, 195, 260, 325, 390 s; spears vanish 68.6 s. In all 5 CM logs, none of 5 NM. a/sam66.png shows no arrows. Meaning inferred from timing and guide | Give it a shape in bastion.ts (arrow/line per effect, rotation is logged) |
| Spear Return missiles | SHOWN | 138 missiles 38180 from 68.6 s | - |
| Big and small green | SHOWN | 22 + 22 circles r300 / r80, from 2 s | - |
| Extra spear on the big green player; player immobilized | PARTLY | spear appears; no warning is known; immobilization not marked | minor |
| Shockwave, spear wall of the recess, splits, Brutalize | SHOWN | 14 rings, palisade, 5 phases | - |
| Fixation lines, Anguished Bolt area (both modes) | MISSING | links []; only missiles. EI draws fixation tethers (Samarog.cs) | tethers from fixation buffs |

## Deimos CM
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Saul stays shackled: no safe dome against Mind Crush | PARTLY (wrong) | deimos.ts addMindCrush draws SAFE_DOME for every cast. CM 20261005-184635: 4+ domes (65, 140.5, 186.7, 220.4 s), Saul D'Alessio only appears at 296 s, players are 180-1100 away at 145/192/225 s; a/dei188.png shows the dome. EI Deimos.cs draws it only if Saul is there | Draw it only if Saul (17126) is present at the cast |
| Who protects the squad instead (block / player skill) | NOT CHECKED | guide: somebody has to block; no area known | - |
| No Unnatural Signet in CM | SHOWN | follows the log | - |
| Annihilate, oil 200-1000, hands, tears, green teleports, demonic realm, bonds, Saul phases, last phase shock waves | SHOWN | shape and actor counts in 20261005-184635 | - |

## Gaps in order
1. Deimos CM: false safe dome at every Mind Crush (actively misleading).
2. Cairn CM: Countdown not shown (the main CM mechanic).
3. Samarog CM: Spear Return arrows not drawn.
4. Keep Construct CM: permanent pulsing border not drawn (radius to be measured).
5. Both modes: Samarog fixation tethers and Guldhem stun area.
Unconfirmed: Mursaat "Blues"; Cairn Sweep and Gravity Wave never seen in a log.

---

# CM audit B

Evidence comes from our replay built as data (scripts in cm/b), screenshots of our replayer (cm/b/*.png), EI source and guides. The wiki answered 403 and no video was watched. EI's own combat replay was not screenshotted.

## Soulless Horror CM (logs 20261102-200555; normal 20261111-201053)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Extra ring falls at the start (4 falls, floor down to 750) | SHOWN | ring gadgets off at 2.6, 17.5, 43.5, 80.5 s; 4 warning rings; EI SoullessHorror.cs destroyedRings; shot sh1.png | nothing (KNOWLEDGE only names 90/66/33) |
| Flesh Wurms respawn | SHOWN | new actor at the same spot (dies 15.8 s, back 50.8 s); all leave with the ring | - |
| Faster Necrosis | SHOWN | buff of the log (player buffs) | - |
| Attacks, walls, scythes, rifts, fixation | SHOWN | shape counts match normal per time | - |

## Dhuum CM (20261019-202355; normal 20261218-161625)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Ender's Echo | PARTLY | actor 19628 moves, own look (shot dh1.png); EI Dhuum.cs:643 draws a red circle r120, we draw none | ring under the Echo |
| Picked up by the Echo (buff 49125, 492 applications) | PARTLY | only the logged positions, no mark of who is held | mark/tether |
| More boss health, weaker Reaper healing | SHOWN | log health | - |
| Death Mark zones, Greater Death Mark, Cull cracks, Slash cone, greens, bombs, superspeed orbs, pillar | SHOWN | shapes 450/300/220x40/850x60/240, 9 countdowns, shot dh2.png | - |
| Shackles (both modes) | MISSING | buffs 47335/48591/48042 present, links = 0; EI Dhuum.cs:832-839 | links in the dhuum module |
| Messenger fixation tether (both) | MISSING | buff 47702 x18, links = 0; EI Dhuum.cs:672 | link |
| Soul split: own soul to collect, 10 s deadline (both) | MISSING | gadget "Your Soul" 59513 in log, not an actor; buff 48773 x14; EI Dhuum.cs:842-857, 1026 | soul marker, tether, countdown |

## Conjured Amalgamate CM (20261003-202522; normal 20261028-221057)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Scepter beams on a player | PARTLY (hardly visible) | 562 missiles 51937 from 4 scepters at 95-106, 145-156, 195-206 s, no look, so small lights of a friendly source (skill-lights.ts:128-137); not visible in ca2.png at 148 s | draw a real beam scepter to target while the missiles run |
| Locked On (buff 53075, who is targeted) | MISSING | 3 applications of 10 s at 84, 134, 184 s; nothing in src uses it | mark on the player, message |
| Arms stay shorter | SHOWN | follows the arm states/attack targets (rings r250 16x vs 15x) | - |
| More conjured swords/shields | SHOWN | 46 swords and 31 shields vs 32 and 21 | - |
| Smash, tremor, junk, wall, ruptured ground, shields | SHOWN | shape counts | - |

## Twin Largos CM (20261003-203748; normal 20261024-205703)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Aquatic Domain (platform wipe at 80/60/40/20 %) | MISSING | 4 casts each by both (cast bar shown), no shape; EI TwinLargos.cs:298,318 circle r800 growing over the cast (about 5.7 s); shot tl1.png at 106 s | growing circle r800 around the caster |
| +10 % health, barrier | SHOWN | 19.2M / 17.5M, barrier track | - |
| Sea Swell shockwave (both modes) | MISSING | 8 casts in CM log, no shape; EI TwinLargos.cs:323 wave r1200, 960 ms delay, 3 s | shockwave style |
| Jet, bubble, tidal pools, sinking platforms | SHOWN | shapes | - |
| Vapor Rush, Aquatic Vortex tornadoes, Geysers, Cyclone Burst (both) | NOT CHECKED | hit in the log; no ground shape, unknown effects may be glows; EI does not draw them | check separately |

## Qadim CM (20261220-185437, 20261113-204333; normal 20260728-173628)
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Incineration orbs (540 middle, 180 corners) | SHOWN | 110 + 330 circles; EI Qadim.cs:494 | - |
| Pyre burns those nearby | MISSING | skill 51879 hits at up to 243 inches from a pyre (19 hits, one outlier); no circle at pyres; shot q1.png | circle about r240 around Pyre Guardians in CM |
| Platforms destroyed instead of lava | SHOWN (data only) | triangle states warning/destroy/rebuild from the gadgets; the look in the late fight not screenshotted | - |
| No updraft, falling kills | SHOWN | life and paths of the log | - |
| Riposte after every shockwave | SHOWN | log casts; 1 cast at 114 s of 20261113 has the r2200 circle | - |
| Riposte hits in 20261113 (mechanic "NoCC Attack" 10) | NOT CHECKED | counted per player hit | - |
| Fiery orbs also in legendary phases | SHOWN | 516 circles r240 (D3D9E944) | - |
| Stronger lamp enemies | SHOWN (nothing to draw) | - | - |
| Lamp walls | NOT CHECKED | 24 CM vs 40 normal fixtures, differs by log (real vs guessed walls) | - |

## Gaps in order
1. Twin Largos: Aquatic Domain circle missing (CM only, wipes the platform).
2. Conjured Amalgamate: Locked On not marked and scepter beam hardly visible.
3. Qadim: no burning radius around pyres.
4. Dhuum: soul split souls, shackles, messenger tethers missing (both modes).
5. Dhuum CM: Ender's Echo has no radius and held players are not marked.
6. Twin Largos: Sea Swell shockwave missing (both modes).

---

# CM audit C: Cardinal Adina, Cardinal Sabir, Qadim the Peerless

Basis: 5 CM and 4-5 normal sample logs per boss (our replay built as data), EI source (W7/Bosses/*.cs, EffectGUIDs.cs), screenshots, GuildJen Wing 7 guide (https://guildjen.com/the-key-of-ahdashim-wing-7-raid-guide/) and web search. The wiki returned 403. No video was watched. Times are seconds in the named log.

## Cardinal Adina CM
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Quantum Quake with 3 rays (56381) | SHOWN | Only in CM casts; 20260821-105127 has 9 rectangles 1100x60 and 9 sand walls for 3 casts; effect D3D73542 as in KNOWLEDGE.md. EI Adina.cs angles 30/150/270 match | nothing |
| Ray timing and turn | SHOWN | 13.39 s cast, same in code and EI | nothing |
| Falling into the sand kills instantly | not a drawing item | Guide only; deaths follow the log | nothing |
| Destroyed pillar also removes its tile | SHOWN (data driven, not checked tile by tile) | Tiles are gadgets with logged states (adina.ts) | optional spot check |
| Pillar drops, mines, cones, sweeps, Perilous Pulse, Diamond Palisade, Terraform, Boulder Barrage, hands | SHOWN | Same effect GUIDs and casts in CM and normal; 20260821 shapes: 44 pillar choices, 89 mines, 96 cones | nothing |

No CM-only boss cast, hazard effect or actor was found besides the triple rays.

## Cardinal Sabir CM
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Repulsion bar with 5 pushing lines instead of 3 | SHOWN | Effects 31B12E47 (warning) and 12E47D99 (strike) come 5 at a time in CM (20261023-211750, 20260713-192611), 3 in normal; all are drawn. Screenshot at 20 s. Some hit positions of 56196 lie up to about 160 off a stripe, probably because players are already being pushed when sampled (not verified) | nothing |
| Paralyzing Wisps also on the main platform | SHOWN | Wisp 21955 at 29 s at (-11125,4328), the first platform, with its CM-only spawn missile 56232 | nothing |
| Downed players get a debuff that slows reviving (about 5-6 s) | MISSING (minor) | CM-only buff 56294, 6000 ms, applied as a player goes down (95.2 s 20260713; 106.5 s 20261023); not in buffs.json, no module uses it. That 56294 is this debuff is inferred from timing | add the buff (icon on the player) or a small cage around the downed |
| Larger break bars, more health | SHOWN | Bar and health come from the log | nothing |
| Tornadoes, storms, Fury, Tempest, Chain Lightning, updrafts | SHOWN | Same effects and casts in both modes; positions come from the log | nothing |

Not identified: effects 9A80C21A / 216922F6 (from species 21978) in one CM log of five at 224-230 s.

## Qadim the Peerless CM
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Safe circle in the south when a pylon is destroyed (the rest of the squad must stand in it) | MISSING | Effect 1BB84634, CM only, 7 s, anchored to a helper gadget (hp 14940, species id varies: 56378, 50542) at (1632, 8552), 3 per full fight (20260822: 160.0, 218.0, 279.4 s). 6-10 of 10 players are within 250 of it by +6 s in 11 of 12 cases in 4 logs. No shape there (checked in data). EI does not draw it | draw a white circle at the anchor of 1BB84634 for 7 s, radius about 150 (estimate from player spread; measure in more logs) |
| Stray stone at that place | wrong (side effect) | The same helper is kept as an actor in some logs (20260822, 20261110: it deals hits), side enemy, no name, present the whole fight; looks.ts:123 then gives a hostile stone. Seen in data and code, not in a screenshot | give it look "hidden" |
| Meteor that the lifted player destroys with Unleash | MISSING | Nothing in peerless.ts; screenshot at 184.6 s shows none. Data: Unleash casts at 184/247/307 s, effect 30E3BE75 (CM only, scale 3, high in the air at z about -2700 to -3000) at 184.4/246.7/306.9 s, currently only a generic spark. EI draws no meteor either | draw a meteor from pylon destruction until 30E3BE75 ending at that point, and an explosion there. Its path is not in the data found |
| 5 golden orbs for the other players | PARTLY | Orbs (ED04DA4F, CM only) are drawn as r60 white ring + r30 yellow at the right times (73 in 20260822), but in the Map screenshot at 178 s they are barely visible, pale and flat. No count of collected orbs apart from buff 56434 "Rebellious Power" in the player's buffs | make them clearly golden, glowing and above the floor; optionally show n/5 |
| Lifted player | SHOWN | Path rises about 1170 (z -662 to -1831) in data | nothing |
| 3 tornadoes circling the edge | SHOWN | Species 21987 x3, moving in the path, drawn with r450 (EI: 450); screenshots | nothing |
| Lightning hit leaves lasting fire | SHOWN | EFAC2FC0, CM only, r75 fire, 88 in 2 logs | nothing |
| Pylons, magma, Retaliation, Havoc, Ether Strikes, Rain of Chaos (210/420/680), Brandstorm, tethers | SHOWN | Same casts and effects in both modes, present in CM shapes | nothing |

## All three
The replay gives no sign that a fight is in challenge mode: the header shows only name, result, length and date (screenshots), and no CM flag exists in src. EI uses health: Adina > 23e6, Sabir > 32e6, Peerless > 48e6.

## Gaps in order
1. Peerless: CM safe circle in the south is not drawn (and a stray stone can stand there).
2. Peerless: the meteor and its destruction are not drawn.
3. Peerless: golden orbs hard to see.
4. No CM label in the replay (all bosses).
5. Sabir: revive debuff on downed players not shown.

Scripts and screenshots: cm/C/.

---

# Audit D: Greer CM, Godsquall Decima, Ura CM and legendary CM

Logs: Greer CM 20261101-162159 (normal 20261024-201731), Decima CM 20261101-163805 and the other 11 long CM logs (normal 20261023-202012), Ura CM 20260909-202805, LCM 20260827-204719 (normal 20260829-153734). Data = buildReplay output; pictures in work-D/. EI = EI source and its combat replay. The wiki answered 403; guides (silverhalf.github.io) describe little of CM. No video was watched.

## Godsquall Decima
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Chorus / Discordant Thunder spreads (285, on players and, in CM, on conduits), BDF70822 | MISSING (glow only; both modes) | EI replay at 37.5 s has orange circles, ours none (d_our37.png, d_ei37.png); effects.json Decima entry has no onAgent, so shapes.ts sends the anchored effect to sparks; CM log: 132 effects, 0 circles of 285. EI DecimaTheStormsinger.cs AddThunderAoE | add onAgent to the Decima shape |
| Aftershock moving circles (B4381223 CM, FBABC667 normal) | MISSING | 397 effects in CM, 137 s on, 0 shapes; EI draws unfilled circles of 200/240/280/320 by distance from Decima | draw in balrior.ts as EI |
| Transcendent Boulder Sparkwave cone (CM only) | MISSING | casts in 20260730 at 207.9 s, also 0903, 0906; no shape at cast start; EI: cone 6000, 120 deg, 1.8 s | add cone from the cast |
| Charged Ground (boulders, CM) | SHOWN (first stage, border 400) | 20260730 at 210 s; max stage occurs in none of the 12 logs: NOT CHECKED | |
| Sparking Reverberation 800 and field | SHOWN | 63.2 s, circle 800 | warning starts with the effect, not the cast |
| Earthfall | NOT CHECKED | cast only; no effect tied to it in our data, EI draws nothing | |
| Boulder arcs (Seismoelectricity, from guide) | NOT CHECKED | EI draws nothing, no missiles in log | |
| Foreshock CM (left, right, front) | PARTLY (both modes) | the three effects share one time; we draw all at once, covering the arena. EI sequences them: left 1967 ms, right from 700 ms before, then front | sequence by cast |
| Seismic Crash / Reposition rings | PARTLY (both modes) | one outline of 300 (borrowed look); EI: 6 rings from 300 in steps of 140 | draw rings |
| Mainshock CM slices | SHOWN | 0E938533 pie 1200/32 | |
| Earthrend ring, death zone 300 | SHOWN | 88A721E8, D8F954A4 | |
| Red ring 700 (CM buff) | SHOWN | 7 spans | |
| Fluxlance beams, CM buffs | SHOWN | 54 + 6 warnings, beam links | |
| Fluxlance order numbers 1-5 over heads | MISSING (both modes; 30 targets in CM log) | no overhead buff icons in src/scene; EI shows them | number over targets |
| Conduit walls, warnings, green arrow (CM buffs) | SHOWN | 389 / 389 / 32 links, minimap | |
| Conduit charge storms (CM buffs) | SHOWN | storm100 x51, storm200 x8; tier 400 did not occur | |
| Green orbs CM (90, 185, 285) | SHOWN | 24 and 1 shapes, sizes as EI | |

## Godspoil Greer
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Ereg's and Proto-Greerlings' attacks (sweeps, stomps, spores, miasma) | SHOWN | all 109 sweeps, 90 stomps, 1848 sporeblast effects have shapes (CM) | |
| Greens (Eruption of Rot, incl. 3-player green of CM) | PARTLY | circles 240 shown; the number of players needed (2 or 3) is not, EI shows it over the circle | number or icon |
| Plague Rot 200 | SHOWN | buff 74883 in greer.ts | |
| Rot the World AoEs, Blob of Blight, Rain of Spores, Cage, Ripples, Wave, Barrier | SHOWN | each effect has its shape, sizes as EI | |
| Blighting Stab of Empowering Beasts | SHOWN | indicator and damage 300 (beasts are minions, so counted as player skills, see below) | |
| Proto-Greer phases below 20 % | SHOWN | 9 Proto-Greerlings at 426, 524, 667 s with bodies (g_our.png, 434 s) | |
| Empowered stacks, reflected orbs | SHOWN as data | missiles 75154/75046, buffs in target frame | |
| Aura of Corruption | MISSING (known, both modes) | KNOWLEDGE.md | |

## Ura CM / legendary CM
| mechanic | verdict | evidence | what to do |
|---|---|---|---|
| Growing toxic fields | SHOWN | 2FCF8505 scale drives radius 492 upward (EI 480 + 12 per pulse) | |
| Sulfuric geysers 580, shockwave 3400 | SHOWN | 19 (CM) / 30 (LCM) | |
| Sulfuric target CM, pressure blast, bubble | SHOWN | 12/20 targets, 34/46 blasts, 42/55 bubbles = log counts | |
| Steam Prison, Slam, Propel, Titanspawn jump, Return | SHOWN | effects and casts; CM sizes 350/300 by health | |
| Fumaroller Breaking Ground star (DBFE3D3D) | PARTLY | drawn (u_our.png 192 s) but as a player skill, see below | |
| Mantle Grinder, Full Steam, Rock Smash, rocks, hot spots | SHOWN | ura.ts, effect counts match | |
| Legendary Ventshot (LCM): Stone Slam, snipe, eruption | SHOWN | 4 cones, 130 snipes, 12 eruptions | |
| Ventshot Pressure Release (LCM) | PARTLY | water splashes only; no warning circle (CE91D2D4, 5x, 1.24 s before) and no ground circle 225 (EI) | add circles |
| Rising Pressure tether | SHOWN | 23 beams (LCM) | |
| Bloodstone shards | SHOWN | 47 / 72 gadgets | |
| Shard carrier (Deterrence) | MISSING (both modes) | no overhead icon; EI shows one; only in buff row | mark the carrier |
| Geyser Hardened Crust / defiance | NOT CHECKED | not tested by selecting a geyser | |
| Acid Spray (LCM, once) | NOT CHECKED | missiles exist; EI draws nothing | |

## Found on the way (all bosses)
shapes.ts buildShapes counts an effect as a player skill if its source has any master. So effects of boss minions (Ura's Fumarollers: 3840 Breaking Ground lines in LCM; Greer's beasts) carry isPlayerSkill: the setting "Wells, symbols and fields of players" hides them, and hiding follows the anchor. Test the owner's kind instead.

## Most important gaps in order
1. Decima thunder spreads not drawn (one-line data fix).
2. Decima Aftershock circles not drawn.
3. Boulder Sparkwave cone not drawn (CM).
4. Decima Foreshock shows all three areas at once.
5. Minion attacks treated as player skills (Ura fumarollers vanish with the setting off).
6. Decima Fluxlance order numbers, Greer green player numbers, Ura shard carrier.
7. Seismic Crash rings; Ventshot Pressure Release warning.

---

# Audit E: bosses without a local CM log

All CM verdicts are BASED ON CODE ONLY (EI source at ei-src commit eec1bc0, src/data/effects.json, src/encounters). "NM data" means checked with our buildReplay on a normal mode sample log (scripts sh.ts, fx.ts, guids.py in this folder). No screenshots. The wiki answered 403; only search summaries were used.
EI paths below: LogLogic/Raids/RaidEncounters/...

## Causes shared by several gaps
1. scripts/lib/elite-insights.mjs sets onAgent only if `AgentConnector` stands in the decoration call. With `var connector = new AgentConnector(p)` it is missed, and shapes.ts then only sparks an anchored effect.
2. Same for `turn`: rotation applied in a later statement is lost.
3. Decorations made by helper functions, by cast events or by buffs are not extracted at all.
4. EI radii that are 100 or 400 times the effect scale are extracted as 0 or a fixed/borrowed size.
5. A GUID without an entry for this boss borrows the first entry of another boss.

## Aetherblade Hideout
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Mag Beam bomb puzzle (CM), bombs, colored target buffs 67820/67868/67871 and 67852/67858/67948 | MISSING | AetherbladeHideout.cs:328-348, :835; no code in cantha.ts; Ferrous bombs have no look | Rectangles 2000x320 at 30/120, 0/90, 60/150 degrees on buff holders; light them at PuzzleCirclesDetonation |
| CM death beam phantoms 25284/25287 | NOT CHECKED | in trash list, no look in scene/actors; EI draws nothing | Check in a CM log |
| Kaleidoscopic Chaos spread CM (BDF70822, r 300) | PARTLY | borrows Kaineng entry r 280 | own look r 300 |
| Kaleidoscopic Chaos spread NM (r 200) | MISSING | NM data: 21 effects, 0 shapes | same fix |
| Electric Blast (CM has other swipes incl. spirals) | MISSING (both modes) | NM data: 149 circles of size 0; EI :978 radius 100 growing with each | radius = 100 x scale |
| Ley Breach puddle 15 s / CM 30 s | NOT CHECKED | ours takes the end from the log (1.5 s if none) | verify in CM log |
| Torment Wave | PARTLY | indicator r 150 drawn, shockwave to 1200 not | ring |
| Focused Destruction green (r 165) | MISSING likely | borrowed Observatory entry has no onAgent; EI puts it on a player | cause 1 |
| Nightmare Fusillade cones, Heartpiercer line | MISSING (both) | cast-driven, :151-180, no code | areaAhead in cantha.ts |

## Xunlai Jade Junkyard
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Death's Hand spread circle r 380 in CM (NM 300) | PARTLY | ankka.ts HAND_RADIUS fixed 300 for buff 65661; XunlaiJadeJunkyard.cs:517 | 380 in CM |
| Death's Hand drop and pool (380, 33 s in CM) | PARTLY / NOT CHECKED | CM drop is 651CA363 (our `warning`, scaled), not 805E3CE2; pool only if 1A3957AD/176AD91C also come | verify pool in CM log |
| Wave of Torment CM (r 450, 5.6 s) | SHOWN by code | ankka.ts SKILL.wave, species 25289 | - |
| Devouring Void, Sanctuary Prisms | MISSING | prisms not drawn (KNOWLEDGE.md); buff 67751 only in buff row | prism circles |
| Reanimated Antipathy 24827 | PARTLY | body only | - |
| Power of the Void on Ankka | PARTLY | buff 65601 only in buff row | stack mark/message |

## Kaineng Overlook
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Sniper ricochet circle r 500 (CM) | PARTLY | circle extracted on agent; tether to the player missing (KainengOverlook.cs:322) | add link |
| Targeted Expulsion r 230 (CM) | SHOWN by code | own onAgent entry | - |
| Rain of Blades red r 240 (CM), Dragon Slash red puddles r 80 (CM) | SHOWN by code | own entries | - |
| Jade mines and projectiles (CM) | SHOWN by code | circle r 80 and generic missiles | - |
| Target Order 1-5 | PARTLY | buff row only, no number above head (EI overhead icons) | head marks |
| Dragon Slash Wave (cone r 1200, 160 deg) | PARTLY, wrong size (both) | NM data: pie 240x170 borrowed from Ai; scale 12 | radius 100 x scale |
| Fall of the Axe cones r 480 | MISSING (both) | cast-driven | areaAhead |
| Shared Destruction green r 180 | MISSING | NM data: anchored effect, 0 shapes | cause 1 |
| Storm of Swords moving circle | PARTLY (both) | only the indicator | moving area |

## Harvest Temple
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Void Pool red puddles: selection r 400 (NM 300), placed r 400 for 240 s (NM 24 s) | MISSING (both) | no shapes in effects.json; NM data: 12 + 8 effects, 0 shapes; HarvestTemple.cs:2815-2880 | most important here |
| Targeted Expulsion spread CM r 300 (NM 240) | PARTLY (CM 280 borrowed); NM MISSING | NM data: 42 effects, 0 shapes | own looks |
| Share the Void greens (CM only), r 180, success/fail | PARTLY | position effect drawn with borrowed r 160; result effects only spark | r 180, color by result |
| Void Explosion (CM 180/240, NM 120/180) | PARTLY | NM data: fixed r 100 borrowed; scales 1.2 and 1.8 | 100 x scale fixes both |
| Influence of the Void pool (grows twice as fast in CM) | PARTLY | NM data: fixed r 250; scales 1, 1.18, 1.36... | 100 x scale |
| CM champions (Goliath, Obliterator, Time Caster) | SHOWN by code (slam r 600, firebomb r 120) | own entries; shockwave of Obliterator only sparks | - |

## Old Lion's Court
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Boiling Aether fields (grow 15 per 500 ms to r 400 in CM; 11 to 320 NM) | MISSING (both) | NM data: 14 full and 16 growing effects, not drawn; OldLionsCourt.cs:690-720 | r = 400 x scale (NM scale 0.8) |
| Thundering Ultimatum cones | MISSING (both), safe zone drawn | NM data: 0 shapes for front cone | cones |
| Spaghettification, Dysapoptosis, Tri-Bolt, Vortex, Cracking Wind | SHOWN by code (entries exist) | effects.json | angles not checked |
| All three prototypes, CM species 25414/25416/25423 | SHOWN by code | encounters.json, looks | - |
| Randomised order in CM | nothing extra to draw | search summary | - |

## Cosmic Observatory
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Demonic Fever spreads r 285 | MISSING (both) | NM data: 35 anchored effects, 0 shapes. KNOWLEDGE.md says it only looks like Decima's; that is outdated | cause 1 |
| Shared Destruction greens (CM) r 160 | MISSING by code | entry without onAgent, EI uses the player | cause 1 |
| Purifying Light / Soul Feast chase tether (CM) | MISSING | Revealed from Dagda, ComputePlayerCombatReplayActors; no link in observatory.ts | link |
| Spinning Nebula, constellation, light missiles | SHOWN by code | generic missiles | - |
| Rain of Comets half circles r 1400 | PARTLY likely | EI turns by +90; effects.json has no turn | cause 2; check with a screenshot |
| Target Order, Lost Control | PARTLY | buff row only | head marks |
| Planet Crash, pools, blast slices, Shooting Stars | SHOWN by code | entries and observatory.ts | - |

## Temple of Febe (CM and LCM)
| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Cry of Rage, empowered | SHOWN by code | CM skills 70261/71005 in cerus.ts, r 1000/1250 | - |
| Envious Gaze, empowered double wall | SHOWN by code | 70790/70538 | - |
| Wail / Pool of Despair, empowered r 240 | SHOWN by code | own entries; pool length from log | verify 120 s in CM |
| Greens r 175 | SHOWN by code | own onAgent entry | - |
| Malicious Intent link, three targets | SHOWN by code | buff 70675 in links | - |
| Insatiable Hunger orbs | SHOWN by code | generic missiles; EI r 10 / 30 | - |
| Enraged Smash, Petrify | SHOWN by code | cerus.ts, cast bar | - |
| LCM permanent embodiments | NOT CHECKED | cerus.ts picks wall effects by species and time, so a permanent and a split embodiment of one species could mix | check an LCM log |
| Empowered stacks of Cerus and embodiments | PARTLY | buff row only | - |

## Vloxx (Nexus of Eternity)
It HAS a challenge mode and a legendary one. NexusOfEternity.cs:281-288: CM above 70e6 health, LCM above 85e6. Local health values: 42,469,920 normal (34 logs), 84,939,840 CM (263), 102,777,208 LCM (96). Search summary of the wiki: CM added 2026-09-29, LCM 2026-10-13. The JSON of the built CLI (3.27.1.0) says isCM false even for 102.8e6, probably because the binary is older than ei-src (not checked). So there ARE local CM logs; the brief's split should be corrected. Vloxx mechanics were not audited.

---

# Audit F: Vloxx (Nexus of Eternity), CM and legendary CM

Logs: CM `20261119-212743` (84,939,840 health, 597 s, fail), LCM `20261030-195751` (102,777,208, kill), normal `20261017-140135` (42,469,920, kill). Times below are from the CM log. Source: `ei-src/.../VisionsOfEternity/Bosses/NexusOfEternity.cs` (EI). Data: buildReplay of the three logs. Screenshots: `work-F/o_*.png`. The EI HTML replay screenshots (old binary, cut off) were of no use, so EI comparison is from its source. Guides: leykeep.com (CM and legendary mode), web search; the wiki refused (403). No videos.

EI's source draws nothing that depends on the tier. CM and LCM differ in health, counts and rules (mainly Ascension and Empowered), so most of this applies to all three tiers.

| Mechanic | Verdict | Evidence | What to do |
|---|---|---|---|
| Ascension stacks of players (0 = defeated, lost on fails, restored by orbs) | MISSING | Buff 80368 is in the data (10 stacks, e.g. 9 at 594.6 s) but lasts "for ever"; `src/hud/buff-row.ts` hides everything longer than 1 h | Exempt 80368, and show the count in the squad panel |
| Empowered stacks of Vloxx (to 99 in CM/LCM, 29 in the normal log) | MISSING | Buff 81002 in data, duration 2,147,456 s, hidden by the same filter; o_200.png boss bar shows none | Exempt 81002 (and 80608) |
| Ascension orbs lying on the ground, to be collected | MISSING | 44 gadgets (species 50542, max health 14940) in the CM log, lifetimes to 125 s, none is an actor in the replay. EI: `AscensionOrbStabilization`. Only the 2 s flight (missile 80520) shows as a streak | Draw them as orbs from spawn to despawn |
| Echoing Blade, Excision Extremis, Excision: half-circle warnings | MISSING | Effect A5962B65: 180/208/244 per log (normal/CM/LCM) from 308.7 s; its `effects.json` entry has no shapes, no pie in replay | Pie 180 deg, radius 200 x scale (400/500/600), duration of the effect, rotation + 90 |
| Sword swings (Vloxx, Aspect of the Sword, Cosmic Sunderer) | MISSING | 40EF37BF, B4868841, F2485AEE: 48/248/43 effects, no shapes | Half circle plus swinging blade, radius 600/500/400 (`AddSwordSwing`) |
| Thousand Strikes cone | PARTLY, wrong size | Borrows Guardian's Glade pie [600,135]; EI uses 100 x scale = 1650 (Vloxx), 1150 (Aspect) | isScaled look, base 100 |
| Slice Through Reality port areas | MISSING | Borrows a Greer entry with size [0]: circles of radius 0 at 376.5, 377.9, 448.9, 450.2 s | Circle 220 at both ports (suction optional) |
| Ascension's Sacrifice (2-player green, chain) | PARTLY, wrong | Green 150 and braid shown (o_41.png). A dark "failed" circle (#454b1b) is also drawn for all 6 greens, failed or not | Draw it only on an explosion at the end with an Ascension loss |
| Judgment of Eternity (3-player green) and fail | SHOWN | 34 greens of 240 from 5.8 s, fail circle at 594.6 s | none |
| Fixation (60 s; aims greens and spears) | PARTLY | Buff 34508 only appears in the buff row of the selected player; no mark over the head or in the squad (EI has one) | Icon or ring on the fixated player |
| Annihilating Orb: arrow | SHOWN | 7 rectangles 1850 x 100 | none |
| Annihilating Orb: teleport shockwave | MISSING | Rings effect (4 at 14.6 s on) has no shape; EI draws 4 pulses to 1200. The 1850 shockwave at blue shields outside Visions is missing too | Add both shockwaves |
| Orbs and red balls to scale (Annihilating 180-240, Piercer 240, Echoing Blade 200) | PARTLY | Missiles 80323, 81273, 81271 are small light streaks; no `look` | Ball looks with these radii in the `vloxx` module |
| Blue shield | SHOWN, small error | Sphere x7; the red ring is also drawn during Visions of Eternity | Drop the ring while Visions is cast |
| Probability Distribution | SHOWN | 280 on player and ground, pools 272 | none |
| Cosmic Charge trails, Vloxx and Aspect | SHOWN | 160/272 areas | none |
| Surrounding Curse, Eternal Reflection (incl. legendary Piercer, 80755) | SHOWN | 200 indicators, missiles in all logs | none |
| Raging Storm | SHOWN | 150 circles x127, missiles | none |
| Worldpiercer (Vloxx): arrows and walls | SHOWN | 18 lines, 109 curtains; o_200.png | none |
| Worldpiercer (Cosmic Bulwark) | PARTLY, minor | Pool 180 shown, red ring 4CAB3D62 (10 s) not; EI's arrow effect occurs in none of the three logs | Add ring |
| Division Eternal | SHOWN | 2400 x 1200 x19 | none |
| Visions of Eternity | SHOWN | Circle 560 x13 | none |
| Phases and intermissions (boss immune at 70/40/10 %) | MISSING | `replay.phases` is empty in all three logs: `INVULNERABLE_BUFFS` (`src/replay/build/borders.ts`) lacks 80608. Immune 130.6-175.6, 306.2-364.1, 521.2-568.5 s. The boss hitbox ring stays too | Add 80608 |
| Champion weapons, champion and elite Cosmics, Sunderer, legendary Piercer | SHOWN (data) | Actors with health and cast messages; Sunderer's look not checked in a picture | none |
| Defiance bars | SHOWN | Cyan bar on the target frame | none |
| Final form (Threshold of Eternity), 10 min and 2:05 enrage | PARTLY | Cast shows in the event list at 9:13; no timer for either | Optional countdown |

## Gaps in order

1. Ascension and Empowered stacks hidden (the core of CM/LCM).
2. Sword phase half circles and swings not drawn.
3. Ascension orbs on the ground not shown.
4. No phases, and the boss looks attackable while immune.
5. Thousand Strikes about a third of its real radius; Slice Through Reality areas have radius 0.
6. False "failed" circle at every Ascension's Sacrifice.
7. Teleport shockwaves missing.
8. Orbs and reds not to scale.
9. Fixation hardly visible.

## Not checked

- YouTube videos; the official wiki (403).
- Damage rules that have no drawing (boon loss per Ascension stack, stacks on hit).
- Arena changes in the final form.
- Sizes inside the game: radii are EI's.
- The legendary log was checked as data only, not in screenshots.
