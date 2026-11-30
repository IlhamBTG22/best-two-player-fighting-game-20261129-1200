// One fighter's body and state machine: position, velocity, facing, health and the current
// action (idle, walk, jump, crouch, attack, hitstun, blockstun, knocked out). Combat rules
// that involve both fighters live in combat.js; this file only moves one body.

import {
  BODY_HALF_WIDTH, BODY_HEIGHT, CROUCH_HEIGHT, FLOOR_Y, GRAVITY, JUMP_VELOCITY,
  STAGE_LEFT, STAGE_RIGHT, STEP,
} from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  CROUCH: 'crouch',
  JUMP: 'jump',
  ATTACK: 'attack',
  HIT: 'hit',
  BLOCK: 'block',
  KO: 'ko',
  WIN: 'win',
};

export class Fighter {
  constructor(def, startX, facing) {
    this.def = def;
    this.reset(startX, facing);
  }

  reset(startX, facing) {
    this.x = startX; // centre line
    this.y = FLOOR_Y; // feet
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left
    this.health = this.def.health;
    this.state = STATE.IDLE;
    this.stateTime = 0; // frames in the current state
    this.move = null; // move table entry while attacking
    this.moveFrame = 0;
    this.moveHitDone = false; // this swing already connected (or whiffed past)
    this.stun = 0; // frames of hitstun/blockstun left
    this.specialCooldown = 0;
    this.flash = 0; // white flash frames after being hit
    this.animTime = 0; // free-running animation clock (frames)
    this.blocking = false; // holding away this frame (set by update)
    this.crouching = false;
  }

  get airborne() {
    return this.y < FLOOR_Y - 0.5;
  }

  get height() {
    return this.crouching && !this.airborne ? CROUCH_HEIGHT : BODY_HEIGHT;
  }

  /** The rectangle other fighters' attacks must overlap: x1..x2, top..feet. */
  hurtbox() {
    return {
      x1: this.x - BODY_HALF_WIDTH,
      x2: this.x + BODY_HALF_WIDTH,
      top: this.y - this.height,
      bottom: this.y,
    };
  }

  /** The rectangle this fighter's current attack covers, or null outside its active frames. */
  hitbox() {
    if (this.state !== STATE.ATTACK || !this.move) return null;
    const m = this.move;
    if (this.moveFrame < m.startup || this.moveFrame >= m.startup + m.active) return null;
    const front = this.x + this.facing * BODY_HALF_WIDTH;
    const far = front + this.facing * m.reach;
    const reachTop = m.height === 'low' ? this.y - 70 : m.height === 'high' ? this.y - this.height - 6 : this.y - this.height + 18;
    const reachBottom = m.height === 'low' ? this.y : this.y - 40;
    return {
      x1: Math.min(front, far),
      x2: Math.max(front, far),
      top: reachTop,
      bottom: reachBottom,
      move: m,
    };
  }

  get busy() {
    return this.state === STATE.ATTACK || this.stun > 0 || this.state === STATE.KO;
  }

  startAttack(move) {
    this.state = STATE.ATTACK;
    this.stateTime = 0;
    this.move = move;
    this.moveFrame = 0;
    this.moveHitDone = false;
    if (move.cooldown) this.specialCooldown = move.cooldown;
  }

  /** Take a hit (already resolved by combat.js): damage, stun, shove, flash. */
  takeHit(move, blocked, attackerFacing) {
    if (blocked) {
      this.state = STATE.BLOCK;
      this.stun = move.blockstun;
      this.vx = attackerFacing * (move.pushback * 2.2);
    } else {
      this.health = Math.max(0, this.health - move.damage);
      this.state = this.health <= 0 ? STATE.KO : STATE.HIT;
      this.stun = move.hitstun;
      this.vx = attackerFacing * (move.pushback * 3.0);
      this.flash = 5;
      if (this.state === STATE.KO) this.vy = -420; // launched a little on the final blow
    }
    this.stateTime = 0;
    this.move = null;
  }

  /**
   * Advance one frame. `pad` is this fighter's input, `opponent` the other Fighter.
   * Returns 'swing' on the frame an attack starts (for sound), else null.
   */
  update(pad, opponent, takeAttack) {
    this.animTime += 1;
    this.stateTime += 1;
    if (this.flash > 0) this.flash -= 1;
    if (this.specialCooldown > 0) this.specialCooldown -= 1;
    let event = null;

    // Always face the opponent while free to act.
    if (!this.busy && !this.airborne) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
    const away = this.facing === 1 ? pad.left : pad.right;
    const toward = this.facing === 1 ? pad.right : pad.left;
    this.blocking = away && !this.airborne && this.state !== STATE.ATTACK;
    this.crouching = pad.down && !this.airborne;

    if (this.state === STATE.KO) {
      this.vx *= 0.9;
    } else if (this.stun > 0) {
      this.stun -= 1;
      this.vx *= 0.82;
      if (this.stun === 0) this.state = STATE.IDLE;
    } else if (this.state === STATE.ATTACK) {
      this.moveFrame += 1;
      const m = this.move;
      if (m.lunge && !this.airborne) this.vx = this.facing * m.lunge;
      if (this.moveFrame >= m.startup + m.active + m.recovery) {
        this.state = STATE.IDLE;
        this.move = null;
        this.vx = 0;
      }
    } else {
      // Free to act: attacks first, then jump, then walk/crouch.
      const attack = takeAttack(pad);
      if (attack === 'special' && this.specialCooldown > 0) {
        // Still cooling down: swallow the press.
      } else if (attack) {
        const move = this.crouching && attack === 'light' ? this.def.moves.crouchLight : this.def.moves[attack];
        this.startAttack(move);
        event = 'swing';
      } else if (pad.up && !this.airborne) {
        this.vy = JUMP_VELOCITY * this.def.jumpScale;
        this.state = STATE.JUMP;
        event = 'jump';
      } else if (this.airborne) {
        this.state = STATE.JUMP;
      } else if (this.crouching) {
        this.state = STATE.CROUCH;
        this.vx = 0;
      } else if (toward) {
        this.state = STATE.WALK;
        this.vx = this.facing * this.def.walkSpeed;
      } else if (away) {
        this.state = STATE.WALK;
        this.vx = -this.facing * this.def.backSpeed;
      } else {
        this.state = STATE.IDLE;
        this.vx = 0;
      }
    }

    // Physics: gravity, integrate, floor, walls.
    if (this.airborne || this.vy < 0) this.vy += GRAVITY * STEP;
    this.x += this.vx * STEP;
    this.y += this.vy * STEP;
    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      if (this.state === STATE.JUMP) this.state = STATE.IDLE;
    }
    this.x = Math.min(STAGE_RIGHT, Math.max(STAGE_LEFT, this.x));
    return event;
  }
}
