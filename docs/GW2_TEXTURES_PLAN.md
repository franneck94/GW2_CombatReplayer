# Plan: arena textures from the user's own game

Goal: the replay shows the real floor of a raid arena when the user has extracted it from their own installation, and looks as today when they have not.

Status: plan only. Nothing of it is built yet.

## Rules that do not change

- Textures, models and maps belong to ArenaNet. None of them, and nothing made from them, is committed, bundled or published. This includes screenshots of the replay with these floors, so `docs/bosses` pictures are taken with the feature off.
- Test data is made up by hand. No file or piece of a file of the game becomes a test fixture.
- `D:\GW2` is only read, at offsets. The game and its memory are not touched.
- Output goes to `.cache/` (already ignored by git), never to `public/`, which the build copies.
- No code from GPL or unlicensed projects, see below.
- Other sessions work in this checkout: stage own files by name.

## Design

A command line extractor reads the archive and **bakes one picture from straight above per arena**. The replay only loads that picture and lays it on its floor. It needs no knowledge of the game's formats.

```
.cache/arenas/<encounter key>/floor.png   color without light, transparent where there is no surface
.cache/arenas/<encounter key>/meta.json   { rect: [minX, minY, maxX, maxY] in game inches,
                                            z, mapFile, extractorVersion }
```

North is the top row. The bake takes terrain and placed models alike, so both kinds of floor end up in the same format.

## Checked on 27.12.2026

Numbers only, with scripts of an earlier session (`…\claude\s\961580257199\scratchpad\gw`) copied to the scratch folder of this session (`…\scratchpad\dat\probe*.mjs`). **No picture was made or looked at.** The notes of the earlier session say that its viewer showed recognizable arenas; that was not repeated here, so colors and channel order are unconfirmed.

| Question | Result |
| --- | --- |
| Index of the archive | 858,829 entries, read in 0.9 s |
| Map files | All 8 raid wing maps parse (`parm`, `trn`, `prp2` and more), 0.2 to 1.3 s each |
| Ground textures | 8 to 14 per arena, 2 to 6 MB, up to 512². `ATEX DXT5` and uncompressed 32 bit `DDS` |
| Mip chains | The sampled `ATEX`/`ATEP` files are consumed exactly to their last byte |
| Ground material | 10 slots: 0–3 color layers, 4–5 pages of the paged image (mix, shade), 6–9 further layers (probably normals) |
| Height of the ground | Terrain is within 3 inches of the log's floor at Samarog, Greer, Decima and Ura, within 9 at Qadim the Peerless |
| Models as floor | Meshes name a color texture and have UVs, so a bake from above is possible |
| Horizontal place | Not rechecked. `docs/KNOWLEDGE.md` uses map and log x/y as the same system. To the scene: `toScene` in `src/scene/space.ts` |

### Where the floor comes from

Share of the inner 70 % of each arena that has a surface within 60 inches of the floor height (heights and centers from the earlier session's place files, only the first stage):

| Kind | Arenas | Effort |
| --- | --- | --- |
| Terrain, hardly any models | Decima (models 1 %), Greer (16 %), Gorseval (87 %, models 2 %), Sloth (67 %, models 9 %) | low |
| Terrain with models on it | Samarog (models 37 %), Ura, Qadim the Peerless, Matthias, Mursaat Overseer, Vale Guardian (models 98–100 %) | terrain low, models medium |
| Models | Sabetha, Keep Construct, Cairn, Deimos, Soulless Horror, Qadim, Adina (71–100 %), Sabir (71 %) | medium |
| Unclear | Xera (51 %), Conjured Amalgamate, McLeod, Dhuum, Largos, River of Souls (2–20 %) | to be found out |

The unclear ones may use gadgets instead of placed props (sinking and flying platforms), other material names, or my floor height is wrong for them. With a window of 300 inches and all materials Conjured Amalgamate reaches 86 % and McLeod 65 %, Dhuum only 29 %.


## Still unknown

1. **How the ground is blended.** The mix page is not a plain set of weights (mean channel sums 256 to 643). Which channel belongs to which layer, what the shade page and `tiling` ([8,8,8] or [0,8,8]) mean, and the use of the alpha of the color layers are guesses in the old viewer.
2. **Materials of models:** tint and mod textures, vertex colors, order of the many overlapping layers (up to 7 deep), holes by alpha.
3. Which prop variant and level of detail to take, and states that change in a fight (rings, water).
4. Strikes and Icebrood maps were not probed.
5. Whether an arena's picture is good enough without the game's own light. The maps are brighter than the fight.

## Licenses of the references

- [gw2DatTools](https://github.com/ahom/gw2dattools) shows no license file, so nothing may be copied from it. The same must be assumed for [gw2formats](https://github.com/rhoot/gw2formats) until somebody finds one. [T3D](https://github.com/njibhu/t3d) is GPL 3.
- The old `archive.mjs` and `dat.mjs` are ports of the gw2DatTools decompression (`archive.mjs` even reads its symbol table from a downloaded source file). `textures.mjs` is likely close to it too. **None of the three goes into the project.**
- `pack.mjs` and `formats.mjs` (layouts read from the user's `Gw2-64.exe`) appear to be own work and can be reused after review.

Clean way for the two decoders: one agent writes a description of the algorithm in words and tables, a second one who has not seen any of those sources writes the code from it. It may compare its output with the old scripts by hash, without reading them.

## Work packages

| # | Package | Needs | Can run beside |
| --- | --- | --- | --- |
| 1 | Archive reader | decision 2 | 3, 5 |
| 2 | Pack files and chunks | 1 | 3, 5 |
| 3 | Texture decoder and PNG writer | decision 2 | 1, 2, 5 |
| 4 | Ground bake for Decima | 1, 2, 3 | 5 |
| 5 | Replay loads a baked floor | the format above | 1–4 |
| 6 | Correct ground blending | 4, 5 | 7, 8 |
| 7 | Floors of models | 4, 5 | 6, 8 |
| 8 | Table of all arenas | 4 | 6, 7 |
| 9 | The unclear arenas | 7, 8 | 10 |
| 10 | Command, desktop app, readme | 5, 8 | 9 |

**Milestone: 1 to 5 give the ground of Decima in the replay.** Its floor is terrain with hardly any models on it, and there are many logs of it.

### 1. Archive reader

- In: `D:\GW2\Gw2.dat` (path as a setting), written description of the format.
- Out: `scripts/gw2/archive.ts`: `readFile(fileId)`, `inflate`, block checksums removed. Reads at offsets only.
- Verify: round trips on made-up input; hashes of 20 files (one map, its paged image, textures, one model) equal those of the old reader.

### 2. Pack files and chunks

- In: package 1, `pack.mjs`, `formats.mjs`.
- Out: `scripts/gw2/pack.ts` and `layouts.ts` (built from the user's exe into `.cache/`), typed access to `parm`, `trn`, `PGTB`, `prp2`, `MODL`, `GEOM`.
- Verify: the 8 raid maps parse; counts equal those of the old reader (e.g. 225 ground chunks in Mount Balrior). A clear error for an unknown chunk version.

### 3. Texture decoder

- In: written description of `ATEX`/`ATEP`/`DDS`.
- Out: `scripts/gw2/texture.ts` to RGBA, `png.ts` (with `fflate`, already a dependency).
- Verify: unit tests with hand-made blocks for every block format; every ground texture of the 8 maps is consumed exactly; the user opens some local PNGs and confirms that colors and channels are right.

### 4. Ground bake for Decima

- In: 1–3, center and radius of the arena.
- Out: `scripts/gw2/bake-terrain.ts`, `.cache/arenas/<key of Decima>/floor.png` and `meta.json`. First blend: the four layers weighted by the mix page, good enough to see the place.
- Verify: `rect` matches the terrain chunks; heights under 100 player positions of a log differ by a few inches; the picture is looked at locally.

### 5. Replay loads a baked floor

- In: the format above. Needs no game: develop with a generated picture with a grid, letters and a north arrow.
- Out: `server/arena-cache.ts` (route like `server/local-logs.ts`, for `vite` and for `desktop/main.ts`), loading in `src/scene/arena/` next to `createFloorMaterial`/`paintFloor`. Markings that show mechanics stay on top.
- Verify: tests for the mapping from game coordinates to picture coordinates and for a missing or broken cache; screenshots with the grid (correct side up, correct size) and without a cache (same as before). `npm run check` and `npm test`.

### 6. Correct ground blending

- In: 4, 5, stills of videos.
- Out: blend of layers, mix, shade and tiling in the bake, with the found rules in `docs/KNOWLEDGE.md`.
- Verify: Decima, Greer, Gorseval and Sloth side by side with video stills and with the old look.

### 7. Floors of models

- In: 4, `models.mjs` of the earlier session as a guide.
- Out: `scripts/gw2/bake-models.ts`: a small rasterizer in Node that draws the triangles of props from above, keeping the highest surface inside a height window per arena, with color textures, tint and holes. First Cairn (one model), then Vale Guardian, Sabetha, Keep Construct.
- Verify: unit tests of the rasterizer with made-up triangles; share of covered floor as in the table above; comparison with screenshots.

### 8. Table of all arenas

- In: map files from `docs/KNOWLEDGE.md`, `src/data/encounters.json`, place files.
- Out: `scripts/gw2/arenas.ts`: per encounter and stage the map file, rectangle and height window; strikes and Icebrood included after probing them.
- Verify: a run over all entries reports coverage for each; no entry is silently empty.

### 9. The unclear arenas

- Dhuum, Largos, River of Souls, Xera, McLeod, Conjured Amalgamate, one at a time: find what carries the floor (gadget models via the content file, other material names, `havk`).
- Verify: coverage and screenshot, or a written reason why the procedural floor stays.

### 10. Command, desktop app, readme

- Out: `npm run extract-arenas -- --game <folder>`, cache folder of the desktop app, a switch in the settings, a readme section that says what is read, where it goes and that the pictures must not be shared.
- Verify: fresh clone without cache looks as before; the built package contains no file from `.cache/`.

## Risks

- **Terms of the game.** ArenaNet's user agreement restricts reverse engineering and taking data out of the client. I did not read the current text. Extraction that stays local lowers the risk of a complaint but does not make it allowed.
- **Game updates** can change chunk versions or files. Layouts read from the exe help; the extractor must say clearly what it could not read and keep the old cache.
- **Readability:** real floors are busy and may hide mechanics. A switch and a dimming value are needed.
- **Effort of fidelity:** packages 6, 7 and 9 have no sure end. Stop per arena when it looks better than today.

## Decisions for the user

1. Go ahead in view of the user agreement?
2. Decompression and texture decoder written fresh as described (recommended), including the symbol table of the compression as a fact in the source? Or ask the author of gw2DatTools for a license first?
3. May the extractor read `Gw2-64.exe` as data for the layouts (recommended), or shall the few needed layouts be written by hand?
4. Floors only (recommended), or later also walls and surroundings? That needs models in the app and is a project of its own.
5. Is a command for people with Node.js enough at first, or is a button in the desktop app wanted?
