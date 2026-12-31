// Two computer-driven totos that race you for riders and fares.
import { CONFIG } from './config.js';
import { createToto } from './toto.js';

const DRIVERS = [
  { name: 'मुन्ना', color: '#1f6fd1', lane: -3, gap: 10, pace: 1.0 },
  { name: 'पिंटू', color: '#c22f3d', lane: 3, gap: 18, pace: 1.04 },
];

export function createRivals(scene) {
  const rivals = DRIVERS.map((d) => {
    const toto = createToto({ color: d.color, light: false });
    scene.add(toto.group);
    return { ...d, toto };
  });
  let time = 0;

  function reset() {
    time = 0;
    for (const r of rivals) {
      Object.assign(r, { ahead: r.gap, x: r.lane, target: r.lane, riders: 0, fare: 0, score: 0, speed: CONFIG.baseSpeed });
      r.toto.setPassengers(0);
      r.toto.group.position.set(r.x, 0, -r.ahead);
      r.toto.group.visible = true;
    }
  }

  return {
    reset,
    list: rivals,
    // Returns events for the game: a rival stealing riders, or bumping the player.
    update(dt, playerDistance, playerX, items) {
      const events = [];
      time += dt;
      rivals.forEach((r, i) => {
        // Speed up and ease off in bursts, and stay close enough to be a race.
        let want = CONFIG.baseSpeed * r.pace * (1 + Math.sin(time * 0.45 + i * 2.6) * 0.22);
        if (r.ahead > 35) want *= 0.75;
        if (r.ahead < -12) want *= 1.35;
        r.speed += (want - r.speed) * Math.min(1, dt);
        r.ahead += r.speed * dt - playerDistance;
        const z = -r.ahead;

        const inFront = items.filter((it) => !it.used && it.mesh.position.z < z && it.mesh.position.z > z - 28);
        const stop = inFront.find((it) => it.type === 'stop');
        const danger = inFront.find((it) => it.type === 'hit' && it.mesh.position.z > z - 10 && Math.abs(it.mesh.position.x - r.target) < 1.8);
        if (danger) r.target = CONFIG.lanes.find((l) => Math.abs(l - danger.mesh.position.x) > 2) ?? r.target;
        else if (stop) r.target = stop.mesh.position.x;
        const before = r.x;
        r.x += Math.max(-4 * dt, Math.min(4 * dt, r.target - r.x));

        for (const it of items) {
          if (Math.abs(it.mesh.position.z - z) > 3) continue;
          if (it.type === 'stop' && !it.used && r.riders < CONFIG.maxPassengers && Math.abs(it.mesh.position.x - r.x) < 1.6) {
            const taken = Math.min(it.count, CONFIG.maxPassengers - r.riders);
            for (let n = 0; n < taken; n++) r.fare += CONFIG.farePerRider * (1 + ++r.riders);
            it.used = true;
            it.mesh.userData.riders?.forEach((p) => { p.visible = false; });
            r.toto.setPassengers(r.riders);
            events.push({ type: 'stolen', name: r.name });
          } else if (it.type === 'drop' && r.riders) {
            r.score += r.fare;
            r.fare = r.riders = 0;
            r.toto.setPassengers(0);
          }
        }

        r.toto.group.position.set(r.x, 0, z);
        r.toto.group.visible = z < 6 && z > -140;
        r.toto.animate(dt, r.speed * dt, 0, dt ? (r.x - before) / dt : 0, false);

        if (dt && Math.abs(z) < 2.3 && Math.abs(r.x - playerX) < 1.7) {
          events.push({ type: 'hit', kind: 'rival', x: r.x });
          r.ahead += r.ahead >= 0 ? 1.5 : -1.5; // bounce apart
        }
      });
      return events;
    },
  };
}
