import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Shared geometry and material caches keep memory flat during endless spawning.
const geometries = new Map();
const materials = new Map();

function geometry(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}

export function mat(color, options = {}) {
  const key = color + JSON.stringify(options);
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...options }));
  return materials.get(key);
}

// Clearcoat adds a lacquer layer over the paint.
export function paint(color) {
  const key = `paint${color}`;
  if (!materials.has(key)) materials.set(key, new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }));
  return materials.get(key);
}
export const metal = (color) => mat(color, { roughness: 0.25, metalness: 0.9 });
export const glow = (color, intensity = 1) => mat(color, { emissive: color, emissiveIntensity: intensity * 1.6 });

export function place(geo, material, x = 0, y = 0, z = 0, parent) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = !material.transparent;
  mesh.receiveShadow = true;
  parent?.add(mesh);
  return mesh;
}

// Boxes get rounded edges so they catch light like real objects.
export const box = (w, h, d, material, x, y, z, parent) =>
  place(geometry(`b${w},${h},${d}`, () => {
    const min = Math.min(w, h, d);
    return min < 0.1 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(0.12, min * 0.25));
  }), material, x, y, z, parent);

export const cylinder = (rt, rb, h, material, x, y, z, parent, segments = 18) =>
  place(geometry(`c${rt},${rb},${h},${segments}`, () => new THREE.CylinderGeometry(rt, rb, h, segments)), material, x, y, z, parent);

export const sphere = (r, material, x, y, z, parent) =>
  place(geometry(`s${r}`, () => new THREE.SphereGeometry(r, 18, 12)), material, x, y, z, parent);

export const capsule = (r, length, material, x, y, z, parent) =>
  place(geometry(`k${r},${length}`, () => new THREE.CapsuleGeometry(r, length, 4, 10)), material, x, y, z, parent);

export const torus = (r, tube, material, x, y, z, parent, arc = Math.PI * 2) =>
  place(geometry(`t${r},${tube},${arc}`, () => new THREE.TorusGeometry(r, tube, 10, 24, arc)), material, x, y, z, parent);

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function label(text, { width = 512, height = 128, background = '#1c1233', color = '#ffd23f' } = {}) {
  const map = canvasTexture(width, height, (g) => {
    g.fillStyle = background;
    g.fillRect(0, 0, width, height);
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.strokeRect(8, 8, width - 16, height - 16);
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lines = text.split('\n');
    const size = Math.floor(height / (lines.length + 1));
    lines.forEach((line, i) => {
      g.font = `800 ${size}px "Noto Sans Devanagari", system-ui, sans-serif`;
      g.fillText(line, width / 2, (height * (i + 1)) / (lines.length + 1), width - 40);
    });
  });
  return new THREE.MeshBasicMaterial({ map });
}
