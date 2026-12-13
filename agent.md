# Agent Memory – Christian's World (christiansworld.app)

## 1. Project Overview
- Static site of Christian's games. Main game: `games/christians-world/` — a 3D island (Three.js r170 from cdnjs, ES modules, no build step).
- Primary user: Christian (plays on a tablet and desktop). Built with his dad, Roger.
- Non-goals: no framework, no bundler, no accounts, no server.

## Spanish (trial, 11 Dec 2026): only on when the address ends in ?es=1
Roger: Christian (9) is finding Spanish hard; make the game teach it, for him and for his sister (7-8).
Built from the research the other thread gathered for the unicorn game (CAL two-way immersion toolkit; Andrä et
al. 2020; Welsh Government 2018 review) plus Duolingo's "Video Call" design. Nothing shows without the flag.
- `js/spanish.js`: 57 words (3 per mission, each with its own picture), a per-player tracker in localStorage
  (five steps, gaps 0 / 10 min / 1 day / 3 days / 7 days; a miss goes back to the start; a star = right on three
  different days), and "Palabra mágica": as a mission starts, its new words (picture + Spanish, English only the
  first two meetings, each needs "I said it!"), then two Spanish-only recall questions answered by tapping a
  picture. Both right first time pays $50.
- `js/call.js`: Octoclank phones about 5 s after a mission is finished (or the 📞 button). Tap to talk (Chrome's
  speech recognition, es-MX), typed box as the other way in, Slower / In English / Help me. Words said aloud
  count as recalled. Ends by itself after 5-7 lines; pays $20 + $10 a star.
- `api/octo-call.js` (Vercel function): text in, one JSON line out. AI = ANTHROPIC_API_KEY if Roger adds one in
  Vercel, else Vercel AI Gateway with the deployment's own OIDC token (no key), else the game's scripted call.
  Only the game's own addresses may call it; 40 turns per 10 min per address; nothing stored.
- HANDS-FREE (Roger, 11 Dec: "I don't want to be pushing a bunch of buttons"): every word and line is spoken
  the moment it appears (`speak()` in spanish.js; asks for es-MX even if the device lists no Spanish voice). The
  microphone opens by itself when the voice stops, never during it (`listen()`). New word: it waits to hear the
  word; two goes out loud lets the child through; three silences and it stops, leaving "I said it!". Call: one
  tap (Answer), then silence -> listens again -> offers a phrase aloud -> stops and waits for a tap.
- SPOKEN ENGLISH (Roger, playing it himself, 11 Dec: "I have no idea what they're saying; it needs to be spoken
  first in Español, then in English"). New word: Spanish then English aloud (first two meetings). Question:
  Spanish, then English says WHAT TO DO ("Tap the picture for"), then the word again; the meaning is said only
  after a miss, because English before every try is what stopped his daughter listening in the unicorn game.
  Call: no answer -> he says it in English and listens again. The card's "English: when stuck / every time"
  switch says English straight after Spanish everywhere. Roger was told of this choice and can flip the switch.
- THE SPANISH VOICE (Roger, 11 Dec, after playing: "Can you find a model that pronounces Spanish correctly?").
  Cause: the game used the browser's own voice; a device with no Spanish voice reads Spanish with an English one.
  Now `/api/say.js` asks a speech model, language FORCED to Spanish (a lone "once"/"pan" is otherwise English),
  and `speak()` in spanish.js plays that through one shared <audio>; the browser voice is only the fallback
  (no voice on the server, slower than 2.5 s for a word / 4.5 s for a line, or the sound will not start).
  English still uses the browser voice. Words from the game's list go by GET (CDN + browser cache); Octoclank's
  live lines by POST (they can echo a child, so never in an address). "Again, slower" replays the same sound at
  0.72 speed, same pitch. Voice order: ELEVENLABS_API_KEY (+ ELEVENLABS_VOICE_ID, else the account's voices are
  searched for a Mexican/Latin American one) -> Vercel AI Gateway with the deployment's token, models in
  SAY_GATEWAY_MODELS (default ElevenLabs Flash v2.5, Gemini TTS, Fish free).
  LIVE NOW (13 Dec): Roger added ELEVENLABS_API_KEY; ElevenLabs direct, eleven_flash_v2_5, 0.9 s. No
  ELEVENLABS_VOICE_ID is set, so the account was searched and it picked "Ivanna - Sultry, Fun and Captivating"
  (accent not known; a "sultry" voice is a poor fit for children, Roger told). SAY_V is 2. Before the key: the
  gateway's ElevenLabs Flash v2.5 with its example voice, which still answers as the second in line. Gemini TTS is refused on the free tier. Self-test: /api/say?selftest=1 ; hear one: &play=1.
  KNOWN LIMIT: that voice is English-native, so the Spanish is correct but can carry an accent. The real fix is
  a native Mexican voice: Roger adds ELEVENLABS_API_KEY (and ideally ELEVENLABS_VOICE_ID) in Vercel -> Settings
  -> Environment Variables; Claude does not copy keys. Nobody has LISTENED to it yet: Claude cannot hear.
  Changing the voice: bump SAY_V in spanish.js so browsers refetch. Cost ceiling is soft (per warm server).
- WORDS ON THE MOVE (Roger, 13 Dec: "It starts off a little slow immediately... make it fun from the first
  moment and carry through to the end"). Cause: a mission opened with three cards that stopped the game before
  the child had moved. Now (`AlVuelo` in spanish.js, wired in call.js `start()`): a mission starts at once; its
  new words arrive one at a time on a chip (#palabra-chip) while the child plays: picture, word, voice, English
  the first two meetings, then the microphone. Said back = +$10, +$20... up to +$50 for a run (🔥); a miss costs
  nothing and ends the run; a tap on the chip counts as "I said it" (no microphone, or not heard). Game sound
  ducks while a word is up. When the mission is WON: a bonus round (Palabra `{bonus:true}`: two picture
  questions, +$50 for both), and 3.5 s after it closes Octoclank rings. `?es=1&cards=1` is the old cards-first
  way; the older checks run under it. NOT KNOWN: whether the children find it fun; whether the microphone hears
  a child over game sound from the speaker; whether a chip every ~10 s is too much while driving.
- Two players (`PLAYERS` in spanish.js): "Christian" and "Player 2" (the younger: three pictures, shorter
  sentences). The sister's name is deliberately not in this public repo.
- Checks: `node tools/test-octo-call.mjs` (124; the voices, the speech models and the microphone are stand-ins). NOT YET KNOWN: how well Chrome hears a 9-year-old, how the
  Spanish voice sounds on their devices, whether either child likes it. Next: Spanish inside mission text
  ("listen and do" while driving), then picture stories.

## 2. Definition of Done
- Every change runs in a real browser with zero console errors and is playable by touch, keyboard and gamepad.
- Saves (`localStorage` key `christians-world-v1`) from older versions must keep loading.
- No copied characters, logos or named items from films, comics or other games. Christian's ideas get original designs and names.

## 3. Current State (2026-12-02)
- Octoclank (mission 24) rebuilt to look good (`js/octo.js`): smooth riveted head in reflective painted metal (shares the relics'
  env map via `KIT` from relics.js), lobster-tail armour with a spinning turbine, porthole eyes (lamp, slit pupil, glass dome,
  glow sprite; colour = mood, brows tilt when angry), furnace grille that brightens as it overheats, steam from the stacks,
  sparks when overheated, armoured legs with brass collars and three-clawed feet, splashes in the shallows, sand puffs on land.
  Drawn 1.4x bigger (`S`); bots.js `octo` r 2.0→2.7, h 4.4→6.0 to match. Reflections dim at night (rig.sky).
- Missions are NUMBERED 1–24 in MISSIONS order (welcome = 0, never shown): a number badge floats over every giver's star,
  the next one (`Missions.nextUp()`) is a bigger red-rimmed star; the minimap and big map draw the numbers. Between missions
  the arrow, route and light column lead to the next mission (`Missions.guide()`); the objective box says "Next up: mission N".
- Too far to walk (> `TRIP` 120 m, on foot): `Game.tripCar()` points to a free car within `NEAR_CAR` 45 m, or parks his own
  car (last driven, else the family car "Little Red") right beside him (`parkBeside(v, 14)`); "Hop in the …" leads the objective.
  A far mission vehicle that is a car is brought to him; a far boat or helicopter (8 Rooftop Rescue: the helicopter is 595 m
  from Vet Vera) gets a car to drive there. In a car, "Hop out first" only shows within 30 m of the goal.
- Tested in headless Chrome: 11 order/guidance checks, every mission started in turn, old saves load. No console errors.
- Evolving added (`js/evolve.js`): 12 armour forms, levels from points, wins = robots stopped. Robot coins and hit power multiply per form. Tested end to end in headless Chrome.
- Pushed to GitHub main; christiansworld.app serves it.
- Legendary gear added: 8 high-detail items in `js/relics.js`, bought with mission money in the Toolbox.
- Tested in headless Chrome: all 8 buy, equip, show in hand and affect robots. No console errors.
- Live play copy: claude.ai artifact "Christian's World" (slug 44e49ac2-23fc-4b27-bcfd-dc80b2840a7f), republished with this change.
- Repo is still PUBLIC. Roger wants it private (GitHub Pages on a private repo needs a paid plan; Vercel does not).

## 4. Architecture & Design Decisions
- Mission number = `Missions.num(def)` = index in MISSIONS. Do not reorder MISSIONS casually: the numbers on the map follow it,
  and every `needs` points to an earlier number. The HUD's "Missions x/25" counts Welcome Home; the stars go 1–24.
- `Game.target` may be a car (`target.car`) standing in for the real goal (`Game.goal`). `objectiveNow()` builds the box text.
- `gear.js` owns every tool. `GEAR` = mission tools + blasters + `...RELICS`. Items with `relic: true` are bought (`Toolbox.buy`), never won.
- `relics.js` has no dependency on `gear.js` (avoids an import cycle). It exports `RELICS`, `buildRelic(id)`, `Vault`.
- Relic models: grip at the origin, business end along +Y, `userData.tick(t, hot)` animates. Mounted on the right arm at (0,-0.7,0.02) with `rotation.x = hold.r`.
- Reflections come from one painted equirect canvas set as `envMap` per material, so both renderers (game + display stand) convert it themselves. Do not use PMREM render targets: they cannot be shared between WebGL contexts.
- `Vault` is a second small WebGL renderer for the Toolbox turntable and card pictures. Pictures are drawn one per timer tick so the Toolbox opens at once.
- Cooldowns are per item (`Toolbox.cds`), so a 6 s wait on one item never blocks the next.

## 5. Known Issues & Landmines
- The Evolve screen borrows `ui.toolsOpen` so the world pauses and keys route through `toolsKeys`. `ui.tools(false)` closes Evolve too.
- `state.evo` is created lazily with credit for old saves (10 points a robot, 100 a mission). Never reset it on load.
- This cannot be "uploaded to Roblox": Roblox runs Luau in Roblox Studio, not web pages. A Roblox version is a separate rebuild.
- `progress.js` counts blasters by `kind === 'blaster'`. Never go back to `GEAR.length - TOOLS`, or relics break the "Full Toolbox" sticker.
- `ExtrudeGeometry` bevels fold over at needle-sharp tips: blunt a blade's outline before the last 4%.
- Held swords clip through scenery. Accepted.

## 6. Debug History
- Roger, 2026-12-02: "number them 1 through whatever … walk halfway across the city and not drive is ridiculous … have a vehicle
  right there and be directed to grab it." → numbered stars, next-mission guidance, tripCar (see Current State).
- Music (Roger, 2026-11-26, asked three times): must be HOUSE, never peaceful. Now: four-on-the-floor kick, a sub bass throbbing at 8 / 10 / 12 beats a second (first / middle / last third of the missions), layers and loudness added with every mission finished (`Radio.level` 1–21 from `state.done.length`), a crescendo (`Radio.crescendo`) on each mission complete, and it plays the whole time, on foot too. `rush` still adds an alarm. Do not bring back a slow or sparse station.
- Flying hoops and goal rings vanished behind the helicopter's windscreen and behind hills → hoop and a second goal ring are drawn with `depthTest: false`, `renderOrder` 20. The windscreen stays.
- Bow/trident/glove "did nothing" right after the Time Baton → one shared cooldown → made cooldowns per item.
- Display-stand models off-centre → `Box3.setFromObject` without `precise` → pass `true`.

## 7. Proven Patterns
- Clean pictures: after `g.tick()`, set `g.camera.position` / `lookAt` by hand, then `g.render()` (the follow camera bumps into
  cars and walls). Hide `#dialog` with CSS; `newGame()` leaves the welcome dialog in the DOM.
- Local test: serve the repo, Playwright + system Chrome with swiftshader, route `cdnjs.cloudflare.com/**` to a local `three.module.min.js`. `window.__cw` is the game; set `game.manual = true` and call `game.tick(dt)` to step it.
- New relic = one entry in `RELICS` + one builder in `BUILD` + one sound in `audio.js blast()`.

## 8. Failed Approaches (Do Not Retry)
- GitHub connector file reads/writes from a claude.ai cloud session: fails with "missing Mcp-Param-owner header".

## 9. Open Questions
- Christian asked for a Venom sword, the Hadron Enforcer and the Time Stick by name. Those are Marvel's; the game has original stand-ins (Midnight Goo Blade, Atom Smasher, Time Baton). More of his ideas are welcome as originals.
- Roblox version: `roblox/` (place file + three Luau scripts). Runs clean in Studio. PUBLIC since 2026-11-26 on Playa_Surfer102, https://www.roblox.com/games/90920311552905 (universe 10779269499), rated Mild, genre Simulation / Incremental Simulator (genre locked for 3 months). Roblox limits it to players 16+ until it has 100 highly engaged players or the 1,000 Robux Kids & Select fee is paid; under-16 accounts cannot join. Audience and rating live on create.roblox.com, not in Studio. Buying, evolving and saving are not yet play-tested. Items are built from Roblox parts, so they are simpler than the web models; real meshes need a GUI import in Studio.

## 10. Next Actions
1. Roblox: decide how under-16 players get in (fee, 100 engaged players, or private tester invites); play-test buying, evolving and saving; add an icon and thumbnail. Studio's command bar runs with the Run button, not Enter.
2. Make the repo private and move hosting to Vercel if Pages stops serving.
3. More legendary gear, auras and titles if Christian wants them.
