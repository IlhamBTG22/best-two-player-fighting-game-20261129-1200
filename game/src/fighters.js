// The two fighters of Clash Forge and their move tables. Every move states its reach in
// pixels, its frame data (startup / active / recovery at 60fps), damage, stun and pushback,
// so the match-up can be learned: Vesper is fast and short-ranged, Grom is slow and long.

/**
 * Move shape:
 *  name      display name shown on the versus card
 *  startup   frames before the hitbox appears
 *  active    frames the hitbox can connect
 *  recovery  frames after the hitbox before the fighter can act again
 *  reach     hitbox length in px from the fighter's front edge
 *  height    'high' | 'mid' | 'low' — crouching ducks under high, blocking low needs crouch-block
 *  damage    health removed on a clean hit (of 1000)
 *  hitstun   frames the victim cannot act after a clean hit
 *  blockstun frames the victim cannot act after blocking
 *  pushback  px the victim is shoved
 *  hitstop   frames both fighters freeze when it connects
 *  lunge     px/s forward drift while the move runs (0 for most)
 *  kind      'strike' | 'projectile' | 'slam'
 */

export const FIGHTERS = [
  {
    id: 'vesper',
    name: 'VESPER',
    title: 'The Glass Dancer',
    blurb: 'Fast feet, short blades. Wins by getting in and staying in.',
    walkSpeed: 330,
    backSpeed: 280,
    jumpScale: 1.08,
    health: 1000,
    palette: {
      skin: '#f2c79b',
      hair: '#e8f6ff',
      outfit: '#1fb6a6',
      outfitDark: '#0d7a6e',
      accent: '#ffd94d',
      boots: '#123a44',
    },
    silhouette: 'slim', // narrow torso, ponytail, scarf
    moves: {
      light: {
        name: 'Needle Jab', startup: 4, active: 3, recovery: 8, reach: 78, height: 'mid',
        damage: 42, hitstun: 11, blockstun: 7, pushback: 26, hitstop: 3, lunge: 60, kind: 'strike',
      },
      heavy: {
        name: 'Crescent Kick', startup: 9, active: 4, recovery: 18, reach: 118, height: 'high',
        damage: 92, hitstun: 17, blockstun: 11, pushback: 60, hitstop: 6, lunge: 120, kind: 'strike',
      },
      crouchLight: {
        name: 'Ankle Slice', startup: 5, active: 3, recovery: 10, reach: 84, height: 'low',
        damage: 38, hitstun: 10, blockstun: 6, pushback: 20, hitstop: 3, lunge: 40, kind: 'strike',
      },
      special: {
        name: 'Shard Rush', startup: 10, active: 10, recovery: 22, reach: 96, height: 'mid',
        damage: 128, hitstun: 22, blockstun: 13, pushback: 120, hitstop: 9, lunge: 620, kind: 'strike',
        cooldown: 70, // frames before it can be used again
      },
    },
  },
  {
    id: 'grom',
    name: 'GROM',
    title: 'The Quarry King',
    blurb: 'Slow hands, long arms. One clean hit changes the round.',
    walkSpeed: 255,
    backSpeed: 215,
    jumpScale: 0.92,
    health: 1000,
    palette: {
      skin: '#c98a5a',
      hair: '#ff7a3c',
      outfit: '#b83a2e',
      outfitDark: '#7c241b',
      accent: '#ffe9a8',
      boots: '#2b2b33',
    },
    silhouette: 'bulky', // wide torso, mohawk, shoulder pads
    moves: {
      light: {
        name: 'Quarry Jab', startup: 6, active: 3, recovery: 12, reach: 96, height: 'mid',
        damage: 58, hitstun: 13, blockstun: 8, pushback: 38, hitstop: 4, lunge: 40, kind: 'strike',
      },
      heavy: {
        name: 'Anvil Swing', startup: 13, active: 5, recovery: 26, reach: 150, height: 'mid',
        damage: 138, hitstun: 21, blockstun: 14, pushback: 96, hitstop: 7, lunge: 90, kind: 'strike',
      },
      crouchLight: {
        name: 'Sweep Hook', startup: 8, active: 4, recovery: 16, reach: 104, height: 'low',
        damage: 52, hitstun: 12, blockstun: 7, pushback: 30, hitstop: 4, lunge: 30, kind: 'strike',
      },
      special: {
        name: 'Faultline Slam', startup: 14, active: 6, recovery: 30, reach: 170, height: 'low',
        damage: 160, hitstun: 26, blockstun: 16, pushback: 150, hitstop: 10, lunge: 0, kind: 'slam',
        cooldown: 100,
      },
    },
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];
}
