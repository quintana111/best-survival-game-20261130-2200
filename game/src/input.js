// Emberwild input: keyboard and mouse, read by the live loop. The world only
// ever sees a plain { mx, my, use, eat, craftFire, craftWall, aimX, aimY }
// object, so the staged screenshot scenes can drive the same step function
// with scripted input instead.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };
  const pressed = new Set(); // edge-triggered keys, consumed once per frame

  const keyName = (e) => e.key.toLowerCase();

  window.addEventListener('keydown', (e) => {
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(keyName(e))) e.preventDefault();
    if (!e.repeat) pressed.add(keyName(e));
    keys.add(keyName(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    /** Movement vector from WASD / arrows, each component in [-1, 1]. */
    move() {
      let mx = 0;
      let my = 0;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('w') || keys.has('arrowup')) my -= 1;
      if (keys.has('s') || keys.has('arrowdown')) my += 1;
      return { mx, my };
    },
    /** True once for each fresh press of `key`, then consumed. */
    takePressed(key) {
      if (pressed.has(key)) {
        pressed.delete(key);
        return true;
      }
      return false;
    },
    takeClick() {
      const c = mouse.clicked;
      mouse.clicked = false;
      return c;
    },
    mouseDown() {
      return mouse.down;
    },
    mouse() {
      return { x: mouse.x, y: mouse.y };
    },
    has(key) {
      return keys.has(key);
    },
  };
}
