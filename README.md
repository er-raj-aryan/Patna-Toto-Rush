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
- Up/Down or W/S: accelerate and brake (the Toto also cruises by itself)

- Music: M or the music button. The start screen can play an audio file from your device instead.

## Race, characters and voices
- A shift lasts 3 minutes. Most banked rupees wins; riders still on board at the end do not count.
- Up/W accelerates, Down/S brakes.
- Rangdar takes up to ₹60 if you drive into him. Kinnar didi takes ₹11 and gives a 10 second no-flip blessing.
- Lines are in `src/memes.js` and do not repeat until a whole set has played.
- The Chief Minister board reads Wikidata (`src/official.js`).

## Graphics
Displacement rock bank, clearcoat paint, contact shadows, wet road (roughness map), planar water reflection, tyre spray, headlight beams, depth of field and warm grading. The sky is HDR and generated in code; to use a photographed one see `HDRI` in `main.js`. Beams and contact shadows are lightweight imitations, not true volumetrics or ambient occlusion. Slow devices switch to a simpler renderer.

## Night Marine Drive
Two carriageways, planted median, tricolour poles, riverside park with stalls, and the elevated river road, modelled by hand from reference photos (no photos are used as textures).

- ₹ coins: +₹2 each. Near misses: +₹5, growing to +₹25 on a streak; a hit resets it.
- Fireworks on every drop.
- Bumping a rival plays a cartoon sound; set `BUMP_SOUND` in `src/audio.js` to use your own clip.

## Ads at traffic lights
A signal appears at most twice in a shift. The Toto stops for 8 seconds under a billboard; tapping the board or the button opens the advertiser in a new tab. Edit `src/ads.js` and put media in `public/ads/`. Samples use made-up names and example.com links.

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
