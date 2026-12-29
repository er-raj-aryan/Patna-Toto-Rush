# Patna Toto Rush

```bash
npm install
npm run dev     # open the URL Vite prints
npm test        # tilt physics tests
npm run build   # static build in dist/
```

Needs Node 20.19+ or 22.12+. To play on a phone on the same Wi-Fi: `npm run dev -- --host`.

## Controls
- Steer: Left/Right arrows or A/D, or the on-screen buttons
- Horn: Space or the horn button (shoves autos and cows ahead of you)
- Up/Down and W/S do nothing: the Toto accelerates by itself

- Music: M or the music button. The start screen can play an audio file from your device instead.

## Ads at traffic lights
A signal appears about every 40 seconds. The Toto stops for 8 seconds under a billboard; tapping the board or the button opens the advertiser in a new tab. Edit `src/ads.js` and put media in `public/ads/`. Samples use made-up names and example.com links.

- Host media with the game. Files from another site need CORS headers or they will not show.
- Videos play muted and loop. MP4 (H.264) works most widely.
- Clicks and views are not counted yet; add analytics before billing anyone.

## Look and sound
- Bloom, soft shadows, sunset-sky reflections and rippling water. These switch off if the frame rate stays low.
- The built-in tune and its Bhojpuri lyrics are original (`src/audio.js`). Lyrics show on screen; there is no singing voice.
- Meme lines are in `src/memes.js`.

## Rules
- Green zones pick up 1-3 riders (max 8). Each rider adds +1x to the fare multiplier.
- Fares count only once you drop riders at Golghar, NIT Ghat or Patna Junction.
- Roll of 45° or more flips the Toto. Holding a turn is fatal with a full load; tap to change lanes.
- Police barricades only fine you (half the unbanked fare) with more than 4 riders.
- Autos and cows slow you and jolt the body.
- Litti Boost: 5 seconds of speed, no collisions, no flipping.

## Files
- `main.js` game loop and rules
- `src/config.js` tuning numbers
- `src/physics.js` body roll
- `src/toto.js`, `src/world.js`, `src/entities.js` procedural models
- `src/memes.js` Bhojpuri lines
- `src/audio.js`, `src/hud.js`, `src/input.js`
