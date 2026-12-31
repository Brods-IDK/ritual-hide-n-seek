# Ritual Hide n' Seek

A VR hide-and-seek game based on Hitori Kakurenbo. You are a macaque, you move by pushing off things with your hands, and you hide from an Oni in a dark Japanese home. It runs in the headset's own browser, so there is nothing to install.

## Run it

```bash
npm install
npm run build
npm start
```

Open http://localhost:8080. On a computer you can play with mouse and keyboard.

### In a headset

VR only works over HTTPS (or `localhost`).

- **Online, with friends:** put the project on a GitHub repository, then on Render choose New > Blueprint and pick it (`render.yaml` is included). Any host that runs Node or the `Dockerfile` and supports WebSockets works. Open the HTTPS address in the headset's browser and press **Enter VR**.
- **On your own Quest, over USB:** run the server on your computer, run `adb reverse tcp:8080 tcp:8080`, then open http://localhost:8080 in the Quest browser.

## Controls

| | VR | Keyboard |
|---|---|---|
| Move | Push off the floor, walls and furniture with your hands | WASD, Shift to sprint, Space to jump |
| Walls | Hold on to them with your hands | Jump at a wall to stick to it. Space jumps to where you look, S lets go |
| Turn | Right stick (snap or smooth, in Settings) | Mouse |
| Grab, drop | Grip | E |
| Remote, hide | Trigger | Click |
| Climb out of hiding | Hold trigger | Hold click |
| Plush | Grab it at your left hip | 1 |
| Box TV | Grab it at your right hip | 2 |
| Flashlight | B or Y, or grab it from your chest | F |
| Push to talk (if chosen) | X | T |
| Leave a round | Hold the left stick down | Hold Backspace |
| Scroll a TV | Hold the trigger on it and move or tilt the controller up or down | Mouse wheel |

In Survival Of The Fittest:

| | VR | Keyboard |
|---|---|---|
| Pick up an item | Grip it, or point at it and pull the trigger | E or click |
| Take an item from your waist | Reach for it with the right hand and hold grip | 1, 2, 3, 4 or the mouse wheel |
| Shoot | Trigger | Click |
| Hit with a weapon | Swing your arm | Click |
| Eat, drink, heal | Hold it to your mouth, or trigger | Click |
| Board up a doorway | Boards in hand, point at the doorway, trigger | Click |
| Take a layer of boards down | Empty hand, point at the doorway, trigger | R |
| Drop an item | A | G |

As the Oni:

| | VR | Keyboard |
|---|---|---|
| Move in Ritual n' Seek | Left stick (all the way: run), A to jump | WASD, Shift, Space |
| Move in Ritual n' Go Seek | Push off things with your hands | WASD, Shift, Space |
| Search a hiding place | Point and pull the trigger | Look and click |
| Rip off a head (Go Seek) | Grip a player, grip the head with the other hand, pull your hands apart | Look at a glowing player and click |
| Rip off an arm (Go Seek) | Grip a player, grip the shoulder with the other hand, pull | Look at a glowing player and press R |
| Use the Oni's ability (Be The Oni) | Either trigger | Q |

## Starting a round

1. Go to the Maps room and step into a glowing square. The first player in is the host.
2. Take the remote from the small table and choose the map, Oni, players and time on the four TVs.
3. Pick up the READY tape from the floor and push it into the video recorder.
4. Others can now step in. The round starts 15 seconds later.

## Be The Oni

Choose **Be The Oni** on the TV in the Game Modes room, or on the Game Modes page of the main TV. You move to its own lobby, which holds up to 15 players. Two are needed to play. In the big room, take a remote and click **VOTE** on a TV: first for the game, then for the map. The third room has a TV for each Oni you can become.

In both games the Oni is 2.5% faster than the hiders, its screen is black until it is let out, and its voice is lowered.

**Ritual n' Seek** is played on the apartment, home and house. The first steps are the same as in Regular, but during the stabbing one plush fires a red beam and drags its owner inside. That player is the Oni. The hunt lasts 2:30.

- The Oni can search a hiding place once every 25 seconds, one second less for each player after the second (12 seconds with 15 players).
- The Oni cannot see flashlights, TVs or hidden players, and cannot hear hidden players. Close to a TV it hears very faint static.
- A hider in the open glows through walls and their TV can be seen, until they hide again. The Oni catches them by touch.
- If anyone lasts, the hiders win and the Oni has to swallow the salt water.

**Ritual n' Go Seek** is played on the Mansion (three floors), the Graveyard and the High School (two floors, gym, lunch room and courtyard). The ritual starts at once around the golden bath or the fountain. Everyone gets a 7.5 second head start, then has to survive 3:30 against a legless Oni 1.75 times their size. There are no hiding places.

- The Oni can rip off heads and arms. A hider can go on with one arm. Losing the second one is the end.
- Every 45 seconds a ping shows everyone through the walls: the Oni in red, the hiders in white.
- As soon as only one hider is left (also when a round starts with just two players), the clock is set to 1:30, pings come every 15 seconds and the music starts.
- Yen: hiders 125 for surviving, 175 for surviving as the last one, the Oni 150 for getting everyone, 15 for losing.

**The Onis.** Each one needs the one before it. They only count in Be The Oni. The Oni skins in the Cosmetics room are only for Regular, and only you see yours.

| Oni | Yen | Ability |
|---|---|---|
| Oni | free | None |
| Ghoul | 750 | Eats a player it holds: 15% faster for 2.5 seconds, then a 35 second wait |
| Yurei | 800 | 1% faster with every kill until the round ends |
| Banshee | 850 | Screech: players nearby get blurry sight and are 15% slower for 2.75 seconds, the others are pinged for the Banshee. 45 second wait |
| Wraith | 875 | Lets out the soul of a player it killed, which floats towards the nearest player for 1.75 seconds |
| Gashadokuro | 1000 | No footsteps, but the screen of players nearby turns red. 1.5% faster with every kill |
| El Silbon | 1050 | Puts one player at a time in the sack: pick them up, then use the ability. They die after 10 seconds. If somebody else comes near before that, a muffled scream gives it away. In Ritual n' Seek, whoever it catches goes into the sack by itself |
| Yokai | 1250 | Every plush spits a beam and nobody is taken, so nobody knows who it is. It gets the head start like everybody else and looks like a normal player, but cannot kill. After the head start the ability turns it into the Oni, for good |

## Survival Of The Fittest

Choose it on the TV in the Game Modes room or on the Game Modes page of the main TV. Its lobby has a main room, a Documents room and a room with two queue squares. The five TVs set the players (1 to 8), the starting difficulty, the preparation time (1:00 to 2:30), the size of the map and the map: a wheat field with barns or an abandoned city. The READY tape starts a 15 second countdown.

- **Preparation** is safe. Search the buildings for weapons, heals, food, water, ammo and boards. You carry four items on your waist. New items appear every morning. Each find is a roll of the dice: 55% food or water, 35% ammo or boards, 25% a heal, 12.5% a weapon, so one place can hold several things or nothing.
- **Day and night (30 seconds each):** the Onis come, always outside. They always know where you are, run faster than you and climb onto roofs, cars and silos. They do 10 to 25 damage per hit on Easy. Guns reload by themselves while you have ammo.
- **Difficulty** only changes how fast the Onis run, how well they track you, how hard they hit and, slightly, their health.
- **Barricades** take up to three layers for each doorway.
- **Health, food and water** start at 100. Food drops by 1 every 10 seconds and water every 9.5. At 0 they cost you health.
- **Falling:** if anybody lasts until dawn, the fallen come back with 60 health. The game ends when everybody is down.
- **Beating an Oni** sends it away for 15 seconds.
- **Every 7 days** the difficulty rises one step, up to Hard, and one more Oni comes, up to all eight. The same Oni never comes twice on one day.
- **Yen:** 60, 80 or 100 for each day you survive (Easy, Normal, Hard), plus 10 for each Oni you beat.
- **Documents:** surviving a day with an Oni opens another 25% of its document. The strengths and weaknesses in there are real.

## Changing things

| File | What is in it |
|---|---|
| `shared/config.js` | Oni difficulties, timers, player limits |
| `shared/catalog.js` | Shop items, the Onis' abilities, prices |
| `shared/maps.js`, `shared/onimaps.js`, `shared/school.js` | Rooms, furniture and the lobbies |
| `shared/oni.js`, `shared/match.js` | Oni behaviour, the order of the steps |
| `shared/onimatch.js`, `shared/vote.js` | The Be The Oni rules and the voting |
| `client/src/items.js`, `furniture.js`, `tools/bake-models.mjs`, `tools/bake-onis.mjs` | The 3D models |
| `shared/survival.js` | Survival items, Onis, documents, timers and yen |
| `shared/survmaps.js`, `shared/survnav.js`, `shared/survclimb.js` | The survival lobby, the wheat field and the city, and how Onis find their way and climb |
| `shared/survmatch.js`, `shared/hunter.js` | The survival rules and Oni behaviour |
| `client/src/survivalview.js`, `survscenery.js`, `daysky.js`, `gear.js` | What survival looks like |
| `client/src/gore.js`, `client/src/flesh.js` | Blood, severed parts and bodies |
| `public/last.mp3` | The last hider music. Replace the file to change the song |

After changing maps or furniture run `npm run light` (a few minutes). After changing a `tools/bake-*.mjs` model file run `npm run models`. Then `npm run build`. `npm test` checks the rules, the maps and the movement.

## Good to know

- Yen, cosmetics, documents and settings are saved in each player's browser, not on the server, so a determined player could give themselves yen.
- Voice goes directly between players. On some strict networks (some mobile or school networks) it needs a TURN server, which is not included.
- Everyone in a room is connected to everyone else for voice, so a full Be The Oni lobby of 15 uses a lot of upload.
- `public/last.mp3` was supplied by the owner of this project. Check that you may share it before you publish your own copy.
- The font is DotGothic16, under the SIL Open Font License (`public/font-license.txt`).
