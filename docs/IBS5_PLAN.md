# Icebrood Saga strikes: what is there, what is missing

State of 28 December 2026. Covers the five strike missions of the Bjora Marches and Grothmar Valley: Shiverpeaks Pass,
Voice and Claw of the Fallen, Fraenir of Jormag, Boneskinner and Whisper of Jormag.

Based on one kill log each of Voice and Claw, Fraenir and Boneskinner, three of Shiverpeaks Pass, and the fight logic of
Elite Insights. **There is no log of Whisper of Jormag**, so nothing for that fight can be checked.

## Overview

| Strike | Model | Arena | Phases | Attacks on the ground | Mechanics tab |
| --- | --- | --- | --- | --- | --- |
| Shiverpeaks Pass | yes | yes | yes | one circle only | nothing |
| Voice and Claw | yes | yes | yes | almost nothing | nothing |
| Fraenir of Jormag | yes | yes | yes | one circle only | nothing |
| Boneskinner | yes | yes | **none** | Grasp only | nothing |
| Whisper of Jormag | yes | yes | yes | nothing checked | nothing |

"One circle only" and the like mean what is drawn from the shared effect table (`src/data/effects.json`). None of the five
strikes has an encounter module of its own, apart from a single line that names the construct of Fraenir as a boss.
Arrows, orbs and other missiles fly in all of them.

## Boneskinner

There: model, arena with six torches, the Grasp circles and their claw fields, wisps.

- [ ] Death Wind: the narrow cone towards where it faces (3.3 s cast, hits after 1.2 s)
- [ ] Douse in Darkness: the circle of the leap, the pulling rings and the landing
- [ ] Cascade: the five growing rectangles in front of its paws
- [ ] Crushing Cruelty: the circle where it lands in the middle (not cast in our log)
- [ ] Torches go out on Death Wind and Douse in Darkness and burn again. To find out: what the log says about it
- [ ] Charge towards a torch (not cast in our log)
- [ ] Phases, one per Douse in Darkness
- [ ] Mechanics tab: Grasp, Cascade, Death Wind, Douse in Darkness, Barrage of the wisps
- [ ] Timeline marks: breakbar, Douse in Darkness

## Shiverpeaks Pass (Icebrood Construct)

There: model, arena, phases, orbs of Ice Shatter and Spinning Ice, the circle of one of the three shock waves.

- [ ] Ice Shock Wave: the warning at the stomp of all three casts, then the ring that runs outwards
- [ ] Ice Arm Swing, Ice Flail and Shatter Arm: the areas the arms sweep
- [ ] Spinning Ice: the warnings along the line of the orbs
- [ ] Deadly Ice Shock Wave
- [ ] Mechanics tab: shock waves, arm swing, flail, orbs
- [ ] Timeline marks: Deadly Ice Shock Wave

## Fraenir of Jormag

There: model of Fraenir and of the construct, arena, phases, missiles.

- [ ] Icequake: the warnings and the large circle that knocks away
- [ ] Frozen Missile: the line it flies along
- [ ] Torrent of Ice, Flare of Ice and Dagger Strike: their circles and cones
- [ ] Frigid Fusillade: the lines of the arrows and who they aim at
- [ ] The construct: shock wave, Ice Flail, Shatter Arm, the same as at Shiverpeaks Pass
- [ ] Frozen players in their block of ice, the bound ice elementals
- [ ] Mechanics tab: knocked by Icequake, shock wave or missile, frozen, snowblind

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
