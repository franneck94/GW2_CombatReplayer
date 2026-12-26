# Plan: fixes for bosses and arenas

Feedback from 2026-12-26, split into work packages. Each package is for one agent in its own git worktree, so that they can work at the same time.

## Rules for every agent

1. Start with `git merge boss-accuracy`, as a new worktree can be behind.
2. Read `docs/KNOWLEDGE.md` first: where numbers come from, what is already known about your boss, and how to read `D:\GW2\Gw2.dat`.
3. **Check in real logs when something is there**, not only what it looks like. A thing that is always shown but only sometimes there in the game is worse than nothing. Logs: `%USERPROFILE%\Documents\Guild Wars 2\addons\arcdps\arcdps.cbtlogs\<Boss (id)>\`.
4. Mechanics first, then good looks.
5. Sources: the log, [Elite Insights](https://github.com/baaron4/GW2-Elite-Insights-Parser) (`GW2EIEvtcParser/LogLogic`), the wiki, and `D:\GW2` (only read it). **No models, textures or maps of the game go into the project**, only sizes and colors written by hand.
6. Do not guess silently. If something cannot be found in the logs or a source, say so in your report and mark it as a guess in `docs/KNOWLEDGE.md`.
7. Keep changes to your own bosses. In shared files (`model.ts`, `fixtures/index.ts`, `looks.ts`, `KNOWLEDGE.md`) only add small, separate blocks, so that merging stays easy.
8. `npm run check` and `npm test` must pass. Run them from the path with the upper case drive letter (`C:\...`), otherwise all test files fail with "reading 'config'".
9. Look at your result in the replay (screenshot, see below). For changed arenas and models refresh `docs/bosses/<boss>-arena.webp` and `<boss>-boss.webp`: scene only, no interface, no player names. Never touch `docs/deimos.webp` and `docs/mind-crush.webp`.
10. Commit often in your worktree, with conventional messages (`feat(ura): ...`). Do not push.

## Packages

### A. All bosses and the interface

- **Pause:** when the replay is paused, everything must stand still. Some characters keep playing a walking or other animation.
- **Attackable border:** show the border of the boss itself (its hitbox, from the log) on the ground for every boss that can be attacked.
- **Hide names:** an option in the replay settings that replaces the names of the other players, for example "Player 1 (group 1)". It must apply everywhere a name is shown (squad list, nameplates, feed, minimap, tooltips), and it is remembered like the other settings.

### B. Ura and Greer

- **Ura, bubble mechanic:** not shown properly, the circles are far too big.
- **Ura, landing after the jump:** a very big circle of water appears on the ground. That is not in the game.
- **Ura, arena:** the walls at the border of the playable arena are missing.
- **Greer, arrows:** the arrow mechanic is hard to understand in the replay.
- **Greer, add phases:** while the boss is invulnerable, a big bubble surrounds it in the game. It is missing.

### C. Gorseval, Matthias, Keep Construct

- **Gorseval:** the arena is very different from the real one.
- **Matthias:** the projectile he shoots is not shown properly.
- **Matthias:** below 40 % health he gets bigger.
- **Keep Construct:** in the phase after the three green circles, the orbs that are pushed to bring the boss back to the middle, and the places they are pushed into, look odd. Make both nicer and clearer.

### D. Samarog and Mursaat Overseer

- **Samarog, add phase in the west:** the arrows (spears) that come out of the ground and mark the border of the deadly area are missing.
- **Samarog, jump at every 10 %** (crowd control phase): remove the expanding area effect there, the game does not show it.
- **Mursaat Overseer, Protect:** besides the circle on the ground, a bubble expands out of it.

### E. Dhuum

- **Throne:** at the start of the fight Dhuum sits on his throne.
- **Arena:** the border, or walls, of the arena is not right.
- **Beam:** the big beam in the middle, while the squad goes into the green circles and flies up, is missing.
- **Bomb:** a player with the bomb has to bring it out with the special action key. The countdown above the head of that player is missing.

### F. Qadim and Nikare

- **Qadim, lamp:** going into the lamp is not shown properly. The green circle that pulls players into the lamp is missing.
- **Nikare and Kenut:** when Nikare jumps, an animation is missing. The feedback said "bootstrap animation", which is probably a speech recognition error for "boon strip". Find out in the logs what Nikare casts when it jumps and what it does, and show that.

### G. Ankka

- The arena is very different from the real one.
- The animations are not right either. This is a large gap: compare every attack and phase with Elite Insights and the logs.

### H. Dagda and Captain Mai Trin

- **Dagda, green arrow:** the green arrow that a player sometimes gets is not shown.
- **Dagda, add phase:** while the squad is at the border of the arena, the large inner circle where the boss does damage is missing.
- **Captain Mai Trin, laser:** in the phase where players must stand in the right spot, as the beam kills everybody else, the beam and the safe spot are not shown properly.

### I. Pets of players

- A better model for the **jade mech** of the mechanist.
- A better model for the **flesh golem** of the necromancer.

## Already done

- **Xera:** the ley lines between the outer platforms (`src/scene/arena/fixtures/leylines.ts`).

## Open question

- The feedback began with "For the Slothasor fight" and went straight on to Ura. It is not known what is wrong at Slothasor, so no package covers it.

## Screenshots

`shot.mjs` takes pictures with headless Edge; its path is in the task of each agent. Start your own dev server in your worktree (`npx vite --port <your port> --strictPort`), use your own ports, and stop the server afterwards. Use your own output folder.

## Second round

Same rules as above. In addition:

- A server may already listen on your port. Then take another free one, and leave that server alone.
- `shot.mjs` needs an absolute output folder. It pauses about 2.5 s after `t`; copy it to your output folder and change it if you need the exact moment.
- Other packages are merged one after the other. Put new tests in their own file (`tests/<topic>.test.ts`).

### J. Conjured Amalgamate

- The **hands** still look very awkward. Compare their shape, pose and movement with the real ones.
- The **swords thrown at the boss or its hands** are not shown, the animation is missing.
- The **throw of the pile of gold** is only a white stripe. It should look like gold coins flying.

### K. Cardinal Adina

- In the phase where she turns by 360 degrees with her **stripe of sand and rock**, there is only something flat on the ground. In the game it also stands up vertically, like a wall of sand and stone.

### L. Portals of the mesmer

- The portals that players place (entry and exit) are not shown on the ground. In the game each is a **purple circle** with the portal in it. Show them while they exist, for every log.

### M. Interface: damage meter and hiding players

- A **damage meter like the arcdps add-on**: for the current moment of the replay, the damage and DPS of each player since the start of the fight, sorted, with bars and shares of the total. Like arcdps it can show the damage on the boss or on everything, counts the damage of minions for their owner, and can be switched off. The selection is remembered.
- A **click on the icon of a player** in the squad list at the top left hides that player from the replay (figure, name, minimap, own areas, projectiles and minions). Another click brings them back. The list shows who is hidden. A click on the rest of the row does what it did before. The damage meter still counts hidden players.

## Third round

Findings of the user after looking at the merged result. Same rules as above. A still picture is not enough where something looked wrong before: look from the views of the user (player and arena camera) and over time.

### N. Cairn, arena

- The arena should look like it floats, far above the ground.

### O. Conjured Amalgamate, hands

- The hands still look odd, also after package J. Compare shape, size, pose and movement with the real ones again.

### P. Decima, arena

- The texture of the ground is wrong.

### Q. Gorseval and Matthias

- **Gorseval:** the spirit walls are missing.
- **Matthias:** the wells are flatter in the game. (The feedback said "weels", which is probably the wells, the fountains. Say so if something else fits better.)

### R. Sabetha

- The platforms that players reach by being launched with the exploding bomb are not shown properly.
