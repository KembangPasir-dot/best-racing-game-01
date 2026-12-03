// input.js — keyboard state for driving. Arrows and WASD both work; Enter
// starts the race, R restarts after a finish, M toggles sound. Clicking the
// canvas also starts, so the game is playable with keyboard and mouse.

export function makeInput(canvas) {
  const keys = {};
  const state = {
    up: false, down: false, left: false, right: false,
    startPressed: false, restartPressed: false, mutePressed: false,
    anyKey: false,
  };

  function refresh() {
    state.up = !!(keys.ArrowUp || keys.KeyW);
    state.down = !!(keys.ArrowDown || keys.KeyS);
    state.left = !!(keys.ArrowLeft || keys.KeyA);
    state.right = !!(keys.ArrowRight || keys.KeyD);
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'Enter' || e.code === 'Space') state.startPressed = true;
      if (e.code === 'KeyR') state.restartPressed = true;
      if (e.code === 'KeyM') state.mutePressed = true;
    }
    keys[e.code] = true;
    state.anyKey = true;
    refresh();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    refresh();
  });
  canvas.addEventListener('mousedown', () => { state.startPressed = true; state.anyKey = true; });

  // One-shot flags, consumed by the game loop each frame.
  state.consume = function (name) {
    const v = state[name];
    state[name] = false;
    return v;
  };
  return state;
}
