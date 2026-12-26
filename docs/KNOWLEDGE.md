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

## Sizes of the arenas

In meters (1 inch of the game is 0.0254 m).

- **Vale Guardian** r 39.5, plate r 4.8, signs at 0.575 r, borders of the sectors at N, 30° and 150°
- **Gorseval** island r 36, ring of pale water 8 to 10 m wide around it, land bridge in the west
- **Sabetha** steel octagon 19.85 to its sides, wood 28.05, cannon discs r 4.3
- **Matthias** r 35 with 12 sectors, rows of 6.87, plate r 2.25, 4 fountains r 3.7 at the diagonals, 32.5 from the middle
- **Keep Construct** r 32, 12 windows, statues at r 36.8 every 30° from 15°
- **Xera** main tower r 28.2, six towers r 17.8
- **Cairn** r 34.2
- **Conjured Amalgamate** ring from r 18.9 to 44.9
- **Dhuum** star with 7 tips at 33
- **Qadim** triangles with a side of 49, circle r 14 to 15.5, inner circle r 6.8

## What the real models look like

- **Vale Guardian:** slim, smooth, gray-white humanoid. Pointed head like an onion with a dark round hole as its face. Thorns at shoulders, forearms, hips and knees. The split guardians are the same in glowing red, green and blue.
- **Gorseval:** dark body like bark, pale skull with a crest like a fan, purple tongues below it, very long thin arms with claws, 4 or 5 long bony spines on the back, short legs.
- **Sabetha:** long black hair, dark red and black leather with orange-gold trims, large plate on one shoulder, long split coat.
- **Slothasor:** brown round back, red glow at neck and shoulders, yellow limbs, dark thorns, small face with fangs low between long thick arms.
- **Keep Construct:** gray-green old stone pieces, split double face with two pointed miters, red crystal seam through the chest, red crystal in a bowl on one shoulder, columns as legs, many loose pieces.
- **Cairn:** floating black-red shards, hooded head with orange eyes, spikes on the shoulders, claws.
- **Samarog:** hunched demon with a wide plate of horn over the head, brown-red skin, dark plates, shackles and chains at the legs. His spears have large rough gray stone tips and shafts with rope.
- **Deimos:** wide headdress with horns and lanterns, bare chest with a red rune, dark spiky skirt, spiked mace on a chain.
- **Dhuum:** black plate armor, two horns that point inwards, violet glow in chest and elbows, green eyes, huge scythe with a green spiral. **Reapers:** beige ragged hood and shoulder cape, dark crown with horns and green lines, black skull with cyan light in eyes and mouth, thin dark arms with claws, two long dark sashes, body of light blue ghostly cloth. **Tormented Dead:** dark red-brown demon, pale face with teeth at the top of a thick neck, second mouth on the belly, orange claws, hoofs. **Deathling:** dark violet spider whose pointed abdomen stands up. **Enforcer, Spirit Horde:** dark brown skeleton with bright green eyes and joints.
- **Nikare and Kenut:** golden armor and mask, white-blue hair, blue fins at the ears, shining fins at the arms, gray skin.
- **Qadim:** four black arms with cracks of lava, golden skull with four tall horns, golden shoulder plates, long dark cloth with a golden pattern. **Zommoros:** blue djinn with four arms, golden-brown crown with blue gems, dark gray robe. **Hydras:** three heads, dark blue with a turquoise hood, or red-orange, gray and yellow-green. **Pyre Guardian:** whirls of pure flame. **Wyverns:** Matriarch dark gray, Patriarch brown.
- **Adina and Sabir:** four arms with cuffs and broken chains, mask like a skull with purple eyes, bony shoulder plates like leaves, torn gray-green robe, beige sashes.
- **Qadim the Peerless:** four arms, golden crown like antlers, golden plates, dark violet skin with stars, long cloth with golden blades. Entropic Distortion: smooth white ghost.
- **Greer:** brown splintered wood, green shining eye, yellow shining belly, pink ribs, twigs. **Decima:** dark gray rock with pale veins, colored joints (yellow, orange, green, purple), blocks of sandstone on head and arm, one long horn. **Ura:** orange-brown lumps of rock, craters with green water on the back and the left arm, spikes, yellow shining joints, legs like shells.
- **Cerus:** collar of dark horns, copper chest, arms of floating pieces, dark leg armor with spikes. **Dagda:** norn woman with blue skin, black mohawk, violet shining dress with dark metal. **Nexus of Eternity:** 28106 is a blue drop with a bubble and a small dark winged figure, 28017 a staff with a dark disc with a teal star, 28107 a blade of white-blue light.
- **Strikes:** Ankka is an asura with a dark hood, red eyes and black leather. The Jade mech is white-gray with green horns and a round core. Old Lion's Court has slender red-black mechs with four curved wings. Icebrood Construct: gray rock with horns and one giant arm. Fraenir: norn with a horned helmet and an arm of cyan ice. Kodans: polar bears in dark gray armor with red straps. Kela: giant violet-red crab with golden tips.

## Ids that are useful

Buffs that connect two actors: Dhuum shackles 47335 and 48591 (teal), dangerous 48042 (yellow), messenger 47702. Keep Construct statues 34912, 34925. Samarog fixation 37868. Temple of Febe Malicious Intent 70245, 70675. Whisper chains 59120 (warning), 59100. Ankka lich 66075, fixation 66140. Old Lion's Court noxious blade 68401. Freezie Icy Barrier 53510.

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

_No notes yet._

#### Sabetha

_No notes yet._

#### Slothasor

_No notes yet._

#### Matthias

_No notes yet._

#### Keep Construct

_No notes yet._

#### Xera

_No notes yet._

#### Cairn

_No notes yet._

#### Mursaat Overseer

**Done**
- Plates like in the game: nine fields of 4 × 4 holes, a triangle of leaves on each side, a border of stone. Holes below the triangles are left out, and so are their spears (`src/scene/arena/grates.ts`).
- Shockwave of the boss (`MursaarOverseerShockwave`, 0F62A131…): every 3 s from 2.7 s on, 1.6 s long, on the boss. Skill 37952 hits everybody with it. It is drawn up to 1800.
- Jade scouts (17181): a yellow dome of 100 while they have the shield (buff 38155), and a red circle of 1200 for their explosion (skill 37788).

**Found out**
- Corporal Punishment of the scouts (38006) hits up to about 310 away, Soldier's Aura (37677) up to about 400.
- `creatures.json` of the reader has no model for 17172 and 17181, so the bodies come from pictures only.

**Missing**
- The two attacks of the scouts above have no area, as no effect in the log shows their shape.

#### Samarog

_No notes yet._

#### Deimos

_No notes yet._

#### Soulless Horror

_No notes yet._

#### River of Souls

_No notes yet._

#### Dhuum

_No notes yet._

#### Conjured Amalgamate

_No notes yet._

#### Twin Largos

_No notes yet._

#### Qadim

_No notes yet._

#### Adina

_No notes yet._

#### Sabir

_No notes yet._

#### Qadim the Peerless

_No notes yet._

#### Greer

**Done** (`src/encounters/greer.ts`)
- Sweeps (effect 051F8F16…): a cone of 120° in front, its radius depends on the skill: 74804 → 790, 75036 → 750, 75070 → 990, 75195 → 950, 75210 → 590, 75286 → 550.
- Stomps (effect BA8654BD…): 74710 → 800, 75069 → 600, 75248 → 1000. The effect comes up to 3 s after the start of the skill.
- Wave of Corruption (effect C8D276FD…): a ring that grows to 1500 in 3 s.
- Infectious Rot (buffs 74900 and 74883): a red circle of 200 around the player.
- Bodies for the Empowering Beast (26776, nine per log): splintered bark, a hole instead of a face, and four loose legs.
- Arena: white rock from the west to the north, an orange slope with dead trunks in the east and south, gray gravel with orange sand.

**Found out**
- Aura of Corruption hits up to about 306 around Greer (75199) and up to about 242 around Reeg and Gree (74915).
- All titans of Mount Balrior share one skeleton. The model in the game files is in its neutral pose, in the fight they are bent far forward. The bodies follow the videos for the pose and the files for the shapes.

**Missing**
- The aura is not drawn, as nothing in the log says when it is active.
- The model of the game has thicker limbs, more like broad planks.

#### Decima

**Done**
- Ground: brown soil with patches of dark slate, for the Godsquall version too.
- Surroundings: white rock with heaps of red boulders and dark trees. The black towers are gone, there are none in the game.
- The cones of Mainshock and Foreshock have the right direction since the directions in `effects.json` are read correctly.

**Found out**
- In the files a white plateau covers the east of the arena. No video shows it, so it probably belongs to another state of the map and is left out.
- The model 26774 in the files is nearly black with white veins. In videos of the fight Decima has pale rock with golden crystal, so the body stays like that.

#### Ura

**Done** (`src/encounters/ura.ts`)
- Propel (74669) is a leap from 1.5 to 3.64 s after the start of the skill, with the landing effect 0E5D1FC6… and a radius of about 600. For a Titanspawn Geyser (75077) Ura jumps in place from 1.3 to 3.04 s, radius 800.
- Teleport (74759): Ura dives into a whirlpool, a gadget with 448,200 health at the old place. That Ura sinks into it is a conclusion from the log.
- All geysers with their fields: toxic 480 (larger in the challenge mode, by the scale of effect 2FCF…), sulfuric 580, titanspawn. The water only rises while they are active.
- Aura 300, shockwave (CC50996D…) up to 3400 in 8 s, steam prison 400 to 500, slam 1000 with 60°, impacts of 160 and 300, final ones of 200 and 350, pressure blast 180 with a bubble.
- Fumarollers and Ventshots: Mantle Grinder, Full Steam, Rock Smash (350, 90°), Stone Slam (90°), pressure release, and their snipe (200).
- Bloodstone shards are gadgets with their own look, and the tether is skill 74707.
- Bodies for the Fumaroller (26744, the smaller 26797 and others) and the Ventshot (26824) after the models of the game. Ura has large rear legs now.
- Arena: khaki ground with dark stripes, white terraces and golden knobs.

**Found out**
- Fields of geysers must stay at the point of their effect. If they are anchored, they can be below uneven ground.
- The effects 929B4F8D…, D5C6761C… and 74D24FC5… appear at all bosses, so they belong to players.

**Missing**
- It is not clear what the effects 8181E21A… and BC0C4CCA… are. They are only a glow.

#### Temple of Febe (Cerus)

_No notes yet._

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

#### Aetherblade Hideout

_No notes yet._

#### Xunlai Jade Junkyard

_No notes yet._

#### Kaineng Overlook

_No notes yet._

#### Harvest Temple

_No notes yet._

#### Old Lion's Court

_No notes yet._

#### Cosmic Observatory

_No notes yet._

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
