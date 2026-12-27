# Knowledge about the bosses and arenas

Notes for everybody who works on the bosses: what the real models and arenas look like, where the numbers come from, and what is done and what is missing. All of it was measured or written down by hand. **No models, textures or maps of the game are in this project**, they belong to ArenaNet.

## Where the information comes from

| Source | Good for |
| --- | --- |
| The log itself | Positions, hits, casts, buffs, effects with their GUID, gadgets with their states |
| [Elite Insights](https://github.com/baaron4/GW2-Elite-Insights-Parser), folder `GW2EIEvtcParser/LogLogic` | What an effect or a buff means, sizes and durations of areas |
| `Gw2.dat` of an installed game, only read | Shape and colors of the real models and arenas, their exact sizes |
| Videos and their still pictures | Colors, light and mood in the fight. The maps in the game files are brighter than the fight. |
| [Wiki](https://wiki.guildwars2.com) | Names and rules of the mechanics |

Rule of thumb: shapes and patterns from the game files, colors and mood from the videos.

### Reading Gw2.dat

- It is an archive with numbered files. The header tells where the table of entries is, and the second and third entry are the index from file numbers to entries. Most files are compressed with the Huffman method of the game.
- Models and maps are "PF" pack files with named chunks: `GEOM` meshes, `MODL` materials, `SKEL` bones, and in maps `area`, `trni` (ground), `prp2` (things that stand there), `env` (light and haze), `havk` (collision).
- The layout of the fields changes with the versions of the chunks. The tables that describe them are inside of `Gw2-64.exe`, so they can be found there instead of being guessed.
- The file with the content (`cntc`) connects a species with its model. Model 104256 is an empty dummy: such a helper is not visible in the game, so it must not get a figure (`kind: "none"` in `looks.ts`).
- Further reading: [T3D](https://github.com/njibhu/t3d), [gw2DatTools](https://github.com/ahom/gw2dattools), [gw2formats](https://github.com/rhoot/gw2formats), [Gw2.dat on the wiki](https://wiki.guildwars2.com/wiki/Gw2.dat).

**Map files:** Spirit Vale 1151420, Salvation Pass 1383309, Stronghold of the Faithful 1454070, Bastion of the Penitent 1645215, Hall of Chains 1906329, Mythwright Gambit 2045250, Key of Ahdashim 2157962, Icebrood Construct 2203371, Voice and Claw 2224355, Fraenir 2224381, Boneskinner 2224406, Whisper 2251486, Cold War 2299088, Old Lion's Court 2771205, Aetherblade Hideout 2649141, Xunlai Jade Junkyard 2642769, Kaineng Overlook 2646104, Harvest Temple 2702043, Cosmic Observatory 3134778, Temple of Febe 3135805, Mount Balrior 3559095, Guardian's Glade 3748908, Nexus of Eternity 3813077.

**Models of species (species → file):** Vale Guardian 15438 and its split guardians → 1108518, Gorseval 15429 → 1108834, Sabetha 15375 → 1299888, Slothasor 16123 → 1376614 (Slubling 1376599), Keep Construct 16235 → 1450735, Cairn 17194 → 1464703, Samarog 17188 → 1629793, Deimos 17154 → 1629195, Dhuum 19450 and Ender's Echo 19628 → 1891759, reaper 19831 → 1725347, Tormented Dead 19422 and Messenger 19807 → 1891777, Deathling 19759 → 1893911, Enforcer 19681 → 1893747, Statues of Ice 19691 → 1891819, of Death 19536 → 1893757, of Darkness 19651 → 1893907, Nikare 21105 → 2037536, Kenut 21089 → 2037526, Qadim 20934 → 2037567, Zommoros → 2037586, Ancient Invoked Hydra 21285 → 1759848, Iceborn Hydra 21163 → 1759835, Pyre Guardian 21050 → 2038994, Adina 22006 → 1750152, Sabir 21964 → 1750143, Qadim the Peerless 22000 → 2155517, Greer, Gree and Reeg → 3373429, Decima → 3373705 (26856 → 3373747), Ura 26712 → 3422174 (26744, 26797 → 3441280, 26766, 26795, 26799 → 3441348), Cerus and his embodiments → 3119937, Dagda 25705 → 3120224 (25829, 26000 → 3119861), Nexus of Eternity 28106 → 3800174 (28017 → 3804830, 28033 → 3804824, 28107 → 3819490, 27929, 27958 → 3804251, 28065, 27934 → 3804168, 27933 → 3800110), Old Lion's Court 25413 → 2758633, 25415 → 2758626, 25419 → 2758619, Ankka 23957 → 2586679, Jade mech 24660 → 2589327, 23793 → 2588890, Icebrood Construct 22154 → 2197945, Fraenir 22492 → 2219759, Icebrood elemental 22576 → 19106, Boneskinner 22521 → 2218783, Whisper 22711 → 2245559, Freezie 21333 → 2075195, kodans 22343, 22481 → 18861, Kela 27124 → 3699300, golem 16199 → 515284.

Without a model of their own, because they are dressed people: Matthias, Xera, Mursaat Overseer, Soulless Horror, bandits, White Mantle, prisoners, the statues' people of Keep Construct.

## Portals of players

The entrance and exit of a mesmer are purple circles with an upright portal in them (`src/replay/build/portals.ts`, `src/scene/effects/portals.ts`).

- Effects and sizes are those of Elite Insights: waiting entrance `F3CD4D9B…`, open `3C346BE3…`, r 90. The White Mantle device has `D43373FE…` and `388CF924…` with the same rules.
- The waiting effect can stay in the log after the portal is gone. It ends when an open one starts at its place, when the player loses Portal Weaving (10198, device 34978), or after 60 s. When the exit is placed it has a waiting effect of its own for 1 s. Open ones are there for 10 s.
- Dimensional Aperture: effect `9246D82C…` and a gadget "Portal" (species 47259) with buff 71890 until it despawns. Its radius is its hitbox, 120.
- Guesses: how the portals look, and the blue of the White Mantle device, which none of the logs that were searched has.
- Missing: they are not on the minimap, and the Shadow Portal of thieves still looks as before.

## Sizes of the arenas

In meters (1 inch of the game is 0.0254 m).

- **Vale Guardian** r 39.5, plate r 4.8, signs at 0.575 r, borders of the sectors at N, 30° and 150°
- **Gorseval** bowl of earth r 38 (1500 inches), rim of stone to r 45.7, lake 19 m below
- **Sabetha** steel octagon 19.85 to its sides, wood 28.05, cannon discs r 4.3
- **Matthias** r 35 with 12 sectors, rows of 6.87, plate r 2.25, 4 fountains r 3.7 at the diagonals, 32.5 from the middle
- **Keep Construct** r 32, 12 windows, statues at r 36.8 every 30° from 15°
- **Xera** main tower r 28.2, six towers r 17.8
- **Cairn** r 34.2
- **Conjured Amalgamate** ring from r 18.9 to 44.9
- **Dhuum** star with 7 tips at 33, the walls 45 to 50 from the middle (15710, 705)
- **Qadim** triangles with a side of 49, circle r 14 to 15.5, inner circle r 6.8

## What the real models look like

**Ten of them follow pictures** in `docs/bosses/real_pics` now, and where a line below says otherwise, the picture counts: Vale Guardian (blue like glass with lightning and one round eye), Gorseval, Sabetha, Slothasor (orange and yellow wet hide), Matthias (the man until 40 %, then the abomination, see `Matthias` in `salvation-pass.ts`), Keep Construct, Xera, Cairn (black and crimson crystal), Mursaat Overseer (bronze) and Deimos.

- **Vale Guardian:** slim, smooth, gray-white humanoid. Pointed head like an onion with a dark round hole as its face. Thorns at shoulders, forearms, hips and knees. The split guardians are the same in glowing red, green and blue.
- **Gorseval:** (made again after the picture, `gorseval.ts`) huge ivory crest with two lobes and dark furrows over a bulbous skull without eyes, long tongue between pink frills, very long arms with high elbows, planted far apart with four claws and prongs, short bent legs with webbed feet with five toes, all of dark glossy cords with blue light in them, thorns and hooked branches on the back, ringed tails, blue fire. The fire is kept thin: the camera is often behind him.
- **Sabetha:** long black hair, dark red and black leather with orange-gold trims, large plate on one shoulder, long split coat.
- **Slothasor:** brown round back, red glow at neck and shoulders, yellow limbs, dark thorns, small face with fangs low between long thick arms.
- **Keep Construct:** gray-green old stone pieces, split double face with two pointed miters, red crystal seam through the chest, red crystal in a bowl on one shoulder, columns as legs, many loose pieces.
- **Cairn:** floating black-red shards, hooded head with orange eyes, spikes on the shoulders, claws.
- **Samarog:** demon on four legs with two more arms, horns of a ram, long tail, brown-red skin, dark plates, shackles and chains at the legs. His spears have large rough gray stone tips and shafts with rope.
- **Deimos:** wide headdress with horns and lanterns, bare chest with a red rune, dark spiky skirt, spiked mace on a chain.
- **Dhuum:** black plate armor, two horns that point inwards, violet glow in chest and elbows, green eyes, huge scythe with a green spiral. **Reapers:** beige ragged hood and shoulder cape, dark crown with horns and green lines, black skull with cyan light in eyes and mouth, thin dark arms with claws, two long dark sashes, body of light blue ghostly cloth. **Tormented Dead:** dark red-brown demon, pale face with teeth at the top of a thick neck, second mouth on the belly, orange claws, hoofs. **Deathling:** dark violet spider whose pointed abdomen stands up. **Enforcer, Spirit Horde:** dark brown skeleton with bright green eyes and joints.
- **Nikare and Kenut:** golden armor and mask, white-blue hair, blue fins at the ears, shining fins at the arms, gray skin.
- **Qadim:** four black arms with cracks of lava, golden skull with four tall horns, golden shoulder plates, long dark cloth with a golden pattern. **Zommoros:** blue djinn with four arms, golden-brown crown with blue gems, dark gray robe. **Hydras:** three heads, dark blue with a turquoise hood, or red-orange, gray and yellow-green. **Pyre Guardian:** whirls of pure flame. **Wyverns:** Matriarch dark gray, Patriarch brown.
- **Adina and Sabir:** four arms with cuffs and broken chains, mask like a skull with purple eyes, bony shoulder plates like leaves, torn gray-green robe, beige sashes.
- **Qadim the Peerless:** four arms, golden crown like antlers, golden plates, dark violet skin with stars, long cloth with golden blades. Entropic Distortion: smooth white ghost.
- **Greer:** brown splintered wood, green shining eye, yellow shining belly, pink ribs, twigs. **Decima:** dark gray rock with pale veins, colored joints (yellow, orange, green, purple), blocks of sandstone on head and arm, one long horn. **Ura:** orange-brown lumps of rock, craters with green water on the back and the left arm, spikes, yellow shining joints, legs like shells.
- **Cerus:** collar of dark horns, copper chest, arms of floating pieces, dark leg armor with spikes. **Dagda:** norn woman with blue skin, black mohawk, violet shining dress with dark metal. **Nexus of Eternity:** 28106 is a blue drop with a bubble and a small dark winged figure, 28017 a staff with a dark disc with a teal star, 28107 a blade of white-blue light.
- **Strikes:** Ankka is an asura with a dark hood, red eyes and black leather. The Jade mech is white-gray with green horns and a round core. Old Lion's Court has slender red-black mechs with four curved wings. Icebrood Construct: gray rock with horns and one giant arm. Fraenir: norn with a horned helmet and an arm of cyan ice. Kodans: polar bears in dark gray armor with red straps. Kela: giant violet-red crab with golden tips.

## Pets of players

The mech of a mechanist and the flesh golem of a necromancer have their own bodies (`src/scene/actors/pets.ts`).

- Jade Mech CJ-1 is species 23549, model 2502035, shown at half the size of the file (the number at byte 356 of the creature entry, read as its size factor): 3.35 m high and 3.7 m wide. Bronze plates over jade, four pipes on the back, crescents of jade on the shoulders, legs that bend backwards, parts that float.
- Flesh Golem is species 1792, model 13989, at its own size: 3.05 m high. Thin legs, long arms with clubs of bone and a dark claw, an arched shell with pale stripes and one horn.
- The logs have a hitbox of 30 and 24 wide without a height for them, so the sizes come from the files.
- Guesses: that byte 356 is the size factor (it is 4 for Keep Construct and 1 for the golem and Dhuum, which fits), and the colors, which follow the textures of the files and were not compared with a video.

## Ids that are useful

Buffs that connect two actors: Dhuum shackles 47335 and 48591 (teal), dangerous 48042 (yellow), messenger 47702. Keep Construct statues 34912, 34925. Samarog fixation 37868. Temple of Febe Malicious Intent 70245, 70675. Whisper chains 59120 (warning), 59100. Ankka lich 66075, fixation 66140. Old Lion's Court noxious blade 68401. Freezie Icy Barrier 53510.

## Hitboxes and the border of a boss

- The `hitbox width` of the log is the **radius** in inches, not the width: players have 24, and Elite Insights doubles it. The distances of players to Decima (375) stop at 400, which is her radius and theirs.
- A red line with four notches shows it for every boss (`src/replay/build/borders.ts`), only while it can be attacked: targetable, alive, seen by the recording player, and without the buffs 757, 762 or 895. That the game hides its own ring while a boss is invulnerable is not known, this is a choice of the replay.
- Gadgets like the Conjured Amalgamate or the Dragonvoid have 8 or 50 there, which is not their size. Their **attack targets** (state change 23) have the real one, with their own place and targetable state: Amalgamate 835 and arms 250, Dragonvoid 400, Deimos gadget 264, Demonic Bonds 115.
- Gadgets with less than 20 and no attack target get none.

## Outline of the target

- It is not a pass of the composer: after the picture, the body of the target alone is drawn into a mask, and a line is drawn around it (`src/scene/effects/outline.ts`).
- The mask camera sees only layer 2. Layer 1 belongs to the map of the arena; with it the whole arena is in the mask and the outline disappears.

## Damage meter

- **Group boons (src/replay/build/boons.ts):** Quickness and Alacrity are a queue of stacks on each player, and the running time counts for who applied or extended it. StackActive (27) says which stack runs. Extensions have no source in the log; those of Herald's True Nature (51696) go to whoever casts it then. Other extensions without a source count for nobody. Checked against Wingman on a Gorseval kill: within 0.6 points.

- CC is damage on a defiance bar: strikes with result 10, the value in tenths (also in Elite Insights). Those of the generic skill 23276 without a source are the bar recovering or soft CC, and belong to nobody.
- What counts follows Elite Insights (`src/replay/build/damage.ts`): strikes, buff damage and life leech of a player and their minions, not against friends, not against the defiance bar. Results 8 and 9 (killing blow, downed) are only signs. Damage into a barrier counts, except on Nikare, Kenut and Cardinal Sabir. The swords thrown at the Conjured Amalgamate (skill 52370) are a row of their own.
- arcdps in the game has no such rules for single bosses, so there it may show the sword and barrier damage for the player. This was not checked in the game.
- A hit can have no source address, for example of a mech that is far away. It is found by the instance id within 300 ms of the time that the agent was there.
- The time starts when the squad enters combat, as in arcdps. Elite Insights starts some fights later (Qadim 10 s, Xera and Conjured Amalgamate 2 s).
- "Boss" is every actor with the role boss. Elite Insights also counts split guardians, hands and the like as targets of the full fight.
- Checked against the reports of Elite Insights 3.27.1 for 13 logs: within the window of its fight every player has the same damage, except for one shot of a mech at Deimos.

## Crowd control

arcdps writes knockdown (23294, 23300), knockdown or pull (23295), float (23296), launch (23297) and fear (23307) as events with result 12 on the player, with the duration in the value. It also writes them when Stability stopped them: those players keep casting and moving. So they are left out while the player had Stability.

## Mechanics and timeline marks

`src/encounters/mechanics.ts` has the ids for each boss. Each one was counted in real logs. A report of Elite Insights only gets those that follow from buffs and casts.

| Boss | Counted | Found by |
| --- | --- | --- |
| Sabetha | timed and sapper bombs | buffs 31485, 31473 |
| Matthias | sacrificed, CC on them | buff 34442; results 10 of players on the sacrificed one (in tenths) |
| Cairn | lifted by a green | hits of 37611, 37629, 37642, 37673, 38074, 38302 without stability (1122) |
| Samarog | chosen at his bar | buff 38199 |
| Deimos | triggered a black oil | first hit of Rapid Decay (37716) of each oil (species 17332) |
| Dhuum | bombs | buff 47646 |
| Sabir | special action key | effect `40818C8E…` of the player and the loss of buff 56123 within 100 ms |
| Adina | blinds, pillars | buff 56593; effect `591BDFC7…` on the player |
| Greer | knocked | hits of 75036, 75195, 75286, 74804, 75070, 75210 without stability |
| Decima | arrows, red arrow | buffs 74774, 75441, 75023, 75151, 74789, 74712, 75034; 74845 |
| Ura | bubbles, rings, geysers | buff 75067; effect `093D22A7…`; effects `EE7B1787…` (normal) and `69D4F4DF…` (challenge) on the player |

- Deimos: of 18 oils in one log only 4 were triggered by a player who was up.
- Soulless Horror: the defiance state of the log stays 0, its bar drops during Howling Death (48662).
- Dhuum: the dip is Death Mark (48176), twice in a kill. Greater Death Mark (48210) is not marked.
- Xera: buff 34997 is on those who are sent to the other platforms. It has no source.

## Frame rate

- Drawing is mostly limited by the processor: three.js draws 700 to 1,200 objects each on its own, most of them twice because of shadows. At Dhuum and Deimos the graphics chip inside the processor only reached 19 fps.
- three.js draws a see-through surface with two sides twice and looks for its shader again both times. Clones, spirits and fading bodies are such surfaces, and there were up to 490 of them. They are drawn once now (`forceSinglePass`, `src/scene/fade.ts`), which saved about 40% of the frame at Dhuum and Deimos. In the picture a little more or less of the inner parts shows through them.
- Because of that, `material.needsUpdate` has to be set when a body starts or stops to be see-through, or it does not fade.

## State of each boss

Each section says what is done, what was found out (GUIDs, ids, sizes, times), and what is still missing.

### Raids

#### Vale Guardian

**Done:** own body for the boss and the three split guardians (`vale-guardian.ts`), red seekers with their circle, green circles with the light and its bolt above them, lightning while his defiance bar is up, thirds of the floor as a shining labyrinth, pylons as pale obelisks that shine in the color of their guardian and sink when he dies.

**Found out**
- Seeker 15426: circle r 180, there for as long as the actor lives. In the game a pink-red ball of about 1 m with small white bolts below it.
- Green circle `43FD7394…` (Distributed Magic): r 180, 6 s, with a light blue ball 3 to 4 m above it.
- Blue teleport `55364633…` (Magic Spike): r 90, 2 s, then `E71EC900…` 1 s, a white-blue column.
- Magic Storm 31419 (defiance bar): red circles `0D219284…` r 110 to 120, 3 s, then lightning `4E547E3A…`.
- The thirds are gadgets with a hitbox of more than 1900 in the middle, states "on" and "off". In the order of their first "on": green (150°), blue (30°), red (270°).
- Pylons are gadgets with the states `demogreen`, `demoblue`, `demored` at the end.
- The circles with r 1500 that Elite Insights draws around the split guardians are not visible in the game, so they are left out.

**Missing:** the ruins and the road at the edge, and the low wall of stones around the real floor.

#### Gorseval

**Done:** own body (`gorseval.ts`: twisted roots, web of blue light on the back, crest with two halves, spines of vertebrae), dark orbs with their growing circle, Ghastly Rampage in its five rings, Spectral Impact, World Eater, shield, circles of the Charged Souls. The arena is the real basin: a dished floor of earth and moss, a broad rim of mossy stone with two low parapets of rock, walls down into a lake that turns around it, updrafts at the diagonals, high trunks and cliffs (`moat.ts`, `floors/wilds.ts`), and the 8 walls of spirits (`fixtures/barriers.ts`). They are drawn from both sides, and thinner seen from outside: with the one-sided water they were invisible from inside the arena.

**Found out**
- Dark orbs are gadgets named "Spectral Darkness" with 29,880 health. The state `launch` is their start, `destroy` their end. Without the second one they stay until the boss is dead. One comes every 6 s from his second phase on. Many of them never fight, so they are no actors.
- The circle around an orb grows by 9.6 inches per second, starting at 0. This was measured with the first hits of players in 90 logs: 166 after 15 s, 390 after 40 s, 713 after 77 s.
- Ghastly Rampage has one effect for each ring, each 360 wide: layer 0 `029CD345…` is a circle, layer 1 `D9F8F612…`, 2 `7D9FC827…`, 3 `94776998…`, 4 `A0CB3F87…` are rings up to 1800. The middle is (1657, -4483.6). 3 s of warning.
- While his defiance bar is up, he casts Ghastly Rampage (31834), 3.6 to 6 s until it is broken. He stamps with legs and arms for it (the user says so about the game, the pose itself is made up).
- World Eater 31616: r 600, 10 s. Spectral Impact 31875: hits after 1.2 s, r 320. Protective Shadow 31877 is a buff on the boss: r 300.
- Charged Soul 15434: r 220. Ghastly Prison `16BBFDBE…`: r 80, 2 s. Spectral Prison has 44,820 health.

**The arena** (from the Spirit Vale map in Gw2.dat, the wiki map and the logs; the earlier island with a way and a gate in the west was wrong)
- Middle (1624, -4462). The rim is one model (1151267, scale 1.16) from r 1500 to 1800, its top at z -1997 and its bottom at -1864. The floor is terrain: a bowl, from z -1910 in the middle to -1992 at r 1500, as players stood in 12 logs. Players also walk on the rim.
- 8 Spirit Barriers stand at r 1830 to 1920. They are at full height from the start of the fight: a screenshot of the game shows them so before their state `rebuild`, which comes 5 s after `unlurk`. After `demolish` the same two states bring them back. That they rise with `unlurk` then too is a guess from the start of the fight. Skills of players (Binding Roots, Black Hole) are gadgets with states at exactly the same place, so only those with 522,900 health are walls.
- Updrafts are gadgets at r 2400 to 2600, z -1219 (770 below the rim), at the four diagonals: (3190, -2636), (-333, -2887), (-169, -6347), (3383, -6442). They are on until the boss is dead. Two more, in the west and north, turn on then.
- Players come from the north (by an updraft far out), not over a bridge.
- The heights of the parapets, the water level and everything further out are estimates.

**Missing:** the updrafts at the edge and the white sky while the platform breaks.

- The dark orbs give buff 31498. The log writes each application twice.

#### Sabetha

**Done:** flame wall with its warning (`fixtures/flames.ts`), bridge from the stump of a tree in the north-east (`gangway.ts`), cannon plates at their real height, shields around the cannons, burning spots of the turrets, time bombs, sapper bombs, the cones of Kernan, the quake of Knuckles, the fire of Karde and the arsonists. New clothes for her, darker wood and violet-blue steel, large trees.

**Found out**
- Flame wall: cast 31332 (Firestorm), 12.8 s. For 2.75 s there is only an orange arrow in the direction where she looks at the start. Then the wall starts there and turns once counterclockwise in 9.5 s (0.66 rad/s). Length 1300, width 60. Her facing is not logged while she turns. The hits of players in 32 logs fit to this.
- The bridge goes from (20, 19) to (34.5, 32.3) in meters east and north of the middle. Players start on it, 2 m higher than the platform.
- The floor is at z -2457, the cannon plates are at about -3035.
- Buffs on players: time bomb 31485 (r 280, 3 s), sapper bomb 31473 (r 180, 5 s).
- Kernan 15372, Bullet Hail 31721: three cones of 28°, 54° and 81°, r 1500, one every 0.8 s. Knuckles 15404, 31763: r 180. Karde 15430, 31761 and arsonist 15421, 31664: cone of 60°, r 600.
- Cannon shield `3C4BADFC…` is anchored to its cannon. Turret shot `1D17794F…`: r 100, 25 s. Cannon barrage `3ED61C8A…`: r 240.

**The decks of the cannons** (`sabetha-decks.ts`, from the map): round iron plates (model 1151268 at scale 0.35, radius 335 inches), with a wooden gantry over the cannon (60600) and a stack of bombs (1151274). Middles: (-1969, 2992), (-5404, 166), (-4799, 6425), (-8258, 3644), players stand at z -3044, -3024, -3038, -3053, and nobody in 15 logs stood further than 331 from a middle. Effects above a deck are laid on it (`ledges` in `arena.ts`). The beams that hold the decks are a guess.

**Missing:** the nets below the platform, and the state "damage" of the platform when it breaks at the end.

- The timed bomb (31485) goes off after 4 s, when its buff ends; Elite Insights draws it for 3 s. No effect marks the explosion.

#### Slothasor

**Done:** circles around all mushrooms that can be eaten, and a filled one while they spit; the blue mushrooms that turn a player into a slubling; tantrum with its circles below the players; fire breath with its warning; spores; volatile poison and its growing puddle; fixation. New bodies for the boss and the slublings after the models 1376614 and 1376599, dark red mushrooms, and the cave: pale rock with round holes (`scenery/holes.ts`), toadstools and giant mushrooms (`scenery/toadstools.ts`), moss with a dusty path (paving "swamp").

**Found out**
- The poisonous mushrooms are gadgets with 14940 health and a box of 73. State "launch" is Toxic Cloud 34565 with a sharp radius of 360, about once a second. "demolish" is eaten, "rebuild" is back.
- The four blue mushrooms have the states "on" and "off", at (8856, -528), (7596, -1416), (6883, -357) and (8226, 1006).
- Tantrum: cast 34547, circles are effect `CAF62AE3…`, r 100, 2 s.
- Halitosis 34516: cone of 60°, r 600, 1 s of warning and 2 s of fire. Spore Release 34482: r 700, impacts `E1853AD6…` r 100.
- Volatile poison: buff 34387 (r 180, 8 s), then `49D370B6…` grows from 180 to 900.
- Buffs: slubling 34362, fixation 34508, narcolepsy 34467 on the boss.
- The floor is uneven. Flat circles were hidden in it, so `drape.ts` lays them on the floor.

**Missing:** the boss does not lie down while he sleeps (34467), and the dark branches above the cave, as they would cover the view from above.

- A slubling eats a poisonous mushroom with skill 34408. The mushroom changes to `demolish` 2.36 s after the cast starts.

#### Matthias

**Done:** shards of rage with their warning, the gaze, the blood shield, corruption, unstable blood and its wells, benediction, sacrifice, ice, clouds, spirits and tornados with their circles, the orb of the Oppressive Gaze with its way, the blood shards, and his growth at 40 %. New body, a black and brown floor, and the open temple with twelve arches, hooded statues, a spiked fence, cages and red cloths (`scenery/temple.ts`).

**Found out**
- Shards of Rage 34404 and 34411: warning r 300, shards `0D219284…` r 120, 3 s.
- Oppressive Gaze 34380 and 34371: 1 s of warning, 4000 x 130.
- Oppressive Gaze is a missile (34380, 34371 as abomination): it starts 1.2 to 1.36 s after the cast, flies 2000 inches at 2400 per second, in the direction where he looks 1 s after the cast started. Logs without missiles only show the warning.
- Blood Shards 34480 and 34440 are missiles at 1200 per second, also those that players send back.
- At 40 % he casts 34427 (2.5 s) and then Unstable 34423 (6.7 s), where he starts to grow. The log has no size, and his box stays at 70. The factor 1.55 is a guess.
- Blood shield: buffs 34518 and 34376 on the boss.
- On players: corruption 34416 and 34473 (r 180), unstable blood 34450 (r 120, 9 s, then the well `9BEF037F…` r 300 for 90 s), sacrifice 34442 (10 s, the player is lifted), unbalanced 34367.
- Zealous Benediction 34511: r 180, 5 s.
- Circles of others: cloud 16108 r 260, spirits 16105 and 16114 r 180, ice 16139 r 200, tornado 16068 r 90.
- The fountains are at the diagonals and have the states "corrupt" and "purify". In the game they are flat wells in the floor, not basins with a column.

**Missing:** his own model was not found in the game files, so the body follows pictures of the fight. The dome is left out, as it would cover the view from above.

#### Keep Construct

**Done:** own body (`stronghold.ts`: two half faces with half miters, column with a crystal and a bowl as shoulders, broken columns as legs), spirits that come out of the statues, statues that shine, break and get rebuilt, green circles of the phantasms with their beams, Overhead Smash, Xera's Fury, Tower Drop, turning blades, white and red orbs, the core with its rifts and retrievers. The core is a large ball in a violet shell with turning bands and a ring below it, the rifts are swirls in the floor with a marked place around them, and a flash shows that the core reached one.

**Found out**
- Spirits 16228, 16236, 16244, 16248, 16264, 16274, 16278, 16282: the first two come at 11 s. Their statue has the state `brightlight` for 10 s before it breaks.
- The statues are 12 gadgets around the arena that look to its middle.
- Green phantasm 16237: r 210, 8 s. The beams meet high above the middle.
- Overhead Smash 34902: r 400. Xera's Fury 35103: r 550 on a player. Tower Drop 35086: r 400.
- Phantasmal Blades: 35064 has one beam, 35137 two and 34971 three. They turn by an eighth per second.
- Orbs are missiles of the skills 34914 (white) and 34972 (red).

- The core phase starts after the green phantasms. The core 16261 appears in the middle together with five Unstable Ley Rifts (16277) at about r 750, always at the same places. Players push the core, retrievers (16249) pull it away.
- A rift that the core reaches is gone before the phase ends (its agent ends), and Keep Construct gets one Compromised (35096) for each when it is back. Checked in all logs. At that moment the core was 7 to 146 inches from the rift, 78 in the middle, so the marked place (r 120) is an estimate. The radius that the game uses is not known.
- 16271 ("Xera's Energy") are invisible helpers.

**Missing:** the signs above players (fixation, colors of the orbs) and the jump of Tower Drop.

#### Xera

**Done:** ribbons around the towers only while they are there (`fixtures/ribbons.ts`), towers that break and whose pieces rise again (`fixtures/chunks.ts`), ley lines between the towers (`fixtures/leylines.ts`), giant Xeras and phantoms (`actors/bosses/xera.ts`), gravity wells on one half of the tower, shards with their pink shield, rifts, plates, red orbs of Temporal Shred.

**Found out**
- The ribbons are gadgets: they come with the state `warmupc` and are gone with `zeropose`. Older logs have no states, so there are no ribbons in them.
- The pieces of the main tower rise while the squad glides (state `windstorm`). Their heights, up to 9.9 m, come from the positions of players in 3 logs.
- Six giants at z -18812 and four phantoms at z -19075 are there from their first attack until the state `invis`. The phantom that casts reaches over its half of the tower: r 1150, 180°, 7 s.
- The ley lines are gadgets at z -20237 with the states `on` and `off`: six between neighboring towers and one from the south west tower to the main one. Each turns on when the Charged Bloodstone before it is collected. In the opening, half of the squad goes around the other way, so the direction comes from where the players are. Players glide 50 to 160 inches above the floor, almost straight. The color is a guess.
- Bloodstone shards are only dangerous while their state is `on`. The shield (r 230) ends when the rifts (r 75) are closed or the three plates (r 100) are pressed.
- Summon Fragments 34887: r 180. Temporal Shred 35128: red orbs.
- She has no model of her own in the game files because she is a dressed person. Her clothes come from pictures.

**Missing:** the dark red sky while the squad glides, the bubble of Intervention, the large circle around the fragments. The size of the giants is estimated from pictures.

#### Cairn

**Done:** own body (`actors/bosses/cairn.ts`), green circles of Spatial Manipulation with the time until they trigger, dashes with their warning, green circles and crystals, Shared Agony, Meteor Swarm, Orbital Sweep and Gravity Wave.

**Found out**
- The green circles have no effects in the log, but they are always at the same places. The places are those of gadgets with a hitbox of 73 at z -1436 whose state ends with `zeropose`. They are identical in 183 logs. All places are in `src/encounters/cairn.ts`.
- They trigger 6.3 s after 37611, 37642, 37673 and 38074, and 3.3 s after 37629 and 38302.
- Their sizes (r 80, 120 or 180) are estimated from where players stood. The places of 37611 are the five that no other skill uses.
- Green circle at the end of a dash `D2E6D55C…`: r 120. Crystals of the dash `BC98ABB2…`.
- Shared Agony is the buff 38049: r 200.
- Orbital Sweep 37631 and Gravity Wave 37910 follow Elite Insights. They were in none of the logs that were checked, so nobody has seen them in the replay yet.

**Arena:** the disc floats: rock hangs below it, the ground is 107 m further down and the cliffs stand 52 m from its edge. These distances are chosen for the look, not measured.

**Missing:** a check of Orbital Sweep and Gravity Wave with a long fight.

- Greens taken are counted from who stands in a circle when it triggers, so reports without hits have them too.

#### Mursaat Overseer

**Done**
- Plates like in the game: nine fields of 4 × 4 holes, a triangle of leaves on each side, a border of stone. Holes below the triangles are left out, and so are their spears (`src/scene/arena/grates.ts`).
- Shockwave of the boss (`MursaarOverseerShockwave`, 0F62A131…): every 3 s from 2.7 s on, 1.6 s long, on the boss. Skill 37952 hits everybody with it. It is not drawn: the user does not want to see it.
- Jade scouts (17181): a yellow dome of 100 while they have the shield (buff 38155), and a red circle of 1200 for their explosion (skill 37788).
- Protect: the circle of 180 and a bubble that unfolds out of it, also when the skills of players are hidden.

**Found out**
- Corporal Punishment of the scouts (38006) hits up to about 310 away, Soldier's Aura (37677) up to about 400.
- `creatures.json` of the reader has no model for 17172 and 17181, so the bodies come from pictures only.
- Protect is the effect `17BC358A…` of a player (4.3 or 7.5 s in the log, Elite Insights caps it at 5 s). Players inside get buff 56227 (Invulnerability, 1 s) again and again, up to about 190 away, already in the first quarter of a second. So the bubble has its full size at once; the 0.45 s in which it unfolds are a guess.

**Missing**
- The two attacks of the scouts above have no area, as no effect in the log shows their shape.

#### Samarog

**Done:** own body (`actors/bosses/samarog.ts`: four legs, two arms with spears, horns of a ram, long tail), spears with their warning, circle, pulse and shockwave, the front of his own shockwave, the spears that close the western recess while he stands in it (`fixtures/palisade.ts`), both green circles, the jump and the fast stomping while the defiance bar is up. Towers and walls of the prison (`scenery/bastion.ts`), field of spears at the edge.

**Found out**
- Spears: red warning `DB716FE8…` for 3.6 s, then a circle with r 300. Elite Insights says 240, but players were hit up to 331 from the spear, and the first misses are at 327. All spears pulse every 3 s (37901, 0.9 s).
- Shockwave `CCC4AB4F…`: 3.6 s after the start of Claw (37843), grows by about 490 per second, up to r 1030. It hits (37996) also while he stomps. Spears that it reaches send out one of their own.
- No effect or buff of the boss shows an area that belongs to the jump of Brutalize. The only one of his that grows at about that time is now and then the shockwave, so it is only drawn as a thin ring. Growing circles of players, mostly the wells of chronomancers, are there when they break his bar.
- The western recess: while he is in it (x below -5250, in the two split phases), players get Soul Swarm (37892) where they pass x -5000. After he has left, they walk into it without harm. So the spears are only there as long as he is. Where each one stands, how they look and the second it takes to rise are guesses: no effect shows them.
- Brutalize: jump 38136, then he stomps for as long as he has Fanatical Resilience (38226), then he recovers until 38013 ends.
- Inevitable Betrayal: 37966 r 300 and 38247 r 80, 6 s.
- The log only has one cast per second for the stomping. The three stomps per second in the replay are an estimate.

**Missing:** lines of the fixation, areas of Bludgeon and Prisoner Sweep, Anguished Bolt of Guldhem.

- Whom he is after has buff 37868 "Fixate: Samarog": it is whom he faces. The dome of the add phases has a guessed size of 420.

#### Deimos

**Done:** own body (`actors/bosses/deimos.ts`: hood of quills, horns with lanterns, pale arms that hold him, maces on chains), chains between the bonds and the demon at the start, green circles on the ground where players leave for the demonic realm and where they arrive (no beams, they were not wanted), time in the realm as a phase of its own, and the times of Unnatural Signet (38224) marked violet on the timeline (`highlights` of the replay). The realm is an arena of its own above the platform. Of his attacks, only the Annihilate slices, the black oil and the circles under the hands are drawn as areas, more was not wanted (no Mind Crush dome, no circles for the shock waves). The circle of the hands was taken away once and asked for again.

**Found out**
- Teleport: buff 38169, 1.5 s before they leave and again before they come back. Chosen by the green circle: 37730.
- The realm is at z -14083, its middle at (-8092.6, 4177).
- A chain breaks with the state `off` of its bond. Other states do not count: in one log a gadget at the same place has some. Without states all chains break when the boss appears.
- Shock wave 37982, Mind Crush 37613.
- In the last phase a gadget takes the place of the boss. arcdps does not log its attacks, but its effects show when it strikes.

**Missing:** nothing known.

#### Soulless Horror

**Done:** floor after the real map (eight thorns, windows, rings of lines), rings that fall one after another, all attacks of the boss with warning and hit, ending at the edge of the floor that is left, wurms at the edge, scythes, walls, soul rifts, Tormented Dead, fixation.

**Found out**
- Floor: middle (-10613, 854, -817), radius 1521. The rings are gadgets with half a hitbox of 1632, 1305, 1077, 914 and 750. One falls 2 s after the effect `81D9B5CF…`, at 90, 66 and 33 % of his health.
- Vortex Slash 47327, effect `D59706A7…`: the inner circle (r 380) hits after 2.5 s, the ring around it (to r 760) after 3.5 s.
- Quad Slash 48363 and 47915 hit after 2.04 s with `22A20548…`, the second one turned by 45°. Death Bloom 48500 with eight stripes hits after 2.52 s (`D580371A…`). Slice 48642, Corrupt the Living 48327, Howling Death 48662.
- Bony fingers `A280FBCE…` and large ones `72210A85…`: hit after 1 s, r 120 times their scale.
- Soul rift: warning `F4BE38BE…` 3 s, then `AB9A517A…` 57 s, r 400.
- 8 or 9 Flesh Wurms 19464 have fixed places at the edge and spit (47756) every 4 s. They die during the fight.
- Scythes 19396 start at about 20, 50, 80 and 110 s. Surging Souls 19474 come in rows every 15 s and need 21 s to cross the floor. Tormented Dead 19422 every 20 s. Fixation is buff 47434, Necrosis 47414.
- Slashes, spin and fists have no size in Elite Insights. They were measured from the hits of players.

**Missing:** wurms that come out of the ground when they appear.

**Model:** costume in `soulless-horror.ts` after `docs/bosses/real_pics/soulless_horror.png` (a picture from the user).

#### River of Souls

In the folders of arcdps this fight is named "Desmina" (species 19828), not the Soulless Horror.

**Done:** the arena is a river that rises to the hall at its end (`river.ts`), with rocks, dead trees and the cave. Everything on the ground follows its slope. Desmina's asylum, bombers with Bomb Shell, burning walls, enervators with their tether, spirit hordes, and own bodies for all of the undead (`undead.ts`).

**Found out**
- The way is known from Desmina's path: 30 points, up to z -5773 (126 m above the start). The water is about 25 m wide, and players stay within 350 of its middle. The second part is no prop of the map, so it is not in Gw2.dat as a model.
- Asylum: buff 47122 on Desmina, r 300.
- Hollowed Bombers are in the log long before they can be seen. They appear when they lose buff 762. Bomb Shell 48272: r 480, 3.5 s.
- The walls 19829 start to burn with buff 48132 and the effect `D6E19B1E…`, from about 62 s on. Size 160 by 390.
- Enervator 19863: buff 48730 is its tether. Spirit Horde 48313 hits Desmina.

**Missing:** the roof over the end was left out on purpose, as it would hide the players. The models of the bomber and the enervator were not found in Gw2.dat, so they follow stills of videos.

#### Dhuum

**Done:** the walls of the hall after the real map, with the door and its stairs in the west and the dais with the throne in the east (`dhuum-hall.ts`, `scenery/crypt.ts`), Dhuum on his throne until he stands up, the pillar of light while somebody is a spirit (`fixtures/pillar.ts`), and the countdown above the head of whoever has the bomb.

**Found out**
- The walls and the dais are in the collision mesh of the map (Hall of Chains, model at (9987, 1016)). Of 178,770 positions of players on the floor in 174 logs, 12 are outside of the outline. Ribs with torches are props at 8 places along the walls.
- The throne is part of the map: its seat is about 470 above the floor at (18150, 660), on a round dais around (18285, 660). Players walk up to x 17350, where the dais starts.
- The log has Dhuum at (16964, 669, -6225) in front of the dais from the start, although he sits on the throne. He is untargetable until 130 s. He casts 47489 for 10 s from 120 s on (133 s in one log) and stands up with it. All 174 logs start like this.
- The model in the game files (1891759) is 851 high, about 22 m, and the throne is made for that size. He is drawn at about half of it, so that he does not cover everything, and the seat is lower to fit him.
- The reapers (19831, model 1725347) are shown at 2.5 times the size of the file (byte 356): 5.85 m from the floor to the tips of the crown, and 4.6 m wide. The lowest wisps of the model are below the floor.
- A player in spirit form has the buff Mortal Coil (48281) and flies 45 m above the floor. Nobody gets closer than about 200 to the middle up there: that is the pillar of light (wiki: "light pillar", touching it kills). Its radius of 190 comes from this.
- Bomb: buff 47646, 13 s. It is gone earlier when the player uses Expel Energy.

**Guesses**
- The pillar is shown from the floor up to 2700 above it, and as long as anybody has Mortal Coil. Nothing in the log marks it, and its color and height are not known.
- The way down from the throne (3 s to stand up, then down the stairs until the cast ends) is made up. The log has no movement there.
- The shape of the throne follows pictures of the fight, not the model.

**Missing:** the ritual at the start and the vortex of souls high above the hall.

**Model:** costume in `dhuum.ts` and the weapon "Soulscythe" after `docs/bosses/real_pics/dhuum.png` (a picture from the user). Large blades use a dark steel, as the silver of the other weapons blinds in his hall.

- Bomb and soul split have no effect in the log. Their looks and sizes are made up.

#### Conjured Amalgamate

**Done:** body and arms after the real model, orbs of the collecting phase, white bubble around the boss and the conjured shields, bubble of the players' shield, arm smash with its tremor, falling junk, the wall of gold that turns around him and the broken ground behind it, the gold that he throws, and the great swords of the players (`src/scene/effects/thrown.ts`, `replay.thrown`). New file for the bodies that he calls (`conjured.ts`).

**Found out**
- The boss stands in the map as a prop, so photos of the arena show him: a head like a gate with a crown and two horns, chest plates with a mosaic of triangles, large drums as upper arms.
- His model is file 2039006, placed three times (body and arms are permutations 1 to 3) at a scale of 16.76 in the map 2045250. One unit of the file is 0.43 m then. An arm, from the shoulder along itself: rocks to 6 m, a rock cone to 10 m, a drum of 10 m in diameter to 17.5 m, a ribbed collar with a golden lattice band at 16 to 21 m, a rock stub to 27 m, and the fingers to 38 m. **The hand:** a block of rock of about 7 by 6.5 m with an arch over it, then two wedges of 7.3 m (3.5 m thick at the root) on a block and a drum of 3 m. They are **parallel**, their middles 3.7 m apart, so that only half a meter is between them. A thin thumb of 6 m is below them at the inner side. Small gaps are between all parts.
- The player's Conjured Slash (52325): 0.68 s after the cast, an effect `2276474B…` in the middle of the struck line, 400 ahead. A "Conjured Greatsword" (species 21237, its master is the player) casts 52370 and does the damage 1.04 s after the effect, with four effects `06152923…` 200 apart along the line. Elite Insights puts these hits on a helper called "Conjured Sword". 417 of 419 casts in 30 logs had the effect, the other two were cancelled.
- Each time the state of the body is `throw`, junk falls 3 to 3.5 s later (10 effects `41F2FD55…`), and at no other time. So he throws up the gold that then rains down.
- The orbs are missiles of the boss: balls 52086 (12 each second), swords 52105 and shields 51914 (one each second), 15 waves. They fly at 500 per second for about 6 s, from a half ring in the west to the boss. Missiles that players catch end about 0.7 s earlier.
- Collected swords are buff 52667 and shields 52754 on players. Swords that reach him give him 52074 (Augmented Power), shields 53003. The bubble has r 800, that of a conjured shield (21170) r 100.
- Arm smash: warning `C3B3FFF1…` at the start, hit and `B1AAD873…` after 1.72 s. Pulverize 52173 hits up to r 540, Tremor 52656 from there to r 1570. The state of the gadget is `smashlefta04` or `smashrighta04` from the same moment.
- Falling junk `41F2FD55…`: hits after 3 s, r 340 times its scale (0.4 to 0.8).
- Junk Torrent 52150: rows of five effects `9884E51C…`, one row each 0.56 s, 8° further each time. The broken ground `A02A8002…` stays 2.7 s.
- The players' shield 52780 gives buff 52973 for 10 s. Its radius of 360 is estimated from where players had the buff.

**Guesses:** how the sword moves (it rises over the player and flies along the line; the log only has where and when it strikes), its size of 11 m and the width of 200 of the struck line, how the gold looks and flies (Elite Insights and the log have no missiles for it), and the movement of the arms between the known places, as the animations of the model were not read. The size of the broken ground is estimated from the distance of its effects, as it never hit anybody in five logs.

**Missing:** the body is still smaller than the model of the game, only the arms have its sizes. The orbs that bring swords and shields to him are lights, not swords and shields.

**Model:** head, colors and the column on its back are after `docs/bosses/real_pics/conjoured_amalgamate.png` (a picture from the user).

#### Twin Largos

- **Boons are only stripped by Kenut's Vapor Jet (51965).** In 60 logs, three or more boons of a player went at once only with it (and a few times with her Aquatic Barrage), never with a skill of Nikare. Feedback calls it the jump of Nikare.
- She is teleported about 0.5 s before the cast starts, next to her target and looking at it (median 2° off at 0.1 s into the cast). The log has no stealth for it.
- The jet: 500 long and 250 wide ahead of her (Elite Insights, and where players lose their boons), 1.27 s after the start of the cast.
- **Aquatic Detainment (51755), the bubble:** the log does not lift its player, their height only follows the sinking platform, and no actor stands for the bubble. The replay lifts the path of the player itself (`liftInBubble`): 100 inches in 0.6 s, 150 more in the next 3.9 s, and down in 0.4 s when the buff ends. **This is a guess**, in height and speed.

**Guesses:** the mist at both places (splashes of water) and the golden lights that fly from the players to her show what happens, not how the game draws it.

**Model:** costumes in `largos.ts` after `docs/bosses/real_pics/twin_lagos.png` (a picture from the user), Nikare left, Kenut right.

- Bubbles of Nikare: effect `CF2C0CD6` for 2 s where they come up, then `50AE5083`. Water tornados of Kenut: missiles of skill 52130, each one a stretch of 10 s.
- Phases: a Largos starts one when it fights and ends it with buff 762 or its death. Those of Kenut are in the second row of the timeline.

#### Qadim

- **The lamp:** a flicker (effect 1AD3AB702AE2A84D926166F71D867136) comes 2.7 s before the lamp appears. With the lamp there is a gadget with a hitbox width of 50 at its place, for 3 s or up to about 5 s while nobody goes in. That is the circle that pulls (209 of 210 entries of 80 logs happen while it is there).
- Its radius is 400: those who walk in late get the Lamp Bond (51726) at this distance. The effect with it has the scale 4.

**Guess:** the replay shows the circle already with the flicker, filling until the lamp appears, as most are pulled in the moment it appears.

**Model:** costume in `djinn.ts` after `docs/bosses/real_pics/qadim.png` (a picture from the user). Zommoros wears it too, in other colors.

#### Adina

**Done:** jumping, rising and falling columns, mines, cones, pillars, the hands, and the turning rays as walls of sand and stone on cracked ground (`fixtures/sand-walls.ts`, our own design).

**Found out**
- Rays: cast 56035 (two) or 56381 (three), 13.4 s. They stand for 2.99 s and then turn once, counterclockwise, in 10 s. Length 1100, width 60.
- Effect `D3D73542…`: one for each ray, at her place, from 2.0 s to the end of the cast. Its rotation minus 90° is the direction of the ray. 833 of them in the local logs agree with the walls of the replay in number, direction and time. So a wall rises from 2.0 s until it starts to turn.
- Her effects are logged 65 inches above the floor, which is at z -305.

**Guess:** the height of the walls (3.2 m and some stones above it), and everything about their look. The log has no size of them, and they were not compared with a video.

**Model:** own body in `cardinals.ts` after `docs/bosses/real_pics/adina.png` (a picture from the user).

- The effects `AdinaPillarDestroyedByProjectiles` (96D31AA1, 0DCF064D) are at the pillar. There is no missile for the shot.

#### Sabir

**Model:** own body in `cardinals.ts` after `docs/bosses/real_pics/sabir.png` (a picture from the user).

Asked for by the user (2026-12-27): the blows of both hands (56620, 56307) and their projectiles are not shown. Later the same day: the blue field (r 450) around Sabir while he throws everybody back (56403) is not shown either.

#### Qadim the Peerless

**Model:** own body in `peerless.ts` after `docs/bosses/real_pics/qadim_the_peerless.png` (a picture from the user). The pink bubble of the picture is left out, it looks like a shield that he has only at times.

- The tank has buff 56510 "Fixated".
- Phases: his two Repercussions (56223) before the first pylon start the magma drops. Each pylon is one of the casts 56329 with the eating before it; he is at the pylon about 3 s after that cast starts. One more pylon agent is far outside of the arena and gone after 24 s.

#### Greer

**Done** (`src/encounters/greer.ts`)
- Sweeps (effect 051F8F16…): a cone of 120° in front, its radius depends on the skill: 74804 → 790, 75036 → 750, 75070 → 990, 75195 → 950, 75210 → 590, 75286 → 550.
- Stomps (effect BA8654BD…): 74710 → 800, 75069 → 600, 75248 → 1000. The effect comes up to 3 s after the start of the skill.
- Wave of Corruption (effect C8D276FD…): a ring that grows to 1500 in 3 s.
- Infectious Rot (buffs 74900 and 74883): a red circle of 200 around the player.
- Cage of Decay: the arrow effect 27563132… is at Greer and points to its rotation minus a quarter turn, to the circle of 360 (about 1415 away) that comes at the same time. It is drawn as one arrow with chevrons that run along it.
- Invulnerable Barrier: effect BB1DBC24… around Greer, from the start until the end of the bubble. In 15 logs no hit reached Greer while it was there. Drawn as a half ball of 600 (size from Elite Insights).
- Own body for Greer (`greer-titan.ts`) after `docs/bosses/real_pics/greer.png`, a front view from the user: its points are given in the pixels of that picture, the depth is a guess. Gree, Reeg and Ereg have the same body, only smaller.
- Bodies for the Empowering Beast (26776, nine per log): splintered bark, a hole instead of a face, and four loose legs.
- Arena, after pictures of the game from the user: a gorge with orange brown rock, vines and twisted dead wood in the west and north, a narrow way out in the north, and an orange slope full of broken trunks in the east. Sandy ground with rust red patches, grass in the south. In the south east a pool with dead trees and white sinter, in the north a cone that steams (`scenery/titan-gorge.ts`).
- The picture of Elite Insights (`i.imgur.com/yH1yulA.png`, north up) shows where the pool, the white rock, the dead trees and the large rocks are. Its positions are used for them.

**Found out**
- Aura of Corruption hits up to about 306 around Greer (75199) and up to about 242 around Reeg and Gree (74915).
- All titans of Mount Balrior share one skeleton. The model in the game files is in its neutral pose, in the fight they are bent far forward. The bodies follow the videos for the pose and the files for the shapes.

**Missing**
- The aura is not drawn, as nothing in the log says when it is active.

Asked for by the user (2026-12-27): the tiles along the arrows are as wide as the arrow (200), and the walls of the cages and ripples (effects 200 × 100) stand as vines (`scene/effects/vine-walls.ts`).

#### Decima

**Done**
- Ground after the terrain of the map: reddish brown gravel, patches of pitted blue gray rock with sharp edges and pale pebbles, for the Godsquall version too.
- Surroundings after pictures of the game (from the user): a gorge from north to south. Orange blocky rock with a cave in the east, dark mossy rock in the west, thin bare trees, an open valley with forest and mountains in the north, a path with a steaming vent in the south, golden pieces that float and arms of gold behind the west wall (`scenery/storm-gorge.ts`). Heights and places are estimates from the pictures, which were taken in the game with north up on the minimap. The black towers are gone, there are none in the game.
- The cones of Mainshock and Foreshock have the right direction since the directions in `effects.json` are read correctly.

**Found out**
- In the files a white plateau covers the east of the arena. No video shows it, so it probably belongs to another state of the map and is left out.
- The model 26774 in the files is nearly black with white veins. The picture of the user (`docs/bosses/real_pics/decima.png`) shows black rock around lava with magenta crystals and pale blocks in one hand, and the body follows it (`decima.ts`). Videos had suggested pale rock with golden crystal.

Asked for by the user (2026-12-27): a Fluxlance is shown as the golden arrow of the game (shape kind `arrow`, 2600 long, the length is an estimate), not as a tether to the target.

#### Ura

**Done** (`src/encounters/ura.ts`)
- Propel (74669) is a leap from 1.5 to 3.64 s after the start of the skill, with the landing effect 0E5D1FC6… and a radius of about 600. For a Titanspawn Geyser (75077) Ura jumps in place from 1.3 to 3.04 s, radius 800.
- Teleport (74759): Ura dives into a whirlpool, a gadget with 448,200 health at the old place. That Ura sinks into it is a conclusion from the log.
- All geysers with their fields: toxic 480 (larger in the challenge mode, by the scale of effect 2FCF…), sulfuric 580, titanspawn. The water only rises while they are active.
- Aura 300, shockwave (CC50996D…) up to 3400 in 8 s, steam prison 400 to 500, slam 1000 with 60°, impacts of 160 and 300, final ones of 200 and 350, pressure blast 180 with a bubble.
- Fumarollers and Ventshots: Mantle Grinder, Full Steam, Rock Smash (350, 90°), Stone Slam (90°), pressure release, and their snipe (200).
- Bloodstone shards are gadgets with their own look, and the tether is skill 74707. The look is a long faceted crystal with red threads that lies on the ground (picture of the wiki; the user says that it does not hover after the drop).
- Who carries a shard has the buff Deterrence (75075) until it lies on the ground again. They get a small red shard over the head.
- Steam Prison has three steps in the log: the warning on the player (effect 093D22A7…, 3 s), the same effect at the place where it was put (1.5 s), then 1B48612F… for 10 s. With the last one a crust comes out of the ground, long mounds with water in them (`fixtures/stone-rings.ts`), after a picture of the game from the user. The minimap shows it as a ring of 400 to 500.
- Bodies for the Fumaroller (26744, the smaller 26797 and others) and the Ventshot (26824) after the models of the game. Ura has large rear legs now.
- Arena after pictures of the game (from the user): sulfur yellow ground with dark brown stripes, shelves of crust, flowstone and steam on tall yellow cliffs, a dark peak in the north east, and an open east side where the ground drops into the clouds (`scenery/sulfur-field.ts`). The two glowing pools are where the picture of Elite Insights has water. The pools behind the walls and all heights are estimates.
- Rock walls close the field (`src/scene/arena/ura-wall.ts`). Their line is the inner edge of the rocks in the picture of Elite Insights, traced by hand. The players of 80 logs stay inside of it. They are low in the east and in front of the pools. How high and what shape the walls are is a guess.
- The renderer's tone mapping turns a bright orange into a pale red, so glowing lava needs a color with more yellow than it should look.
- Pressure blast: it catches players within 180 of the target's place at once (the others who were lifted were 12 to 199 away) and leaves nothing on the ground. They float in a bubble of their own, and the log already lifts them.
- Landing effect 0E5D1FC6…: without a scale at landings of Ura and at new sulfuric geysers, where no water is drawn; with the scale 0.6 at slams. Propel hits up to 600 around the landing.
- The toxic fields really grow that far: their hits reach the drawn radius. Only their edge is drawn, as they cover each other.

**Found out**
- Steam Prison (74932, 7.4 s) is the cast that puts the rings around players. Ura raises both hands for it (the user says so about the game, the pose itself is made up).
- Fields of geysers must stay at the point of their effect. If they are anchored, they can be below uneven ground.
- The effects 929B4F8D…, D5C6761C… and 74D24FC5… appear at all bosses, so they belong to players.

**Missing**
- It is not clear what the effects 8181E21A… and BC0C4CCA… are. They are only a glow.

**Model:** `ura.ts`, traced from `docs/bosses/real_pics/ura.png` (a picture from the user).

#### Temple of Febe (Cerus)

**Done:** own body with four arms (`actors/bosses/cerus.ts`, also for the embodiments), the flight to the platform with gliders (`build/gliding.ts`, `figure/glider.ts`, for every log with glider events), the wall of Envious Gaze that turns around him with its orb, Cry of Rage, the smashes of the last 10 %, greens, Wail and Pools of Despair, the line of Malicious Intent and the shadow. The arena is the disc on its column in the dark hall (`floors/temple.ts`, `scenery/sanctum.ts`).

**Found out**
- The flight: players start in the air at about y -6000 to -6500, z -7500 to -7800, glide 390 in/s forward and 112 in/s down, and land at z -7034 after 2 to 5 s. The state change 55 of the log opens (1) and closes (0) a glider.
- Envious Gaze 69814, 70790 (empowered 69601, 70538): warning `62B3766C…` 1.5 s, wall `246ECEBC…` 1.85 s after the start of the cast. It turns counterclockwise, 360° in 9.8 s, and reaches the edge (hits up to 1349 in away). Empowered: a second wall on the other side, 360° in 4.9 s in Elite Insights. In the logs it was always interrupted. Puddle at his feet r 140 for 11 s. The orb hangs 276 in above the floor.
- Cry of Rage 70235, 70261: r 1000 (empowered 70668, 71005: r 1250), hits after 5.52 s. This is the large circle that has to be dodged.
- Enraged Smash 71124, 70681: every 3.2 s in the last 10 %, hits everybody after 0.765 s.
- Petrify 70575 at 80, 50 and 10 %. Green `0651E355…` r 175, Wail of Despair `9EDCB6E2…` r 120 (empowered 240), pool `3CF93AB9…` r 120 (240), each on or below a player.
- Malicious Intent 70245, 70675: 5 s on one player, then Malicious Shadow 25747 appears there.
- Platform r 2084 in around (-1, -4037), hall about 25 m outside of its edge.

**Missing:** the wall of the empowered Envious Gaze is only checked against Elite Insights, the black hole above everybody during Wail of Despair, the brown spiral of slabs outside of the disc, the hall has the same bays all around.

#### Nexus of Eternity (Vloxx)

**Done**
- The platform where the fight starts and the stepping stones from there to the arena, and five more of them around it (`src/scene/arena/scenery/islets.ts`).
- The ground is neutral gray with pale lines and pale rocks along the edge.
- 28056 is not drawn, as its model is an invisible dummy in the game too.

**Found out**
- The middle of the arena is at (12218, 15326) and its radius is 63.5 m. The islets, in meters from the middle to the east and south, with their radius: west (−142, 1.5) 37, north (0, −113) 37, north-east (121, −117) 40, east (121, −2) 35, south (1, 157) 30, south-west (−77, 73) 27.
- Players start on the western one, at x 7500 to 7900.
- The reader finds only a dummy with a sphere for 28106, so the body of Vloxx comes from pictures and official art.

**Missing**
- The heights of the islets are estimated from pictures.

### Other raid encounters

#### Bandit Trio

_No notes yet._

#### Escort

_No notes yet._

#### Twisted Castle

_No notes yet._

#### Statues of Grenth

_No notes yet._

### Strikes

#### Arenas of the strikes, compared with the maps

Looked at on 2026-12-27: each map from above and from two sides, next to the replay of a log. The pictures of Elite Insights are only drawings, so they were not used for sizes. Pictures in `docs/bosses/*-arena.webp`.

- **The cave of the Bjora Marches** (maps 2224406, 2224355, 2224381): Boneskinner, the kodans and Fraenir are fought in the same place (`floors/cavern.ts`, `scenery/bjora.ts`). Middle (664, -75), floor at z -7075, walls about 2000 inches out. In the floor is a low ring of stone from r 625 to 1150, at most 18 inches high (model 2223312, the same one hangs twice high above). The maps differ in what lies on it (dry yellow moss, snow, snow with ice) and what stands around.
- The six torches of the Boneskinner are gadgets named "Torch" in its log, about 1180 from the middle. The dots in the picture of Elite Insights are at 770, which is wrong. Six lamp pillars are around the kodans at about 1750.
- **Cosmic Observatory and Harvest Temple** have the same round inlay: a cross of light paths, two broken rings of dark fields and a knot of squares (`floors/medallion.ts`).
- **Old Lion's Court:** round plaza of sand colored bricks around (80, 4510), two raised curbs, a ring of wooden decks from about 0.8 to 0.97 of r 1500 (`floors/court.ts`).
- **Kaineng Overlook:** the roofs are blue and white ceramic with a red border, four panels on the lower one and one on the upper one (`floors/porcelain.ts`).
- **Icebrood Construct:** an open field of snow with ice in the middle and rock around it. **Ankka:** gray rubble with a sandy middle and patches of moss.

**Not compared:** Freezie (its map was not searched for, it only got snow), Cold War, Whisper of Jormag and Guardian's Glade (no log here). Temple of Febe, Aetherblade Hideout and Nexus of Eternity were left as they are.

**Missing:** whether the torches burn, the carved walls of the cave and its opening to the sky, the barrels in the hideout, and the eight red pillars that the map of the Harvest Temple has at its edge. It is not known whether they stand during the fight.

#### Aetherblade Hideout

**Done:** the laser puzzle of the normal mode at 60 and 20 % (`encounters/cantha.ts`): three circles that travel around the echo, the safe one in green, the warning of the laser and the laser.

**Found out**
- `AetherbladeHideoutPuzzleNormalMode` (D4E5ED06, 8.8 s) comes from the Scarlet Phantom 24396, which stands north of the arena at (2576, 2399) and looks south. Its Flanking Shot 65205 starts when the effect ends. Then the circles burst (`9417F62F`, rings from r 160 to 480) at 375 from the middle: east, south-west and north-west.
- As in Elite Insights, the first circle makes a whole turn, the second one 240° after a third of the time, the third one 120° after two thirds. So the first one ends at the side of the middle that the laser does not cross. In the log of 23.12.2026 the squad waited exactly there, both times.
- Elite Insights draws the laser 1600 long and 300 wide, with a warning 1.52 s before it.

**Guesses and missing**
- That the circles turn counterclockwise comes from Elite Insights and guides, the log only has the places at the end.
- The colors of the laser. The game does not mark the safe circle, the green one is a help.
- The bomb puzzle of the challenge mode (Mag Beam) is not shown, there is no log of it.

#### Xunlai Jade Junkyard

**Done** (`src/encounters/ankka.ts`, `actors/bosses/ankka.ts`, `scenery/junkyard.ts`, `fixtures/hands.ts`): walls of stacked scrap crates, hands of Grasping Horror and of Death's Hand, pulls of Death's Embrace with the light at her next place, hallucinations of krait, lich and quaggans, spiders, spites, hatred and Zhaitan's Reach with bodies of their own, tethers, her jumps and motions, names of the phases. Pictures in `docs/bosses/ankka-*.webp`.

**Arena** (map file 2642769, read with a script outside of the project)
- Three places in a row: middles about (-3980, 60), (2113, 1289) and (-2100, 5016), floors at z -3610, -4640 and -6250. Players stand within 4 inches of the terrain.
- Around each place are stacks of crates: wooden slats with scrap and jade in them, mostly 10 to 20 m long and 18 m high per crate (models 2598152, 2598212, 2598166). The first two places are flat bowls inside of them, the third one is a platform above a pit.
- The walkable ground is the gray part of the picture of Elite Insights (also the two corridors). The crates of the replay stand along its edge. Their places are made up, as no map of the game goes into the project, and they are lower than the real ones, so that they do not cover too much.
- Behind a wall, the camera sees only the lower 2.4 m of it.

**Found out** (one log, normal mode)
- Grasping Horror 66246: warning `171A7BD2…` (0.75 s), then hands `EFF57CA1…` (3.66 s). Hits reach about 200 inches. Elite Insights does not draw it.
- Death's Hand: buff 65661 on three players (5 s), drop warning `805E3CE2…` r 300 (3 s), rising hand `176AD91C…`, pool `1A3957AD…` r 300 (16 s).
- The effect `651CA363…` has the radius 300 times its scale: 500 and 348 for the warnings of the pulls, 399 for the hands on her way and of Zhaitan's Reach. `176AD91C…` has 166.7 times its scale.
- Death's Embrace: pull areas `4AC57C41…` (hits up to 359, drawn with 350), `0FAA8DE0…` marks where she goes next. She jumps there 2 s later.
- Krait 24258: r 420, pulls players with buff 66395. Lich 24158: r 280, fixation buff 66075. Quaggans 24969: Wave of Torment 64669 hits 2.9 s after the start, r 300. Hatred: fixation 66140.
- Spites 24348 give their energy to Ankka with buff 63621. Spawns of spiders and spites: `E52F2D6D…`.
- Phases: buff 66962 while she changes the place, 67447 during the Necrotic Ritual.
- `255FBE1C…` is only the hit on a player, although the file of the effects knows it as a mark of a necromancer.

**Guesses**
- Looks of the bodies: from the portraits of Elite Insights. Their sizes, the height of her jumps and the motions of her casts are estimates.
- Colors of the arena: from the screenshots of the wiki.

**Missing**
- Challenge mode: Devouring Void with its four white circles (the gadgets are called Sanctuary Prism), the Reanimated Antipathy that drains them (it has a body, but nothing else), and Power of the Void. There is no log of it here.
- The effect `A7EDF616…` in the middle of the place during a pull (10 s) is not shown, as its shape is not known.
- The clock above her during the Necrotic Ritual. Her cast bar shows the time.
- The boat in one corner and the large twisted roots of the real arena. Its trunks are only simple ones.

#### Kaineng Overlook

_No notes yet._

#### Harvest Temple

_No notes yet._

#### Old Lion's Court

_No notes yet._

#### Cosmic Observatory

**Done:** for the Shooting Stars a green arrow above the target and one from Dagda to it, and the large circle in the middle while the Tormented are there (`encounters/observatory.ts`, `scene/effects/head-marks.ts`).

**Found out**
- The middle of the arena is (305, 921), Dagda stands at (313, 953).
- Shooting Stars 69560: the target has the buff 70026 for 8 s. `CosmicObservatoryShootingStarsGreenArrow` (046AFA0B, about 7 s) is on Dagda, then one missile flies to the target. The arcdps markers of overhead icons do not have it.
- Demonic Blast 71082 at 75, 50 and 25 % is followed about 3 s later by the buff 70516, until the Tormented are dead. All this time the circle r 800 (Elite Insights) is dangerous, the squad waits outside of it. The first blast, at 90 %, has none of this.

**Missing:** Demonic Fever (orange spreads, `BDF70822`) still has the look of the same effect at Decima.

#### Guardian's Glade

_No notes yet._

### Icebrood Saga

#### Icebrood Construct

_No notes yet._

#### Voice and Claw of the Fallen

_No notes yet._

#### Fraenir of Jormag

_No notes yet._

#### Boneskinner

_No notes yet._

#### Whisper of Jormag

_No notes yet._

#### Freezie

_No notes yet._

## Feedback of 2026-12-27 on Slothasor, Deimos, Samarog and Cairn

- **Halitosis** of Slothasor is a breath out of the mouth that leaves nothing on the ground: after the warning on the ground, only flames in the air (`src/scene/effects/breath.ts`, a `thrown` of kind `breath`).
- **Fixated** (34508) marks the tank of Slothasor, with the diamond above the head.
- **Coalescence of Ruin** of revenants (effects `D37B86D5…`, `D66761A1…`) is not drawn at all: its three rectangles were taken for an attack of Deimos.
- **Shock wave of Samarog** (`CCC4AB4F…`): he rams both spears into the ground. It comes about 3.6 s into the cast that the log calls Claw (37843), so the body follows the effect and not the cast.
- **Displacement** (38113) of Cairn is the port: whoever it hits jumps about 1000 inches. Counted as "Ported".
- **Stone Fist** (56521) of Adina is a shock wave: only the tiles that it runs through light up (`AdinaSweep`). The red cone before it was taken out on request.
