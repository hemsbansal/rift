# Rift

Draw a circle in the air and a portal burns open in your room. One offline HTML file; video never leaves the device.

Open `index.html` in desktop Chrome or Edge with a webcam. Phones need the page served over https.

| Move | Camera | Mouse or touch |
|---|---|---|
| Open a portal | point one finger and draw a circle | hold and draw a circle |
| Change the world | draw over the portal again | same, or the world button |
| Reach through | open two portals, put an open hand in one | |
| Step through | pinch with both hands at a portal, pull it wide | double-click, scroll, or spread two fingers |
| Close, or go home | hold up a fist | Close portals button |

Worlds: Mars, Sunken city, Black hole, Frozen moon, Mirror dimension. Keys: Space steps through, N next world, C closes, Esc exits. **Record clip** saves up to 15 seconds with sound.

## Develop

`npm install`, then `npm run build` or `npm test`. The browser tests need Playwright, ffmpeg and sample photos in `tests/media/` (not included). `tests/go.sh` photographs every world.

Built with three.js and MediaPipe (hand landmarker, selfie segmenter, face detector).
