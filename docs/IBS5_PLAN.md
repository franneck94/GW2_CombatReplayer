# Icebrood Saga strikes: what is there, what is missing

State of 28 December 2026. Covers the five strike missions of the Bjora Marches and Grothmar Valley: Shiverpeaks Pass,
Voice and Claw of the Fallen, Fraenir of Jormag, Boneskinner and Whisper of Jormag.

The tables and lists were updated on 28 December after the first round of work. Based on one kill log each of Voice and Claw, Fraenir and Boneskinner, three of Shiverpeaks Pass, and the fight logic of
Elite Insights. **There is no log of Whisper of Jormag**, so nothing for that fight can be checked.

## Overview

| Strike | Model | Arena | Phases | Attacks on the ground | Mechanics tab |
| --- | --- | --- | --- | --- | --- |
| Shiverpeaks Pass | yes | yes | yes | yes | yes |
| Voice and Claw | yes | yes | yes | yes | yes |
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

There: model of both kodans, arena, phases, arrows and hammers as missiles. Since 28 December also the circles of Ghostly
Grasp, the rain of arrows, the impacts of Hammer Lunge and Slam, the Hammer Spin with the ice that falls, the ways of the
wide arrows at the end and the Mechanics tab.

- [ ] Teleport: who goes where
- [ ] The merged "Voice and Claw" with its breakbar is not in our log
- [ ] Effect `B40BEE8C`, which stays for 10 s after Arrows of the Fallen: what it is is open
- [ ] The sizes are read from where players were hit. Compare in game

## Whisper of Jormag

There: model, arena, phases. Elite Insights has sizes and times for nearly every attack: Spreading Ice, Lethal
Coalescence, Chains of Frost, Ice Shatter, Ice Tempest, Falling Ice, Icy Slash, Vicious Slam, Slithering Rime.

- [ ] Needs a log first. Everything could be written from Elite Insights, but not looked at

## Looks, after the mechanics

- [ ] Compare the models of Voice and Claw and Whisper of Jormag, and the five arenas, with real pictures. We have one
      of Voice and Claw (`docs/bosses/real_pics`), none of Whisper of Jormag
- [ ] Pictures in `docs/bosses/tool_pics` of the Voice and Claw models and of Whisper of Jormag

## Order

Done on 28 December: the attacks, Mechanics tabs and (where missing) phases and marks of Boneskinner, Shiverpeaks Pass,
Fraenir of Jormag and Voice and Claw. Left, in this order:

1. The open points of each boss above
2. Looks and pictures
3. Whisper of Jormag, once there is a log

## How these logs record attacks

- **Arm sweeps of the icebrood construct:** effect `ADFC4CDD`, one for each 30° of the way, at the construct. The arm is
  a quarter turn from the rotation of the effect (add 90°).
- **Stomps:** effect `6294A148` where the leg comes down, 3 s before the ring starts.
- **Torches of the Boneskinner:** gadgets with 14940 health. Their state turns "off" when they go out. Nothing says when
  they burn again.
- **Cascade:** two rows of five effects, one row in front of each paw, both along where the Boneskinner faces.
- **Snow:** soft areas wash out on the white floor of the constructs, so theirs have a solid edge.
