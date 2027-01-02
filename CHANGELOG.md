# Changelog

What changed for each version of the GW2 Combat Replayer.

## 0.10.0

### Fixed

- **Statistics:** player boon columns use the short `qDPS`, `qHeal`, `aDPS`, and `aHeal` labels.
- **Adina:** the five default cover pillars are raised from the start of the fight.
- **Qadim the Peerless:** magma drops appear as fire when they land, and the dome stays through pylon CC.
- **Damage meter:** each new log opens on the Damage tab.
- **Logs:** a log that could not be read once is tried again after the next start.
- **Logs:** `npm run dev` and `npm run open` no longer move to another port and read all logs again there. If the replayer already runs, they say that port 5173 is in use.
- **Guilds:** names that the API refused at first are asked again, instead of staying as a code until the next start.
- **Vloxx:** the circle of a failed green at Ascension's Sacrifice only shows if it really failed.
- **Freezie, Harvest Temple, Greer, Ura and Eparch:** attack areas of the boss's helpers no longer count as skills of players. They stay when those are turned off, and the large ones show on the minimap.
- **Attack areas:** many that were missing now show, above all at Vloxx, Ai, Siax and Ensolyss. Arrows and lines start at the right end, cones point where the boss looks, and areas that differ in size have their real one.
- **Harvest Temple and Dhuum:** warnings of several attacks show before the hit instead of after it.
- **Downed players:** no star of "cannot act" above them any more.
- Cerus turns along with his wall of Envious Gaze.
- Matthias: red bloodstone crystals rise around the sacrificed player.
- The Jade Scouts of the Mursaat Overseer look as in the game: floating jade constructs in dark teal with magenta edges, instead of a cluster of crystals.
- Cairn's Impact is a punch with one hand and then with the other, as in the game, instead of raising both arms twice.
- The Keep Construct strikes with his right arm in Swipe and Backhand, as in the game, instead of raising both arms.
- The echo of Scarlet Briar and her phantoms have hair of red leaves, red eyes, crimson leather with buckles and chains, and a caged glove on each hand. The phantoms come out of the ground from the waist up.
- Qadim's hydra is larger than before, dark red with curved hooks on its middle head and spines down its tail.
- Qadim is grey with thorns of pale gold, without the red crystals around him.
- Dagda's face is broad and flat with a single brow, and her crest is lower.
- Gorseval's walls of spirits are round instead of eight flat sheets.
- The bloodstone shards on Xera's towers are red clumps with a tall magenta spike of light, as in the game.
- Samarog's shock wave runs over the ground as a wave instead of a faint ring.
- The flesh worms of the Soulless Horror look like in the game, bent over like a hook with ribs and spines of bone.
- The Voice and the Claw of the Fallen are white bears in dark armor with red wraps, as large as in the game.
- **Projectiles:** one that is reflected or turned around no longer flies on to its first target, like Matthias' Blood Shards.
- **Greer:** the circle of the triple stomp stays until the third stomp.
- **Mursaat Overseer:** the circles of the exploding Jade Scouts are much smaller, about 10 m.
- **Adina:** spikes burst out of a warned tile.
- **Fraenir of Jormag:** while the construct is there, the timeline shows its health and not that of Fraenir.
- **Kaineng Overlook:** the areas of Minister Li's Dragon Slash show: the cone of the wave, the way of the rush and the circles of the burst.
- **Aetherblade Hideout:** the circles of the echo's Electric Blast and the wave of its smash show.
- **Cardinal Sabir:** Electrical Repulsion shows the wind that pushes away from him, and he raises his arms.
- **Dhuum:** the cracks of Cull can be seen on the dark floor.
- **Vale Guardian:** the orbs of Bullet Storm in the split phases can be seen.

### Added

- **Skill bar:** a weapon swap button with its cooldown, next to the weapon skills.
- **Dhuum:** his scythe is smaller, and he sweeps with it for Scythe Swing.
- **Decima:** the spikes of Foreshock are much smaller.
- **Dhuum:** the ring of the bomb explosion is larger.
- **Mursaat Overseer:** the blue tiles of the challenge mode no longer look like water.
- **Matthias:** he jumps for his Shards of Rage, and the shards can be seen as they fly.
- **Keep Construct:** he jumps higher for Tower Drop.
- **Cerus:** a red orb hangs above whoever has the circle of a pool of despair, then drops onto the floor and splashes.
- **Vale Guardian:** it raises its arms for Magic Storm and punches with its right arm. The storm throws orbs, where before only lightning struck.
- **Gorseval:** he sweeps an arm across in front of him with Wicked Swipe.
- **Sabetha:** the shells of her Flak Shot can be seen.
- **Slothasor:** the spores of Spore Release can be seen.
- **Dagda:** the star of Shooting Stars can be seen as it flies to its target, and the orange spread circles burst when they are full.
- **Keep Construct:** a purple connection goes from him to the target of Tower Drop.
- **Slothasor:** a player who is a slubling looks like one.
- **Vloxx:** a sign above the chosen player shows that a green circle takes three players.
- **Timeline:** when the defiance bar of Gorseval, Dagda or Cerus can be broken shows as "CC", as at Greer.
- **Greer:** the timeline marks when Reeg, Gree or Ereg is killed, and when one of them leaves at 75 % or 25 % of its health.
- **Players:** export account-keyed Quickness and Alacrity boon statistics as JSON for Squad Notes.
- **Logs:** automatically save the latest player boon statistics to the default arcdps log folder for Squad Notes.
- **Logs:** rescanning the local database shows how many logs remain and an estimated time based on the observed reading speed.
- **Logs:** a button to hide training golem logs from the list.
- **Boss overview:** Boneskinner and Whisper of Jormag appear in Strikes.
- **Boss overview:** portraits for Boneskinner and Whisper of Jormag.
- **Statistics:** small boss portraits appear beside encounters.
- **Boss overview:** Old Lion's Court has its own section in Strikes.
- **Boss overview:** the numbers can be of all time or only of the current patch.
- **Filters:** the button is filled in gold and names what is filtered, and the boss overview says so too.
- **Dhuum:** at 10 % the golden dome of Desmina stands in the middle.
- **Mechanics:** at Samarog, the large and small green circles that were done and those that were failed. At Qadim the Peerless, the red tether caught from another player, and hits by magma and lightning.
- **Wingman:** an uploaded log has a **Send to Wingman** button, which adds it to gw2wingman.
- **Greer:** he, his helpers, the Proto-Greerlings and the Empowering Beasts move like in the game for each of their attacks, with the whole body and with legs that bend. Hits, landings and orbs come at the right moment.
- **Ura:** she and the fumarollers move like in the game for their attacks: slams, jumps, the dive and the climb back out, raised arms and the rolling Mantle Grinder.
- **Decima:** she moves like in the game for her attacks: stomps, jumps, the arm that points up for the arrows, and the fall after her defiance bar is broken. Where an attack hits, golden spikes and lightning break out of the ground.
- **Kela:** she, her crabs and the crocodiles move like in the game for their attacks. New are the tall rolling wave with its arrow, the ring and shock waves of Tantrum, the disc of sand where she is under the ground, the sand of the crabs, lightning, bees, the area of the tornadoes, and lines to the carrier of the artifact and to the prey of each crocodile.
- **Decima:** the circles of Aftershock, the cone of the Transcendent Boulders, and the shield during Flux Nova show.
- **Command line:** give two logs of the same boss to open them side by side in the compare view.
- **Links:** replays from Wingman and dps.report links show the areas on the ground and more of the enemies, like the black oil and the hands of Deimos. They are read from the page of the report.
- **Players:** for each player, in how many logs they gave Quickness or Alacrity as a DPS or as a healer, and the average uptime in their subgroup for the boon they provided. It is kept by player, so it stays when logs are deleted. The logs are read once again for it.

### Changed

- **Statistics:** Quickness and Alacrity column headings are shortened to **Quick** and **Alac**.
- **Statistics:** boon uptime uses each player's active time, excluding time after death, and separates Quickness from Alacrity.
- **Logs:** report links have visible copy icons, the separate **Open here** button is gone, and expanded player lists label boon healers and boon DPS.
- **Boss overview:** hovering over a boss shows its name and raid wing right away.
- **Logs:** training golem logs are hidden by default.
- **Greer:** new models for him, Reeg, Gree, Ereg, the Empowering Beasts and the Proto-Greerlings, much closer to the game.
- **Ura:** new models for her, the fumarollers and the ventshots, much closer to the game.
- **Decima:** new models for her and the Transcendent Boulders, much closer to the game. The three areas of Foreshock show one after the other, and her jumps have all their rings.
- **Conjured Amalgamate:** a new model, much closer to the game, and it moves like in the game: slams, the clap, throwing gold, an arm that falls off and comes back, and at the end it falls apart. Both arms move with the whole body.
- **Kela:** new models for her, the Executors of Waves and the crocodiles, much closer to the game and in their real size.
- **Guardian's Glade:** the arena of Kela is a jungle like in the game: dark cliffs with moss, vines, ferns and blue flowers, wide trees and palms, pale sand, and the shade of the trees on it.
- **Samarog:** new models for him, his spears, Guldhem and Rigom, much closer to the game and the first two in their real size. Samarog moves like in the game: claws, sweep, bludgeon, stomps, the leap to his alcove, the call for his helpers and his death.
- **Samarog:** the large circle of "Choose your allies wisely" has an orange edge and fills with red, and only the small one is green. Falling spears warn the same way, and spears in the ground send out a fiery ring at each pulse.
- **Kaineng Overlook:** new models for Minister Li, the Enforcer, the Mindblade, the Ritualist, the Sniper, the mech and the spirits, much closer to the game. The mech has its real size, about 10 m.
- **Performance:** a replay needs less of the processor, above all while the target has its red outline.
- **Performance:** the replay no longer stops for a moment when minions, enemies or effects appear for the first time. Loading a fight takes one or two seconds longer for it.
- **Command line:** one log, also by double click, opens the page of its boss, not the replay. The list has only that log, and its time stands next to your other kills.

## 0.9.0

### Added

- **Compare:** watch two logs side by side, with separate timelines and damage meters.
- **Start page:** personal-best marks, strike and raid statistics, boss totals, and specialization filters.
- **Statistics:** kill and failure charts by balance patch, and player or specialization statistics.
- **Logs:** reopen a replay from the command line, `npm run open`, or a Wingman or dps.report link.
- **Skill bar:** charged Mesmer mantras show charges, and merged Soulbeasts show their pet skills.
- **Timeline:** easier downed and defiance marks, defiance durations, zoom and scroll controls, and downed or dead player names.
- **Replay:** CM and LCM labels, boss health, and arena-loading progress.
- **Boons and gear:** subgroup boon sources and uptimes, with writ bonus time shown under Uptimes.
- **Raids:** more mechanics, timeline marks, Mechanics tab counts, and special action key displays.
- **Bosses:** new movements and looks for Slothasor, Matthias, Gorseval, Sabetha, Keep Construct, Xera and Sabir.
- **Greer:** area fills, Empowered stacks, purple orbs, head signs, and clearer defiance phases.
- **Cerus:** Malicious Intent marks, larger embodiments, and clearer large-orb and burst effects.
- **Dhuum:** Death Mark movement, Cataclysmic Cycle wind, the ritual, and challenge-mode Echo tracking.
- **MAMA, Dagda and Minister Li:** clearer attack areas, a blue platform wall, and split-phase timeline marks.
- **Adina, Decima, Mursaat Overseer and Icebrood Construct:** phase, defiance, tile and spinning-ice timeline marks.
- **Sabir:** clearer Fury of the Storm and large tornado effects.
- **Conjured Amalgamate and Kodan:** quarter-platform arm slams and updated Voice and Claw movements.
- **Desktop app:** the installer asks whether `.zevtc` logs should open with the app, and the names of the `.exe` files have no version number.

### Changed

- **Dhuum and Sabetha:** timed bombs have clearer, smaller or dimmer effects.
- **Sabir:** Fury of the Storm fills the platform dimly before bursting.
- **Twin Largos:** phases now run from Nikare to Kenut to both together.
- **Deimos:** Thief, Gambler and Drunkard phases no longer appear on the timeline.
- **Camera:** removed the Behind button; the C key still switches the view.
- **Start page:** best, median and slowest kills open from the boss duration, and failed fights are hidden at first.
- **Players and guilds:** the top 100 players and guilds are listed, with player and guild searches covering all records.
- **Players:** figures are 6 % taller, and the Gear tab is now called Uptimes.

### Fixed

- **Logs:** failed fights no longer count as kills in some cases.
- **Timeline:** enemy health no longer jumps back to 100% after death or in the middle of Cairn.
- **Dragonvoid and Decima:** the purification orb stays above the floor and the conduit arrow shows in the last phase.
- **Twin Largos:** players inside Nikare's bubble no longer show a star.
- **Replay:** damage numbers over tall targets and arena elements now use the correct position.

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
