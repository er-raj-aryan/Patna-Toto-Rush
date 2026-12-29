// Traffic light gantry with a clickable image/video billboard.
import * as THREE from 'three';
import { ADS } from './ads.js';
import { box, cylinder, sphere, mat, metal, label, place } from './primitives.js';

const W = 9, H = 4.5;

export function createSignal() {
  const mesh = new THREE.Group();
  mesh.userData.keep = true; // reused, so the spawner must not dispose it
  const steel = metal('#4a4d5c');
  for (const x of [-5.6, 5.6]) cylinder(0.16, 0.22, 10, steel, x, 5, 0, mesh);
  box(11.4, 0.25, 0.25, steel, 0, 5.1, 0, mesh);
  box(W + 0.35, H + 0.35, 0.2, mat('#15131c'), 0, 7.6, -0.15, mesh);

  const screen = new THREE.MeshBasicMaterial({ fog: false });
  const board = place(new THREE.PlaneGeometry(W, H), screen, 0, 7.6, 0, mesh);
  board.castShadow = false;

  const colors = ['#ff2d20', '#ffb000', '#19e36b'];
  const lamps = [-5.6, 5.6].map((x) => {
    box(0.6, 1.7, 0.4, mat('#111014'), x, 3.9, 0.2, mesh);
    return colors.map((c, i) => {
      const material = new THREE.MeshStandardMaterial({ color: '#222222', emissive: c, emissiveIntensity: 0 });
      sphere(0.2, material, x, 4.42 - i * 0.52, 0.42, mesh);
      return material;
    });
  });

  const cache = new Map();
  let index = -1, video = null;

  function cover(texture, width, height) {
    const ratio = width / height / (W / H); // crop to fill, never stretch
    texture.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
    texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
  }

  function show(texture) {
    screen.map = texture;
    screen.needsUpdate = true;
  }

  function load(ad) {
    if (cache.has(ad)) return cache.get(ad);
    // A text poster shows until the media arrives, and stays if it fails.
    const entry = { texture: label(`${ad.title}\n${ad.offer}`, { width: 1024, height: 512, background: '#7a1f5c', color: '#fff2cf' }).map };
    cache.set(ad, entry);
    const swap = (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      entry.texture = texture;
      if (ADS[index] === ad) show(texture);
    };
    if (ad.video) {
      const el = document.createElement('video');
      Object.assign(el, { muted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' });
      for (const src of ad.video) el.append(Object.assign(document.createElement('source'), { src }));
      el.addEventListener('loadeddata', () => {
        const texture = new THREE.VideoTexture(el);
        cover(texture, el.videoWidth, el.videoHeight);
        swap(texture);
      }, { once: true });
      entry.video = el;
    } else if (ad.image) {
      new THREE.TextureLoader().load(ad.image, (texture) => { cover(texture, texture.image.width, texture.image.height); swap(texture); });
    }
    return entry;
  }

  return {
    mesh,
    board,
    ad: () => ADS[index],
    setLight(name) {
      const on = ['red', 'yellow', 'green'].indexOf(name);
      for (const set of lamps) set.forEach((m, i) => { m.emissiveIntensity = i === on ? 2.5 : 0; });
    },
    // Move to the next advertiser.
    next() {
      if (!ADS.length) return;
      index = (index + 1) % ADS.length;
      const entry = load(ADS[index]);
      show(entry.texture);
      video = entry.video ?? null;
      video?.play().catch(() => {});
    },
    stop() { video?.pause(); },
  };
}
