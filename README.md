# GW2 Combat Replayer

Watch [arcdps](https://www.deltaconnected.com/arcdps/) logs of Guild Wars 2 as a 3D replay with the interface of the game. Click on a player to see the fight from behind them, with their skill bar, casts, cooldowns, boons and damage.

![A replay of a fight, with the squad, the damage meter, the skill bar, the minimap and the timeline](docs/screenshots/replay.png)

## Features

- [3D replay](#the-replay) from the view of any player, a broadcast camera, a free camera or a map
- [Damage, CC, boons, uptimes and mechanics](#damage-meter) up to the moment of the replay
- [A list of your logs](#start-page) with mode, length and result
- [Numbers of each boss](#bosses), with your best, median and slowest kill
- [Players, guilds and statistics](#players-guilds-and-statistics) over all your logs
- [Flames](#flames): who did what wrong or well
- Links from Wingman and dps.report, and uploads to dps.report and on to Wingman

## Getting started

### Desktop app for Windows

Nothing else has to be installed. There are two versions:

- `GW2-Combat-Replayer-Setup.exe` installs the app and starts quickly. It asks whether `.zevtc` logs should open with the app.
- `GW2-Combat-Replayer-Portable.exe` runs without an installation, but unpacks itself at every start, which takes some seconds.

The files are not signed, so Windows may warn about an unknown publisher. Click on **More info** and then **Run anyway**.

### In the browser

You need [Node.js](https://nodejs.org) 22.12 or newer and a current browser.

```sh
npm install
npm run dev
```

The page opens in your browser and lists the logs of this computer. You can also open any `.zevtc` or `.evtc` file with the button, or drop it onto the page.

The logs are expected in `Documents\Guild Wars 2\addons\arcdps\arcdps.cbtlogs`. If yours are somewhere else, click on **Change** next to the folder on the start page and paste the path of your folder. It is saved in `settings.local.json`, which the desktop app keeps in `%APPDATA%\gw2-combat-replayer`.

You can also change the default with the environment variable `ARCDPS_LOGS`. It is used as long as no folder is chosen on the page.

### Open a log from the command line

Give the path of a `.zevtc` or `.evtc` file, or a link from Wingman or dps.report, and it shows right away. A single log opens the page of its boss, with only that log in the list and its time next to your other kills. A link loads its replay:

```sh
GW2-Combat-Replayer-Portable.exe "C:\path\to\log.zevtc"
npm run open -- "https://dps.report/…"
```

If the desktop app is already open, its window shows the log.

Give two logs of the same boss to compare them:

```sh
GW2-Combat-Replayer-Portable.exe "C:\path\to\first.zevtc" "C:\path\to\second.zevtc"
```

### Links from Wingman and dps.report

Paste a link into the search, for example `https://gw2wingman.nevermindcreations.de/log/…` or `https://dps.report/…`, and open it with a click or with `Enter`. This also works for logs of others. The websites do not offer the original file, so the replay is made from the report of Elite Insights, see [below](#replays-from-a-report). It can take half a minute until the website has it ready. If the same log is on your computer, it is listed as well, and shows more.

You can also open or drop the `.json` file that Elite Insights writes.

### Upload to dps.report

The ⬆ next to a log uploads it to [dps.report](https://dps.report) and then shows the link below it, to open or copy. **Open here** shows the report in the app, with the names of all players. This can take some minutes. The link is kept in your browser, so it is still there the next time.

**Send to Wingman** next to the link adds the log to [Wingman](https://gw2wingman.nevermindcreations.de), which gets it from dps.report. Wingman adds logs one after the other, so its page can take a while.

## Start page

![The start page with the bosses, the search and the list of logs](docs/screenshots/start.png)

The logs are listed by day, with their mode, length and result. Search for a boss or a date, narrow the list with **Filters** (days, player, wings), hide failed fights or a mode, and click a log to watch it. Kills with your fastest time or your highest damage per second are marked as your personal best, with a clock for the time and the icon of your specialization for the damage, supports with their boon among themselves. Gold is the best of all your logs, blue only of the current patch. The ▸ shows who was in it. **Rescan logs**, next to the settings, deletes what was read from the logs and reads them all again, which can take a long time.

## Bosses

![The page of Deimos with its facts, the durations of the kills, the success rate and the professions](docs/screenshots/boss.png)

Click a boss to see its health, armor, defiance bar and hitbox, your success rate, what you played, and your damage with each class. A click on the best, median or slowest kill opens its replay.

## Players, guilds and statistics

![The statistics of the encounters as a sortable table](docs/screenshots/statistics.png)

**Players** and **Guilds** list the 100 who are in the most logs, without your own accounts; the search finds all of them. **Statistics** adds up the fights by encounter and by specialization, at first only your own, and draws the kills and failures of each balance patch. All of these follow the filters of the list, and every column can be sorted by a click on its head.

## The replay

### Controls

| Input | Action |
| --- | --- |
| Click on a player, `1` to `0`, `Tab` | Watch this player |
| Click on the icon of a player in the squad list | Hide this player with their pets and skills, click again to show them |
| Click on an enemy | Keep it as the target, click again to undo |
| `Space`, `P` | Play or pause, in the view Free cam only `P` |
| `←` `→` | Back or forward by 5 seconds, or as chosen in the settings, with `Shift` by 1 second |
| `↑` `↓` | Speed |
| Drag, mouse wheel | Turn the camera, zoom. In the view Free cam, the camera turns on the spot and the wheel flies forward and back |
| Mouse wheel or drag on the minimap | Zoom, look around |
| Mouse wheel on the timeline, with Shift | Zoom in and out, scroll |
| Click on the minimap | The camera goes there at the same height, or to the player there. From the views Player and Broadcast it changes to Free cam for that |
| `C` | Back behind the player, after you turned the camera |
| `V` | Switch between the views Player, Broadcast, Free cam and Map |
| `W` `A` `S` `D` | Move the camera in the views Free cam and Map. In Free cam, `W` flies where the camera looks |
| `Space`, `Shift` | Up and down in the view Free cam |
| Drag with the middle button, in Map also with `Shift` | Move the camera in the views Free cam and Map |
| `H` | Hide the interface |
| `F` | Full screen |

In the view **Broadcast**, the camera chooses the player by itself: it follows whoever has the highest damage per second over the last 10 seconds, on the bosses or on everything, as chosen in the damage meter. It stays with a player for at least 4 seconds, unless they die. Hidden and dead players are left out. Selecting a player goes back to the view Player.

### Interface

The timeline shows the phases, the health of the boss, and who was downed or died. For some bosses it also marks their mechanics, like the black oils of Deimos, the greens of Cairn or the dips of Dhuum; hovering over a mark says what it is. The settings are behind the gear at the top right.

The 📷 at the right end of the timeline copies a picture of the window to the clipboard, with the interface and the names of players. In a browser you have to allow the capture each time. A small line at the top says that it was made with the GW2 Combat Replayer.

At the start of a fight, a picture of the boss is shown for two seconds.

The current target has a red outline, which can be turned off in the settings. Clicking somebody other than a boss makes them the target and also draws their hitbox on the ground.

### Damage meter

The damage meter below the squad list on the left shows the damage, the damage per second since the start of the fight and the share of each player up to the moment of the replay, on the bosses or on everything. Its CC view shows the damage on defiance bars in the same way. It counts like [Elite Insights](https://github.com/baaron4/GW2-Elite-Insights-Parser), and can be closed there or in the settings.

A click on the damage of a player opens a window like that of arcdps: the damage per second over the whole fight with a line at the moment of the replay, and up to that moment the damage of each skill and numbers such as critical hits, flanking and cancelled skills. The bright part of a bar is the damage on the bosses. Another click closes it. A report only tells the damage of each second, so the skills and most numbers are missing there.

Its Boons view shows who gave each subgroup Quickness and Alacrity: how much of the fight up to the moment of the replay each of its players had it from this player, for the own subgroup like the group generation of Elite Insights. Who gave a subgroup the most is highlighted. A report does not tell that over time, so the view is only there for logs.

![The Boons view, with the Quickness and Alacrity given to each subgroup](docs/screenshots/boons.png)

Its Uptimes view shows how long each player had the buffs of their relics, sigils and runes, up to the moment of the replay and without the time that they were dead. For buffs that stack it is the average number of stacks. For a Masterful writ it is how long its bonus worked, above 90% health. Only buffs that somebody had in the fight are there.

![The Uptimes view](docs/screenshots/uptimes.png)

In fights with such mechanics, a Mechanics view counts for each player how often they were hit or chosen: for example the black oils at Deimos, the bombs at Sabetha and Dhuum, or the bubbles, rings and geysers at Ura. Hovering over a number shows when. The window can be dragged by its head to another place, which is kept for the next time; a double click puts it back.

## Flames

The 🔥 next to a log opens a page that says who did what wrong or well in it, with the texts and the scores of the flame bot of gw2analytics. Everything is counted from the log on your computer, so nothing is uploaded, and some numbers can differ a little from those of the bot. The page is only there for logs, not for reports and opened files.

The rules and texts are in a private repository, which is a git submodule here. Without access to it, everything else works as usual, and only the 🔥 is missing. With access, this gets them:

```sh
git submodule update --init
```

A page or an app that was built with them also contains them.

## What is real and what is estimated

These come directly from the log: positions, health, casts, weapon swaps, boons and conditions, hits, and most effects on the ground. The rest is not in a log, so it is worked out or made up:

- **Skill bar:** The skills 1 to 5 follow from the weapons, kits and attunements. The heal, utility and elite skills are the ones that the player used. If one was never used, its slot stays empty, and the utility skills can be in another order than in the game.
- **Cooldowns:** They are the recharge from the GW2 API, faster with alacrity. Traits that change a recharge are not considered.
- **Instant skills:** arcdps does not log when skills without a cast time are used. Most of them are found by their buffs, hits and effects, with the rules of Elite Insights, but some are missing.
- **Arena:** The outline and the markings come from the map pictures of Elite Insights, and the heights from where the players walked. The colors and the surroundings follow the look of the place in the game, but they are made of simple shapes. Platforms, pillars and gates that move or break follow the log. Older logs do not contain all of them, so there they stay as they are at the start, and the platforms of the Twin Largos follow the heights of the players on them. Arenas without a picture are round.
- **Minimap:** It shows this arena from above, without roofs and trees.
- **Characters:** Everybody is a simple figure. Players have the color of their profession and carry the weapons that they used. The bosses and many of their helpers have models of their own, which are made of simple shapes and only resemble those of the game.
- **Mechanics:** Areas on the ground have the sizes from Elite Insights. Effects without a known size are only a short glow. Mechanics with special rules, like Mind Crush, are only complete at Deimos.

### Replays from a report

A report contains less than a log. Positions, health, boons, conditions, casts, downs, deaths, phases and the damage meter are there, but:

- The areas on the ground, and enemies besides the bosses, are read from the page of the report, as the replay there draws them. Without that page they are missing, except for those that follow from the casts and buffs of a boss.
- Effects, missiles, squad markers and the numbers of single hits are missing.
- Only the bosses and adds that Elite Insights lists there are shown. In reports of some older logs, not even they have a position.
- Positions have no height. Everybody stands on the floor, whose height comes from other logs of the same arena.
- To what somebody swapped follows from the skills they used after it. The damage is known for each second.

## Privacy

Logs are read on your computer. They are only uploaded if you click on the ⬆ next to one, which sends this log to dps.report, and with **Send to Wingman** afterwards, which passes the link on to Wingman. Everybody with the link then sees the names of all players in it, also if **Hide names of others** is on. The list of local logs is only available on this computer.

Only if you open the report of a link, it is loaded from Wingman or dps.report, which then see which log you open. **Open here** next to an uploaded log shows the page of dps.report itself, which also loads scripts from other websites. It cannot read your logs or settings.

The page loads icons, map pictures and descriptions of skills from the internet: from the servers of Guild Wars 2 and its wiki, from Imgur, and a few icons from i.postimg.cc and assets.gw2dat.com. They can see which pictures and skills are requested, but no names from the log.

Logs contain the names of other players. Before you share your screen or a screenshot, turn on **Hide names of others** in the settings, which shows the other players as "Player 1 (group 1)" and so on.

## Development

| Command | |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run check` | Checks the types |
| `npm run build` | Builds the page into `dist`. It works on any web server, but there only opened or dropped files can be watched. |
| `npm run preview` | Shows the built page together with the local logs |
| `npm run desktop` | Builds the desktop app and starts it |
| `npm run package` | Builds the two `.exe` files of the desktop app into `release`, and removes older ones there |
| `npm run update-heights` | Updates the heights of the floors in `src/data`, which replays from a report need, from the logs on this computer. Nothing about the players gets into it. |
| `npm run update-data` | Updates `src/data` from the GW2 API and the source of Elite Insights, after a balance patch or for new bosses. It needs git. |

| Folder | |
| --- | --- |
| `src/evtc` | Reads the file format of arcdps |
| `src/replay` | Turns the events into tracks for positions, health, buffs, casts and the skill bar |
| `src/report` | Turns the reports of Elite Insights into the same events as a log |
| `src/encounters` | What is special about a boss |
| `src/scene` | Arena, figures, effects and camera, with three.js |
| `src/hud` | Interface |
| `src/flames` | What the flames have to know about a fight, and how their rules are used |
| `external/gw2analytics-domain` | The rules and texts of the flames, a private and optional submodule |
| `src/app` | Start page, player and settings |
| `server` | Lists the local logs for the page |
| `desktop` | Window of the desktop app, with Electron |

To add the mechanics of another boss, write an `EncounterModule` in `src/encounters` and register it in `src/encounters/index.ts` with the name of the boss in `src/data/encounters.json`. `deimos.ts` is an example.

## License

[MIT](LICENSE). The data, the figures and the fonts of others are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Guild Wars 2 belongs to ArenaNet and NCSOFT, this project has no connection to them.

<details>
<summary>What the log database stores</summary>

The list, the search and the statistics use a database in the browser (IndexedDB, its name is `DATABASE` in `src/app/details.ts`). It has one record for each log, by path and size, which is empty if the log could not be read. `LogDetail` and `LogPlayer` in `src/app/details-worker.ts` define it.

| Of | Stored |
| --- | --- |
| The log | Mode (if the fight has modes), length in milliseconds, kill or not, start time, game build, encounter, boss id, health of the boss left at the end |
| Each player of the squad | Character name, account, subgroup, profession, specialization, guild id. Buyers have an alias instead of their name, and no account or guild. |
| The player who recorded it | Account, profession, specialization, damage per second against the bosses, the Quickness or Alacrity given to their own subgroup (whichever is more, in percent, and which of the two), and one total of how often they were hit or chosen by mechanics |

Path, size, time of the file and boss are not in the database, as the list of files gives them each time. The settings, the names of guilds and the links of uploads are kept separately in `localStorage`.

Everything that follows from these values can be added without reading the logs again, such as kill rates, clear times, who you play with, or your damage over time.

Anything else needs all logs to be read again, for example damage, boons or mechanics of other players, power and condition damage, CC, downs and deaths, single mechanics, the times of phases, or the health of the boss over time. The same is true for a fix to how a stored value is computed. Change the name of the database for that, best once for all new values.

</details>
