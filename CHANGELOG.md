# Changelog

What changed for each version of the GW2 Combat Replayer.

## 0.8.0

### Added

- **Damage meter:** a click on the damage of a player opens a window like that of arcdps, with a graph of their DPS, the damage of each skill, and numbers such as critical hits, flanking and cancelled skills. Another click closes it.
- **Reports:** **Open here** next to the link of an uploaded log shows its report of dps.report in the app.
- **Screenshots:** the 📷 in the timeline copies a picture of the window with the interface and names to the clipboard, with a small watermark of the replayer at the top.
- **Setting:** how many seconds the arrow keys and the buttons beside play go back and forward, 5 unless changed.
- **Greer:** a 2 or 3 above the player with a green circle tells how many have to stand in it.

### Changed

- **Skills:** the tooltip of a skill looks like in the game, with the symbol of each fact, what boons and conditions do, and healing and barrier. The damage is that of all hits together, still as a factor, and all texts are in English.
- **Filters:** the character or account name of a player has its own field in the filters of the list of logs, and is no longer part of the search.
- **Greer:** the green circles are filled with green from the start, and still show when they go off.
- **Broken King:** the circles of Hailstorm that players stand in are green, and the icy Numbing Breach is blue.
- **Arenas:** new scenery after the game, with true shapes and heights:
  - **Training area:** the cavern of the golems with its waterfalls, shining mushrooms, the old tree and the terrace of the asura with its console, forge and holograms.
  - **Icebrood Saga:** the frozen lake of the Icebrood Construct, the hall of Voice and Claw, Fraenir and the Boneskinner, the ice cave of the Whisper of Jormag, and the battlefield of the Cold War below its broken bridge.
  - **End of Dragons:** the cave of the Aetherblade Hideout, the three rooms of the Xunlai Jade Junkyard, the roofs of Kaineng Overlook, the Harvest Temple on its tower, and Old Lion's Court.
  - **Secrets of the Obscure:** the domed hall of the Cosmic Observatory between its globes, and the cathedral around the Temple of Febe.
  - **Visions of Eternity:** the beach of the Guardian's Glade between its cliffs.
  - **Wintersday:** the ice cave of Freezie.
- **Broken King:** a new model after the real one, made of loose ice crystals with a crown and a staff.
- **Deimos:** a new model after the real one, in its true size: he crouches under a mane of bony plates with four horns and lanterns, the arms of prisoners hold on to his chest, and he swings two spiked maces. The giant of the last phase looks like him, and the one in the Lonely Tower has his two long arms with claws.
- **Deimos:** for Annihilate he bends far back, leaps ahead and slams both maces down when the slices hit, like in the game.
- **Training golems:** the kitty golems look like the ones in the game, with their blue plates, ears and whiskers, and the larger ones have their real size.
- **Mount Balrior:** Reeg, Gree and Ereg are a bit smaller and Decima is a bit larger. The fumarollers, ventshots and blight beasts are much larger, and some ventshots no longer look like fumarollers. Decima carries her arms in front of her instead of spreading them.
- **Dhuum:** holds his scythe with both hands apart on the pole and the blade out at his side, and sweeps with it.
- **Minions of players:** the flesh golem and the jade mech look like the ones in the game, the golem hunched with its comb and bare ribs, and the mech with its helmet, horns and jade blades.

### Fixed

- **Samarog:** he swings his spear for Prisoner Sweep.
- **Deimos:** the slice of Annihilate is also shown in the demonic realm, and Greed and Pride look like the ghosts that they are.
- **Deimos:** in the last phase the damage numbers are in front of him and no longer below the platform.
- **Deimos:** the cage in the middle disappears when the last chain breaks, and Saul stands there from then on.
- **Xera:** the ley lines between the platforms are straight, and her clone at the start looks like her.
- **Matthias:** the fountains at the edge are half circles.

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
