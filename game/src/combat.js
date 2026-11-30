// Combat resolution between the two fighters: pushbox separation so bodies never overlap,
// and hit detection — an active hitbox overlapping the opponent's hurtbox, unless the
// opponent ducks under a high move or blocks (holding away; low moves need crouch-block).
// Clean hits trigger hitstop (both fighters freeze) and spark effects via callbacks.

import { BODY_HALF_WIDTH } from './config.js';
import { STATE } from './fighter.js';

function overlaps(a, b) {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.top < b.bottom && a.bottom > b.top;
}

/** Keep the two bodies apart: if their pushboxes overlap, shove each half the overlap. */
export function separateBodies(a, b) {
  const minGap = BODY_HALF_WIDTH * 2;
  const dx = b.x - a.x;
  const overlap = minGap - Math.abs(dx);
  if (overlap <= 0) return;
  const push = (overlap / 2) * Math.sign(dx || 1);
  a.x -= push;
  b.x += push;
}

/**
 * Resolve one frame of hits. `fx` receives {type:'hit'|'block', x, y, move, attacker} for
 * sparks and sound; `setHitstop(frames)` freezes the match clock. Returns the events list.
 */
export function resolveHits(fighters, fx, setHitstop) {
  const events = [];
  for (let i = 0; i < 2; i += 1) {
    const attacker = fighters[i];
    const defender = fighters[1 - i];
    if (attacker.moveHitDone || defender.state === STATE.KO) continue;
    const box = attacker.hitbox();
    if (!box) continue;
    const hurt = defender.hurtbox();
    if (!overlaps(box, hurt)) continue;
    attacker.moveHitDone = true;
    const move = box.move;
    // A crouching defender ducks under high moves entirely.
    if (move.height === 'high' && defender.crouching && !defender.airborne) continue;
    // Blocking: holding away on the ground (also through blockstun, so a held block
    // keeps working); low moves must be blocked crouching.
    const blocked = defender.blocking && defender.state !== STATE.ATTACK
      && (move.height !== 'low' || defender.crouching);
    defender.takeHit(move, blocked, attacker.facing);
    const contactX = defender.x - attacker.facing * BODY_HALF_WIDTH;
    const contactY = Math.max(box.top + 12, Math.min(box.bottom - 12, defender.y - defender.height * 0.62));
    setHitstop(move.hitstop);
    const event = { type: blocked ? 'block' : 'hit', x: contactX, y: contactY, move, attacker: i };
    events.push(event);
    fx(event);
  }
  return events;
}
