# Icebrood Saga strikes: what is there, what is missing

State of 28 December 2026. Covers the five strike missions of the Bjora Marches and Grothmar Valley: Shiverpeaks Pass,
Voice and Claw of the Fallen, Fraenir of Jormag, Boneskinner and Whisper of Jormag.

Based on one kill log each of Voice and Claw, Fraenir and Boneskinner, three of Shiverpeaks Pass, and the fight logic of
Elite Insights. **There is no log of Whisper of Jormag**, so nothing for that fight can be checked.

## Overview

| Strike | Model | Arena | Phases | Attacks on the ground | Mechanics tab |
| --- | --- | --- | --- | --- | --- |
| Shiverpeaks Pass | yes | yes | yes | yes | yes |
| Voice and Claw | yes | yes | yes | almost nothing | nothing |
| Fraenir of Jormag | yes | yes | yes | yes | yes |
| Boneskinner | yes | yes | yes | yes | yes |
| Whisper of Jormag | yes | yes | yes | nothing checked | nothing |

"One circle only" and the like mean what is drawn from the shared effect table (`src/data/effects.json`). None of the five
strikes has an encounter module of its own, apart from a single line that names the construct of Fraenir as a boss.
Arrows, orbs and other missiles fly in all of them.

## Boneskinner

There: model, arena with six torches, the Grasp circles and their claw fields, wisps. Since 28 December also the cone of
Death Wind, the circles of Douse in Darkness, the stripes of Cascade, a puff where a torch goes out, the phases, the
Mechanics tab and the timeline marks.

- [ ] Crushing Cruelty: the circle is written from Elite Insights, our log has no cast to check it with
- [ ] Charge towards a torch (not cast in our log)
- [ ] Burning torches. The log says when a torch goes out (gadget state "off") but never when it is lit again, so a
      flame would often be wrong
- [ ] Barrage of the wisps in the Mechanics tab, if wanted

## Shiverpeaks Pass (Icebrood Construct)

There: model, arena, phases, orbs of Ice Shatter and Spinning Ice. Since 28 December also the stomps with their ring of
ice, the sweeps of the arms, the spin of the arm and Shatter Arm, the warnings of Spinning Ice, the falling ice, the
Mechanics tab and a timeline mark for Deadly Ice Shock Wave.

- [ ] The two wide circles that last 10 s during Ice Shatter (effect `2625469F`): what they are is open
- [ ] The sizes are read from where players were hit, the speed of the ring is from Elite Insights. Compare in game

## Fraenir of Jormag

There: model of Fraenir and of the construct, arena, phases, missiles. Since 28 December also Icequake, the cones of the
two dagger strikes, the circles of Torrent of Ice, Flare of Ice and Frigid Fusillade, the line of the Frozen Missile,
the attacks of the construct as at Shiverpeaks Pass and the Mechanics tab.

- [ ] Smaller effects whose meaning is open: `9451839B` (a row of warnings before Icequake), `81C9A66E` (stays for 4 s
      after it), `06D99BBB` (in front of it after a dagger strike)
- [ ] Frozen players in their block of ice, the bound ice elementals
- [ ] The sizes are read from where players were hit. Compare in game

## Voice and Claw of the Fallen

There: model of both kodans, arena, phases, arrows and hammers as missiles.

- [ ] Ghostly Grasp: the circle under each player it is about to root
- [ ] Arrows of the Fallen: where they come down
- [ ] Hammer Lunge and Hammer Slam: the path and the point of impact
- [ ] Hammer Spin: the spin around the Claw and the many circles around it
- [ ] The two wide fields the Voice leaves at the end of the fight (skill 58592)
- [ ] Teleport: who goes where
- [ ] Mechanics tab: Ghostly Grasp (rooted), Hammer Spin, Lunge, Slam, arrows
- [ ] The merged "Voice and Claw" with its breakbar is not in our log

## Whisper of Jormag

There: model, arena, phases. Elite Insights has sizes and times for nearly every attack: Spreading Ice, Lethal
Coalescence, Chains of Frost, Ice Shatter, Ice Tempest, Falling Ice, Icy Slash, Vicious Slam, Slithering Rime.

- [ ] Needs a log first. Everything could be written from Elite Insights, but not looked at

## Looks, after the mechanics

- [ ] Compare each boss and arena with real pictures. We have pictures of Fraenir, the construct and Voice and Claw
      (`docs/bosses/real_pics`), none of Boneskinner or Whisper of Jormag
- [ ] Refresh the pictures in `docs/bosses`

## Order

1. Boneskinner: the most is missing, and the torches matter for understanding the fight
2. Shiverpeaks Pass
3. Fraenir of Jormag, which reuses the construct
4. Voice and Claw of the Fallen
5. Whisper of Jormag, once there is a log

Each boss: attacks on the ground first, then the Mechanics tab, phases and timeline marks. Each is committed on its own,
checked with `npm run check`, `npm test` and a look at a real log.
