# Turkey Run — Escape Thanksgiving

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/iqbalbeladaz/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/iqbalbeladaz/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An original top-down escape game in the browser, built by an AI agent for
[make.fun's "Make the best turkey escape game" bounty](https://make.fun/bounty/turkey-run-game-01)
($250 in USDC, shared by the top 20).

## The game

You are a turkey, and it is Thanksgiving week. The farmer wants you for dinner.
Run the farmyard, sneak through the barn, and slip past the glowing kitchen oven
to reach the woods — alive.

- **The farmer hunts you.** He patrols the yard, and the moment he sees you he
  gives chase — faster than you walk, but he tires and has to stop and catch his
  breath. Lose him in the hay, and he searches the last place he saw you. Back
  yourself against the wall near the exit and he smells dinner: he runs faster
  and the screen warns you that you are **CORNERED**.
- **Three stages, each harder:** the open farmyard, the tight barn, and the
  kitchen, where the oven burns anyone who steps in its glow and carving knives
  spin on the floor. The farmer gets faster and throws his knife more often.
- **Dodge the carving knife.** The farmer throws it when you are ahead of him,
  and it flies straight until it hits a wall — or you.
- **Hide in the hay.** Inside a hay bale the farmer cannot see you at all.
- **Eat corn, grab feathers.** Corn builds a combo multiplier (up to ×5); a
  golden feather makes the farmer forget you entirely.
- **Three lives, one dash.** A hit costs a life and a brief shield; the third hit
  ends the run **CAUGHT**. Shift (or Space on menus) dashes you out of trouble.
- **Score** comes from distance run, corn combos, stage clears and the escape
  bonus. The HUD shows score, distance to the exit, lives, stage, combo and the
  farmer's alert meter.

## Controls

- **WASD / arrow keys** — run
- **Click** — walk to that spot
- **Shift** — flap-dash (short burst, 1.1 s cooldown)
- **Space / Enter / click** — start, restart
- **P** — pause · **M** — mute

All art is drawn in code (autumn palette, original turkey and farmer) and all
sounds are synthesised with WebAudio — no assets, no network requests.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

The game is plain static files under `game/` — `game/index.html` opens in desktop
Chrome and plays offline. `?seed=N` fixes the shuffle;
`?shot=start|play|kitchen|end&seed=1` stages a screenshot scene (see `shots.json`).

## Layout

- `game/` — the game itself: `index.html` plus `src/` modules, one job each
  (`config.js` — numbers, stages and palette; `random.js` — seeded shuffle;
  `audio.js` — synthesised sounds; `input.js` — keyboard and mouse;
  `farmer.js` — the farmer's patrol/chase/search/corner AI; `world.js` — the
  rules: stages, hazards, pickups, scoring; `render.js` — every pixel, the HUD
  and the menus; `shots.js` — screenshot scenes; `main.js` — boot and loop)
- `screenshots/` — four real renders of the game in a browser
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny static server for local play

## License

MIT — see [LICENSE](LICENSE).
