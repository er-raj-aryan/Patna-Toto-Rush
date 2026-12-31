const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const GAME_KEYS = [...LEFT, ...RIGHT, 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'Space'];

export function createInput(onHorn) {
  const keys = new Set();
  const touch = { left: false, right: false, gas: false, brake: false };

  window.addEventListener('keydown', (e) => {
    if (!GAME_KEYS.includes(e.code)) return;
    // Leave Space and arrows alone on the menu so the Start button stays usable.
    if (!document.getElementById('overlay').hidden) return;
    e.preventDefault();
    keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) onHorn();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  for (const side of ['left', 'right', 'gas', 'brake']) {
    const button = document.getElementById(`btn-${side}`);
    const set = (down) => { touch[side] = down; button.classList.toggle('down', down); };
    button.addEventListener('pointerdown', (e) => { e.preventDefault(); button.setPointerCapture(e.pointerId); set(true); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => set(false));
  }
  document.getElementById('btn-horn').addEventListener('pointerdown', (e) => { e.preventDefault(); onHorn(); });
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  const clear = () => { keys.clear(); touch.left = touch.right = touch.gas = touch.brake = false; };
  window.addEventListener('blur', clear);

  return {
    clear,
    throttle() {
      const gas = touch.gas || keys.has('ArrowUp') || keys.has('KeyW');
      const brake = touch.brake || keys.has('ArrowDown') || keys.has('KeyS');
      return Number(gas) - Number(brake);
    },
    steer() {
      const left = touch.left || LEFT.some((k) => keys.has(k));
      const right = touch.right || RIGHT.some((k) => keys.has(k));
      return Number(right) - Number(left);
    },
  };
}
