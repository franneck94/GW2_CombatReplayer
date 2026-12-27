# Gaps in the replay

What is still open. Finished gaps are removed; what was found out about them is in `docs/KNOWLEDGE.md`.

## How to work on an entry

- Read `docs/KNOWLEDGE.md` first. Check in real logs that a thing is there, and only as long as it is there in the game.
- Look at the result in the replay, from the player and the arena camera, and over time.
- `npm run check` and `npm test` must pass. Commit each gap on its own.
- Remove an entry from this file when it is done.
- Write what was found out into `docs/KNOWLEDGE.md`, and refresh the pictures in `docs/bosses/` if a model or arena changed.
- No models, textures or maps of the game go into the project.

## Open

- **Xera, phases:** in the log that was looked at, the timeline only has "Phase 1 62–120".
- **Cairn, "Lifted":** the user missed the column. It is there for logs with single hits; why it was not seen is not known.
