// Keyboard input for two players on one keyboard, plus mouse clicks for menus.
// Player 1: A/D move, W jump, S crouch, F light, G heavy, H special (hold away from the
// opponent to block). Player 2: arrow keys move/jump/crouch, K light, L heavy, ; special.
// Attack presses are buffered for a few frames so a press a hair early still comes out.

import { INPUT_BUFFER_FRAMES } from './config.js';

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  light: 'KeyK', heavy: 'KeyL', special: 'Semicolon',
};

function blankPad() {
  return {
    left: false, right: false, up: false, down: false,
    light: false, heavy: false, special: false,
    buffer: { light: 0, heavy: 0, special: 0 },
  };
}

export class Input {
  constructor(canvas) {
    this.pads = [blankPad(), blankPad()];
    this.anyPressed = false; // any key or click since last read (menus)
    this.confirmPressed = false; // Enter or an attack key since last read (menu confirm)
    this.click = null; // {x, y} in logical canvas coordinates, consumed by menus
    this.paused = false;
    this.muted = false;
    const keySets = [P1_KEYS, P2_KEYS];
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      this.anyPressed = true;
      if (e.code === 'Enter' || e.code === 'KeyF' || e.code === 'KeyG' || e.code === 'KeyH'
        || e.code === 'KeyK' || e.code === 'KeyL' || e.code === 'Semicolon') {
        this.confirmPressed = true;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') this.paused = !this.paused;
      if (e.code === 'KeyM') this.muted = !this.muted;
      for (let i = 0; i < 2; i += 1) {
        const keys = keySets[i];
        const pad = this.pads[i];
        if (e.code === keys.left) pad.left = true;
        else if (e.code === keys.right) pad.right = true;
        else if (e.code === keys.up) pad.up = true;
        else if (e.code === keys.down) pad.down = true;
        else if (e.code === keys.light) { pad.light = true; pad.buffer.light = INPUT_BUFFER_FRAMES; }
        else if (e.code === keys.heavy) { pad.heavy = true; pad.buffer.heavy = INPUT_BUFFER_FRAMES; }
        else if (e.code === keys.special) { pad.special = true; pad.buffer.special = INPUT_BUFFER_FRAMES; }
      }
    });
    window.addEventListener('keyup', (e) => {
      for (let i = 0; i < 2; i += 1) {
        const keys = keySets[i];
        const pad = this.pads[i];
        if (e.code === keys.left) pad.left = false;
        else if (e.code === keys.right) pad.right = false;
        else if (e.code === keys.up) pad.up = false;
        else if (e.code === keys.down) pad.down = false;
        else if (e.code === keys.light) pad.light = false;
        else if (e.code === keys.heavy) pad.heavy = false;
        else if (e.code === keys.special) pad.special = false;
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.click = {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
      this.anyPressed = true;
    });
  }

  /** Age the input buffers by one frame; call once per simulation step. */
  tickBuffers() {
    for (const pad of this.pads) {
      for (const key of ['light', 'heavy', 'special']) {
        if (pad.buffer[key] > 0) pad.buffer[key] -= 1;
      }
    }
  }

  /** Take a buffered attack press, if one is waiting. Returns 'light' | 'heavy' | 'special' | null. */
  takeAttack(pad) {
    for (const key of ['light', 'heavy', 'special']) {
      if (pad.buffer[key] > 0) {
        pad.buffer[key] = 0;
        return key;
      }
    }
    return null;
  }

  takeClick() {
    const click = this.click;
    this.click = null;
    return click;
  }

  takeAnyPressed() {
    const was = this.anyPressed;
    this.anyPressed = false;
    return was;
  }

  takeConfirm() {
    const was = this.confirmPressed;
    this.confirmPressed = false;
    return was;
  }
}

/** A pad-shaped object for the AI and for scripted screenshot scenes. */
export function scriptedPad() {
  return blankPad();
}
