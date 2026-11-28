// input.js — keyboard and pointer input for Turkey Run.
//
// Held keys give a vertical intention (jump, released to fall) and a one-shot queue for start,
// restart and pause, so a press between two frames is never lost and never counted twice. The
// canvas is a pointer target too: a click jumps, a right-click (or the pointer held low) slides.

import { PLAYER } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['ArrowUp', 'KeyW', 'Space']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let jumpHeld = false;
  let slideHeld = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (LEFT.has(event.code) || RIGHT.has(event.code) || JUMP.has(event.code) || SLIDE.has(event.code)) event.preventDefault();
      return;
    }
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (JUMP.has(event.code)) jumpHeld = true;
    else if (SLIDE.has(event.code)) slideHeld = true;
    else if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (JUMP.has(event.code)) jumpHeld = false;
    else if (SLIDE.has(event.code)) slideHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    jumpHeld = false;
    slideHeld = false;
  });

  target.addEventListener('pointerdown', (event) => {
    if (event.button === 2) {
      slideHeld = true;
    } else {
      jumpHeld = true;
      actions |= ACTION_CONFIRM;
    }
    event.preventDefault();
  });
  target.addEventListener('pointerup', () => {
    jumpHeld = false;
    slideHeld = false;
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** The lateral steering the turkey weaves with: -1 left, 1 right, 0 neither or both. */
    steer() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Whether the player is asking to leave the ground this step. */
    jump() {
      return jumpHeld;
    },
    /** How deep the player wants to crouch, in pixels (0 standing, PLAYER.height prone). */
    crouch() {
      return slideHeld ? PLAYER.height - PLAYER.slideHeight : 0;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
