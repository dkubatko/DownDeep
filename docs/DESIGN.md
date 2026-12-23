# Down Deep: how the game is meant to work

One objective: touch the centre of the Earth. It should take a good player tens of runs, and the way there should keep changing.

## What was wrong (first two versions)
- The first run already held everything: ten balls, ten abilities, geodes, alloys, six slots. Nothing left to discover, nothing to learn in order.
- A choice every 20-30 seconds. Fifty small choices are noise; each one was worth little and together they broke the curve.
- Power multiplied (damage x shots x abilities), and abilities took their strength from the gun, so the same upgrade was worth six times more on one gun than another.
- Guns were one mechanic with different numbers.

## What other games do, and what we take from it
| game | what it does | here |
|---|---|---|
| Hades | Boons are general, Daedalus Hammer parts belong to the weapon. At most two hammers a run, 13 or so per weapon, choose one of three | **Abilities** (any gun) and **parts** (this gun only). A part after guardians 1, 3 and 5 |
| Hades | Mirror of Night is bought in tiers opened by keys | Workshop opens in three tiers, by guardians passed |
| Hades | Six weapons with different movesets, not different stats | Six guns, six different things for your finger to do |
| Hades, Slay the Spire, Balatro | After the win: a ladder per weapon / class / deck, each step a new rule | **Pressure**, ten steps, climbed separately with each gun |
| Slay the Spire | New cards arrive a few at a time over the first runs | Four abilities in run one, the rest through goals, three open at a time |
| Slay the Spire | Judge a card by how runs go that were offered it at that depth, not by raw win rate | the run log keeps offers as well as picks |
| Plants vs. Zombies | Never call it a tutorial; one thing at a time; at most eight words; show it when it matters | Hints appear at the moment they are true, once. Buttons on the first screen appear when they mean something |
| Holedown | You start with a handful of balls and grow. Reviewers: maxed out, upgrades felt useless, and they wished for odder ones | Start with five. Permanent upgrades add options at least as much as power |
| Ball x Pit | Two balls evolve only when both are worked up. Reviewers: thrilling builds, bloated grind | An alloy needs both halves at level 2. Few currencies: ore, and nothing else |

Community estimates put a first escape in Hades at about 10 runs for hardcore players, 25 for good ones, 50 on average. No official figure. That is the yardstick for the centre.

## Targets, checked with `tools/campaign.js`
- First run ends in the Soil or just after it, in 3-6 minutes.
- Taproot falls on run 2-4. Something new to use or buy after almost every early run.
- Centre first reached around run 20-30 by the middling bot (skill 1).
- With everything bought, every gun gets to the centre fight, and a good player wins about half. Then Pressure starts.
- A choice about every ten turns. At least `REST` turns between any two, none during a guardian or on the way to one, and one choice after a guardian, whatever is owed (`next()` in main.js).
- A run to the centre has some 13 abilities and 3 parts. Every one should be felt.
- A layer takes 20-30 turns before its guardian.

## The ground
Difficulty comes from how hard rock is (`HP`), never from how much of it there is. Rock covers 42-49% of the shaft (`GROUND`), in clumps of 3 to 10 cells, each hung from its own anchor with open ground round it. Over .55 the clumps run together, everything holds everything, and dropping rock stops mattering. Check with `tools/bot.js`: about a third of all rock should be dropped, not broken.

## Guns: what your finger does
| gun | the act | grows by (a "load") |
|---|---|---|
| Steel shot | aim a stream | one ball |
| Heavy slug | two lobs a turn, each aimed. Falls, does not bounce. Hits as hard as it falls | weight |
| Scatter | drag near for wide, far for tight. Strong up close, feeble far off | three pellets |
| Needles | draw the path: touch to aim, drag to bend it. A row flies along it, sticks, and is pulled straight back to the gun | one needle |
| Light | hold to burn, steer while it burns, lift to save it | burning time |
| Comet | one ball, hotter with every hit. Tap to turn it in flight | one hit's heat to start with |

A load is worth about a fifth of what the gun starts with, whichever gun it is. That is what makes the same upgrade fair on all of them.
The needle's line is a promise: what you see is where every needle goes. Nothing bounces, bends or pulls it, not even a lodestone or a guardian. In exchange it never gets a second pass by luck. It stops only in something solid: if that breaks, whoever broke it, the needle flies on (`held` in sim.js), at the latest into a wall, the floor or the line. The aim flies the whole row at once (`lanes`), because the first needle may break what the next would have hit. All are pulled back together, straight to the gun whatever way they went out, and are home together: a bent path cuts twice in two places. A row that would fold over itself in a tight bend closes up (`path`).

**Solid ground.** Blocks collide as full squares with barely rounded corners (`RR` in sim.js), and a side that touches another block is flat. Drawn gaps are only drawn. A ball never passes between two blocks that touch, not even corner to corner, and never leaves a flat run of blocks at an odd angle.

Abilities do their damage from your **power**, never from the gun's own, and "every so many hits" counts heavy hits for more. An ability that makes no sense on a gun is not offered for it (`not` in data.js).

## Rules for abilities and parts
1. **Two names, two things.** If two cards can be described in the same words, one of them goes. An ability must not be a gun's part under another name either.
2. **Nothing is switched on.** Abilities and parts always work. The text says when.
3. **It has to be worth a slot at the start and at the end.** What works by hits grows with the gun. What does a fixed amount a turn grows with depth (`heft`), and its card shows the number as it is now.
4. **Text is a promise.** `tools/check.js` stages a scene for every card and measures it. `tools/worth.js` says how much each is worth, and finds what does nothing and what does everything.

## Upgrades between runs
- **Workshop**: about you. Shields, slots, sight, second looks. Little raw damage.
- **Bench**: about one gun. A straight track of ten steps: loads, temper, and new parts to find in the shaft.

## After the centre
Built: Pressure (10 steps x 6 guns), and the far side, which goes on for ever and keeps your record.
Next, in this order: second forms of each gun (a twist, not a boost, paid for with Pressure wins); a daily shaft, same ground for everyone, gun and bag chosen for you; a guardian that waits on the far side.
