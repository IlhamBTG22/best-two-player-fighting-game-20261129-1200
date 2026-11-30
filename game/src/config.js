// Clash Forge constants: stage geometry, physics and match rules. Everything is in logical
// pixels on a 1280x720 canvas; the simulation runs at a fixed 60 steps per second.

export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 612; // y of the ground line fighters stand on
export const STAGE_LEFT = 70; // fighters are clamped inside these walls
export const STAGE_RIGHT = 1210;
export const STEP = 1 / 60;

export const GRAVITY = 2600; // px/s^2
export const JUMP_VELOCITY = -1180; // px/s, upward
export const MAX_HEALTH = 1000;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2; // best of three

// Hitstop: on a clean hit both fighters freeze this many frames, scaled by the move.
export const HITSTOP_LIGHT = 3;
export const HITSTOP_HEAVY = 6;
export const HITSTOP_SPECIAL = 9;

// How long a pressed attack stays "meant" if it cannot start yet (input buffer, frames).
export const INPUT_BUFFER_FRAMES = 9;

// Pushboxes: fighters cannot overlap; each is this wide around its centre line.
export const BODY_HALF_WIDTH = 34;
export const BODY_HEIGHT = 196;
export const CROUCH_HEIGHT = 138;

export const PHASE = {
  TITLE: 'title',
  VERSUS: 'versus', // pre-fight face-off card
  INTRO: 'intro', // ROUND n ... FIGHT!
  FIGHT: 'fight',
  ROUND_END: 'round-end', // KO / TIME UP banner
  MATCH_END: 'match-end', // winner screen
};

export const MODE = {
  VERSUS_2P: 'versus-2p',
  VERSUS_CPU: 'versus-cpu',
  DEMO: 'demo', // attract mode behind the title screen
};
