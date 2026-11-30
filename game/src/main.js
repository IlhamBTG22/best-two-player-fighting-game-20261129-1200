// Clash Forge bootstrap: wires the canvas, input, sound and the fixed-step game loop.
// The simulation always advances in exact 1/60s steps (accumulator over rAF timestamps),
// so play is identical on any refresh rate. With ?shot=cover|action|special|ko the game
// stages a deterministic screenshot scene instead of starting the loop, renders one
// frame and flags window.__shotReady for the screenshot tool.

import { STEP } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Game } from './game.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');

const input = new Input(canvas);
const sfx = new Sfx();
const game = new Game(sfx, seed);

// Audio may only start after a user gesture.
window.addEventListener('pointerdown', () => sfx.ensure(), { once: true });
window.addEventListener('keydown', () => sfx.ensure(), { once: true });

if (shot) {
  stageShot(shot, game, input);
  game.render(ctx, false);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  let lastStatus = '';
  const frame = (now) => {
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      if (!input.paused) game.update(input);
      acc -= STEP;
    }
    game.render(ctx, input.paused);
    if (game.statusLine !== lastStatus) {
      lastStatus = game.statusLine;
      statusEl.textContent = lastStatus;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
