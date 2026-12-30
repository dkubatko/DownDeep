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
| Hades | Boons are general, Daedalus Hammer parts belong to the weapon. At most two hammers a run, 13 or so per weapon, choose one of three | **Passive abilities**, some for any gun and four for each. What a guardian gives is another thing again: an **active ability**, used when you decide |
| Hades | Weapon aspects are fed by playing | Every gun has a level of its own, and a tree to spend it on |
| Hades | Six weapons with different movesets, not different stats | Six guns, six different things for your finger to do |
| Hades, Slay the Spire, Balatro | After the win: a ladder per weapon / class / deck, each step a new rule | **Pressure**, ten steps, one ladder for all guns, set before a run once the Centre has been broken |
| Slay the Spire | New cards arrive a few at a time over the first runs | Four abilities in run one, the rest through goals. A goal is named once you have met what it is about |
| Slay the Spire | Judge a card by how runs go that were offered it at that depth, not by raw win rate | the run log keeps offers as well as picks |
| Plants vs. Zombies | Never call it a tutorial; one thing at a time; at most eight words; show it when it matters | Hints appear at the moment they are true, once. Buttons on the first screen appear when they mean something |
| Holedown | You start with a handful of balls and grow. Reviewers: maxed out, upgrades felt useless, and they wished for odder ones | Start with five. Permanent upgrades add options at least as much as power |
| Ball x Pit | Two balls evolve only when both are worked up. Reviewers: thrilling builds, bloated grind | An alloy needs both halves at level 2. One currency, gems. Experience is not spent, it just comes |

Community estimates put a first escape in Hades at about 10 runs for hardcore players, 25 for good ones, 50 on average. No official figure. That is the yardstick for the centre.

## Targets, checked with `tools/campaign.js`
- First run ends in the Soil or just after it, in 3-6 minutes.
- Taproot falls on run 2-4. Something new to use or buy after almost every early run.
- Centre first touched around run 15-25 by the middling bot (skill 1), after some four or five hours.
- With everything bought, every gun gets to the centre fight, and wins it a third to two thirds of the time. Then Pressure starts.
- A choice about every ten turns, set by how fast the bar fills (`xpNeed`) and by nothing else. A full bar is a choice there and then, also during a guardian. (Until 1.1.6 the bar was held back to keep choices five turns apart. It looked broken.)
- A run to the centre has some 13 to 16 abilities, and one to three active ones. Every one should be felt.
- A layer takes 5-10 turns at the top and up to 30 deep down, before its guardian.

## The ground
Difficulty comes from how hard rock is (`HP`), never from how much of it there is. Rock covers 42-49% of the shaft (`GROUND`), in clumps of 3 to 10 cells, each hung from its own anchor with open ground round it. Over .55 the clumps run together, everything holds everything, and dropping rock stops mattering. Check with `tools/bot.js`: about a third of all rock should be dropped, not broken.

## Guns: what your finger does
| gun | the act | its tree adds |
|---|---|---|
| Steel shot | aim a stream | balls, five at first and eleven at most |
| Heavy slug | two lobs a turn, each aimed: the throw goes through the finger, and the next need not wait for the first to land. Falls, does not bounce. Hits as hard as it falls | weight, shockwave, a third lob |
| Scatter | drag near for wide, far for tight. Strong up close, feeble far off | pellets, reach, bounces |
| Needles | draw the path: touch to aim, drag to bend it. A row flies along it, sticks, and is pulled straight back to the gun | needles, depth, a harder pull |
| Light | hold to burn, steer while it burns, lift to save it | burning time, mirrors |
| Comet | one ball, hotter with every hit. Tap to turn it in flight. Heat stops at 25 hits | turns, heat |

**The aim shows your shot, not what the ground does to it.** The line knows the gun, the walls and the rock. What pulls or pushes a shot (lodestones, some guardians) it leaves out, and it ends at the mouth of a wormhole (`sight` in sim.js, the same for every gun). Judging those is the skill, so each of them has to be readable by itself: a lodestone shows its pull, a wormhole's ends share a colour, the dust drifts round the Lens. Dark matter is the exception: nothing else gives it away, so the line still bounces off it. Apart from that the needle's line is a promise: what you see is where every needle goes. Nothing bounces it. In exchange it never gets a second pass by luck. It stops only in something solid: if that breaks, whoever broke it, the needle flies on (`held` in sim.js), at the latest into a wall, the floor or the line. The aim is bright into the first rock that can stop a needle, which it always reaches, and faint from there on (`lanes`), as how much farther it flies depends on what breaks on the way. Until 1.1.6 it marked the rock each would stick in, and was often wrong. All are pulled back together, straight to the gun whatever way they went out, and are home together: a bent path cuts twice in two places. A row that would fold over itself in a tight bend closes up (`path`).

**The pause menu says what you carry and where you are**, on two tabs. Your build comes first, always. The layer's own tab has its guardian once you have met it (or stand before it), what this run's ground brings, and the rock that lives there (`kindsAt`, checked against what `slab` really makes). At a guardian it lists only what is really in the ground. The whole field guide stays behind the "?".

**The leaderboard is one number: your deepest**, the same one that hangs on the cable at home. Equal depths share a place, and who got there first stands on top. It is behind a cup under the "?", from your first run on, and asks nothing of anyone who plays alone.

**Solid ground.** Blocks collide as full squares with barely rounded corners (`RR` in sim.js), and a side that touches another block is flat. Drawn gaps are only drawn. A ball never passes between two blocks that touch, not even corner to corner, and never leaves a flat run of blocks at an odd angle.

Abilities do their damage from your **power**, never from the gun's own, and "every so many hits" counts heavy hits for more. An ability that makes no sense on a gun is not offered for it (`not` in data.js).

**What hangs from what.** A pale rock stays up as long as rock it touches side to side leads to a dark one. A triangle touches by its two whole sides only. The body under a clump and the line round it (`beds` in view.js, `tissue` in rock.js) are that rule made visible: one body, one clump, and it falls together. Nothing lights up while you aim: marking what would fall read as a rule of its own.

## Guardians leave only what is theirs
A guardian does not throw rock about to give your abilities something to do. Most leave nothing. Five have something of their own in the ground, and each is part of the fight: the Nautilus's old chambers, loose iron the Dynamo pulls to its lit pole, crystals that grow in from the Centre's walls, the weight the Arch passes from stone to stone, and the gas the Red Giant takes back unless you break it. Where the next one comes is outlined while you aim, never nearer to the line than five rows.

How hard a gun hits a guardian is a number of its own (`foe` in data.js). Rock gives many hits to a gun that goes through it or bounces about in it, a guardian does not, so the same damage does not mean the same fight. With it a guardian takes about as many turns with each gun.

## Rock you play around
A special rock changes what you do with your finger, or it is only a longer description. Its rule fits in one breath and shows in the picture: tar is a hole for shots, kimberlite has an arrow and a path up, entangled rock is tied by a thread. Test a new one with: what do I do differently because it is there? Good ones can be used as well as avoided (kimberlite breaks whatever is over it, however strong).

## No two dives alike
Two things change from run to run, and only in layers you have been through (`fate` in run.js): the first time, everyone finds the same.
- **Guardians.** Each layer but the last has two. After the first is beaten the second comes next, then mostly (72%) the one you did not meet last. Past the black hole every layer has one. The Centre is always the Centre.
- **Ground** (`SEAMS`). About two layers in three are something else: gem vein, firedamp, crystal cave, hanging rock, columns, beds. Never the same twice in a run, nor the same as last time in that layer.

A second guardian asks for a different plan than the first, not only a different look, and takes about as many turns:

| Layer | First | Second |
|---|---|---|
| Soil | Taproot: cut the roots low | The Warren: which of three to close first |
| Limestone | The Leviathan: link by link | The Nautilus: aim for the soft side, it moves |
| Granite | The Fault: through the gap | The Arch: break the right three of seven stones |
| Upper mantle | The Garnet: clear what feeds it | The Thunderegg: open the shell, then shoot in |
| Lower mantle | The Plume: enough damage in time | The Swell: do you want two of them now? |
| Outer core | The Dynamo: hit the lit pole | The Eddy: shoot with the current |

## Rules for abilities
There are three kinds. **Passive, any gun:** what the ground, the turn or you do differently. **Passive, one gun:** what the shot itself does differently, four for each gun, only ever offered with that gun and marked with its silhouette. Both come from the bar, have three levels and share the same slots. **Active:** you decide when. They come from guardians and have slots of their own.

(Until 1.11 guardians gave *gun parts*: six for each gun, always on, without levels. They were a second pile of passive things with a second set of rules, and what a guardian left did not change what you do in a turn. The best of them became one-gun abilities, and the guardian's place went to something you use.)

1. **Two names, two things.** If two cards can be described in the same words, one of them goes.
2. **A gun's own ability changes how its shot behaves.** Two are there from the start and two come by goals done with that gun; check.js holds it to four. If the card could be summed up as "more damage", it is a skill. No small tax added only for balance. What it does to a shot shows on the shot: weak is small, strong is large with a hot rim.
3. **Passive is always on, active waits for you, unless you turn on Auto.** The text of a passive one says when it works. An active one waits for you:
   - It rests for a number of turns, not for a number of rocks: turns can be counted in your head and planned with. The number is a mark on its card, and the ring round its slot has one segment a turn. A new one is ready at once.
   - Using one never costs the turn's shot. What is for a place is dragged there, and lights up what it will reach. What works on the coming shot is a switch and can be taken back until you fire.
   - It is worth holding on to for the right moment, and never the main thing you do: a dozen turns of only shooting must still be the game. With all of them the bots get some 15 to 30% of their damage from active ones.
   - What it takes from rock is a share of the rock's full strength, so it is worth the same at any depth. A guardian loses a share too (`FOE`), a small one.
   - They stand in the corner of the shaft, one above the other, near the thumb, and draw back while you aim, shoot or place one, so that nothing is hidden when it matters. What works by itself keeps the whole row at the foot. Empty places are shown where you choose, not in the shaft.
   - **Rare and strong.** They rest 10 to 18 turns: with one slot you use something every dozen turns, with a full belt every four or five. Digging is a calm game, and a thing that wants your finger every second turn is work. When one feels weak, make the use stronger, not the rest shorter.
   - **Auto** stands over them, all or none, off until you want it: the switch is where they are used, and again over them in the pause menu, and it is told once, after you have used one yourself. It uses all of them on the turn they are ready, on the fullest column and the thickest spot, one after the other before you can take aim, each where it is aimed and with its own animation, its button lit while it lasts and no pause before it (`wish` in sim.js; the bots play by it too, but wait until it is worth it, as somebody would by hand). You can still use one yourself. While it is on they are square and stand on one plate, like everything that works by itself, and nothing on them asks for a finger.
   - One slot, two more from the workshop. When they are full, a new one takes the place of an old one.
4. **It has to be worth a slot at the start and at the end.** What works by hits grows with the gun. What does a fixed amount a turn grows with depth (`heft`), and its card says it in hits of your gun as it is now ("as strong as two of your hits", `worth` in data.js). Never a bare number of damage: nobody knows what 1.8 is.
5. **Text is a promise.** `tools/check.js` stages a scene for every card and measures it. `tools/worth.js` and `tools/value.js` say how much each is worth, and find what does nothing and what does everything.
6. **"Break" means you broke it.** Rock that falls is dropped, not broken: nothing that works by breaking works by dropping.
7. **Say what it works on, with a mark.** A card has a small round mark for "Rock only" or "Guardians only" when that is so, and none when it works on both (`reach` in data.js, and check.js holds it to that). The gun's silhouette marks what is that gun's alone, a number how many turns an active one rests. What comes from past the Centre has the night sky for a background and needs no mark. An alloy it leads to is a mark as well: four notches, left the two levels it needs of this ability, right those of the other. Marks can be tapped on cards and in the pause menu. They are never on the icons in your slots; the preview of an ability you carry shows them with words. All marks are one size. Descriptions are two or three lines on every phone from 360 px wide up, because icon, name and text are centred as one block, and a card is always the same size. Few should be rock only. Two abilities for guardians alone, Weak spot and Sapper, lasted a day: several guardians have a weak spot of their own, and Sapper paid out in full on every run whatever you did, so everyone had to have it. An ability needs a way of playing that earns it, and a run where you would leave it. Two abilities that answer the same moment are one ability: Cave-in and Follow-through both passed on the strength of rock that was gone, so they became Knock-on, whose direction is always away from the gun and can be planned.
8. **What multiplies stays small.** Echo, Hot seam and Facet multiply each other and the gun. Up to 1.9 they came to three times and more on a guardian, with nothing given up for it.
9. **What comes every few turns shows when it is due.** Its square at the foot is lit while you aim that turn (`due` in sim.js), and so is one that is at work just now.
10. **An alloy has one rule.** Both halves at level 2 (`RIPE`), then it is among the very next choices. It is both at level 3 in one slot, plus one new thing in one sentence that needs both halves to make sense. Its text says only the new thing. Every place that names an alloy says what is still missing.
11. **What you see is what it does.** Fire lies along the way the shot really flew and burns exactly the squares it lies in; lightning goes from the hit to what it strikes. An ability with an effect on the shot itself is liked best, as long as the effect tells you something.

**Measured with `tools/value.js`, level 2, on top of a run under way:** Burning trail 4 to 23% more damage a turn depending on the gun, Static 8 to 19%, Echo 7 to 24%, Cleave 8 to 33%. An alloy is worth a little more than both its halves at level 3 (`ALLOYS=1`), and takes one slot instead of two. Bounty, Travel light, Full set, Deadline and Riposte show next to nothing there: they pay for a way of playing that no bot has.

## What a player owns, and how each grows
Three places, three different ways to grow. If something new does not clearly belong to one of them, it does not go in.

| Where | What | How you get more |
|---|---|---|
| **Workshop** | You: shields, slots of both kinds, second looks, what you are paid. What works past the Centre and nowhere else has the night sky behind it, and is there once you have been through the black hole | Gems. Everything is on one page and priced from the start |
| **Guns** | One gun. **Skills** (circles, a tree) make it better at what it always does | A point for every level, from experience earned with that gun |
| **Abilities** | For one run. Squares, which fill a slot. Passive, active, and **alloys**: two passive ones made one | Goals; a gun's own by goals done with that gun. Name, goal and progress are shown once you have met what the goal is about, "?" until then |

- **Experience**: 1 for a rock, 20 for a guardian, the same for all guns. Fifteen levels (`LEVELS`), each dearer than the last, and fifteen points fill the whole tree, so no choice in it can be a mistake: only the order is yours. One point in a skill opens the one below it. During a run a level shows for a moment beside the gun and asks nothing of you.
- **Skills never overlap abilities.** Extra shots come from the tree and nowhere else (they used to come from four places). No two of a gun's own abilities shut each other out, though some pull against each other. The rock (`HP`) grows with what comes from skills, abilities and the workshop.
- **After every guardian** come the same three choices: Health (two shields), an active ability, or gems. Only then which one, of up to three: new ones, or a level more for one you have. You can still go back.
- **No raw damage for sale** beyond Tempering, and the Cold chisel for guardians, and whatever is sold must do something for every gun: `tools/check.js` tries each on all six.
- **How strong a gun starts and how much its tree adds are balanced together.** Slug, needles and light are strong at once, so their trees are worth more; scatter and comet the other way round. Tune with `tools/bot.js` bare, half and full, never one of the three alone. Everything bought, the middling bot should win between a third and two thirds of its runs with any gun.

**Looks** are the fourth place, and the only one that changes nothing: a metal for each gun, a shot and a trail for all of them. A goal opens one, gems buy it, and from then on it is worn as soon as it stands in the middle. They are what gems are for when the workshop is empty, so they are dear, and nobody needs them all. Three rules: what tells you something (acid, marked, split, hot) is never covered up; size, aim and damage stay the same; whatever is not yet yours can be tried on. The page takes one kind at a time (metal, shot, trail) on one wheel, so there is no limit to how many there can be; what you have not discovered is a single place at its end.

## After the centre
The Centre is the win. It is counted when the core breaks, so nothing is lost by going on, and the panel says so. Where the core was there is a black hole; through it the ground is turned round and you go outwards.

**Chapter one, the galaxy:** Accretion disc (moons, the Binary), Spiral arms (protostars, the Red Giant), Dark halo (dark matter, the Lens). It ends with leaving the galaxy. Later chapters go further out, up to the edge of the universe; each is a few entries in `SPACE` and `BOSSES`.

Rules out there:
- Only the picture is turned. The simulation, the aim and every ability work as they do in the Earth.
- The Earth asks *what is holding this up?* The galaxy asks *where does it go, and when?* Every layer has two things that no layer of the Earth has, and the picture itself shows how they work while you aim:

| Layer | On the move | In the way |
|---|---|---|
| Accretion disc | Moons go round the rock they belong to | Wormholes: in at one end, out at the other, still flying the same way. The aim ends at the mouth |
| Spiral arms | Protostars light up and burn what is round them | Pulsars: a beam that turns a quarter each turn, and strikes rock, a guardian or you |
| Dark halo | Star streams wind toward the line; break one star and those behind it fall | Dark matter: seen only once it is hit |
- No guardian may get back a fixed amount every turn. Slow guns could never win against that (the slug lost every fight with the first Binary). What comes back is a share: half of the other star, a third of what the giant lost this turn.

**Starting there:** on the page before a run (Dive, or the black hole in the sky at home), once you have been through. Pressure is set there too. One active ability for every place on your belt, one after the other; eight abilities at level two at once, two power cores, level 17; what the workshop sells for the galaxy adds to both. No gems, so the surface stays the way to earn; loose gems fill the ability bar, and the ledge offers an ability in place of gems. The surface stays the button in the middle.

**Measured with bots of middling skill that own everything the Earth has to offer** (starting at the black hole): with nothing from the second shelf none of 39 get out and most die in the first two layers, with half of it 11 of 39 do, with all of it 8 of 18, and at pressure 3 with all of it 3 of 21. People play better than the bot. Until 1.9 the galaxy was hardly harder than the Earth, and whoever reached it reached its end the first time. So the shelf is what carries you through the galaxy, and pressure is what is left when you own it.

Also built: Pressure (10 steps). Ideas for later: second forms of each gun; a daily shaft, same ground for everyone.
