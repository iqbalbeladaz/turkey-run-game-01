// Keyboard and mouse, read the same way every frame: WASD or arrows steer the turkey,
// a mouse click sets a walk target the turkey follows until a key takes over, Space
// dashes, P pauses, M mutes, Enter/Space/click confirms on menus.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let clickTarget = null;
  let queued = 0;
  let lastClick = null;

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ' || k === 'enter') queued |= ACTION_CONFIRM;
    if (k === 'p' || k === 'escape') queued |= ACTION_PAUSE;
    if (k === 'shift') queued |= ACTION_DASH;
    if (k === 'm') queued |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    lastClick = { x, y };
    clickTarget = { x, y };
    queued |= ACTION_CONFIRM;
  });

  function keyDirection() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  return {
    /** One-shot actions since the last read (confirm, pause, dash, mute). */
    takeActions() {
      const out = queued;
      queued = 0;
      return out;
    },
    /**
     * Where the turkey should walk this frame: keys win over the mouse; the mouse target
     * is followed until the turkey arrives, then forgotten.
     */
    moveTarget(turkey) {
      const kd = keyDirection();
      if (kd) {
        clickTarget = null;
        return { x: turkey.x + kd.x * 60, y: turkey.y + kd.y * 60, key: kd, fromClick: false };
      }
      if (clickTarget) {
        const dx = clickTarget.x - turkey.x;
        const dy = clickTarget.y - turkey.y;
        if (Math.hypot(dx, dy) < 8) {
          clickTarget = null;
          return null;
        }
        const len = Math.hypot(dx, dy);
        return { x: clickTarget.x, y: clickTarget.y, key: { x: dx / len, y: dy / len }, fromClick: true };
      }
      return null;
    },
    /** The last click point (menus use it for buttons); consumed on read. */
    takeClick() {
      const c = lastClick;
      lastClick = null;
      return c;
    },
    clearTarget() {
      clickTarget = null;
    },
  };
}
