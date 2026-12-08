// Harbor Lights Soccer — keyboard and mouse input.
// One job: turn raw key and pointer events into one tidy input state the
// game loop reads every frame. Nothing here knows about soccer rules.

const MOVE_KEYS = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set(); // edge-triggered: cleared once per frame
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault(); // keep the page from scrolling on arrows/space
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function canvasPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function onPointerMove(event) {
    mouse = { ...mouse, ...canvasPosition(event) };
  }

  function onPointerDown(event) {
    const pos = canvasPosition(event);
    mouse = { ...mouse, ...pos, clicked: true, clickX: pos.x, clickY: pos.y };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // A unit movement vector from WASD / arrow keys, or (0, 0).
    moveVector() {
      let x = 0;
      let y = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
      if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },

    get sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },

    // True once, on the frame the key went down.
    wasPressed(code) {
      return pressed.has(code);
    },

    get mousePosition() {
      return { x: mouse.x, y: mouse.y };
    },

    // True once, on the frame the canvas was clicked. Cleared per frame.
    consumeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },

    // The game loop calls this after reading the frame's input.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
