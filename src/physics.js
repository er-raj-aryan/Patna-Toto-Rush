// Body roll as a damped spring. Pure functions so they can be unit tested.
import { CONFIG } from './config.js';

export function createTiltState() {
  return { angle: 0, velocity: 0, flipped: false };
}

// Angle the body settles at while a steer key is held.
export function steadyTilt(passengers) {
  const degrees = 8 + passengers * 5; // empty 8°, 4 riders 28°, 8 riders 48°
  return (degrees * Math.PI) / 180;
}

export function stepTilt(state, steer, passengers, dt, invincible = false) {
  const stiffness = 22 - passengers * 1.6;  // heavier = lazier spring
  const damping = 6.5 - passengers * 0.45;  // heavier = more wobble
  // steer > 0 is a right turn, and the body rolls outward (left).
  const target = -steer * steadyTilt(passengers);
  state.velocity += (stiffness * (target - state.angle) - damping * state.velocity) * dt;
  state.angle += state.velocity * dt;
  if (Math.abs(state.angle) >= CONFIG.flipAngle) {
    if (invincible) {
      state.angle = Math.sign(state.angle) * CONFIG.flipAngle * 0.95;
      state.velocity = 0;
    } else {
      state.flipped = true;
    }
  }
  return state;
}
