// The CPU opponent: a small reactive brain that reads distance and the opponent's state,
// then writes into a pad-shaped object exactly like a human's keyboard. It thinks in short
// plans (approach, poke, punish, retreat, block) re-rolled every few frames, with a reaction
// delay so it can be read and beaten. Difficulty scales its reaction and block rate.

import { STATE } from './fighter.js';

export class Ai {
  constructor(rng, difficulty = 1) {
    this.rng = rng;
    this.difficulty = difficulty; // 0.7 easy .. 1.3 hard
    this.plan = 'approach';
    this.planTime = 0;
    this.reaction = 0; // frames until the next decision
  }

  /** Fill `pad` for `me` fighting `foe`. Called once per frame. */
  think(pad, me, foe) {
    pad.left = pad.right = pad.up = pad.down = false;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x >= me.x ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';

    if (this.reaction > 0) {
      this.reaction -= 1;
      this.applyPlan(pad, me, foe, toward, away, dist);
      return;
    }
    this.reaction = Math.round((10 + this.rng() * 10) / this.difficulty);
    this.planTime = 0;

    // React to an incoming attack: block (sometimes), jump it (rarely), or eat it.
    if (foe.state === STATE.ATTACK && dist < 240 && !me.airborne) {
      const roll = this.rng();
      if (roll < 0.55 * this.difficulty) this.plan = foe.move && foe.move.height === 'low' ? 'crouch-block' : 'block';
      else if (roll < 0.62) this.plan = 'jump-in';
      else this.plan = 'approach';
      this.applyPlan(pad, me, foe, toward, away, dist);
      return;
    }

    // Punish a whiffed heavy/special at close range.
    if (foe.state === STATE.ATTACK && foe.moveFrame > foe.move.startup + foe.move.active && dist < 200) {
      this.plan = this.rng() < 0.6 ? 'heavy' : 'light';
      this.applyPlan(pad, me, foe, toward, away, dist);
      return;
    }

    // Neutral game by distance.
    if (dist > 340) {
      this.plan = this.rng() < 0.12 ? 'jump-in' : 'approach';
    } else if (dist > 190) {
      const roll = this.rng();
      this.plan = roll < 0.45 ? 'approach' : roll < 0.62 ? 'heavy' : roll < 0.74 ? 'special' : 'wait';
    } else {
      const roll = this.rng();
      this.plan = roll < 0.42 ? 'light' : roll < 0.6 ? 'heavy' : roll < 0.72 ? 'crouch-light'
        : roll < 0.82 ? 'retreat' : roll < 0.9 ? 'block' : 'special';
    }
    this.applyPlan(pad, me, foe, toward, away, dist);
  }

  applyPlan(pad, me, foe, toward, away, dist) {
    this.planTime += 1;
    switch (this.plan) {
      case 'approach':
        pad[toward] = true;
        break;
      case 'retreat':
        pad[away] = true;
        break;
      case 'block':
        pad[away] = true;
        break;
      case 'crouch-block':
        pad[away] = true;
        pad.down = true;
        break;
      case 'jump-in':
        pad.up = true;
        pad[toward] = true;
        if (me.airborne && dist < 170) pad.buffer.light = 6;
        break;
      case 'light':
        if (dist < 190) pad.buffer.light = 6; else pad[toward] = true;
        break;
      case 'heavy':
        if (dist < 240) pad.buffer.heavy = 6; else pad[toward] = true;
        break;
      case 'crouch-light':
        pad.down = true;
        if (dist < 200) pad.buffer.light = 6;
        break;
      case 'special':
        if (me.specialCooldown <= 0 && dist < 420) pad.buffer.special = 6; else pad[toward] = true;
        break;
      default: // wait
        break;
    }
  }
}
