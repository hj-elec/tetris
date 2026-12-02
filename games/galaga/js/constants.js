export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 620;

export const PLAYER_CONFIG = {
  width: 34,
  height: 36,
  speed: 310,
  fireCooldown: 0.24,
  invincibleDuration: 2.0
};

export const ENEMY_TYPES = {
  BOSS: {
    hp: 2,
    points: 400,
    divePoints: 800,
    color: '#00ff87',
    damagedColor: '#ffe600',
    width: 32,
    height: 28
  },
  BUTTERFLY: {
    hp: 1,
    points: 160,
    divePoints: 320,
    color: '#ff2a85',
    width: 28,
    height: 24
  },
  BEE: {
    hp: 1,
    points: 100,
    divePoints: 200,
    color: '#00f3ff',
    width: 26,
    height: 22
  }
};
