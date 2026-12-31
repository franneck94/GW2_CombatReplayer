---
name: screenshot
description: Take a picture of the running app (start page, a replay at a given time, or flames) to check a visual change or a boss model. Use when asked to screenshot, or to see how something looks.
---

From the root of the project:

```sh
node .claude/skills/screenshot/shot.mjs <out.png> [options]
```

It starts its own Vite server and a headless Edge or Chrome, and stops both. Save pictures in the scratchpad unless the user wants them in the project, then look at them with Read.

| Option | |
| --- | --- |
| `--hash "log=<path>&t=<seconds>"` | Opens a log. The path is relative to the log folder, URL encoded. `flames=<path>` opens its flames |
| `--click "<css>"` | Clicks, can be given several times |
| `--key h` | Presses a key: `h` hides the interface, `v` changes the view. Can be given several times |
| `--eval "<script>"` | Runs a script in the page after the clicks and keys, can be given several times |
| `--wait <seconds>` | After loading, default 8 (the boss picture takes 2) |
| `--size 1600,900` | Size of the window |
| `--names` | Shows the names of other players. Without it, replays and flames hide them; the list of players on the start page always shows them |

The log folder is in `settings.local.json`, or `Documents\Guild Wars 2\addons\arcdps\arcdps.cbtlogs`.

Examples:

```sh
node .claude/skills/screenshot/shot.mjs list.png --click ".log-row .expand"
node .claude/skills/screenshot/shot.mjs fight.png --hash "log=Deimos%20(17154)%2F20261228-232700.zevtc&t=60" --key h
```
