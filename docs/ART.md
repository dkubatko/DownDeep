# Down Deep: art direction

A quiet, lit world underground. Mature and elegant: the atmosphere of Alto's Odyssey, the discipline of Mini Metro. Neither flat and bland nor glossy and sweet. When in doubt, take something away.

## Rules
1. **One hue family per layer.** Haze, rock and anchor are values of it. Colour changes as you descend, not within a screen.
2. **Depth comes from light.** One lamp, on the line. What is near it is lit, what is far sinks into the haze. Scenery is layered silhouettes, low in contrast.
3. **Stone is matte.** One hairline of light on top, a slightly darker foot, faint bedding. No gloss, no thick rims, no outlines round letters.
4. **Pale rock is loose, dark rock with pins is fixed.** Steel edge deflects. Anything else special has one quiet mark of its own.
5. **No faces, no characters, no hearts, no sparkles, no confetti.** You are an instrument on a line. Guardians are formations or remains: old, large, precise. Each has a silhouette of its own, also beside the other one of its layer. (A fossil skull is a fossil, not a face.)
6. **One accent at a time.** Cream is you. Pale teal is gems. Red only when something is about to hurt you.
7. **Movement is weight.** Things settle, sink and crumble. Nothing bounces for attention.
8. **Words last, and plainly set.** If a shape or movement can say it, no label.
9. **Everything that acts is seen to act.** Every ability has a colour, a flash and an icon that lights up. The ground takes its turn one thing after another. A guardian shows its next move while you aim.

Colours live in `data.js` (ZONES) and `demos.js` (TINT).

## Added in the third version
10. **The gun is the calmest place on screen.** Nothing is drawn round it but what is left to fire. Progress is the bar at the foot, over the abilities it leads to.
11. **A card picture explains one thing.** The gun you hold fires, the shot lands, and what the card does happens there. Each scene is drawn by hand for its card, never a slice of random play.
12. **What looks like a button is one.** Anything with an icon in a box can be tapped.
13. **Say it plainly.** Hints and cards name the thing they are about and what it does. No "this", no riddles.
14. **One screen, one figure, one next step.** Everything else is behind a tap.
15. **Natural proportions.** A single block is square, and so is the canvas under it: never size the shaft from anything but the canvas's own box. Icons fill their square, as wide as they are tall unless the thing itself is not.
16. **Nothing moves between screens unless it means something.** What two screens share is one element in one place.
17. **A red dot is news.** New and not yet seen, never "you could buy this".
18. **One list of layers.** What lies over what is set once, by the `--z-` variables in `style.css`.
19. **Shape says what sort of thing it is.** Square: an ability, which fills a slot. With a ring of segments round it: an active one, the segments are the turns it rests. Circle: a skill in the gun's tree. A bare sign: a plain gain. The same on cards, in the slots, in lists (`kind` in data.js).
20. **Anything named can be asked about.** Tapping it opens the same card everywhere, with its picture (`data-peek`). Things still locked show their name, their goal and how far you are. Only what you have not met yet stays "?".
21. **Straight down, straight back.** In card pictures a shot only goes another way when that way is what the card is about.
22. **A guardian's strength is on its body**, as a number in a place made for it: a hollow, a facet, a maker's plate. No bars pasted on.
23. **Sound is stone, iron and earth.** The body of a hit sits between 200 and 700 Hz, so a phone can play it. A long streak climbs, but never into chimes. Music may ring, play may not.
24. **A rock keeps to its own ground.** What it shows outside its edge lies under all rocks, and only on sides where nothing is in the way (`outside` in view.js). If that side means something in play, all the better: olivine's crystals point where it can grow.

## Added past the black hole
- Space is dark, so what lies behind the rock is *lighter* than the sky, never darker: bands of dust, clouds, far galaxies. Dark shapes there read as cracks.
- One hue per layer as before: blue disc, rose spiral arms, grey-green halo.
- The black hole is the one warm light out there, the same colour as the lamp on the drill.
- The turned view turns the ground only. Numbers, names and guardians stand upright, and the depth and the bar stay where they were.
- A countdown is dots on rock and ring segments on a guardian. Two dots next to each other look like eyes.

## Looks
- A gun keeps its shape: only its two metals change. Gold runs in cracks, iron from the sky has its grain, and something black gets a rim of light, or it is lost against the dark.
- A shot is one thing you can name at a glance at the size of a pea. Under that size it is one flat colour.
- A trail is two things. The streak hangs on the shot: one shape with one gradient. The grains do not: each is left in the shaft where the shot was and lives its own life there (dust falls, embers rise and cool, flakes sink and turn, waves spread). Nothing that is loose may ride along with the shot. Fewer grains when the air is full. On pale ground both are drawn toward ink.

## What abilities do to the ground
- All of it is drawn in `fx.js`, once, for the shaft and for the cards. A new ability starts there, not with a circle.
- An effect belongs to something: a rock's side, the inside of a rock, a column, the way a blow went. Nothing hangs in the air as a sign: no stars, no rings, no wavy lines, no outline round a rock.
- It looks like the thing it is named after, and is gone when that would be. Fire is an uneven burning edge with sparks, not three flames.
- What breaks is shown by its pieces.
