import * as THREE from 'three';
import { headlightBeam } from './effects.js';
import { box, cylinder, sphere, capsule, torus, place, mat, paint, metal, glow, label } from './primitives.js';

const SHIRTS = ['#e5484d', '#3e7bfa', '#f5a623', '#8e4ec6', '#12a594', '#e93d82', '#f4f1e8', '#46a758'];
const SKIN = ['#b9805a', '#a86f4a', '#c99470'];

// Seats inside first (slots 0-3), then hanging off the sides.
const SEATS = [
  [-0.4, 1.15, 0.3], [0.4, 1.15, 0.3], [-0.4, 1.15, 0.85], [0.4, 1.15, 0.85],
  [-1.0, 0.95, 0.35], [1.0, 0.95, 0.35], [-1.0, 0.95, 0.95], [1.0, 0.95, 0.95],
];

export function createPassenger(color) {
  const g = new THREE.Group();
  const skin = mat(SKIN[color.charCodeAt(1) % SKIN.length]);
  const shirt = mat(color);
  const trousers = mat('#2c3550');
  capsule(0.18, 0.26, shirt, 0, 0.27, 0, g);
  sphere(0.18, skin, 0, 0.72, 0, g);
  sphere(0.19, mat('#1d1410'), 0, 0.77, 0.03, g).scale.set(1, 0.8, 1);
  for (const x of [-0.06, 0.06]) sphere(0.022, mat('#15100c'), x, 0.73, -0.17, g);
  torus(0.14, 0.045, mat('#d7332b'), 0, 0.53, 0, g).rotation.x = Math.PI / 2; // gamchha
  for (const side of [-1, 1]) {
    const arm = capsule(0.055, 0.34, shirt, side * 0.24, 0.3, -0.04, g);
    arm.rotation.set(-0.35, 0, side * 0.2);
    sphere(0.06, skin, side * 0.29, 0.09, -0.11, g);
    capsule(0.075, 0.3, trousers, side * 0.1, -0.18, 0, g);
  }
  return g;
}

let shade;
// Soft contact shadow (ambient occlusion) where rubber meets road.
function contactShadow(width, depth, x, z, parent) {
  if (!shade) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgba(0,0,0,0.85)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
    shade = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), shade);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.022, z);
  parent.add(mesh);
}

export function createToto({ color = '#0f8a4b', light = true } = {}) {
  const group = new THREE.Group(); // lane position
  const body = new THREE.Group();  // rolls with tilt
  group.add(body);

  const green = paint(color);
  const yellow = paint('#ffc41f');
  const dark = mat('#181a20', { roughness: 0.6 });
  const chrome = metal('#d5d9e2');

  // Chassis, nose and windshield. Forward is -Z.
  box(1.6, 0.35, 2.3, green, 0, 0.6, 0.1, body);
  box(1.0, 0.75, 0.55, green, 0, 1.0, -1.15, body);
  box(1.04, 0.12, 0.59, yellow, 0, 1.05, -1.15, body);
  box(1.5, 0.6, 0.12, green, 0, 1.0, 1.25, body);
  box(1.52, 0.08, 0.14, chrome, 0, 1.32, 1.25, body);
  box(1.3, 0.75, 0.04, mat('#bfe6ff', { transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.6 }), 0, 1.75, -0.9, body);
  box(1.4, 0.18, 0.4, dark, 0, 0.87, 0.95, body);
  box(1.4, 0.18, 0.3, dark, 0, 0.87, 0.3, body);
  for (const x of [-0.72, 0.72]) for (const z of [-0.9, 0.2, 1.22]) cylinder(0.04, 0.04, 1.5, chrome, x, 1.5, z, body);
  box(1.74, 0.18, 2.5, yellow, 0, 2.3, 0.15, body);
  box(1.6, 0.1, 2.3, green, 0, 2.43, 0.15, body);
  // Marigold garland across the back of the roof
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    sphere(0.07, mat(i % 2 ? '#ff8a00' : '#ffd000', { roughness: 1 }), -0.8 + t * 1.6, 2.18 - Math.sin(t * Math.PI) * 0.18, 1.42, body);
  }
  // Roof rack with luggage
  for (const x of [-0.7, 0.7]) box(0.06, 0.06, 1.8, chrome, x, 2.6, 0.2, body);
  for (const z of [-0.7, -0.1, 0.5, 1.1]) box(1.46, 0.06, 0.06, chrome, 0, 2.6, z, body);
  box(0.6, 0.32, 0.5, mat('#8b5e34'), -0.3, 2.8, 0.1, body);
  box(0.62, 0.05, 0.08, mat('#3b2614'), -0.3, 2.97, 0.1, body);
  sphere(0.26, mat('#d8cfc0', { roughness: 1 }), 0.35, 2.82, 0.65, body).scale.set(1, 0.8, 1.2);
  // Mirrors, fender, lamps
  for (const x of [-0.92, 0.92]) {
    box(0.3, 0.04, 0.04, chrome, x * 0.88, 1.6, -0.95, body);
    box(0.16, 0.24, 0.05, chrome, x, 1.6, -0.95, body);
  }
  torus(0.44, 0.07, green, 0, 0.4, -1.25, body, Math.PI).rotation.y = Math.PI / 2;
  for (const x of [-0.3, 0.3]) {
    torus(0.15, 0.03, chrome, x, 1.0, -1.45, body);
    sphere(0.13, glow('#fff3b0', 1.8), x, 1.0, -1.42, body);
  }
  for (const x of [-0.6, 0.6]) box(0.18, 0.14, 0.06, glow('#ff2a20', 0.9), x, 0.95, 1.33, body);
  // Hand-painted back panel and number plate
  const art = place(new THREE.PlaneGeometry(0.9, 0.34), label('माई के आशीर्वाद', { width: 512, height: 192, background: '#b81f2e' }), 0, 1.07, 1.32, body);
  const plate = place(new THREE.PlaneGeometry(0.7, 0.18), label('BR 01 TOTO', { width: 384, height: 96, background: '#f4f4f4', color: '#111111' }), 0, 0.64, 1.27, body);
  art.castShadow = plate.castShadow = false;

  const driver = createPassenger('#c2703d');
  driver.position.set(0, 1.12, -0.45);
  body.add(driver);

  // Real headlight plus a soft beam on the road
  const lamp = new THREE.SpotLight('#ffe9a8', 12, 24, 0.5, 0.7, 1.4);
  lamp.position.set(0, 1.1, -1.55);
  lamp.target.position.set(0, 0, -10);
  if (light) {
    group.add(lamp, lamp.target);
    for (const x of [-0.3, 0.3]) {
      const beam = headlightBeam();
      beam.position.set(x, 1.0, -1.5);
      group.add(beam);
    }
  }
  for (const [x, z] of [[0, -1.25], [-0.86, 0.85], [0.86, 0.85]]) contactShadow(0.8, 1.2, x, z, group);
  contactShadow(2.6, 3.4, 0, 0, group);

  // Wheels stay on the road while the body rolls.
  const wheels = [[0, -1.25], [-0.86, 0.85], [0.86, 0.85]].map(([x, z]) => {
    const wheel = new THREE.Group();
    wheel.position.set(x, 0.38, z);
    torus(0.29, 0.11, mat('#0c0c0e', { roughness: 0.95 }), 0, 0, 0, wheel).rotation.y = Math.PI / 2;
    cylinder(0.09, 0.09, 0.24, chrome, 0, 0, 0, wheel).rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i++) box(0.04, 0.46, 0.04, chrome, 0, 0, 0, wheel).rotation.x = (i * Math.PI) / 4;
    group.add(wheel);
    return wheel;
  });

  const riders = SEATS.map(([x, y, z], i) => {
    const p = createPassenger(SHIRTS[i]);
    p.position.set(x, y, z);
    if (i >= 4) p.rotation.z = x < 0 ? 0.25 : -0.25; // leaning out
    p.visible = false;
    body.add(p);
    return p;
  });

  const flame = sphere(0.18, glow('#ff8a1f', 2), 0, 0.5, 1.55, body);
  flame.visible = false;
  let time = 0;

  return {
    group,
    setPassengers(n) { riders.forEach((p, i) => { p.visible = i < n; }); },
    animate(dt, distance, tilt, vx, boosting) {
      time += dt;
      body.rotation.z = tilt;
      // Pivot near the outer wheel so the body lifts instead of sinking into the road.
      body.position.x = -Math.sin(tilt) * 0.45;
      body.position.y = Math.abs(Math.sin(tilt)) * 0.55 + Math.sin(time * 18) * 0.012;
      group.rotation.y = -vx * 0.025;
      for (const w of wheels) w.rotation.x -= distance / 0.38;
      flame.visible = boosting;
      flame.scale.set(1, 1, 1.6 + Math.sin(time * 40) * 0.6);
    },
  };
}
