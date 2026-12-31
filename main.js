import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CONFIG, STOP_NAMES } from './src/config.js';
import { createTiltState, stepTilt } from './src/physics.js';
import { createToto } from './src/toto.js';
import { createWorld } from './src/world.js';
import { createSpawner } from './src/entities.js';
import { createAudio } from './src/audio.js';
import { createHud } from './src/hud.js';
import { createInput } from './src/input.js';
import { meme } from './src/memes.js';
import { createSignal } from './src/signal.js';
import { adLink } from './src/ads.js';
import { createRivals } from './src/rivals.js';
import { chiefMinister, FALLBACK } from './src/official.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { depthOfFieldPass, warmGradePass, createSplashes, createFireworks } from './src/effects.js';

// Optional photographed sky: put a .hdr file in public/ and set e.g. '/sky.hdr'.
const HDRI = '';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 600);

// Bloom makes lamps and diyas glow. MSAA keeps edges smooth through the composer.
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(depthOfFieldPass(camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 1.1));
composer.addPass(new OutputPass());
composer.addPass(warmGradePass());
let fancy = true;

function resize() {
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(window.innerWidth, window.innerHeight);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  // Widen the view on tall phone screens so all three lanes stay visible.
  camera.fov = camera.aspect < 0.8 ? 78 : 62;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const world = createWorld(scene, renderer);
if (HDRI) {
  new HDRLoader().load(HDRI, (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = scene.background = texture;
    world.sky.visible = false;
  });
}
const splash = createSplashes(scene);
const toto = createToto();
scene.add(toto.group);
const audio = createAudio();
const hud = createHud();
const rivals = createRivals(scene);
const SHIFT_SECONDS = 180;
const fireworks = createFireworks(scene);
let shake = 0;
// Pop up a meme line. Background chatter never covers an important one.
let busyUntil = 0;
function say(kind, info, important = true) {
  if (!important && performance.now() < busyUntil) return;
  if (important) busyUntil = performance.now() + 2000;
  hud.toast(meme(kind), info);
}
const officialBoard = (name) => world.setBoard(2, `मुख्यमंत्री, बिहार\n${name}`);
officialBoard(FALLBACK);
chiefMinister().then(officialBoard);
const signal = createSignal();
const spawner = createSpawner(scene, signal);
const input = createInput(() => honk());

const musicButton = document.getElementById('music');
function toggleMusic() {
  const on = audio.toggleMusic();
  musicButton.textContent = on ? '🎵 Music on' : '🔇 Music off';
  musicButton.setAttribute('aria-pressed', String(on));
}
musicButton.addEventListener('click', () => { toggleMusic(); musicButton.blur(); });
window.addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) toggleMusic(); });
document.getElementById('song').addEventListener('change', (e) => {
  if (e.target.files[0]) audio.setOwnSong(e.target.files[0]);
});

// Tapping the billboard or the button opens the advertiser in a new tab.
const STOP_Z = -16;   // where the gantry rests while the Toto waits
const RED_SECONDS = 8;
const adCard = document.getElementById('ad-card');
const raycaster = new THREE.Raycaster();
const openAd = () => {
  const url = signal.ad() && adLink(signal.ad());
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
};
const boardHit = (e) => {
  raycaster.setFromCamera(new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2), camera);
  return raycaster.intersectObject(signal.board).length > 0;
};
canvas.addEventListener('click', (e) => { if (game.waiting && boardHit(e)) openAd(); });
canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = game.waiting && boardHit(e) ? 'pointer' : ''; });
document.getElementById('ad-open').addEventListener('click', (e) => { e.currentTarget.blur(); openAd(); });
document.getElementById('ad-go').addEventListener('click', (e) => { e.currentTarget.blur(); game.redLeft = 0; });

function setWaiting(on) {
  game.waiting = on;
  document.body.classList.toggle('at-signal', on);
  adCard.hidden = !on;
  canvas.style.cursor = '';
  if (!on) return;
  input.clear();
  const ad = signal.ad();
  document.getElementById('ad-title').textContent = ad.title;
  document.getElementById('ad-note').textContent = ad.affiliate ? 'Affiliate link: we may earn a commission' : ad.offer;
  document.getElementById('ad-open').textContent = ad.maps ? '📍 Open location' : 'Visit ↗';
  document.getElementById('ad-open').hidden = !adLink(ad);
}

// Returns how far the road may move this frame, braking smoothly for a red light.
function driveSignal(dt) {
  const item = spawner.signalItem();
  let distance = game.speed * dt;
  if (!item || item.passed) return distance;
  const remaining = STOP_Z - item.mesh.position.z;
  signal.setLight(remaining > 60 ? 'green' : remaining > 30 ? 'yellow' : 'red');
  if (remaining > 30) return distance;
  game.grace = Math.max(game.grace, 0.5); // no bumps while braking or waiting
  game.speed = Math.min(game.speed, Math.sqrt(Math.max(0, remaining) * 14) + 0.5);
  distance = Math.min(game.speed * dt, Math.max(0, remaining));
  if (remaining > 0.05) return distance;
  game.speed = 0;
  if (!game.waiting) {
    game.redLeft = RED_SECONDS;
    setWaiting(true);
  }
  game.redLeft -= dt;
  document.getElementById('ad-go').textContent = `Go (${Math.max(0, Math.ceil(game.redLeft))})`;
  if (game.redLeft <= 0) {
    item.passed = true;
    signal.setLight('green');
    setWaiting(false);
  }
  return 0;
}

let game;
function newGame() {
  spawner.reset();
  rivals.reset();
  toto.setPassengers(0);
  game = {
    running: false,
    x: 0, vx: 0,
    speed: CONFIG.baseSpeed,
    passengers: 0,
    score: 0,   // banked rupees
    fare: 0,    // at risk until dropped off
    boost: 0,
    grace: 0,   // short invulnerability after a bump
    hornCooldown: 0,
    tilt: createTiltState(),
    warned: 0,
    waiting: false,
    time: 0,
    shield: 0,
    chatterIn: 6,
    streak: 0,
    redLeft: 0,
  };
  document.body.classList.remove('at-signal');
  adCard.hidden = true;
}
newGame();

let best = 0;
try { best = Number(localStorage.getItem('toto-best')) || 0; } catch { /* storage unavailable */ }
hud.setBest(best);

hud.onStart(() => {
  audio.start();
  newGame();
  input.clear();
  game.running = true;
  hud.showGame();
});

function honk() {
  if (!game.running || game.hornCooldown > 0) return;
  game.hornCooldown = 0.8;
  audio.horn();
  spawner.pushAway(game.x);
}

function gameOver(reason) {
  game.running = false;
  audio.stopEngine();
  audio.stopMusic();
  audio.crash();
  if (game.score > best) {
    best = game.score;
    try { localStorage.setItem('toto-best', String(best)); } catch { /* ignore */ }
  }
  const place = 1 + rivals.list.filter((r) => r.score > game.score).length;
  const finished = game.time >= SHIFT_SECONDS;
  const line = meme(finished ? 'finish' : 'flip');
  hud.showGameOver(`${reason} You placed ${place} of ${rivals.list.length + 1}.`, game.score, game.fare, best, line);
}

function handleEvent(ev) {
  if (ev.type === 'stop') {
    const space = CONFIG.maxPassengers - game.passengers;
    const taken = Math.min(space, ev.count);
    if (taken === 0) return say('full');
    for (let i = 0; i < taken; i++) {
      game.passengers++;
      game.fare += CONFIG.farePerRider * (1 + game.passengers); // multiplier +1x per rider
    }
    toto.setPassengers(game.passengers);
    audio.pickup();
    say(game.passengers === CONFIG.maxPassengers ? 'full' : 'pickup', `+${taken} sawari`);
  } else if (ev.type === 'drop') {
    if (!game.passengers) return;
    const earned = game.fare;
    game.score += earned;
    game.fare = 0;
    game.passengers = 0;
    toto.setPassengers(0);
    audio.coin();
    say('drop', `${ev.name}: +₹${earned}`);
    fireworks.celebrate();
    audio.firework();
  } else if (ev.type === 'coin') {
    game.score += 2;
    audio.coinTick();
  } else if (ev.type === 'nearmiss') {
    game.streak++;
    const bonus = 5 * Math.min(5, game.streak);
    game.score += bonus;
    say('nearmiss', `+₹${bonus} · streak ${game.streak}`);
  } else if (ev.type === 'boost') {
    game.boost = CONFIG.boostSeconds;
    audio.boost();
    say('boost');
  } else if (ev.type === 'rangdar') {
    if (game.boost > 0) return say('dodged');
    // Takes up to ₹60, from fares on board first.
    const fromFare = Math.min(60, game.fare);
    const fromBank = Math.min(60 - fromFare, game.score);
    game.fare -= fromFare;
    game.score -= fromBank;
    game.speed *= 0.3;
    audio.crash();
    say('rangdar', `-₹${fromFare + fromBank}`);
  } else if (ev.type === 'dodged') {
    say('dodged', '', false);
  } else if (ev.type === 'kinnar') {
    const gift = Math.min(11, game.score + game.fare);
    if (game.fare >= gift) game.fare -= gift; else game.score -= gift;
    game.shield = 10;
    audio.coin();
    say('kinnar', `-₹${gift} · 10s no-flip blessing`);
  } else if (ev.type === 'stolen') {
    say('rival', `${ev.name} took your riders`, false);
  } else if (ev.type === 'hit') {
    if (game.boost > 0 || game.grace > 0) return;
    game.streak = 0;
    shake = 0.45;
    fireworks.burst((game.x + ev.x) / 2, 1.2, -0.5, '#ffb02e', 40, 4);
    if (ev.kind === 'barricade') {
      if (game.passengers <= CONFIG.barricadeLimit) return say('wave');
      const fine = Math.ceil(game.fare / 2);
      game.fare -= fine;
      game.speed *= 0.35;
      game.grace = 1.5;
      audio.crash();
      say('challan', `-₹${fine}`);
    } else {
      // Autos and cows jolt the Toto: lose speed and get a shove that can tip a heavy load.
      const dir = game.x >= ev.x ? 1 : -1;
      game.tilt.velocity += dir * (0.35 + game.passengers * 0.2);
      game.vx = dir * 4;
      game.speed *= 0.4;
      game.grace = 1.2;
      if (ev.kind === 'rival') { audio.bump(); say('rivalbump'); }
      else { audio.crash(); say(ev.kind); }
    }
  }
}

function update(dt) {
  const steer = game.speed < 3 ? 0 : input.steer(); // no sliding while stopped
  if (!game.waiting) game.boost = Math.max(0, game.boost - dt);
  game.grace = Math.max(0, game.grace - dt);
  game.hornCooldown = Math.max(0, game.hornCooldown - dt);

  const load = game.passengers / CONFIG.maxPassengers;
  const throttle = input.throttle();
  const cruise = (CONFIG.baseSpeed - load * CONFIG.loadSlowdown) * (throttle > 0 ? 1.4 : throttle < 0 ? 0.5 : 1);
  const target = game.boost > 0 ? CONFIG.boostSpeed : cruise;
  game.speed += (target - game.speed) * Math.min(1, dt * 1.2);

  // Heavier Toto answers the steering more slowly.
  const response = CONFIG.steerResponse * (1 - load * 0.35);
  game.vx += (steer * CONFIG.steerSpeed - game.vx) * Math.min(1, dt * response);
  game.x += game.vx * dt;
  if (Math.abs(game.x) > CONFIG.roadLimit) {
    game.x = Math.sign(game.x) * CONFIG.roadLimit;
    game.vx = 0;
  }

  const atEdge = Math.abs(game.x) >= CONFIG.roadLimit && Math.sign(steer) === Math.sign(game.x);
  stepTilt(game.tilt, atEdge ? 0 : steer, game.passengers, dt, game.boost > 0 || game.shield > 0);
  if (game.tilt.flipped) return gameOver('The Toto flipped!');

  game.warned = Math.max(0, game.warned - dt);
  if (Math.abs(game.tilt.angle) > CONFIG.flipAngle * 0.75 && !game.warned) {
    game.warned = 4;
    say('tilt');
  }

  const distance = driveSignal(dt);
  world.update(distance);
  for (const ev of spawner.update(game.waiting ? 0 : dt, distance, game.x, game.passengers)) handleEvent(ev);

  const raceDt = game.waiting ? 0 : dt;
  game.time += raceDt;
  game.shield = Math.max(0, game.shield - raceDt);
  for (const ev of rivals.update(raceDt, distance, game.x, spawner.items())) handleEvent(ev);
  for (const item of spawner.items()) {
    if (item.kind === 'auto' && !item.spoke && item.mesh.position.z > -18) {
      item.spoke = true;
      if (Math.random() < 0.5) say('autowala', '', false);
    }
  }
  game.chatterIn -= raceDt;
  if (game.chatterIn <= 0) {
    game.chatterIn = 14 + Math.random() * 10;
    say('chatter', '', false);
  }
  hud.race(SHIFT_SECONDS - game.time, [{ name: 'आप', score: game.score }, ...rivals.list]);
  if (game.time >= SHIFT_SECONDS) return gameOver('Shift over!');

  toto.group.position.x = game.x;
  splash(dt, game.speed, game.x);
  toto.animate(dt, distance, game.tilt.angle, game.vx, game.boost > 0);
  audio.engine(game.speed / CONFIG.boostSpeed);
  hud.update(game, spawner.nextDrop(), audio.lyric());
}

let flip = 0;
let slow = 0, frames = 0;
// Weak phones: if frames stay slow, drop bloom and shadows once.
function watchFrameRate(dt) {
  if (!fancy || !game.running) return;
  frames++;
  if (dt > 1 / 35) slow++;
  if (frames < 180) return;
  if (slow > 120) {
    fancy = false;
    world.sun.castShadow = false;
    world.lowDetail();
    renderer.setPixelRatio(1);
    resize();
  }
  frames = slow = 0;
}
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.running) {
    flip = 0;
    update(dt);
  } else if (game.tilt.flipped) {
    flip = Math.min(1, flip + dt * 2);
    const side = Math.sign(game.tilt.angle);
    toto.animate(dt, 0, game.tilt.angle + side * flip * (Math.PI / 2 - Math.abs(game.tilt.angle)), 0, false);
  }
  world.animate(now / 1000);
  fireworks.update(dt);
  shake = Math.max(0, shake - dt);
  camera.position.set(game.x * 0.55 + (Math.random() - 0.5) * shake * 0.6, 4.6 + (Math.random() - 0.5) * shake * 0.4, 8.4);
  camera.lookAt(game.x * 0.7, 1.3, -8);
  watchFrameRate(dt);
  if (fancy) composer.render(); else renderer.render(scene, camera);
});

document.addEventListener('visibilitychange', () => { last = performance.now(); input.clear(); audio.setHidden(document.hidden); });

if (import.meta.env?.DEV) window.__toto = { get game() { return game; }, spawner, handleEvent, renderer, signal, camera, rivals };
