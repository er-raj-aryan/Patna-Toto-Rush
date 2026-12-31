import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createReflectiveWater } from './effects.js';
import { box, cylinder, sphere, place, mat, metal, glow, label, canvasTexture } from './primitives.js';

const SEGMENT = 40;
const COUNT = 6;
const BILLBOARDS = [
  'लिट्टी चोखा\nगरमा-गरम बा!', 'सिलाव खाजा\nकुरकुरा मजा', 'पटना मेट्रो\nआवत बिया',
  'मनेर लड्डू\nएगो अउर लीं', 'चाय अड्डा\nका हाल बा?', 'ठेकुआ घर\nमाई के स्वाद',
];

// Merge each segment's static meshes by material to keep draw calls low.
function bake(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  for (const mesh of [...group.children]) {
    const geo = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(mesh.matrix);
    if (!buckets.has(mesh.material)) buckets.set(mesh.material, []);
    buckets.get(mesh.material).push(geo);
  }
  group.clear();
  for (const [material, list] of buckets) {
    place(mergeGeometries(list), material, 0, 0, 0, group);
    list.forEach((g) => g.dispose());
  }
}

function skyDome() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec3 d;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float h = max(d.y, 0.0);
        vec3 c = mix(vec3(0.20,0.09,0.07), vec3(0.028,0.035,0.11), smoothstep(0.0,0.14,h));
        c = mix(c, vec3(0.003,0.005,0.022), smoothstep(0.14,0.6,h));
        vec3 n = normalize(d);
        vec2 cell = floor(n.xz / (n.y + 0.4) * 420.0);
        c += vec3(0.8,0.85,1.0) * step(0.9975, hash(cell)) * smoothstep(0.06,0.25,h);
        float moon = max(dot(n, normalize(vec3(-0.3,0.26,-0.92))), 0.0);
        c += vec3(0.25,0.3,0.45) * pow(moon, 90.0) * 0.5;
        c = mix(c, vec3(1.5,1.55,1.7), smoothstep(0.99955,0.9997,moon));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), material);
}

// Rocky bank: a dense strip pushed up by a displacement map. It tiles along the road.
function rockBank() {
  const size = 128;
  const grid = (cells, seed) => {
    const at = (i, j) => { const v = Math.sin((i % cells) * 127.1 + (j % cells) * 311.7 + seed) * 43758.5453; return v - Math.floor(v); };
    return (u, v) => {
      const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
      const a = at(i, j) + (at(i + 1, j) - at(i, j)) * fx, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx;
      return a + (b - a) * fy;
    };
  };
  const big = grid(8, 1), small = grid(32, 7);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const h = Math.max(0, big(u / 4, v * 2) - 0.25) * 1.1 + small(u / 4, v) * 0.35;
    data.fill(Math.min(255, h * 255), (y * size + x) * 4, (y * size + x) * 4 + 4);
  }
  const height = new THREE.DataTexture(data, size, size);
  height.magFilter = height.minFilter = THREE.LinearFilter;
  height.needsUpdate = true;
  const geometry = new THREE.PlaneGeometry(3.6, SEGMENT, 20, 160);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: '#8a7568', roughness: 0.95, flatShading: true, displacementMap: height, displacementScale: 1.4 });
  return () => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(-15.4, -1.3, 0);
    mesh.rotation.z = 0.14;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  };
}

// River on the left (-X), city on the right (+X).
export function createWorld(scene, renderer) {
  scene.fog = new THREE.Fog('#1d1626', 70, 240);
  const sky = skyDome();

  // Reflections come from the same sunset sky.
  const envScene = new THREE.Scene();
  envScene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02, 0.1, 500).texture;
  scene.environmentIntensity = 0.9;
  pmrem.dispose();
  scene.add(sky);

  scene.add(new THREE.HemisphereLight('#8fa0e0', '#6b4a32', 1.25));
  const sun = new THREE.DirectionalLight('#ffe0b8', 2.0); // fill from the road's floodlights
  sun.position.set(-8, 18, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 24, bottom: -18, near: 1, far: 60 });
  scene.add(sun);

  // Ganga: glossy water with a scrolling ripple normal map.
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const wave = (x, y) => Math.sin((x * 3 + y * 5) * (Math.PI * 2 / size)) + 0.6 * Math.sin((x * 11 - y * 7) * (Math.PI * 2 / size)) + 0.4 * Math.sin((y * 17 + x * 2) * (Math.PI * 2 / size));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = new THREE.Vector3(wave(x - 1, y) - wave(x + 1, y), wave(x, y - 1) - wave(x, y + 1), 1.4).normalize();
    data.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], (y * size + x) * 4);
  }
  const ripple = new THREE.DataTexture(data, size, size);
  ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping;
  ripple.repeat.set(30, 60);
  ripple.generateMipmaps = true;
  ripple.minFilter = THREE.LinearMipmapLinearFilter;
  ripple.magFilter = THREE.LinearFilter;
  ripple.needsUpdate = true;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 800),
    mat('#0b1224', { roughness: 0.12, metalness: 0.75, normalMap: ripple, envMapIntensity: 1.0 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(-215, -1.2, -200);
  scene.add(water);
  const mirror = createReflectiveWater(ripple);
  mirror.position.x = -215;
  scene.add(mirror);
  water.visible = false; // the plain water takes over on slow devices

  // Floating diyas and country boats
  const floating = [];
  for (let i = 0; i < 36; i++) {
    const diya = new THREE.Group();
    cylinder(0.22, 0.12, 0.12, mat('#8a4a24'), 0, 0, 0, diya);
    sphere(0.09, glow('#ffb02e', 2.5), 0, 0.14, 0, diya);
    diya.position.set(-18 - Math.random() * 20, -1.1, -Math.random() * 150);
    scene.add(diya);
    floating.push(diya);
  }
  for (let i = 0; i < 3; i++) {
    const boat = new THREE.Group();
    sphere(1, mat('#4a2c1a'), 0, 0, 0, boat).scale.set(0.8, 0.35, 2.6);
    cylinder(0.05, 0.05, 2.6, mat('#2a1a10'), 0, 1.3, 0, boat);
    box(0.04, 1.3, 1.4, mat(['#d9472b', '#e8a33a', '#2f8f7a'][i]), 0, 1.7, 0.7, boat);
    boat.position.set(-24 - i * 9, -1, -35 - i * 45);
    scene.add(boat);
    floating.push(boat);
  }
  const birds = Array.from({ length: 14 }, (_, i) => {
    const bird = new THREE.Group();
    const wings = [-1, 1].map((s) => box(0.9, 0.04, 0.2, mat('#1b1228'), s * 0.45, 0, 0, bird));
    bird.position.set(-45 + Math.random() * 40, 14 + Math.random() * 8, -90 - i * 5);
    scene.add(bird);
    return { bird, wings };
  });

  const asphalt = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#4a4850';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 40 + Math.random() * 70;
      g.fillStyle = `rgb(${v},${v},${v + 6})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
  asphalt.repeat.set(2, 8);
  // Roughness map: dull asphalt with glossy wet patches.
  const wetness = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(175,175,175)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const rx = 8 + Math.random() * 22, ry = 14 + Math.random() * 36;
      const x = rx + Math.random() * (w - 2 * rx), y = ry + Math.random() * (h - 2 * ry);
      const soft = g.createRadialGradient(x, y, 0, x, y, ry);
      soft.addColorStop(0, 'rgba(20,20,20,0.85)');
      soft.addColorStop(1, 'rgba(20,20,20,0)');
      g.fillStyle = soft;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  wetness.colorSpace = THREE.NoColorSpace;
  wetness.wrapS = wetness.wrapT = THREE.RepeatWrapping;
  wetness.repeat.set(2, 8);
  const road = new THREE.MeshStandardMaterial({ map: asphalt, roughnessMap: wetness, roughness: 1, metalness: 0.3, envMapIntensity: 1.3 });

  const billboardMats = BILLBOARDS.map((t, i) =>
    label(t, { width: 1024, height: 512, background: ['#a8241f', '#0f5e52', '#33308c', '#93500a'][i % 4], color: '#fff2cf' }));

  const newBank = rockBank();
  const segments = [];
  for (let s = 0; s < COUNT; s++) {
    const seg = new THREE.Group();
    const deck = new THREE.Group();
    seg.position.z = -s * SEGMENT + SEGMENT / 2;
    const surface = place(new THREE.PlaneGeometry(11, SEGMENT), road, 0, 0, 0, deck);
    surface.rotation.x = -Math.PI / 2;
    surface.castShadow = false;
    for (const x of [-1.5, 1.5]) for (let i = 0; i < 6; i++) box(0.14, 0.02, 3, mat('#f4efe0'), x, 0.015, -17 + i * 6.66, seg);
    for (const x of [-4.9, 4.9]) box(0.18, 0.02, SEGMENT, mat('#ffcc33'), x, 0.015, 0, seg);
    for (let i = 0; i < 20; i++) for (const x of [-5.4, 5.4]) box(0.3, 0.25, 2, mat(i % 2 ? '#222222' : '#eeeeee'), x, 0.1, -19 + i * 2, seg);

    // Planted median, then the opposite carriageway
    box(2.9, 0.3, SEGMENT, mat('#24502c', { roughness: 1 }), 7.1, -0.08, 0, seg);
    for (let i = 0; i < 16; i++) sphere(0.35 + (i % 3) * 0.1, mat(i % 2 ? '#2e7a3a' : '#3d8f3f', { roughness: 1 }), 7.1 + ((i * 7) % 5 - 2) * 0.2, 0.3, -19 + i * 2.5, seg);
    box(9, 0.5, SEGMENT, mat('#2b2a33', { roughness: 0.55, metalness: 0.3 }), 13.1, -0.25, 0, seg);
    for (let i = 0; i < 6; i++) for (const x of [11.6, 14.6]) box(0.14, 0.02, 3, mat('#d8d4c8'), x, 0.015, -17 + i * 6.66, seg);
    for (const x of [8.9, 17.3]) box(0.18, 0.02, SEGMENT, mat('#e8e4d8'), x, 0.015, 0, seg);
    box(30, 0.5, SEGMENT, mat('#1f3524', { roughness: 1 }), 32.6, -0.35, 0, seg);

    // Riverside park: paving, lawns, winding path, railing
    box(8.2, 0.5, SEGMENT, mat('#5e5348', { roughness: 0.9 }), -9.6, -0.3, 0, seg);
    for (let i = 0; i < 8; i++) {
      const z = -17.5 + i * 5, x = -8.6 + (i % 2 ? 1 : -1);
      box(1.5, 0.06, 5.7, mat('#d9c9a8'), -8.6, -0.02, z + 2.5, seg).rotation.y = (i % 2 ? -1 : 1) * 0.38;
      box(2.2, 0.16, 3.2, mat('#2f6b34', { roughness: 1 }), x < -8.6 ? -6.9 : -10.3, 0, z + 2.5, seg);
    }
    box(0.5, 1.4, SEGMENT, mat('#6a5a4c'), -13.8, -0.9, 0, seg);
    for (const y of [0.9, 0.55]) box(0.08, 0.08, SEGMENT, metal('#d9d2c0'), -13.5, y, 0, seg);
    for (let i = 0; i < 20; i++) cylinder(0.05, 0.07, 0.95, metal('#d9d2c0'), -13.5, 0.45, -19 + i * 2, seg, 8);

    // Food stalls with striped awnings, fairy lights and customers
    for (let i = 0; i < 3; i++) {
      const z = -13 + i * 12 + (s % 2) * 3, x = -12;
      box(1.6, 1, 2.2, mat(['#b23b2e', '#2f6fb0', '#c98a1c'][(i + s) % 3]), x, 0.5, z, seg);
      for (const dz of [-1.1, 1.1]) box(0.08, 2.3, 0.08, metal('#777777'), x + 0.8, 1.15, z + dz, seg);
      for (let k = 0; k < 6; k++) box(2.1, 0.1, 0.42, mat(k % 2 ? '#f4f0e6' : '#d7332b'), x + 0.2, 2.35, z - 1.05 + k * 0.42, seg);
      for (let k = 0; k < 6; k++) sphere(0.07, glow(['#ffd36b', '#ff6bb0', '#6bd8ff'][k % 3], 1.6), x + 1.25, 2.18, z - 1 + k * 0.4, seg);
      for (const [dx, dz, c] of [[1.7, -0.4, '#e5484d'], [2, 0.6, '#3e7bfa']]) {
        cylinder(0.16, 0.2, 0.8, mat(c), x + dx, 0.45, z + dz, seg, 8);
        sphere(0.17, mat('#b9805a'), x + dx, 1.02, z + dz, seg);
      }
    }

    // The tricolour light poles of Marine Drive
    for (let i = 0; i < 3; i++) for (const x of [-5.95, 5.95, 8.45, 17.8]) {
      const z = -17 + i * 13.33;
      cylinder(0.09, 0.13, 0.7, metal('#3b3b48'), x, 0.35, z, seg, 8);
      cylinder(0.075, 0.075, 1.2, glow('#12d152', 1.2), x, 1.3, z, seg, 8);
      cylinder(0.075, 0.075, 1.2, glow('#dfe8ff', 1.0), x, 2.5, z, seg, 8);
      cylinder(0.075, 0.075, 1.2, glow('#ff6a10', 1.3), x, 3.7, z, seg, 8);
    }
    // Tall floodlights in the median
    cylinder(0.1, 0.18, 9, metal('#4a4a58'), 7.1, 4.5, 6, seg, 8);
    for (const x of [5.9, 8.3]) { box(1.3, 0.12, 0.12, metal('#4a4a58'), (x + 7.1) / 2, 9, 6, seg); box(0.6, 0.18, 0.4, glow('#fff1d0', 2), x, 8.95, 6, seg); }

    // Billboard
    for (const z of [-5.6, -2.4]) box(0.18, 3.4, 0.18, metal('#3b3b48'), 19.6, 1.7, z, seg);

    // City: lit buildings behind the far carriageway
    const tones = ['#8d5a44', '#8a7c5c', '#55617f', '#7c4560'];
    for (let i = 0; i < 4; i++) {
      const h = 4 + ((s * 7 + i * 5) % 8);
      const z = -15 + i * 10;
      const x = 25 + ((i + s) % 3) * 3;
      box(5, h, 7, mat(tones[(s + i) % 4], { roughness: 0.9 }), x, h / 2, z, seg);
      box(5.3, 0.25, 7.3, mat('#b8ac96'), x, h + 0.1, z, seg);
      for (let f = 1; f < h - 0.5; f += 1.4) for (let w = -2.4; w <= 2.5; w += 1.2) {
        const lit = (Math.round(f * 3 + w * 5) + i + s) % 3 !== 0;
        box(0.08, 0.7, 0.6, lit ? glow((i + Math.round(w)) % 3 ? '#ffbe6a' : '#a8d4ff', 0.8) : mat('#141a30', { metalness: 0.8, roughness: 0.2 }), x - 2.52, f, z + w, seg);
      }
      cylinder(0.13, 0.22, 1.8, mat('#3d2a1c'), 20.5, 0.9, z + 4, seg, 8);
      sphere(1.2, mat('#1f5a30', { roughness: 1 }), 20.5, 2.5, z + 4, seg);
    }

    // Elevated river road on piers, running alongside (JP Ganga Path)
    box(5, 0.6, SEGMENT, mat('#77736e'), -52, 2.6, 0, seg);
    for (const z of [-10, 10]) cylinder(0.8, 0.8, 4, mat('#8a857c'), -52, 0.4, z, seg, 10);
    for (let i = 0; i < 5; i++) sphere(0.2, glow('#ffd985', 2), -49.6, 3.5, -16 + i * 8, seg);
    bake(seg);
    const board = place(new THREE.PlaneGeometry(5.6, 2.8), billboardMats[s], 19.45, 4.6, -4, seg);
    board.scale.set(1.25, 1.25, 1);
    board.rotation.y = -Math.PI / 2 + 0.55; // angled toward the driver
    seg.add(...deck.children);
    seg.add(newBank());
    scene.add(seg);
    segments.push(seg);
  }

  // Distant city lights across the Ganga
  const far = new THREE.Group();
  for (let i = 0; i < 260; i++) sphere(0.3, glow(['#ffd985', '#ffffff', '#ff9a5a'][i % 3], 2), -200 + Math.random() * 190, -0.5 + Math.random() * 2.5, -215 - Math.random() * 15, far);
  bake(far);
  scene.add(far);

  // Oncoming traffic on the other carriageway
  const cars = Array.from({ length: 7 }, (_, i) => {
    const car = new THREE.Group();
    const body = mat(['#e8e8ee', '#b3202a', '#20335c', '#777b85'][i % 4], { roughness: 0.3, metalness: 0.6 });
    box(1.8, 0.65, 3.4, body, 0, 0.65, 0, car);
    box(1.6, 0.6, 1.8, mat('#1b2236', { metalness: 0.8, roughness: 0.15 }), 0, 1.25, -0.2, car);
    for (const x of [-0.6, 0.6]) sphere(0.16, glow('#fff3cf', 2.2), x, 0.72, 1.72, car);
    for (const x of [-0.9, 0.9]) for (const z of [-1.1, 1.1]) cylinder(0.33, 0.33, 0.2, mat('#0c0c0e'), x, 0.33, z, car).rotation.z = Math.PI / 2;
    car.position.set(i % 2 ? 11.2 : 15, 0, -i * 31 - 20);
    scene.add(car);
    return { car, speed: 8 + (i % 3) * 3 };
  });
  let previous = 0;

  return {
    sky,
    // Slow devices swap the mirror for plain water.
    lowDetail() { mirror.visible = false; water.visible = true; },
    sun,
    setBoard(i, text) {
      const next = label(text, { width: 512, height: 256, background: '#123a6b', color: '#ffffff' });
      billboardMats[i].map.dispose();
      billboardMats[i].map = next.map;
      next.dispose();
    },
    update(distance) {
      for (const c of cars) {
        c.car.position.z += distance;
        if (c.car.position.z > 16) c.car.position.z -= 217;
      }
      for (const seg of segments) {
        seg.position.z += distance;
        if (seg.position.z > SEGMENT) seg.position.z -= SEGMENT * COUNT;
      }
    },
    animate(t) {
      const dt = Math.min(0.05, t - previous);
      previous = t;
      for (const c of cars) { c.car.position.z += c.speed * dt; if (c.car.position.z > 16) c.car.position.z -= 217; }
      mirror.material.uniforms.time.value = t;
      ripple.offset.set(t * 0.012, t * 0.03);
      floating.forEach((o, i) => { o.position.y = -1.08 + Math.sin(t * 1.5 + i) * 0.06; o.rotation.z = Math.sin(t + i) * 0.04; });
      birds.forEach(({ bird, wings }, i) => {
        bird.position.x = ((t * 2 + i * 6) % 90) - 60;
        wings.forEach((w, s) => { w.rotation.z = Math.sin(t * 6 + i) * (s ? 0.45 : -0.45); });
      });
    },
  };
}
