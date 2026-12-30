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

## Starting a round

1. Go to the Maps room and step into a glowing square. The first player in is the host.
2. Take the remote from the small table and choose the map, Oni, players and time on the four TVs.
3. Pick up the READY tape from the floor and push it into the video recorder.
4. Others can now step in. The round starts 15 seconds later.

## Changing things

| File | What is in it |
|---|---|
| `shared/config.js` | Oni difficulties, timers, player limits |
| `shared/catalog.js` | Shop items and prices |
| `shared/maps.js` | Rooms, furniture and the lobby |
| `shared/oni.js`, `shared/match.js` | Oni behaviour, the order of the steps |
| `client/src/items.js`, `furniture.js`, `tools/bake-models.mjs` | The 3D models |

After changing maps or furniture run `npm run light` (about 80 seconds). After changing `tools/bake-models.mjs` run `npm run models`. Then `npm run build`. `npm test` checks the rules, the maps and the movement.

## Good to know

- Yen, cosmetics and settings are saved in each player's browser, not on the server, so a determined player could give themselves yen.
- Voice goes directly between players. On some strict networks (some mobile or school networks) it needs a TURN server, which is not included.
- The font is DotGothic16, under the SIL Open Font License (`public/font-license.txt`).
