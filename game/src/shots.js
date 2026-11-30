// Deterministic screenshot scenes behind ?shot=cover|action|special|ko&seed=n. Each scene
// drives the real simulation with scripted pads for a fixed number of steps, so the frame
// is exactly what the game itself renders — same seed, same frame, every time.

import { PHASE, MODE } from './config.js';
import { STATE } from './fighter.js';
import { scriptedPad } from './input.js';

function stepN(game, input, n) {
  for (let i = 0; i < n; i += 1) game.update(input);
}

/** Walk both fighters toward each other until they are `gap` px apart. */
function closeDistance(game, input, gap) {
  for (let i = 0; i < 400; i += 1) {
    const [a, b] = game.fighters;
    if (Math.abs(b.x - a.x) <= gap) break;
    input.pads[0].right = true;
    input.pads[1].left = true;
    game.update(input);
  }
  input.pads[0].right = false;
  input.pads[1].left = false;
}

function press(input, idx, attack) {
  input.pads[idx].buffer[attack] = 9;
}

/**
 * Stage the named scene on a fresh game and leave it ready to render one frame.
 * The game must already exist (constructed with the seed); input is the real Input
 * instance whose pads we drive directly.
 */
export function stageShot(name, game, input) {
  game.startMatch(MODE.VERSUS_2P);
  // Skip the versus card into the intro.
  game.phase = PHASE.INTRO;
  game.phaseTime = 0;

  if (name === 'cover') {
    // Round intro: both fighters in stance, full health bars, ROUND 1 banner.
    stepN(game, input, 34);
    return;
  }

  // All other scenes start from the fight.
  game.phase = PHASE.FIGHT;
  game.phaseTime = 0;

  if (name === 'action') {
    // Trade blows for a while so health bars show damage, then land a heavy hit and
    // freeze on the contact frame with sparks in the air.
    closeDistance(game, input, 150);
    press(input, 0, 'light');
    stepN(game, input, 26);
    press(input, 1, 'light');
    stepN(game, input, 26);
    press(input, 0, 'heavy');
    // Step until the hit connects (defender enters hitstun), then a couple more frames
    // so the sparks are mid-flight but hitstop still holds the pose.
    for (let i = 0; i < 40; i += 1) {
      game.update(input);
      if (game.fighters[1].state === STATE.HIT) break;
    }
    stepN(game, input, 2);
    return;
  }

  if (name === 'special') {
    // Grom's Faultline Slam at close range, caught on its active frames with the wave.
    closeDistance(game, input, 190);
    press(input, 1, 'special');
    for (let i = 0; i < 60; i += 1) {
      game.update(input);
      if (game.fighters[0].state === STATE.HIT) break;
    }
    stepN(game, input, 2);
    return;
  }

  if (name === 'ko') {
    // Bring Grom to a sliver of health, land the final blow, and show the KO banner
    // with the winner standing over the fallen fighter.
    closeDistance(game, input, 150);
    game.fighters[1].health = 40;
    game.ghost[1] = 40;
    press(input, 0, 'heavy');
    for (let i = 0; i < 60; i += 1) {
      game.update(input);
      if (game.phase === PHASE.ROUND_END) break;
    }
    stepN(game, input, 26);
    return;
  }

  // Unknown scene: fall back to the cover staging.
  stepN(game, input, 34);
}

export { scriptedPad };
