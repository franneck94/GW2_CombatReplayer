---
name: boss
description: Implement or improve a boss of the replay - its model, arena, mechanics or animations. Researches the wiki, guides, YouTube frames and logs, gets a plan approved, builds, then compares screenshots with the references. Use for any task about how a boss or its fight looks or works.
---

Never present a guess as a fact. What the sources do not settle is a question for the user.

## 1. Research

- What exists: the module in `src/encounters`, the row in `docs/encounters.json`, the entry in `docs/gaps.json`, the pictures in `docs/bosses/real_pics` and `real_boss_models`.
- IDs and detection: the Elite Insights source, see `CLAUDE.md`.
- Mechanics: the [wiki](https://wiki.guildwars2.com) and the guide on [Hardstuck](https://hardstuck.gg/gw2/guides/raids).
- Logs: which skills, buffs and effects appear, and when. The `screenshot` skill says where the logs are.
- Looks: frames of YouTube videos, see below.

### YouTube frames

With the Playwright browser tools:

1. Open `https://www.youtube.com/results?search_query=gw2+<boss>+guide` and read the `a[href^="/watch"]` links. A web search finds no videos.
2. Open a video. In `browser_evaluate`, wait while `.ad-showing` exists and click the skip button, then mute, play, set `video.currentTime`, wait a few seconds and pause.
3. `browser_take_screenshot` with `target: "video"` and a file name in `.playwright-mcp/`, then look at it with Read.

Guides show the name of a mechanic next to the picture of it, so take frames there. These pictures show names of players: never commit them.

## 2. Plan, then stop

Write the plan and wait for the OK of the user. Change no code before it.

- Each mechanic in plain sentences, described by what one sees: shape, color, where, when, what it does to players. The user often knows a mechanic by its look and not by its name.
- For each: a log and the time where it happens, and the source with its timestamp.
- What will change in model, arena and animations.
- All open questions, including where sources disagree.

## 3. Build

- An area on the ground whose element no source and no frame shows is a plain red harmful area (`area()` from `src/encounters/tools.ts`). Not fire: only few mechanics are fire fields.
- Change other bosses and shared code only as far as this boss needs it, and say so.
- `npm run check` and `npm test`.

## 4. Compare

1. Take a picture of each mechanic with the `screenshot` skill, at the times of the plan.
2. Compare with the reference frames and pictures. Fix what differs and take the picture again.
3. Write `compare.html` in the scratchpad with each pair side by side, and give the user its path.
4. List what still differs and what could not be checked.

The user gives the final verdict by watching logs. Then add the line to `CHANGELOG.md`, update the row in `docs/encounters.json` and `docs/gaps.json`, and commit.
