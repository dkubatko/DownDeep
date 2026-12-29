# Down Deep

One finger, portrait. Fire a rig on a line, break rock, choose abilities, and get to the centre of the Earth. It takes more than one run.

    node server.js          # http://localhost:8460  (PORT=… to change)

No build step and no dependencies. Progress is kept in the browser (`downdeep.v2`), so without signing in it belongs to one web address. To move the game, run the old server with `MOVED_TO=https://new.address`: it sends players on and their save goes with them.

| file | what |
|---|---|
| `docs/DESIGN.md` | why the game is built the way it is, targets, what comes next |
| `docs/ART.md` | the look, and what to leave out |
| `public/js/data.js` | every number and name: layers, guns, abilities of all three kinds, skills, alloys, workshop, goals, guardians, Pressure, the strength curve (`HP`) |
| `sim.js`, `bosses.js` | the ground, the shots, the guardians. No drawing, same result for the same seed |
| `run.js` | one run: cards, active abilities, alloys, what it all adds up to |
| `view.js`, `scene.js`, `rock.js`, `guardians.js`, `rigs.js` | drawing the shaft |
| `demos.js` | the pictures on cards: one small scene per ability and alloy, fired by the gun you hold. Check a new one frame by frame at card size |
| `ui.js`, `home.js`, `icons.js` | screens |
| `hole.js` | the black hole, the galaxy, and the way through |
| `save.js` | progress, goals, buying, and the run log queue |
| `audio.js` | all sound, made in code |
| `account.js` | signing in, carrying progress between devices, and running inside Telegram |
| `share.js` | the picture of a run, and the ways to send it |
| `telegram.js` (beside `server.js`) | the bot: answers /start with a button to play, turns a shared run into a message with a picture, and finds out whether it may write to a player who wants news of new layers (`news` in their file) |
| `accounts.js` (beside `server.js`) | the server's half: Telegram sign-in, sessions, one save file per player |

`?dev` in the address exposes `window.dev`.

## Balance
All of these play the real game without a screen. An ending of 4.0 means the third guardian won.

    node tools/campaign.js 1 mix        # an empty save, run after run, shopping in between, until the centre
    node tools/bot.js 24 shot new       # many first runs. 0.5 or 1 instead of `new`: that share of upgrades bought
    node tools/curve.js shot 0.5        # damage per turn against the rock, layer by layer
    node tools/worth.js shot 2          # what every ability is worth, on the same ground and shots
    node tools/value.js shot 2          # the same in the middle of real runs, for what lives off breaking rock or staying alive
    node tools/check.js                 # does every card do what it says? Run it after touching sim.js or data.js

Real runs are in `logs/runs.jsonl` (`LOGS` to move it): opened, each layer, each ending, with cards offered and taken and what did the damage. A phone keeps its lines until the server has them. Read it before touching the balance.

## Signing in with Telegram
Off until it is set up: without these the game never mentions it, and everyone plays as a guest.

| variable | from |
|---|---|
| `PUBLIC_URL` | the game's https address, no slash at the end |
| `TG_CLIENT_ID`, `TG_CLIENT_SECRET` | @BotFather, the bot's Login Widget settings. Register `PUBLIC_URL` and `PUBLIC_URL/auth/callback` there |
| `BOT_TOKEN` | @BotFather. For opening the game inside Telegram, where players are signed in without asking, and for the bot's answer to /start (`telegram.js`) |

They belong in `.env` next to the compose file, never in git. The game's own bot, not another app's.

Players are `players/<telegram id>.json` and sessions are `sessions.json`, both under `DATA` (the log folder unless set). Back that folder up. Each save has a number, and a device can only replace the save it last saw. If two devices played apart, the player chooses which to keep, at home and never during a run. The run log does not say who played.

`GET /api/top` is the leaderboard: the hundred deepest `best`s, from the players' own saves, with the name each has in Telegram and never an id. Only someone who is signed in gets it. Saves are kept by the device that plays, so a depth is taken on trust (up to the edge of the galaxy). To take someone off, delete their file or set their `best` to 0, and restart.

## Releasing
Live at https://downdeep.3rdplacelounge.com. A push to `main` is built and checked, and changes nothing for players. To release:

1. In `CHANGELOG.md`, turn `## Unreleased` into `## <version> (<date>)` and put a new empty `## Unreleased` above it. Push.
2. `git tag v<version> && git push origin v<version>`. GitHub Actions checks the tag against the changelog and publishes `ghcr.io/dkubatko/downdeep` as `:<version>` and `:latest`; the server picks it up within a few minutes.
3. `/api/health` shows the version that is live.

Never move a pushed tag: fix a bad release with the next one. The server's setup is `deploy/compose.yaml`: its own stack, its own scoped Watchtower, `/data` for the run log and players' saves. The logo is in `brand/`.

Type: Archivo by Omnibus-Type, SIL Open Font License (`public/static/archivo-LICENSE.txt`).
