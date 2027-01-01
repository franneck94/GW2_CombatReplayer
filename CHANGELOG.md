# Changelog

What changed for each version of the GW2 Combat Replayer.

## 0.9.0

### Added

- **MAMA:** her Blastwave, her leap and the attacks of her knights show their areas, her orbs and grenades have their colors, the split phases are named after their knight, and the mechanics log counts who got hit.
- **Dagda:** a low blue wall around the platform shows that nobody can leave it.
- **Minister Li:** the timeline shows when each add of a split phase is killed.
- **Dhuum:** in the challenge mode, the timeline shows when Ender's Echo picks up a player, until the ritual at 15 %.
- **Adina:** the timeline shows while her walls of stone rotate.
- **Dhuum:** he sinks into the ground and comes out again for Death Mark.
- **Dhuum:** wind rushes into him during Cataclysmic Cycle.
- **Dhuum:** he lies on the ground in the ritual at the end.
- **Decima:** players show the number of their arrow above their head when arrows come in a row.
- **Decima:** the mechanics log counts the green orbs that each player helped to collect.
- **Decima:** the timeline shows when her defiance bar is up.
- **Samarog and Xera:** the timeline shows when their defiance bar is up.
- **Matthias:** the timeline shows when a player is sacrificed and has to be freed.
- **Slothasor:** players knocked by Tantrum have no stars above their head anymore.
- **Twin Largos:** the timeline shows when the defiance bar of Nikare or Kenut is up.
- **Qadim:** the timeline shows when the defiance bar of Qadim or one of his enemies is up, and when the lamp is open and is left.
- **Vale Guardian and Gorseval:** the timeline shows when each guardian or soul of a split phase is killed.
- **Skill bar:** the mantras of Mesmers show their charged skill and how many charges are left.
- **Timeline:** the marks of downed and dead players are easier to point at.
- **Skill bar:** Soulbeasts show F1 to F3 of their pet while merged with it, and Leave Beastmode. Without the merge they show the skill of the pet and Beastmode with its recharge.
- **Timeline:** pointing at a defiance bar shows how long it was up.
- **Timeline:** the mouse wheel zooms in and out, with Shift it scrolls. Zoomed in, it goes along with the playback.
- **Timeline:** pointing at the mark of a downed or dead player shows their name.
- **Sabir:** Fury of the Storm fills the square platform, and shows the two safe circles in its corners. The timeline marks when they are there.
- **Sabir:** the large tornado that kills is not missing from most logs anymore, and is orange instead of white.
- **Start page:** the filters have one for the specialization, your own or that of the player you search for.
- **Compare:** with a boss chosen on the start page, two logs of the same mode can be watched side by side from above, each with its own timeline and damage meter. A click on a player shows who it is.
- **Command line:** the desktop app and `npm run open` take the path of a log, or a link from Wingman or dps.report, and load its replay right away.
- **Start page:** kills with your fastest time or highest damage per second are marked as your personal best, with a clock for the time and the icon of your specialization for the damage, supports with their boon among themselves. Gold is the best of all your logs, blue only of the current patch. The logs are read once more for this.
- **Statistics:** a chart of the kills and failures in each balance patch.
- **Start page:** a button next to the settings deletes what was read from the logs and reads them all again, after asking.
- **Statistics:** the specializations show only your own at first, with how often you played each. Untick "Only mine" for those of everyone.
- **Start page:** a bar of raid, strike and fractal bosses, each with its numbers, your own statistics and a link to gw2wingman.
- **Raids:** many more mechanics, mostly of the challenge modes, with counts in the Mechanics tab, marks on the timeline and the special action key.
- **Bosses:** new movements and looks, among them Slothasor, Matthias, Gorseval, Sabetha, Keep Construct, Xera and Sabir.
- **Replay:** CM or LCM next to the boss, its health on the timeline, and the progress while the arena is built.
- **Flames:** also shows the table of the Mechanics tab.
- **Greer:** the sign of the game with 2 or 3 heads over a green circle, in place of the number.
- **Greer:** the area of Infectious Rot and Plague Rot around a player is filled red.
- **Greer:** the orbs that empower it are half as large and purple with yellow spots, as in the game.
- **Greer:** the stacks of Empowered from the orbs show at its health bar.
- **Greer:** the timeline marks when the defiance bar is up, instead of the health ranges, and the part below 10% in CM is Phase 4.
- **Cerus:** an arrow over whoever is chosen by Malicious Intent, and larger embodiments.
- **Cerus:** in CM and Legendary CM the embodiments of the whole fight only show around their attacks.
- **Cerus:** the large orbs in logs without missile data, such as older CM and LCM logs. These show only the orbs that somebody caught.
- **Cerus:** a burst on him or an embodiment when a large orb reaches them and gives stacks. In older logs, an orb that nobody touched shows only this burst.
- **Cerus:** the orbs in logs with missile data are clearly visible, the large ones apart from the small ones, and stop where they were caught instead of flying on to him.
- **Mursaat Overseer:** in CM, the four blue tiles of the selected player, and on the timeline when they show and explode.
- **Mursaat Overseer:** the timeline marks where Protect was put down.
- **Icebrood Construct:** wind turns around it while its ice circles it, and the timeline shows when (Spinning Ice).
- **Conjured Amalgamate:** an arm slam colors the whole quarter of the platform where the hand comes down, in place of a growing circle.
- **Greer:** small purple orbs fly along the ground into the three cones of Enfeebling Miasma.
- **Kodan:** the Voice leaps back with Escape, and both jump up and dive into the ground when they teleport.

### Changed

- **Dhuum:** the timed bomb goes off as a ring twice as large and half as bright, without the ball of fire.
- **Camera:** the "Behind" button is gone for now. The C key still does the same.
- **Sabetha:** the circle and blast of the timed bomb are a quarter smaller, and the blast starts a little earlier and is twice as fast. Sapper bombs have no arrow above the player anymore.
- **Twin Largos:** the phases are Nikare alone, then Kenut alone, then the two together, instead of overlapping phases of each.
- **Deimos:** the timeline no longer shows the Thief, Gambler and Drunkard phases.
- **Desktop app:** there is only the portable version anymore, without an installer, and the name of its `.exe` file has no version number.

- **Start page:** the duration of a boss also shows the slowest kill, and a click on the best, median or slowest kill opens its replay.
- **Players and guilds:** list the 100 who are in the most logs, without your own accounts. The search still finds all of them. The logs are read once more for this.
- **Replay:** the Boons tab shows Quickness and Alacrity given to every subgroup, and highlights who gave each of them the most.
- **Replay:** the Gear tab is now called Uptimes and also shows how long the bonus of a writ worked.
- **Start page:** failed fights are hidden at first. With NM, CM and LCM unticked, only golem logs are listed.
- **Players:** 6 % taller, as in the game.
- **Icebrood Construct:** the split phase is called the invulnerable phase.
- **Sabir:** Fury of the Storm fills the platform dimly and then bursts, instead of a bright white storm.

### Fixed

- **Twin Largos:** players in a bubble of Nikare have no star above their head anymore.
- **The Dragonvoid:** the orb of the purification phases is no longer under the floor. It is a large ball in the colors of its heart that moves as in the log, and the rift it has to reach is blue.
- **Decima:** the green arrow to a conduit in the last phase is shown.
- **Cairn:** the health graph of the timeline no longer jumps back to 100% in the middle of the fight.
- **Logs:** some failed fights counted as kills, because of a reward that is no kill reward. The logs are read once more for this.
- Damage numbers over very tall targets, the soul splits at Dhuum, and things in arenas that did not match the game.
- **Timeline:** the health of an enemy does not jump back to 100% after its death, as at the Icebrood Construct.

### Removed

- **Sabir:** the timeline no longer marks the wisps that come to a corner.

## 0.8.0

### Added

- **Damage meter:** click a player's damage for a detail window like in arcdps.
- **Reports:** **Open here** shows the dps.report of an uploaded log in the app.
- **Screenshots:** 📷 in the timeline copies the window to the clipboard.
- **Setting:** how far the arrow keys skip.

### Changed

- **Skills:** skillbar tooltips look like in the game.
- **Filters:** player names have their own field and are no longer part of the standard log search.
- **Arenas:** updated training area, Icebrood Construct, Voice and Claw, Fraenir, Boneskinner, Whisper of Jormag, Cold War, Aetherblade Hideout, Xunlai Jade Junkyard, Kaineng Overlook, Harvest Temple, Old Lion's Court, Cosmic Observatory, Temple of Febe, Guardian's Glade and Freezie.
- **Bosses:** updated Samarog, Deimos, Broken King, Dhuum, Matthias, Xera, Greer, Decima, the training golems, flesh golem and jade mech.

## 0.7.0

### Added

- **Setting:** the scenery around the arena can be turned off for slower computers.
- **Setting:** a frame rate limit from 30 to 144 pictures per second, 60 unless changed.
- **Keep Construct:** the mechanics count the white and red orbs that each player collected, and the Magic Blast of the boss for orbs that nobody collected is shown.
- **Icon:** the app has a new icon.
- **Search:** logs are also found by the character or account name of a player.
- **Statistics:** tabs for the players, guilds, encounters and specializations of the logs that fit the search and filters. The names of guilds come from the API of Guild Wars 2.
- **List of logs:** logs that are not in a folder with the name of the boss show the boss and its icon instead of their file name, and are found by search and filters.
- **Minimap:** a click on it moves the camera there, at the same height. From the views Player and Broadcast it changes to Free cam, unless the click is on a player.

### Changed

- **Mode filter:** NM, CM and LCM are tick boxes, so legendary challenge mode can be filtered on its own.
- **Free cam:** the view Arena has a new name. Its camera flies freely, and starts where it was in the view before. `W` goes where it looks, `A` `S` `D` accordingly, `Space` up and `Shift` down. Dragging turns it on the spot, no longer around the arena. Play and pause is `P` there, which also works in all other views.
- **Damage numbers:** all stacks of a condition have one number for each tick, with the icon of the condition in front, like in the game.
- **Arenas:** new scenery after the game, with true shapes and heights:
  - **Fractals:** every boss has its own arena.
  - **Spirit Vale:** Vale Guardian on its spire, Gorseval on his tower of rock, Sabetha above the burning camp.
  - **Salvation Pass:** the cave of Slothasor, the camp of the Bandit Trio, the temple of Matthias.
  - **Stronghold of the Faithful:** the fort of the Escort, the hall of Keep Construct, the Twisted Castle, the platforms of Xera.
  - **Bastion of the Penitent:** Cairn, Mursaat Overseer, Samarog and Deimos.
  - **Hall of Chains:** Soulless Horror, River of Souls, the three statues and Dhuum.
  - **Mythwright Gambit:** Conjured Amalgamate, Twin Largos and Qadim.
  - **The Key of Ahdashim:** Adina, Sabir and Qadim the Peerless.
  - **Mount Balrior:** Greer, Decima and Ura.
  - **Kinfall:** the cave of the Whispering Shadow.
- **Boss models:** new for Gorseval, MAMA and her knights, Siax, Skorvald, Whispering Shadow, Eternal Tyrant, Cerus, Deimos of the Lonely Tower and Eparch's incarnations.

### Fixed

- **Sabetha:** she turns with her flamethrower.
- **Samarog:** the court is a bit darker.
- **Broken King, Eater of Souls and Eyes:** a log of them that arcdps saved as River of Souls shows the right boss and the right place, no longer an empty space.
- **Minister Li:** the Enforcer, Mindblade, Ritualist, Mech Rider and Sniper vanish when they are defeated.

## 0.6.0

### Added

- **Players:** the ▸ left of a log shows who was in the fight, and which specialization each one played.
- **Setting:** attacks and effects of the players who are not selected can be hidden. Portals and reflections like Feedback stay.
- **Filters:** the list of logs can be filtered by date and by category, such as a raid wing or fractals.
- **Buyers:** a player who is alone in their subgroup, very likely the buyer of a raid, is shown as "Player 1 (group 2)".
- **Version:** the title of the desktop app shows its version.
- **Search:** several bosses at once, separated by commas, such as `deimos, samarog`.
- **Upload:** the ⬆ next to a log uploads it to dps.report and shows the link to share.
- **Broadcast:** a new view in which the camera always follows the player with the highest DPS of the last 10 seconds.
- **Invulnerability:** the health bar of the target turns into striped steel with a golden glow while it takes no damage.
- **Failed logs:** their rows in the list of logs are red.

### Changed

- **Damage numbers:** skills that hit again and again, like Whirling Defense or Hundred Blades, have one number that counts up.
- **Damage numbers:** only what the selected player deals and takes is shown, no longer that of the whole squad. Critical hits are orange, slanted and end with "!".
- **Conjured Amalgamate:** the Mechanics tab counts how many swords were thrown, not how often.

### Fixed

- **Greer:** Reeg, Gree and Ereg vanish as soon as their phase ends, not 3 seconds later.
- **Skill bar:** F2 of berserkers is grey while they are berserk, and the morphs of amalgams are in the right places of F2, F3 and F4. A shroud shows its cooldown after it was left.

## 0.5.0

### Added

- **Flames:** the 🔥 next to a log shows who did what wrong or well, like the flame bot of gw2analytics. Only in builds with its private rules.
- **Gear tab:** how long each player had the buffs of their relics, sigils and runes.
- **Strikes** of Icebrood Saga, End of Dragons and Secrets of the Obscure: missing attacks and a Mechanics tab.

### Changed

- **New boss models** for more than 20 bosses, such as Xera, Sabetha, Matthias, Deimos, Dhuum and Mai Trin.

### Fixed

- The defiance bar of a boss is locked while it cannot be broken.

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
