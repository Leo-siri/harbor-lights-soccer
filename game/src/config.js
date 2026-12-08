// Harbor Lights Soccer — match configuration and team data.
// One job: every tunable number and the two clubs' identities live here.

export const CANVAS_WIDTH = 1000;
export const CANVAS_HEIGHT = 660;

// The pitch, in its own coordinate space (0..PITCH_WIDTH, 0..PITCH_HEIGHT).
// The canvas draws the pitch offset by PITCH_OFFSET_X / PITCH_OFFSET_Y so the
// stands and the scoreboard have room around it.
export const PITCH_WIDTH = 940;
export const PITCH_HEIGHT = 552;
export const PITCH_OFFSET_X = 30;
export const PITCH_OFFSET_Y = 84;

export const GOAL_MOUTH_HALF = 75; // goal mouth is 150 px tall, centred
export const GOAL_DEPTH = 26;
export const GOAL_LINE = PITCH_WIDTH; // right goal line x; left is 0

export const MATCH_SECONDS = 120; // a 2:00 match, then full time
export const GOAL_CELEBRATION_SECONDS = 2.4;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;
export const WALK_SPEED = 178; // px per second
export const SPRINT_SPEED = 258;
export const SPRINT_DRAIN_PER_SECOND = 28;
export const STAMINA_REGEN_PER_SECOND = 18;
export const MIN_STAMINA_TO_SPRINT = 15;

export const PASS_SPEED = 430;
export const SHOT_SPEED = 640;
export const SHOT_LIFT = 150; // upward velocity, so a shot visibly rises
export const BALL_GRAVITY = 520;
export const BALL_ROLL_FRICTION = 1.35; // exponential damping per second

// Clubs. Original names, kits and home towns — no real club is copied.
export const TEAMS = {
  azure: {
    id: 'azure',
    name: 'Azure FC',
    short: 'AZU',
    town: 'Harbor Lights',
    kit: '#2563eb',
    kitDark: '#1e40af',
    trim: '#ffffff',
    attacksRight: true,
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Rovers',
    short: 'CRI',
    town: 'Ember Quay',
    kit: '#dc2626',
    kitDark: '#991b1b',
    trim: '#ffffff',
    attacksRight: false,
  },
};

// Kickoff formation spots, in pitch coordinates, for the side that defends
// the left goal. The other side mirrors them. [x, y, shirt number, role]
export const FORMATION = [
  [70, 276, 1, 'goalkeeper'],
  [250, 150, 2, 'defender'],
  [250, 402, 3, 'defender'],
  [430, 276, 4, 'midfielder'],
  [600, 276, 10, 'striker'],
];

export const STADIUM_NAME = 'Harbor Lights Stadium';
