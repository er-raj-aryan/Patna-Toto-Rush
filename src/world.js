import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
        vec3 c = mix(vec3(1.0,0.42,0.16), vec3(0.72,0.16,0.27), smoothstep(0.0,0.14,h));
        c = mix(c, vec3(0.045,0.028,0.16), smoothstep(0.1,0.55,h));
        vec3 sunDir = normalize(vec3(-0.34,0.1,-0.93));
        float s = max(dot(normalize(d), sunDir), 0.0);
        c += vec3(1.0,0.45,0.12) * pow(s, 24.0) * 0.4;
        vec2 p = d.xz / (h + 0.12);
        float cloud = noise(p*vec2(1.2,3.5))*0.65 + noise(p*vec2(3.0,9.0))*0.35;
        float cover = smoothstep(0.52,0.8,cloud) * smoothstep(0.02,0.12,h) * (1.0 - smoothstep(0.35,0.6,h));
        c = mix(c, vec3(1.0,0.46,0.34), cover * 0.7);
        c = mix(c, vec3(1.6,1.05,0.42), smoothstep(0.9988,0.9993,s));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), material);
}

// River on the left (-X), city on the right (+X).
export function createWorld(scene, renderer) {
  scene.fog = new THREE.Fog('#c9675f', 70, 230);
  const sky = skyDome();

  // Reflections come from the same sunset sky.
  const envScene = new THREE.Scene();
  envScene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02, 0.1, 500).texture;
  scene.environmentIntensity = 0.7;
  pmrem.dispose();
  scene.add(sky);

  scene.add(new THREE.HemisphereLight('#ffc9a0', '#32264f', 1.1));
  const sun = new THREE.DirectionalLight('#ffab66', 2.6);
  sun.position.set(-14, 12, -10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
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
    mat('#3d3560', { roughness: 0.12, metalness: 0.75, normalMap: ripple, envMapIntensity: 1.0 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(-207.5, -1.2, -200);
  scene.add(water);

  // Floating diyas and country boats
  const floating = [];
  for (let i = 0; i < 36; i++) {
    const diya = new THREE.Group();
    cylinder(0.22, 0.12, 0.12, mat('#8a4a24'), 0, 0, 0, diya);
    sphere(0.09, glow('#ffb02e', 2.5), 0, 0.14, 0, diya);
    diya.position.set(-9 - Math.random() * 22, -1.1, -Math.random() * 150);
    scene.add(diya);
    floating.push(diya);
  }
  for (let i = 0; i < 3; i++) {
    const boat = new THREE.Group();
    sphere(1, mat('#4a2c1a'), 0, 0, 0, boat).scale.set(0.8, 0.35, 2.6);
    cylinder(0.05, 0.05, 2.6, mat('#2a1a10'), 0, 1.3, 0, boat);
    box(0.04, 1.3, 1.4, mat(['#d9472b', '#e8a33a', '#2f8f7a'][i]), 0, 1.7, 0.7, boat);
    boat.position.set(-18 - i * 9, -1, -35 - i * 45);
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
  const road = new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.62, metalness: 0.15 });

  const billboardMats = BILLBOARDS.map((t, i) =>
    label(t, { width: 512, height: 256, background: ['#a8241f', '#0f5e52', '#33308c', '#93500a'][i % 4], color: '#fff2cf' }));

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
    // Riverside promenade, ghat wall and railing
    box(2, 0.6, SEGMENT, mat('#b9a487', { roughness: 0.9 }), -6.5, -0.3, 0, seg);
    box(0.5, 1.4, SEGMENT, mat('#7a6857'), -7.7, -0.9, 0, seg);
    for (const y of [0.9, 0.55]) box(0.08, 0.08, SEGMENT, metal('#d9d2c0'), -7.3, y, 0, seg);
    for (let i = 0; i < 20; i++) cylinder(0.05, 0.07, 0.95, metal('#d9d2c0'), -7.3, 0.45, -19 + i * 2, seg, 8);
    box(30, 0.5, SEGMENT, mat('#4d6b3f', { roughness: 1 }), 20.5, -0.35, 0, seg);
    // Streetlamps with light pools
    for (const [x, z, dir] of [[-5.9, -10, 1], [5.9, 10, -1]]) {
      cylinder(0.07, 0.13, 5, metal('#3b3b48'), x, 2.5, z, seg, 8);
      box(1.3, 0.09, 0.09, metal('#3b3b48'), x + dir * 0.6, 5, z, seg);
      sphere(0.2, glow('#ffd985', 2.2), x + dir * 1.2, 4.88, z, seg);
    }
    // Bunting between the lamps and the trees
    for (let i = 0; i < 14; i++) box(0.04, 0.35, 0.3, mat(['#ff7a00', '#f5f5f5', '#1f9d55', '#e5484d'][i % 4]), 6.6, 3.6 - Math.sin((i / 13) * Math.PI) * 0.5, -8 + i * 1.3, seg);
    // Billboard
    for (const z of [-5.6, -2.4]) box(0.18, 3, 0.18, metal('#3b3b48'), 10, 1.5, z, seg);
    // Buildings with lit windows, parapets and water tanks
    const tones = ['#c9744f', '#c2ab7c', '#7584ab', '#a85a76'];
    for (let i = 0; i < 4; i++) {
      const h = 3 + ((s * 7 + i * 5) % 6);
      const z = -15 + i * 10;
      const x = 17 + ((i + s) % 3) * 2;
      box(5, h, 6, mat(tones[(s + i) % 4], { roughness: 0.9 }), x, h / 2, z, seg);
      box(5.3, 0.25, 6.3, mat('#e8dcc6'), x, h + 0.1, z, seg);
      cylinder(0.6, 0.6, 0.9, mat('#1e1e24'), x, h + 0.7, z + 1.5, seg);
      for (let f = 1; f < h - 0.5; f += 1.4) for (let w = -2; w <= 2; w += 1.3) {
        const lit = (Math.round(f * 3 + w * 5) + i + s) % 3 !== 0;
        box(0.08, 0.7, 0.7, lit ? glow('#ffc978', 0.55) : mat('#26213a', { metalness: 0.8, roughness: 0.2 }), x - 2.52, f, z + w, seg);
      }
      // Leafy tree
      cylinder(0.13, 0.22, 1.8, mat('#5b3d27'), 7.6, 0.9, z + 4, seg, 8);
      for (const [dx, dy, dz, r] of [[0, 2.3, 0, 0.9], [0.5, 1.9, 0.3, 0.6], [-0.5, 2, -0.2, 0.65], [0.1, 3, 0.1, 0.55]]) {
        sphere(r, mat((i + s) % 2 ? '#2f7d42' : '#3f8c3a', { roughness: 1 }), 7.6 + dx, dy, z + 4 + dz, seg);
      }
    }
    bake(seg);
    const board = place(new THREE.PlaneGeometry(5.6, 2.8), billboardMats[s], 9.88, 4.2, -4, seg);
    board.rotation.y = -Math.PI / 2 + 0.55; // angled toward the driver
    seg.add(...deck.children);
    scene.add(seg);
    segments.push(seg);
  }

  return {
    sun,
    update(distance) {
      for (const seg of segments) {
        seg.position.z += distance;
        if (seg.position.z > SEGMENT) seg.position.z -= SEGMENT * COUNT;
      }
    },
    animate(t) {
      ripple.offset.set(t * 0.012, t * 0.03);
      floating.forEach((o, i) => { o.position.y = -1.08 + Math.sin(t * 1.5 + i) * 0.06; o.rotation.z = Math.sin(t + i) * 0.04; });
      birds.forEach(({ bird, wings }, i) => {
        bird.position.x = ((t * 2 + i * 6) % 90) - 60;
        wings.forEach((w, s) => { w.rotation.z = Math.sin(t * 6 + i) * (s ? 0.45 : -0.45); });
      });
    },
  };
}
