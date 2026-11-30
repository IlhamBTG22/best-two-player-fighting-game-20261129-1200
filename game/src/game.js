// Match flow for Clash Forge: title (with attract-mode demo behind it), versus card,
// round intro, the fight itself, round end and the winner screen. Owns the two fighters,
// the effects, the timer, hitstop and the ghost health bars. Input arrives as pads;
// rendering is delegated to render.js.

import { PHASE, MODE, ROUND_SECONDS, ROUNDS_TO_WIN, VIEW } from './config.js';
import { FIGHTERS } from './fighters.js';
import { Fighter, STATE } from './fighter.js';
import { separateBodies, resolveHits } from './combat.js';
import { Effects, makeRng } from './effects.js';
import { Ai } from './ai.js';
import { scriptedPad } from './input.js';
import {
  drawStage, drawFighter, drawHud, drawBanner, drawTitle, drawHowTo,
  drawVersus, drawMatchEnd, drawPaused,
} from './render.js';

const START_X = [360, 920];
const INTRO_FRAMES = 130; // ROUND n (70) then FIGHT! (60)
const VERSUS_FRAMES = 200;
const ROUND_END_FRAMES = 170;

export class Game {
  constructor(sfx, seed = 1) {
    this.sfx = sfx;
    this.rng = makeRng(seed);
    this.effects = new Effects(this.rng);
    this.fighters = [
      new Fighter(FIGHTERS[0], START_X[0], 1),
      new Fighter(FIGHTERS[1], START_X[1], -1),
    ];
    this.mode = MODE.DEMO;
    this.phase = PHASE.TITLE;
    this.phaseTime = 0;
    this.menuIndex = 0;
    this.showHowTo = false;
    this.round = 1;
    this.wins = [0, 0];
    this.winner = -1;
    this.timerFrames = ROUND_SECONDS * 60;
    this.hitstop = 0;
    this.ghost = [1000, 1000]; // delayed health for the white damage ghost
    this.time = 0;
    this.ais = [new Ai(this.rng, 1.05), new Ai(this.rng, 1.05)];
    this.aiPads = [scriptedPad(), scriptedPad()];
    this.roundWinner = -1;
    this.roundEndReason = '';
    this.statusLine = '';
  }

  startMatch(mode) {
    this.mode = mode;
    this.wins = [0, 0];
    this.round = 1;
    this.winner = -1;
    this.startRound();
    this.phase = PHASE.VERSUS;
    this.phaseTime = 0;
  }

  startRound() {
    this.fighters[0].reset(START_X[0], 1);
    this.fighters[1].reset(START_X[1], -1);
    this.timerFrames = ROUND_SECONDS * 60;
    this.hitstop = 0;
    this.ghost = [1000, 1000];
    this.roundWinner = -1;
    this.roundEndReason = '';
    this.effects = new Effects(this.rng);
  }

  /** Which pad drives fighter i this frame (human, CPU or demo AI). */
  padFor(i, humanPads) {
    if (this.mode === MODE.DEMO) {
      this.ais[i].think(this.aiPads[i], this.fighters[i], this.fighters[1 - i]);
      return this.aiPads[i];
    }
    if (this.mode === MODE.VERSUS_CPU && i === 1) {
      this.ais[i].think(this.aiPads[i], this.fighters[i], this.fighters[0]);
      return this.aiPads[i];
    }
    return humanPads[i];
  }

  endRound(winnerIdx, reason) {
    this.roundWinner = winnerIdx;
    this.roundEndReason = reason;
    if (winnerIdx >= 0) {
      this.wins[winnerIdx] += 1;
      const winner = this.fighters[winnerIdx];
      if (winner.state !== STATE.KO) winner.state = STATE.WIN;
    }
    if (reason === 'ko') this.sfx.ko();
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    this.statusLine = reason === 'ko' ? 'K.O.!' : 'Time up!';
  }

  /** One fixed 1/60s step. `input` is the Input instance (pads + menus). */
  update(input) {
    this.time += 1;
    this.phaseTime += 1;
    input.tickBuffers();
    this.sfx.setMuted(input.muted);

    switch (this.phase) {
      case PHASE.TITLE: this.updateTitle(input); break;
      case PHASE.VERSUS:
        if (this.phaseTime >= VERSUS_FRAMES) {
          this.phase = PHASE.INTRO;
          this.phaseTime = 0;
          this.sfx.roundCall();
        }
        break;
      case PHASE.INTRO:
        if (this.phaseTime >= INTRO_FRAMES) {
          this.phase = PHASE.FIGHT;
          this.phaseTime = 0;
        }
        break;
      case PHASE.FIGHT: this.updateFight(input); break;
      case PHASE.ROUND_END:
        this.updateFightersIdle(input);
        if (this.phaseTime >= ROUND_END_FRAMES) {
          if (this.wins[0] >= ROUNDS_TO_WIN || this.wins[1] >= ROUNDS_TO_WIN) {
            this.winner = this.wins[0] >= ROUNDS_TO_WIN ? 0 : 1;
            this.fighters[this.winner].state = STATE.WIN;
            this.phase = PHASE.MATCH_END;
            this.phaseTime = 0;
            this.statusLine = `${this.fighters[this.winner].def.name} wins the match!`;
          } else {
            this.round += 1;
            this.startRound();
            this.phase = PHASE.INTRO;
            this.phaseTime = 0;
            this.sfx.roundCall();
          }
        }
        break;
      case PHASE.MATCH_END: this.updateMatchEnd(input); break;
      default: break;
    }
    this.effects.update();
    // Ghost health eases toward real health.
    for (let i = 0; i < 2; i += 1) {
      if (this.ghost[i] > this.fighters[i].health) {
        this.ghost[i] = Math.max(this.fighters[i].health, this.ghost[i] - 2.2);
      } else {
        this.ghost[i] = this.fighters[i].health;
      }
    }
  }

  updateTitle(input) {
    // Attract mode: AI vs AI behind the title.
    if (this.mode !== MODE.DEMO) this.mode = MODE.DEMO;
    this.updateFight(input, true);
    if (this.showHowTo) {
      if (input.takeAnyPressed() || input.takeClick()) this.showHowTo = false;
      return;
    }
    const pad = input.pads[0];
    const pad2 = input.pads[1];
    if (pad.up || pad2.up) { this.menuIndex = (this.menuIndex + 2) % 3; pad.up = pad2.up = false; this.sfx.select(); }
    if (pad.down || pad2.down) { this.menuIndex = (this.menuIndex + 1) % 3; pad.down = pad2.down = false; this.sfx.select(); }
    const click = input.takeClick();
    let chosen = -1;
    if (click) {
      for (let i = 0; i < 3; i += 1) {
        const y = 360 + i * 64;
        if (Math.abs(click.y - y) < 30 && Math.abs(click.x - 640) < 260) chosen = i;
      }
    }
    if (input.takeConfirm() && chosen < 0) {
      chosen = this.menuIndex;
    }
    if (chosen >= 0) {
      this.sfx.ensure();
      this.sfx.select();
      if (chosen === 0) this.startMatch(MODE.VERSUS_2P);
      else if (chosen === 1) this.startMatch(MODE.VERSUS_CPU);
      else this.showHowTo = true;
    }
  }

  updateFightersIdle(input) {
    // During round-end, fighters settle (KO stays down, winner idles).
    for (let i = 0; i < 2; i += 1) {
      const f = this.fighters[i];
      if (f.state === STATE.KO) {
        f.update(scriptedPad(), this.fighters[1 - i], () => null);
      } else {
        f.animTime += 1;
        f.vx *= 0.8;
        f.x += f.vx / 60;
      }
    }
    separateBodies(this.fighters[0], this.fighters[1]);
  }

  updateFight(input, demo = false) {
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return; // frozen frame: the hit lands, time stops
    }
    if (!demo) {
      this.timerFrames -= 1;
      if (this.timerFrames <= 0) {
        const [a, b] = this.fighters;
        const winner = a.health === b.health ? -1 : (a.health > b.health ? 0 : 1);
        this.endRound(winner, 'time');
        return;
      }
    }
    const pads = [this.padFor(0, input.pads), this.padFor(1, input.pads)];
    for (let i = 0; i < 2; i += 1) {
      const f = this.fighters[i];
      const event = f.update(pads[i], this.fighters[1 - i], (pad) => input.takeAttack(pad));
      if (event === 'swing') {
        this.sfx.swing();
        if (f.move && f.move.kind === 'slam') this.sfx.whiffSpecial();
      } else if (event === 'jump') {
        this.sfx.jump();
        this.effects.dust(f.x, f.y, 4);
      }
    }
    separateBodies(this.fighters[0], this.fighters[1]);
    resolveHits(this.fighters, (event) => this.onHit(event), (frames) => { this.hitstop = Math.max(this.hitstop, frames); });
    if (!demo) {
      for (let i = 0; i < 2; i += 1) {
        if (this.fighters[i].health <= 0) {
          this.endRound(1 - i, 'ko');
          return;
        }
      }
    } else if (this.fighters[0].health <= 0 || this.fighters[1].health <= 0) {
      // Demo never ends: reset the round quietly.
      this.startRound();
    }
  }

  onHit(event) {
    const { x, y, move } = event;
    if (event.type === 'block') {
      this.effects.blockRing(x, y);
      this.sfx.block();
    } else {
      const heavy = move.damage >= 90;
      this.effects.hitSparks(x, y, heavy);
      if (move.kind === 'slam') {
        this.effects.slamWave(x, this.fighters[1 - event.attacker].y);
        this.sfx.slam();
      } else if (heavy) this.sfx.hitHeavy();
      else this.sfx.hitLight();
      this.effects.addShake(heavy ? 7 : 3);
      this.effects.damageText(x, y - 46, String(move.damage), heavy ? '#ffd94d' : '#ffffff', heavy ? 36 : 26);
    }
  }

  updateMatchEnd(input) {
    this.updateFightersIdle(input);
    if (input.takeConfirm() || input.takeClick()) {
      this.sfx.select();
      this.startMatch(this.mode === MODE.DEMO ? MODE.VERSUS_CPU : this.mode);
    }
  }

  render(ctx, paused) {
    ctx.save();
    const off = this.effects.offset();
    ctx.translate(off.x, off.y);
    drawStage(ctx, this.time);
    // Draw the farther fighter first (by y) — both share the floor, so order is stable.
    drawFighter(ctx, this.fighters[1]);
    drawFighter(ctx, this.fighters[0]);
    this.effects.draw(ctx);
    ctx.restore();

    if (this.phase === PHASE.TITLE) {
      drawHud(ctx, this);
      if (this.showHowTo) drawHowTo(ctx);
      else drawTitle(ctx, this, this.menuIndex);
    } else if (this.phase === PHASE.VERSUS) {
      drawHud(ctx, this);
      drawVersus(ctx, this);
    } else {
      drawHud(ctx, this);
      if (this.phase === PHASE.INTRO) {
        if (this.phaseTime < 70) drawBanner(ctx, `ROUND ${this.round}`, this.round === 1 ? 'First to win 2 rounds' : '');
        else drawBanner(ctx, 'FIGHT!', '', 1.15, '#7dff6a');
      } else if (this.phase === PHASE.ROUND_END) {
        const label = this.roundEndReason === 'ko' ? 'K.O.!' : 'TIME UP';
        const sub = this.roundWinner >= 0 ? `${this.fighters[this.roundWinner].def.name} takes the round` : 'Drawn round';
        drawBanner(ctx, label, sub, 1.1, '#ff5a4d');
      } else if (this.phase === PHASE.MATCH_END) {
        drawMatchEnd(ctx, this);
      }
    }
    if (paused) drawPaused(ctx);
  }
}

export { VIEW };
