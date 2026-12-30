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
| Move | Push off the floor, walls and furniture with your hands | WASD, Space to jump |
| Turn | Right stick (snap or smooth, in Settings) | Mouse |
| Grab, drop | Grip | E |
| Remote, hide | Trigger | Click |
| Climb out of hiding | Hold trigger | Hold click |
| Plush | Grab it at your left hip | 1 |
| Box TV | Grab it at your right hip | 2 |
| Flashlight | B or Y, or grab it from your chest | F |
| Push to talk (if chosen) | X | T |
| Leave a round | Hold the left stick down | Hold Backspace |

As the Oni:

| | VR | Keyboard |
|---|---|---|
| Move in Ritual n' Seek | Left stick, A to jump | WASD, Space |
| Move in Ritual n' Go Seek | Push off things with your hands | WASD, Space |
| Search a hiding place | Point and pull the trigger | Look and click |
| Rip off a head (Go Seek) | Grip a player, grip the head with the other hand, pull your hands apart | Look at a glowing player and click |

## Starting a round

1. Go to the Maps room and step into a glowing square. The first player in is the host.
2. Take the remote from the small table and choose the map, Oni, players and time on the four TVs.
3. Pick up the READY tape from the floor and push it into the video recorder.
4. Others can now step in. The round starts 15 seconds later.

## Be The Oni

Choose **Be The Oni** on the TV in the Game Modes room, or on the Game Modes page of the main TV. You move to its own lobby, which holds up to 15 players. Two are needed to play. In the big room, take a remote and click **VOTE** on a TV: first for the game, then for the map.

**Ritual n' Seek** is played on the apartment, home and house. The first steps are the same as in Regular, but during the stabbing one plush fires a red beam and drags its owner inside. That player is the Oni. The hunt lasts 2:30.

- The Oni can search a hiding place once every 25 seconds, one second less for each player after the second (12 seconds with 15 players).
- The Oni cannot see flashlights, TVs or hidden players, and cannot hear hidden players. Close to a TV it hears very faint static.
- A hider in the open glows through walls and their TV can be seen, until they hide again. The Oni catches them by touch.
- If anyone lasts, the hiders win and the Oni has to swallow the salt water.

**Ritual n' Go Seek** is played on the Mansion (three floors) and the Graveyard. The ritual starts at once around the golden bath or the fountain. Everyone gets a 7.5 second head start, then has to survive 3:30 against a legless Oni 1.75 times their size. There are no hiding places.

## Changing things

| File | What is in it |
|---|---|
| `shared/config.js` | Oni difficulties, timers, player limits |
| `shared/catalog.js` | Shop items and prices |
| `shared/maps.js`, `shared/onimaps.js` | Rooms, furniture and the lobbies |
| `shared/oni.js`, `shared/match.js` | Oni behaviour, the order of the steps |
| `shared/onimatch.js`, `shared/vote.js` | The Be The Oni rules and the voting |
| `client/src/items.js`, `furniture.js`, `tools/bake-models.mjs`, `tools/bake-onis.mjs` | The 3D models |

After changing maps or furniture run `npm run light` (a few minutes). After changing a `tools/bake-*.mjs` model file run `npm run models`. Then `npm run build`. `npm test` checks the rules, the maps and the movement.

## Good to know

- Yen, cosmetics and settings are saved in each player's browser, not on the server, so a determined player could give themselves yen.
- Voice goes directly between players. On some strict networks (some mobile or school networks) it needs a TURN server, which is not included.
- Everyone in a room is connected to everyone else for voice, so a full Be The Oni lobby of 15 uses a lot of upload.
- The font is DotGothic16, under the SIL Open Font License (`public/font-license.txt`).
