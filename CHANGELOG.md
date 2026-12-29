# Changelog

What changed for each version of the GW2 Combat Replayer.

## Unreleased

### Added

- Flames: the 🔥 next to a log opens a page with who did what wrong or well, with the rules, texts and scores of the flame
  bot of gw2analytics. It counts from the log on this computer. The rules are an optional submodule, and without it the
  button is not there.
- A Gear tab in the damage window: how long each player had the buffs of their relics, sigils and runes. Only buffs that
  somebody had in the fight get a column, and pointing at its icon shows the name.
- Secrets of the Obscure strikes: a Mechanics tab for Dagda and Cerus, and the circles of Demonic Fever.
- End of Dragons strikes: a Mechanics tab for all five, and the attacks that were missing. Spread circles and cones in
  Aetherblade Hideout, the green circle, axe cones and beam in Kaineng Overlook, red pools, spread circles and shock
  waves in Harvest Temple, and Thundering Ultimatum, Gravitational Wave and the pools of Boiling Aether in Old Lion's
  Court. Challenge mode sizes are untested.
- **Boneskinner:** the cone of Death Wind, the circles of Douse in Darkness, the stripes of Cascade, a puff where a torch goes out, phases, timeline marks and four columns in the Mechanics tab.
- **Icebrood Construct** (also in the Fraenir fight): the stomps with their rings of ice, the sweeps of the arms and the spin. In Shiverpeaks Pass also four columns in the Mechanics tab.
- **Fraenir of Jormag:** Icequake, the dagger strikes, the ice circles, the line of the Frozen Missile and four columns in the Mechanics tab.
- **Voice and Claw of the Fallen:** the circles of Ghostly Grasp, the hammer attacks with the ice that falls, the arrows and four columns in the Mechanics tab.

### Changed

- New models for Xera, Sabetha and Matthias (both forms): real bodies whose arms, legs and clothes bend smoothly, sculpted
  faces with hair, and painted cloth, leather and metal after the pictures of the game.
- New models for Ai (both forms), Arkk, Artsariiv, Ankka and Dagda, with their own faces, clothes and weapons: two curved
  swords for Ai, a scythe for Artsariiv, and a golden glaive on the back of Dagda.
- New model for the Boneskinner: the skull of a deer with green fire in its jaws, wide antlers, ribs and spine outside of its body.
- New model for the Conjured Amalgamate: a floating chest split open by lava, painted like old copper, with jointed
  fingers and arms that are stretched out while it waits.
- New model for Decima: legs of jagged rock plates over lava, a second horn, a combed back and the blocks in a cup of rock.
- New model for Deimos: the horns of a ram, a mane, a muscular back that glows through cracks under crossed chains, bent
  legs and round lanterns with spikes.
- New models for the Icebrood Construct, Cairn, Dhuum with his scythe, Fraenir, Adina and the dragons of Harvest Temple,
  which now have scales, antlers and whiskers.
- New model for Keep Construct: a crowned statue split by a red crystal, with arms and legs of columns, arches and carved
  stones, and a bowl of fire on its shoulder.
- New model for Mai Trin: her blue coat with gears and lamps, a sculpted face, a rapier and a pistol.
- New model for Kela: a crest with two lobes, shells in blue and violet, claws with golden bracelets and an armored tail.
- Own models for Ensolyss, Eparch and Kanaxai, which had a general one before.
- Greer is darker and has a mane of broken bark.
- The picture of the boss at the start is smaller and shows for two seconds instead of three.

### Fixed

- The defiance bar of a boss in a log is only shown while it has one, and is locked while it cannot be broken. Before, it
  always looked breakable.

## 0.4.0 - 2026-12-28

### Added

- **Buff bar:** food, utility items and relic buffs. A writ has a green border while its bonus counts (health above 90 %).
- **Players' skills:** the portals of scourges and thieves, and the dome of Feedback.
- **Start of a fight:** a picture of the boss.
- **Skill bar:** the shroud skills of harbingers and ritualists, and a question mark for skills that are not known.
- **Mechanics tab**, new or more columns:
  - Gorseval: who was put into an egg.
  - Samarog: hits by shock waves and spear swings.
  - Twin Largos: water fields placed, times in a bubble, hits by Nikare's dash and boons taken by Kenut.
  - Soulless Horror: boons taken by a scythe.
  - Greer: boons taken by a wave and orbs stopped.
  - Qadim the Peerless (CM): times floated, orbs brought and times with the arrow.
- **Phases:** Slothasor is split at each new mushroom.

### Bosses and arenas

- **Vale Guardian:** the red wall around the arena.
- **Gorseval:** a new model, and blue eggs around the trapped players.
- **Sabetha:** a new model, and her bombs are clearer.
- **Slothasor:** a speech bubble while he sleeps.
- **Deimos:** Mind Crush with its shield and swinging maces.
- **Twin Largos:** the water of Aquatic Domain spreads over the platform, and the tornadoes stay on it.
- **Qadim:** his sword blows leave no fire behind, the large orb of the challenge mode flies, a green circle leads out of the lamp, and the walls are farther from the platforms.
- **Qadim the Peerless:** the wave while he changes pylons.
- **Cerus:** he is gone from the arena during his splits.
- **Greer:** the orbs, and a leg that is lifted for each stomp.
- **Ura and Decima:** the circles around Ura, the spreads of Decima, and no more water from the Slam.
- **Vloxx:** the orb that he ports with, and spreads that fill up.
- **Dagda:** the Spinning Nebula.
- **Minister Li:** floating discs in place of the bridge.

### Fixed

- The soul splits of Dhuum show only while a soul is away.
- The sapper bomb of Sabetha no longer explodes.

## 0.3.0 - 2026-12-27

### Added

- **Links:** replays from gw2wingman and dps.report links, and from the `.json` reports of Elite Insights.
- **List of logs:** NM, CM or LCM and the length of each fight, a filter for the mode, days that open and close, and a button to read the list again.
- **Mechanics tab** and marks on the timeline, such as defiance bars.
- **Boons tab:** the Quickness and Alacrity that players gave their subgroup.
- **Phases** for the bosses that had none.
- **Target:** a red outline, and the hitbox of a clicked enemy.
- **Signs** above the heads for the tank, bombs and arrows, and for knocked players.

### Changed

- Most raid and strike bosses have new models after pictures of the game.
- New floors and surroundings for the strikes, Greer, Decima and Ura.
- Fights with many clones run faster.

### Fixed

- The spirit walls of Spirit Vale show from the inside and from the start.
- The bubbles of Nikare carry their players up.

## 0.2.0 - 2026-12-26

### Added

- **Damage meter** like that of arcdps, and hiding players from the squad list.
- **Names:** other players can be hidden behind their number and group.
- **Attacks and mechanics** of many raid and strike bosses.
- **Gliders**, the portals of mesmers, and own models for the jade mech and the flesh golem.
- **Arenas:** new or rebuilt ones for Gorseval, Soulless Horror, River of Souls, Slothasor, Matthias, Dhuum and others.

### Fixed

- Effects of logs since May 2025 show on their target and not on their source.
- The legs of the figures no longer turn further while paused.
- Pillars near the camera no longer cover the player.

## 0.1.0 - 2026-12-26

First version: arcdps logs as a 3D replay with the interface of the game.
