// All gameplay tuning lives here.
export const CONFIG = {
  lanes: [-3, 0, 3],
  roadLimit: 4,
  baseSpeed: 16,       // world units per second (shown as km/h x 2.4)
  boostSpeed: 30,
  loadSlowdown: 3,
  steerSpeed: 7,
  steerResponse: 9,
  maxPassengers: 8,
  barricadeLimit: 4,   // police only penalise above this
  farePerRider: 10,
  boostSeconds: 5,
  flipAngle: Math.PI / 4, // 45 degrees
};

export const STOP_NAMES = ['Golghar', 'NIT Ghat', 'Patna Junction'];
