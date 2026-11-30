// All drawing for Clash Forge: the dusk arena stage, the two fighters as articulated
// vector figures (jointed limbs posed per state, distinct silhouettes per fighter), the
// HUD (health bars with damage ghost, timer, round pips) and every screen (title, versus
// card, round banners, winner). Fighters are drawn bright against a muted stage so the
// action always reads first.

import { FLOOR_Y, MAX_HEALTH, PHASE, ROUND_SECONDS, VIEW } from './config.js';
import { STATE } from './fighter.js';

const FONT = '"Arial Black", Arial, sans-serif';

// ---------------------------------------------------------------- stage

export function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#1b2340');
  sky.addColorStop(0.55, '#3a2f52');
  sky.addColorStop(1, '#7a4460');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);

  // Low sun disc behind the arena.
  ctx.fillStyle = 'rgba(255, 190, 110, 0.85)';
  ctx.beginPath();
  ctx.arc(640, 430, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
  ctx.beginPath();
  ctx.arc(640, 430, 130, 0, Math.PI * 2);
  ctx.fill();

  // Layered mountain silhouettes.
  ctx.fillStyle = '#2c2a4a';
  ridge(ctx, 470, 60, 7);
  ctx.fillStyle = '#232038';
  ridge(ctx, 520, 90, 5);

  // Arena pillars at the edges.
  ctx.fillStyle = '#191d30';
  ctx.fillRect(28, 240, 34, FLOOR_Y - 240);
  ctx.fillRect(VIEW.width - 62, 240, 34, FLOOR_Y - 240);
  ctx.fillStyle = '#ffb37a';
  const flicker = 0.75 + Math.sin(time * 0.11) * 0.2;
  ctx.globalAlpha = flicker;
  ctx.beginPath(); ctx.arc(45, 228, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(VIEW.width - 45, 228, 11, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  // Ground and the painted fighting ring.
  const ground = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  ground.addColorStop(0, '#3d3654');
  ground.addColorStop(1, '#241f38');
  ctx.fillStyle = ground;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(640, FLOOR_Y + 46, 470, 34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(640, FLOOR_Y + 46, 300, 21, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Plank seams on the arena floor.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 80; x < VIEW.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 4);
    ctx.lineTo(x - 14, VIEW.height);
    ctx.stroke();
  }
}

function ridge(ctx, baseY, amp, peaks) {
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  for (let i = 0; i <= peaks; i += 1) {
    const x = (VIEW.width / peaks) * i;
    const y = baseY - ((i * 37) % amp) - amp * 0.3;
    ctx.lineTo(x, y);
    ctx.lineTo(x + VIEW.width / peaks / 2, baseY + 30);
  }
  ctx.lineTo(VIEW.width, FLOOR_Y);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------- fighters

/**
 * Joint positions for one fighter this frame, in world coordinates. The skeleton: hip,
 * chest, head, and two-segment arms and legs. Poses are chosen by state; attacks extend
 * the striking limb toward the opponent through startup/active/recovery.
 */
function poseOf(f) {
  const t = f.animTime;
  const dir = f.facing;
  const bulky = f.def.silhouette === 'bulky';
  const crouchDrop = f.crouching && !f.airborne ? 46 : 0;
  const bob = f.state === STATE.IDLE ? Math.sin(t * 0.16) * 3 : 0;
  const hipY = f.y - (bulky ? 96 : 102) + crouchDrop + bob;
  const lean = f.state === STATE.HIT ? -dir * 14 : f.state === STATE.WALK ? dir * 5 : 0;
  const hip = { x: f.x, y: hipY };
  const chest = { x: f.x + lean + dir * 4, y: hipY - (bulky ? 58 : 64) };
  const head = { x: chest.x + dir * 6, y: chest.y - (bulky ? 30 : 34) };

  // Legs: walk cycle, jump tuck, crouch bend, KO sprawl handled by caller rotation.
  const stride = f.state === STATE.WALK ? Math.sin(t * 0.42) * 26 : 0;
  const legBend = f.crouching ? 34 : f.airborne ? 30 : 8;
  const legF = limb(hip, { x: hip.x + dir * (20 + stride), y: hip.y + 52 - legBend * 0.4 }, { x: hip.x + dir * (26 + stride), y: f.y - (f.airborne ? 26 : 0) });
  const legB = limb(hip, { x: hip.x - dir * (18 + stride * 0.7), y: hip.y + 52 - legBend * 0.4 }, { x: hip.x - dir * (24 - stride * 0.5), y: f.y - (f.airborne ? 12 : 0) });

  // Arms: guard by default; attacks drive the front arm (or leg for kicks).
  let armF = limb(chest, { x: chest.x + dir * 22, y: chest.y + 26 }, { x: chest.x + dir * 34, y: chest.y + 8 + bob });
  let armB = limb(chest, { x: chest.x - dir * 6, y: chest.y + 30 }, { x: chest.x + dir * 18, y: chest.y + 18 });
  let legStrike = null;

  if (f.state === STATE.BLOCK) {
    armF = limb(chest, { x: chest.x + dir * 26, y: chest.y + 18 }, { x: chest.x + dir * 30, y: chest.y - 12 });
    armB = limb(chest, { x: chest.x + dir * 22, y: chest.y + 30 }, { x: chest.x + dir * 28, y: chest.y + 2 });
  } else if (f.state === STATE.HIT) {
    armF = limb(chest, { x: chest.x - dir * 20, y: chest.y + 6 }, { x: chest.x - dir * 34, y: chest.y - 22 });
    armB = limb(chest, { x: chest.x + dir * 4, y: chest.y + 34 }, { x: chest.x - dir * 10, y: chest.y + 44 });
  } else if (f.state === STATE.WIN) {
    armF = limb(chest, { x: chest.x + dir * 16, y: chest.y - 26 }, { x: chest.x + dir * 22, y: chest.y - 58 });
    armB = limb(chest, { x: chest.x - dir * 14, y: chest.y - 20 }, { x: chest.x - dir * 20, y: chest.y - 50 });
  } else if (f.state === STATE.ATTACK && f.move) {
    const m = f.move;
    const phase = f.moveFrame < m.startup ? f.moveFrame / m.startup
      : f.moveFrame < m.startup + m.active ? 1
        : 1 - (f.moveFrame - m.startup - m.active) / m.recovery;
    const ext = Math.max(0, Math.min(1, phase));
    const isKick = m.name.includes('Kick') || m.name.includes('Slice') || m.name.includes('Hook');
    if (isKick) {
      legStrike = limb(hip, { x: hip.x + dir * (30 + ext * 30), y: hip.y + 10 - ext * 18 }, { x: hip.x + dir * (40 + ext * (m.reach - 30)), y: hip.y - ext * 6 });
    } else if (m.kind === 'slam') {
      // Both fists haul overhead through startup, then crash to the ground on active frames.
      const raise = f.moveFrame < m.startup ? ext : 1 - ext;
      const handY = chest.y - 78 * raise + (1 - raise) * 96;
      armF = limb(chest, { x: chest.x + dir * 20, y: chest.y - 34 * raise + (1 - raise) * 30 }, { x: chest.x + dir * 30, y: handY });
      armB = limb(chest, { x: chest.x - dir * 2, y: chest.y - 30 * raise + (1 - raise) * 26 }, { x: chest.x + dir * 16, y: handY + 6 });
    } else {
      const handY = chest.y + (m.height === 'low' ? 52 : 4);
      armF = limb(chest, { x: chest.x + dir * (24 + ext * 26), y: handY - 6 }, { x: chest.x + dir * (34 + ext * (m.reach - 26)), y: handY });
      armB = limb(chest, { x: chest.x - dir * 10, y: chest.y + 28 }, { x: chest.x - dir * 16, y: chest.y + 12 });
    }
  }
  return { hip, chest, head, armF, armB, legF: legStrike ?? legF, legB, bulky, dir };
}

function limb(a, b, c) {
  return { a, b, c };
}

function drawLimb(ctx, l, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(l.a.x, l.a.y);
  ctx.lineTo(l.b.x, l.b.y);
  ctx.lineTo(l.c.x, l.c.y);
  ctx.stroke();
}

/** Mix a #rrggbb colour toward white by `amount` (0..1) — the hit flash, kept readable. */
function mixWhite(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `rgb(${r},${g},${b})`;
}

export function drawFighter(ctx, f) {
  const base = f.def.palette;
  const pal = f.flash > 0
    ? {
      skin: mixWhite(base.skin, 0.55), hair: mixWhite(base.hair, 0.55),
      outfit: mixWhite(base.outfit, 0.55), outfitDark: mixWhite(base.outfitDark, 0.55),
      accent: mixWhite(base.accent, 0.55), boots: mixWhite(base.boots, 0.55),
    }
    : base;
  const pose = poseOf(f);
  const ko = f.state === STATE.KO;

  // Ground shadow.
  const airH = Math.max(0, FLOOR_Y - f.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, FLOOR_Y + 8, Math.max(18, 52 - airH * 0.12), 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (ko) {
    // Fallen: rotate the whole figure onto its back around the feet.
    ctx.translate(f.x, f.y);
    ctx.rotate(-f.facing * Math.PI * 0.46);
    ctx.translate(-f.x, -f.y);
  }
  const limbW = pose.bulky ? 17 : 13;
  drawLimb(ctx, pose.legB, limbW, pal.outfitDark);
  drawLimb(ctx, pose.armB, limbW - 3, pal.outfitDark);
  // Torso: a tapered quad from hip to chest.
  const hipW = pose.bulky ? 30 : 21;
  const chestW = pose.bulky ? 38 : 25;
  ctx.fillStyle = pal.outfit;
  ctx.beginPath();
  ctx.moveTo(pose.hip.x - hipW, pose.hip.y + 6);
  ctx.lineTo(pose.chest.x - chestW, pose.chest.y - 4);
  ctx.lineTo(pose.chest.x + chestW, pose.chest.y - 4);
  ctx.lineTo(pose.hip.x + hipW, pose.hip.y + 6);
  ctx.closePath();
  ctx.fill();
  // Belt / sash in the accent colour.
  ctx.fillStyle = pal.accent;
  ctx.fillRect(pose.hip.x - hipW, pose.hip.y - 6, hipW * 2, 9);
  drawLimb(ctx, pose.legF, limbW, pal.outfit);
  // Boots.
  ctx.fillStyle = pal.boots;
  for (const leg of [pose.legF, pose.legB]) {
    ctx.beginPath();
    ctx.ellipse(leg.c.x + pose.dir * 5, leg.c.y - 3, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawLimb(ctx, pose.armF, limbW - 3, pal.outfit);
  // Hands.
  ctx.fillStyle = pal.skin;
  for (const arm of [pose.armF, pose.armB]) {
    ctx.beginPath();
    ctx.arc(arm.c.x, arm.c.y, pose.bulky ? 9 : 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shoulder pads for the bulky silhouette.
  if (pose.bulky) {
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.arc(pose.chest.x - 30, pose.chest.y + 2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(pose.chest.x + 30, pose.chest.y + 2, 13, 0, Math.PI * 2); ctx.fill();
  }
  // Head, hair and face.
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(pose.head.x, pose.head.y, pose.bulky ? 17 : 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.hair;
  if (pose.bulky) {
    // Mohawk crest.
    ctx.beginPath();
    ctx.moveTo(pose.head.x - 14, pose.head.y - 8);
    ctx.lineTo(pose.head.x - 4, pose.head.y - 30);
    ctx.lineTo(pose.head.x + 6, pose.head.y - 32);
    ctx.lineTo(pose.head.x + 14, pose.head.y - 10);
    ctx.closePath();
    ctx.fill();
  } else {
    // Ponytail sweeping behind.
    ctx.beginPath();
    ctx.moveTo(pose.head.x - pose.dir * 8, pose.head.y - 12);
    ctx.quadraticCurveTo(pose.head.x - pose.dir * 38, pose.head.y - 6, pose.head.x - pose.dir * 44, pose.head.y + 26);
    ctx.quadraticCurveTo(pose.head.x - pose.dir * 22, pose.head.y + 16, pose.head.x - pose.dir * 4, pose.head.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pose.head.x, pose.head.y - 6, 15, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#14141c';
  ctx.beginPath();
  ctx.arc(pose.head.x + pose.dir * 7, pose.head.y - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Scarf for the slim silhouette.
  if (!pose.bulky) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pose.chest.x - pose.dir * 6, pose.chest.y - 8);
    ctx.quadraticCurveTo(pose.chest.x - pose.dir * 34, pose.chest.y + 6, pose.chest.x - pose.dir * 40, pose.chest.y + 30 + Math.sin(f.animTime * 0.2) * 4);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- HUD

function healthBar(ctx, x, y, w, frac, ghostFrac, flip, color) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(8,8,16,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w - 14, 24); ctx.lineTo(0, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e3d8';
  ctx.fillRect(3, 3, (w - 18) * Math.max(0, ghostFrac), 18);
  ctx.fillStyle = color;
  ctx.fillRect(3, 3, (w - 18) * Math.max(0, frac), 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w - 14, 24); ctx.lineTo(0, 24);
  ctx.closePath(); ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, game) {
  const [a, b] = game.fighters;
  healthBar(ctx, 36, 30, 520, a.health / MAX_HEALTH, game.ghost[0] / MAX_HEALTH, false, '#1fb6a6');
  healthBar(ctx, VIEW.width - 36, 30, 520, b.health / MAX_HEALTH, game.ghost[1] / MAX_HEALTH, true, '#e0523c');
  ctx.font = `900 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 5;
  ctx.strokeText(a.def.name, 40, 84); ctx.fillText(a.def.name, 40, 84);
  ctx.textAlign = 'right';
  ctx.strokeText(b.def.name, VIEW.width - 40, 84); ctx.fillText(b.def.name, VIEW.width - 40, 84);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = game.wins[0] > i ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(52 + i * 26, 104, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = game.wins[1] > i ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW.width - 52 - i * 26, 104, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  const seconds = Math.max(0, Math.ceil(game.timerFrames / 60));
  ctx.textAlign = 'center';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillStyle = seconds <= 10 && game.phase === PHASE.FIGHT ? '#ff5a4d' : '#ffffff';
  ctx.strokeText(String(seconds).padStart(2, '0'), 640, 78);
  ctx.fillText(String(seconds).padStart(2, '0'), 640, 78);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`ROUND ${game.round}`, 640, 102);
  ctx.font = `900 13px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 217, 77, 0.75)';
  ctx.fillText('CLASH FORGE', 640, 124);
  // Special cooldown pips under each bar.
  for (let i = 0; i < 2; i += 1) {
    const f = game.fighters[i];
    const ready = f.specialCooldown <= 0;
    const x = i === 0 ? 40 : VIEW.width - 40;
    ctx.textAlign = i === 0 ? 'left' : 'right';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillStyle = ready ? '#ffd94d' : 'rgba(255,255,255,0.35)';
    ctx.fillText(ready ? 'SPECIAL READY' : 'SPECIAL …', x, 130);
  }
}

export function drawBanner(ctx, text, sub, scale = 1, color = '#ffd94d') {
  ctx.save();
  ctx.translate(640, 320);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = `900 92px ${FONT}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(10,8,24,0.9)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `700 26px ${FONT}`;
    ctx.lineWidth = 7;
    ctx.strokeText(sub, 0, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 48);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- screens

export function drawTitle(ctx, game, menuIndex) {
  ctx.fillStyle = 'rgba(8, 8, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `900 118px ${FONT}`;
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(10,8,24,0.95)';
  ctx.strokeText('CLASH FORGE', 640, 210);
  const grad = ctx.createLinearGradient(0, 120, 0, 220);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#ff8a3c');
  ctx.fillStyle = grad;
  ctx.fillText('CLASH FORGE', 640, 210);
  ctx.font = `700 24px ${FONT}`;
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('TWO FIGHTERS · ONE KEYBOARD · BEST OF THREE', 640, 258);

  const items = ['2P VERSUS', 'VS CPU', 'HOW TO PLAY'];
  items.forEach((label, i) => {
    const y = 360 + i * 64;
    const selected = i === menuIndex;
    ctx.font = `900 38px ${FONT}`;
    ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.75)';
    ctx.fillText(selected ? `▶ ${label}` : label, 640, y);
  });
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('W/S or ↑/↓ choose · ENTER or click to start · M mute · P pause', 640, 596);
  ctx.fillText('P1: A D move · W jump · S crouch · F light · G heavy · H special · hold away to block', 640, 632);
  ctx.fillText('P2: ← → move · ↑ jump · ↓ crouch · K light · L heavy · ; special · hold away to block', 640, 662);
}

export function drawHowTo(ctx) {
  ctx.fillStyle = 'rgba(8, 8, 20, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `900 54px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('HOW TO PLAY', 640, 130);
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  const lines = [
    'First to win 2 rounds takes the match. Each round lasts 60 seconds.',
    'Light attacks are fast and short. Heavy attacks reach farther and hurt more,',
    'but leave you open. Specials hit hardest and need time to recharge.',
    'Hold AWAY from your opponent to block. Low attacks must be blocked crouching.',
    'Crouch under high attacks. Jump over low ones. Read your opponent!',
    '',
    'VESPER — fast, short reach: Needle Jab · Crescent Kick · Shard Rush',
    'GROM — slow, long reach: Quarry Jab · Anvil Swing · Faultline Slam',
    '',
    'Press any key or click to go back.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 200 + i * 36));
}

export function drawVersus(ctx, game) {
  ctx.fillStyle = 'rgba(8, 8, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `900 96px ${FONT}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(10,8,24,0.95)';
  ctx.strokeText('VS', 640, 330);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('VS', 640, 330);
  const [a, b] = game.fighters;
  ctx.font = `900 44px ${FONT}`;
  ctx.fillStyle = '#1fb6a6';
  ctx.fillText(a.def.name, 320, 180);
  ctx.fillStyle = '#ff7a5c';
  ctx.fillText(b.def.name, 960, 180);
  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(a.def.title, 320, 214);
  ctx.fillText(b.def.title, 960, 214);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(a.def.blurb, 320, 246);
  ctx.fillText(b.def.blurb, 960, 246);
  // Move cards with ranges, so the match-up is readable before the fight.
  moveCard(ctx, 320, 470, a.def);
  moveCard(ctx, 960, 470, b.def);
  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Get ready…', 640, 660);
}

function moveCard(ctx, cx, y, def) {
  ctx.fillStyle = 'rgba(10, 10, 26, 0.72)';
  ctx.fillRect(cx - 210, y - 28, 420, 150);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 210, y - 28, 420, 150);
  ctx.font = `700 18px ${FONT}`;
  ctx.textAlign = 'left';
  const rows = [
    ['LIGHT', def.moves.light],
    ['HEAVY', def.moves.heavy],
    ['SPECIAL', def.moves.special],
  ];
  rows.forEach(([label, m], i) => {
    const ry = y + 8 + i * 42;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(label, cx - 190, ry);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${m.name} — reach ${m.reach}px · dmg ${m.damage}`, cx - 100, ry);
  });
  ctx.textAlign = 'center';
}

export function drawMatchEnd(ctx, game) {
  const winner = game.fighters[game.winner];
  ctx.fillStyle = 'rgba(8, 8, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `900 110px ${FONT}`;
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(10,8,24,0.95)';
  ctx.strokeText(`${winner.def.name} WINS`, 640, 300);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`${winner.def.name} WINS`, 640, 300);
  ctx.font = `700 28px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${game.wins[0]} — ${game.wins[1]}`, 640, 356);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('ENTER / click: rematch · ESC: title', 640, 420);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 8, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', 640, 350);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('P or ESC to resume', 640, 400);
}

export { ROUND_SECONDS };
