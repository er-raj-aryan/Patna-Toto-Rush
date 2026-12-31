// Stops, drop zones, obstacles and power-ups.
import * as THREE from 'three';
import { CONFIG, STOP_NAMES } from './config.js';
import { box, cylinder, sphere, capsule, torus, mat, paint, metal, glow, label } from './primitives.js';
import { createPassenger } from './toto.js';

const SPAWN_Z = -150;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function zone(color, width, depth) {
  const g = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false });
  box(width, 0.04, depth, material, 0, 0.05, 0, g);
  for (const x of [-width / 2, width / 2]) box(0.12, 0.5, depth, glow(color), x, 0.25, 0, g);
  return g;
}

function makeStop() {
  const g = zone('#2bff88', 2.6, 6);
  const count = 1 + Math.floor(Math.random() * 3);
  g.userData.riders = [];
  for (let i = 0; i < count; i++) {
    const p = createPassenger(pick(['#e5484d', '#3e7bfa', '#f5a623', '#e93d82']));
    p.position.set((i - (count - 1) / 2) * 0.6, 0.42, 0);
    g.add(p);
    g.userData.riders.push(p);
  }
  return { mesh: g, type: 'stop', count, halfX: 1.6, halfZ: 3 };
}

function makeDrop(name) {
  const g = zone('#3fd8ff', 9.6, 5);
  for (const x of [-5.2, 5.2]) box(0.35, 5.4, 0.35, mat('#e9e2d0'), x, 2.7, 0, g);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 1.5), label(`उतरीं: ${name}`, { width: 768, height: 112 }));
  sign.position.set(0, 5.4, 0.2);
  g.add(sign);

  if (name === 'Golghar') { // the beehive granary with its spiral stair
    sphere(4, mat('#e8dcc2'), 27, 0, 0, g).scale.y = 1.35;
    for (let i = 0; i < 28; i++) {
      const a = i * 0.34, h = i * 0.18;
      const r = 4.05 * Math.sqrt(Math.max(0.05, 1 - (h / 5.4) ** 2));
      box(0.6, 0.18, 0.6, mat('#9b7b55'), 27 + Math.cos(a) * r, h + 0.3, Math.sin(a) * r, g);
    }
  } else if (name === 'NIT Ghat') { // steps down to the river with a boat
    for (let i = 0; i < 5; i++) box(1.1, 0.3, 9, mat('#d8a47f'), -13.8 - i * 1.1, -0.1 - i * 0.25, 0, g);
    box(1.6, 0.4, 3.6, mat('#7a4a2a'), -21, -0.9, 0, g);
    cylinder(0.06, 0.06, 2.4, mat('#4a3020'), -21, 0.4, 0, g);
    box(0.08, 1.1, 1.3, mat('#ff8a3d'), -21, 1, 0.7, g);
  } else { // station building with arches and a clock
    box(6, 4.5, 8, mat('#b8453a'), 26, 2.25, 0, g);
    for (const z of [-2.6, 0, 2.6]) box(0.1, 2.4, 1.6, mat('#3a1f2a'), 22.96, 1.2, z, g);
    box(6.4, 0.4, 8.4, mat('#f0e6d2'), 26, 4.7, 0, g);
    box(2, 1.8, 2, mat('#b8453a'), 26, 5.8, 0, g);
    sphere(0.55, glow('#fff3c4'), 24.9, 5.8, 0, g);
  }
  return { mesh: g, type: 'drop', name, halfX: 6, halfZ: 2.5 };
}

function makeAuto() {
  const g = new THREE.Group();
  const yellow = paint('#f2b705'), black = mat('#161616', { roughness: 0.55 });
  box(1.5, 0.8, 2.1, yellow, 0, 0.75, 0, g);
  box(1.52, 0.12, 2.12, paint('#1f7a3f'), 0, 0.6, 0, g);
  box(1.45, 0.75, 1.5, black, 0, 1.5, 0.2, g);
  box(1.55, 0.2, 1.75, yellow, 0, 1.95, 0.2, g);
  box(0.7, 0.35, 0.05, mat('#8fb8d8', { metalness: 0.8, roughness: 0.1 }), 0, 1.6, 0.97, g);
  for (const [x, z] of [[0, -0.9], [-0.75, 0.7], [0.75, 0.7]]) {
    torus(0.25, 0.1, black, x, 0.35, z, g).rotation.y = Math.PI / 2;
    cylinder(0.08, 0.08, 0.22, metal('#cccccc'), x, 0.35, z, g).rotation.z = Math.PI / 2;
  }
  for (const x of [-0.55, 0.55]) box(0.2, 0.15, 0.06, glow('#ff3b30'), x, 0.85, 1.08, g);
  return { mesh: g, type: 'hit', kind: 'auto', halfX: 0.75, halfZ: 1.05, own: 7 };
}

// A humped desi cow. Faces +X.
function makeCow() {
  const g = new THREE.Group();
  const hide = mat('#efe8da', { roughness: 0.95 }), patch = mat('#7a5238', { roughness: 0.95 }), horn = mat('#4d4337');
  capsule(0.45, 0.85, hide, 0, 1.05, 0, g).rotation.z = Math.PI / 2;
  sphere(0.3, patch, 0.35, 1.45, 0, g).scale.set(1, 0.8, 1);
  sphere(0.3, patch, -0.4, 1.1, 0.2, g).scale.set(1.2, 1, 0.9);
  capsule(0.2, 0.35, hide, 0.85, 1.35, 0, g).rotation.z = -0.8;
  capsule(0.2, 0.3, hide, 1.17, 1.5, 0, g).rotation.z = 1.25;
  sphere(0.16, mat('#c98f86'), 1.43, 1.4, 0, g);
  for (const z of [-1, 1]) {
    sphere(0.035, mat('#100c0a'), 1.25, 1.62, z * 0.17, g);
    cylinder(0.01, 0.05, 0.32, horn, 1.05, 1.85, z * 0.17, g).rotation.x = z * 0.45;
    sphere(0.11, patch, 0.98, 1.66, z * 0.28, g).scale.set(0.5, 0.45, 1.3);
    for (const x of [-0.55, 0.55]) {
      capsule(0.09, 0.55, hide, x, 0.4, z * 0.25, g);
      cylinder(0.1, 0.11, 0.12, horn, x, 0.06, z * 0.25, g);
    }
  }
  capsule(0.035, 0.7, patch, -1.0, 0.8, 0, g).rotation.z = -0.25;
  return { mesh: g, type: 'hit', kind: 'cow', halfX: 0.95, halfZ: 0.45 };
}

function makeBarricade() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) box(0.5, 0.6, 0.15, mat(i % 2 ? '#ffffff' : '#ffcc00'), -1 + i * 0.5, 0.9, 0, g);
  for (const x of [-1.1, 1.1]) box(0.14, 1.3, 0.6, mat('#d1242f'), x, 0.65, 0, g);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), label('पटना पुलिस', { height: 112, background: '#10306b', color: '#ffffff' }));
  sign.position.set(0, 1.5, 0.05);
  g.add(sign);
  return { mesh: g, type: 'hit', kind: 'barricade', halfX: 1.2, halfZ: 0.3 };
}

// Cartoon goon with a toy-like pistol. Steer around him.
function makeRangdar() {
  const g = new THREE.Group();
  const man = createPassenger('#26262e');
  man.scale.setScalar(1.7);
  man.position.y = 0.7;
  man.rotation.y = Math.PI;
  g.add(man);
  box(0.5, 0.1, 0.06, mat('#050505'), 0, 1.97, 0.33, g); // dark glasses
  box(0.16, 0.16, 0.6, metal('#33343a'), 0.55, 1.2, 0.45, g);
  box(0.14, 0.3, 0.16, mat('#2a1c12'), 0.55, 1.02, 0.25, g);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.45), label('रंगदार', { height: 144, background: '#111111', color: '#ff5a4d' }));
  sign.position.set(0, 2.6, 0);
  g.add(sign);
  return { mesh: g, type: 'rangdar', halfX: 0.6, halfZ: 0.5 };
}

// Kinnar didi offers a blessing for a small badhai.
function makeKinnar() {
  const g = new THREE.Group();
  const didi = createPassenger('#d81b72');
  didi.scale.setScalar(1.6);
  didi.position.y = 0.65;
  didi.rotation.y = Math.PI;
  g.add(didi);
  cylinder(0.28, 0.6, 0.9, paint('#d81b72'), 0, 0.5, 0, g);
  torus(0.3, 0.05, metal('#ffd23f'), 0, 2.15, 0, g).rotation.x = Math.PI / 2;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.45), label('आशीर्वाद ₹11', { height: 112, background: '#6b1457', color: '#ffe08a' }));
  sign.position.set(0, 2.65, 0);
  g.add(sign);
  return { mesh: g, type: 'kinnar', halfX: 0.6, halfZ: 0.5 };
}

function makeCoin() {
  const g = new THREE.Group();
  const coin = cylinder(0.42, 0.42, 0.1, glow('#ffc21a', 0.9), 0, 0.9, 0, g);
  coin.rotation.x = Math.PI / 2;
  torus(0.3, 0.035, metal('#fff0a8'), 0, 0.9, 0.06, g);
  return { mesh: g, type: 'coin', halfX: 0.5, halfZ: 0.4 };
}

function makeBoost() {
  const g = new THREE.Group();
  sphere(0.55, glow('#ff8a1f', 1.3), 0, 1.1, 0, g);
  sphere(0.8, new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.25, depthWrite: false }), 0, 1.1, 0, g);
  return { mesh: g, type: 'boost', halfX: 0.8, halfZ: 0.8 };
}

export function createSpawner(scene, signal) {
  let items = [];
  let timers, dropIndex, time, signalsLeft;

  function add(item, x, z = SPAWN_Z) {
    item.mesh.position.set(x, 0, z);
    scene.add(item.mesh);
    items.push(item);
    return item;
  }

  function remove(item) {
    scene.remove(item.mesh);
    if (item.mesh.userData.keep) return signal.stop();
    // Canvas textures and per-item planes are the only unshared GPU resources.
    item.mesh.traverse((o) => {
      if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); }
    });
  }

  function reset() {
    items.forEach(remove);
    items = [];
    timers = { stop: 0, hit: 4, drop: 13, boost: 9, signal: 28 + Math.random() * 20, rangdar: 40 + Math.random() * 25, kinnar: 65 + Math.random() * 30, coin: 6 };
    signalsLeft = 2; // seconds until next spawn
    dropIndex = 0;
    time = 0;
    add(makeStop(), 0, -35);
  }

  // Keep a clear stretch around anything already near the spawn line.
  const crowded = () => items.some((i) => Math.abs(i.mesh.position.z - SPAWN_Z) < 14);

  function spawn() {
    if (timers.coin <= 0 && !crowded()) {
      const lane = pick(CONFIG.lanes);
      for (let i = 0; i < 5; i++) add(makeCoin(), lane, SPAWN_Z + i * 2.4);
      timers.coin = 9 + Math.random() * 6;
      return;
    }
    // Keep landmark arches from standing in front of the billboard.
    const dropNear = items.some((i) => i.type === 'drop' && i.mesh.position.z < -115);
    if (timers.signal <= 0 && signalsLeft > 0 && !dropNear && !items.some((i) => i.type === 'signal')) {
      if (crowded()) return;
      signal.next();
      signal.setLight('green');
      add({ mesh: signal.mesh, type: 'signal', halfX: -10, halfZ: 0 }, 0);
      signalsLeft--;
      timers.signal = 75 + Math.random() * 40;
      timers.drop = Math.max(timers.drop, 3);
    } else if (timers.rangdar <= 0) {
      if (crowded()) return;
      add(makeRangdar(), pick(CONFIG.lanes));
      timers.rangdar = 60 + Math.random() * 30;
    } else if (timers.kinnar <= 0) {
      if (crowded()) return;
      add(makeKinnar(), pick(CONFIG.lanes));
      timers.kinnar = 80 + Math.random() * 30;
    } else if (timers.drop <= 0) {
      if (crowded()) return;
      add(makeDrop(STOP_NAMES[dropIndex++ % STOP_NAMES.length]), 0);
      timers.drop = 17;
    } else if (timers.stop <= 0) {
      if (crowded()) return;
      add(makeStop(), pick(CONFIG.lanes));
      timers.stop = 3.2 + Math.random() * 1.5;
    } else if (timers.hit <= 0) {
      if (crowded()) return;
      const roll = Math.random();
      if (roll < 0.45) add(makeAuto(), pick(CONFIG.lanes));
      else if (roll < 0.75) {
        const cow = add(makeCow(), 0, -90);
        const fromRight = Math.random() < 0.5;
        cow.mesh.position.x = fromRight ? 8 : -6.5;
        cow.vx = fromRight ? -2.2 : 2.2;
        cow.mesh.rotation.y = fromRight ? Math.PI : 0;
      } else add(makeBarricade(), pick(CONFIG.lanes));
      // Traffic thickens over the first two minutes.
      timers.hit = 2.6 - Math.min(1.2, time / 100) + Math.random();
    } else if (timers.boost <= 0) {
      if (crowded()) return;
      add(makeBoost(), pick(CONFIG.lanes));
      timers.boost = 16 + Math.random() * 8;
    }
  }

  return {
    reset,
    items: () => items,
    force(kind) { timers[kind] = 0; },
    signalItem: () => items.find((i) => i.type === 'signal'),
    forceSignal() { timers.signal = 0; signalsLeft = Math.max(1, signalsLeft); },
    update(dt, distance, playerX) {
      time += dt;
      for (const k in timers) timers[k] -= dt;
      spawn();

      const events = [];
      items = items.filter((item) => {
        const p = item.mesh.position;
        // Autos drive forward slowly, so they close in more slowly than the road.
        p.z += distance - (item.own ?? 0) * dt;
        if (item.vx) p.x += item.vx * dt;
        if (item.push) {
          p.x += item.push * dt;
          item.push *= Math.exp(-dt * 3);
          if (item.kind !== 'cow') p.x = THREE.MathUtils.clamp(p.x, -4.2, 4.2);
        }
        if (item.type === 'boost' || item.type === 'coin') item.mesh.rotation.y += dt * 3;

        const touching = Math.abs(p.z) < item.halfZ + 1.3 && Math.abs(p.x - playerX) < item.halfX + 0.65;
        if (touching && !item.used) {
          item.used = true;
          events.push({ type: item.type, kind: item.kind, name: item.name, count: item.count, x: p.x });
          if (item.type === 'boost' || item.type === 'coin') { remove(item); return false; }
          item.mesh.userData.riders?.forEach((r) => { r.visible = false; });
        }
        // Scraping past something without touching it pays a bonus.
        if (item.type === 'hit' && !item.used && !item.judged && p.z > item.halfZ + 1.3) {
          item.judged = true;
          if (Math.abs(p.x - playerX) < item.halfX + 1.5) events.push({ type: 'nearmiss' });
        }
        if (item.type === 'rangdar' && !item.used && p.z > 2.5) {
          item.used = true;
          events.push({ type: 'dodged' });
        }
        if (p.z > 14) { remove(item); return false; }
        return true;
      });
      return events;
    },
    // Horn: shove autos and cows ahead of us sideways, away from the Toto.
    pushAway(playerX) {
      for (const item of items) {
        const p = item.mesh.position;
        if ((item.kind !== 'auto' && item.kind !== 'cow') || p.z > 1 || p.z < -30) continue;
        if (Math.abs(p.x - playerX) > 3.2) continue;
        item.push = (p.x >= playerX ? 1 : -1) * 6;
        if (item.kind === 'cow') item.vx = Math.sign(item.push) * 2.2;
      }
    },
    nextDrop() {
      const next = items.find((i) => i.type === 'drop' && !i.used && i.mesh.position.z < 0);
      if (next) return { name: next.name, distance: Math.round(-next.mesh.position.z), incoming: true };
      return { name: STOP_NAMES[dropIndex % STOP_NAMES.length], incoming: false };
    },
  };
}
