// Depth of field, warm grade, planar water reflection, tyre splashes and headlight beams.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const UV_VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// Blurs by real distance, so the Toto, the road and the billboard stay sharp.
export function depthOfFieldPass(camera) {
  const pass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, texel: { value: new THREE.Vector2() }, near: { value: camera.near }, far: { value: camera.far } },
    vertexShader: UV_VERTEX,
    fragmentShader: `
      uniform sampler2D tDiffuse, tDepth; uniform vec2 texel; uniform float near, far; varying vec2 vUv;
      void main(){
        float z = texture2D(tDepth, vUv).x * 2.0 - 1.0;
        float dist = 2.0 * near * far / (far + near - z * (far - near));
        float radius = smoothstep(34.0, 130.0, dist) * (1.0 - step(350.0, dist)) * 2.8; // sky and stars stay crisp
        vec4 sum = texture2D(tDiffuse, vUv);
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * radius;
          sum += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * texel);
        }
        gl_FragColor = sum / 13.0;
      }`,
  });
  const render = pass.render.bind(pass);
  pass.render = (renderer, writeBuffer, readBuffer, ...rest) => {
    pass.uniforms.tDepth.value = readBuffer.depthTexture;
    pass.uniforms.texel.value.set(1 / readBuffer.width, 1 / readBuffer.height);
    render(renderer, writeBuffer, readBuffer, ...rest);
  };
  return pass;
}

export const warmGradePass = () => new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: UV_VERTEX,
  fragmentShader: `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.1);
      c *= mix(vec3(0.95, 0.96, 1.06), vec3(1.08, 1.01, 0.9), smoothstep(0.1, 0.8, l)); // cool shadows, warm light
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
      gl_FragColor = vec4(c, 1.0);
    }`,
});

// A true mirror of the scene, bent by the ripple normal map.
export function createReflectiveWater(ripple) {
  const water = new Reflector(new THREE.PlaneGeometry(400, 800), {
    textureWidth: 512,
    textureHeight: 512,
    shader: {
      name: 'GangaWater',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tNormal: { value: null }, time: { value: 0 } },
      vertexShader: `
        uniform mat4 textureMatrix; varying vec4 vMirror; varying vec3 vWorld;
        void main(){ vMirror = textureMatrix * vec4(position, 1.0); vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 color; uniform sampler2D tDiffuse, tNormal; uniform float time; varying vec4 vMirror; varying vec3 vWorld;
        void main(){
          vec2 p = vWorld.xz * 0.075;
          vec2 n = texture2D(tNormal, p + vec2(time * 0.012, time * 0.03)).xy + texture2D(tNormal, p * 0.43 - vec2(time * 0.017, 0.0)).xy - 1.0;
          vec4 uv = vMirror; uv.xy += n * 0.035 * uv.w;
          vec3 mirror = texture2DProj(tDiffuse, uv).rgb;
          float fresnel = pow(1.0 - max(normalize(cameraPosition - vWorld).y, 0.0), 3.0);
          vec3 c = mix(color, mirror, 0.3 + 0.6 * fresnel);
          c = mix(c, vec3(0.012, 0.009, 0.019), smoothstep(90.0, 260.0, distance(cameraPosition, vWorld)));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
    color: '#060b18',
  });
  water.material.uniforms.tNormal.value = ripple;
  water.rotation.x = -Math.PI / 2;
  water.position.set(-207.5, -1.2, -200);
  return water;
}

export function createSplashes(scene) {
  const count = 260;
  const position = new Float32Array(count * 3).fill(-50);
  const velocity = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const g = dot.getContext('2d');
  const fade = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 32, 32);
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), color: '#ffe2cc', size: 0.13, transparent: true, opacity: 0.7, depthWrite: false }));
  points.frustumCulled = false;
  scene.add(points);
  let next = 0, owed = 0;

  return function update(dt, speed, x) {
    owed += dt * Math.max(0, speed - 4) * 14; // faster means more spray
    for (; owed >= 1; owed--) {
      const i = next = (next + 1) % count;
      const side = i % 2 ? 1 : -1;
      position.set([x + side * 0.86 + (Math.random() - 0.5) * 0.2, 0.08, 1.15], i * 3);
      velocity.set([side * Math.random() * 1.6, 0.8 + Math.random() * 2, speed * (0.15 + Math.random() * 0.25)], i * 3);
      life[i] = 0.45;
    }
    for (let i = 0; i < count; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      velocity[i * 3 + 1] -= 9 * dt;
      for (let k = 0; k < 3; k++) position[i * 3 + k] += velocity[i * 3 + k] * dt;
      if (life[i] <= 0) position[i * 3 + 1] = -50;
    }
    geometry.attributes.position.needsUpdate = true;
  };
}

// Soft additive cone that reads as light hanging in evening haze.
export function headlightBeam() {
  const length = 9;
  const geometry = new THREE.ConeGeometry(1.1, length, 24, 1, true);
  geometry.translate(0, -length / 2, 0);
  geometry.rotateX(Math.PI / 2 - 0.09); // apex at the lamp, opening forward and slightly down
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec3 n, v; varying float along;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = -mv.xyz;
        along = clamp(-position.z / ${length.toFixed(1)}, 0.0, 1.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 n, v; varying float along;
      void main(){ float edge = pow(abs(dot(normalize(n), normalize(v))), 1.6);
        gl_FragColor = vec4(1.0, 0.86, 0.55, 0.2 * edge * pow(1.0 - along, 1.7)); }`,
  });
  return new THREE.Mesh(geometry, material);
}

// Fireworks over the river and sparks on impact.
export function createFireworks(scene) {
  const count = 900;
  const position = new Float32Array(count * 3).fill(-90);
  const colors = new Float32Array(count * 3);
  const velocity = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  points.frustumCulled = false;
  scene.add(points);
  let next = 0;

  function burst(x, y, z, hex, n = 110, power = 7) {
    const color = new THREE.Color(hex).multiplyScalar(2.4);
    for (let k = 0; k < n; k++) {
      const i = next = (next + 1) % count;
      const v = new THREE.Vector3().randomDirection().multiplyScalar(power * (0.4 + Math.random() * 0.6));
      position.set([x, y, z], i * 3);
      velocity.set([v.x, v.y, v.z], i * 3);
      colors.set([color.r, color.g, color.b], i * 3);
      life[i] = 0.7 + Math.random() * 0.7;
    }
  }

  return {
    burst,
    celebrate() {
      ['#ff7a1a', '#ffffff', '#18e05a'].forEach((c, i) => burst(-12 + i * 11, 10 + Math.random() * 4, -38 - i * 6, c));
    },
    update(dt) {
      for (let i = 0; i < count; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        velocity[i * 3 + 1] -= 5 * dt;
        for (let k = 0; k < 3; k++) position[i * 3 + k] += velocity[i * 3 + k] * dt;
        if (life[i] <= 0) position[i * 3 + 1] = -90;
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}
