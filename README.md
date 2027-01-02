# GW2 Combat Replayer

Watch [arcdps](https://www.deltaconnected.com/arcdps/) logs of Guild Wars 2 as a 3D replay with the interface of the game.

![A replay of a fight, with the squad, the damage meter, the skill bar, the minimap and the timeline](docs/screenshots/replay.png)

## Using the app

The [project page](https://franneck94.github.io/GW2_CombatReplayer/) contains the downloads and the concise end-user guide.
It includes:

- Windows installer and portable downloads
- How to open local logs or links
- Main replay controls
- Damage, boons and mechanic views
- Privacy and sharing information
- Screenshots and progress for each boss

Windows may warn about an unknown publisher. Select **More info** and then **Run anyway**.
The local app automatically saves account-keyed Quickness and Alacrity uptimes to `gw2hb_boon_statistics.json` in the default arcdps log folder for Squad Notes. The **Players** page also has **Export boon statistics JSON** for a manual download, including when using the hosted page.

## Development

Requirements: [Node.js](https://nodejs.org) 22.12 or newer.

```sh
npm install
npm run dev
```

| Command | |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run check` | Checks the types |
| `npm run build` | Builds the page into `dist` |
| `npm run preview` | Shows the built page with the local logs |
| `npm run desktop` | Builds and starts the Electron app |
| `npm run package` | Builds the Windows installer and portable app |
| `npm run update-heights` | Updates encounter floor heights |
| `npm run update-data` | Updates game and Elite Insights data |

| Folder | |
| --- | --- |
| `src/evtc` | Reads the arcdps file format |
| `src/replay` | Turns events into replay tracks |
| `src/report` | Reads Elite Insights reports |
| `src/encounters` | Boss-specific mechanics |
| `src/scene` | Three.js arena, figures and effects |
| `src/hud` | Replay interface |
| `src/app` | Start page, player and settings |
| `server` | Lists local logs |
| `desktop` | Electron window |

To add a boss mechanic, add an `EncounterModule` in `src/encounters`, register it in `src/encounters/index.ts`, and give the boss a name in `src/data/encounters.json`. `deimos.ts` is an example.

## License

[MIT](LICENSE). The app uses log data from [arcdps](https://www.deltaconnected.com/arcdps/) and parsing and encounter data from the [Elite Insights Parser](https://github.com/baaron4/GW2-Elite-Insights-Parser). Other third-party data, figures and fonts are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Guild Wars 2 belongs to ArenaNet and NCSOFT; this project has no connection to them.
