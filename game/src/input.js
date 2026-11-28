// Keyboard and pointer input. Held keys give jump/slide; one-shot presses (start,
// restart, pause, mute) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.
export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(target) {
  let slideHeld = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP | ACTION_CONFIRM;
    } else if (SLIDE_KEYS.has(event.code)) {
      slideHeld = true;
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SLIDE_KEYS.has(event.code)) slideHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    slideHeld = false;
  });
  // A click or tap jumps (and starts / restarts the game, like Space).
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  });

  return {
    /** True while a slide key is held down. */
    sliding() {
      return slideHeld;
    },
    /**
     * Take and clear the queued one-shot actions, except a jump: the loop reads a
     * jump separately, so starting the game with Space never eats the first jump.
     */
    takeActions() {
      const taken = actions & ~ACTION_JUMP;
      actions &= ACTION_JUMP;
      return taken;
    },
    /** Take and clear a queued jump, if one was pressed since the last step. */
    takeJump() {
      const jumped = Boolean(actions & ACTION_JUMP);
      actions &= ~ACTION_JUMP;
      return jumped;
    },
  };
}
