// Harbor Lights Soccer — ball and player physics.
// One job: how things move. The ball rolls, lifts and falls, bounces off the
// touchlines and the posts, and players push it when they dribble into it.
// Nothing here knows about score, time or AI.

import {
  BALL_GRAVITY,
  BALL_RADIUS,
  BALL_ROLL_FRICTION,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  PITCH_HEIGHT,
  PITCH_WIDTH,
  PLAYER_RADIUS,
} from './config.js';

const PITCH_CENTRE_Y = PITCH_HEIGHT / 2;

export function createBall() {
  return {
    x: PITCH_WIDTH / 2,
    y: PITCH_CENTRE_Y,
    z: 0, // height above the ground: a shot lifts the ball, gravity brings it back
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
  };
}

export function createPlayer(team, number, role, x, y) {
  return {
    team,
    number,
    role,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: team === 'azure' ? 0 : Math.PI, // azure attacks right, crimson left
    stamina: 100,
    sprinting: false,
    tackleCooldown: 0,
    reactTimer: 0.28, // goalkeeper reaction delay before rushing a shot
    homeX: x,
    homeY: y,
  };
}

export function clampToPitch(player) {
  player.x = Math.max(PLAYER_RADIUS, Math.min(PITCH_WIDTH - PLAYER_RADIUS, player.x));
  player.y = Math.max(PLAYER_RADIUS, Math.min(PITCH_HEIGHT - PLAYER_RADIUS, player.y));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// A player runs toward (tx, ty) at `speed`, with simple separation from a
// teammate standing in the way. Returns nothing; mutates the player.
export function movePlayerToward(player, tx, ty, speed, dt, others = []) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const step = Math.min(dist, speed * dt);
  player.vx = (dx / dist) * (step / dt);
  player.vy = (dy / dist) * (step / dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.facing = Math.atan2(dy, dx);
  for (const other of others) {
    if (other === player) continue;
    const ox = player.x - other.x;
    const oy = player.y - other.y;
    const od = Math.hypot(ox, oy);
    const min = PLAYER_RADIUS * 2 + 1;
    if (od > 0.01 && od < min) {
      player.x = other.x + (ox / od) * min;
      player.y = other.y + (oy / od) * min;
    }
  }
  clampToPitch(player);
}

// The ball's own step: friction while rolling, gravity while airborne,
// bounce off the touchlines, and a goal only when it crosses a goal line
// inside the mouth and below the crossbar. Returns 'azure' | 'crimson' |
// 'post' | null: who scored, whether a post was hit, or nothing.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  const rolling = Math.exp(-BALL_ROLL_FRICTION * dt);
  ball.vx *= rolling;
  ball.vy *= rolling;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }

  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL_GRAVITY * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
      // A bouncing ball loses some of its roll on landing.
      ball.vx *= 0.7;
      ball.vy *= 0.7;
    }
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  const inMouth = Math.abs(ball.y - PITCH_CENTRE_Y) <= GOAL_MOUTH_HALF;
  const underBar = ball.z < 62;

  // Goal lines: through the mouth and under the bar is a goal. Azure defends
  // the left goal and attacks the right, so a ball over the left line is
  // Crimson's goal and over the right line is Azure's.
  if (ball.x < -BALL_RADIUS && inMouth && underBar) return 'crimson';
  if (ball.x > PITCH_WIDTH + BALL_RADIUS && inMouth && underBar) return 'azure';

  // The posts: a ball hitting the mouth's edge on a goal line bounces back.
  const nearPost =
    (ball.x < BALL_RADIUS + 2 || ball.x > PITCH_WIDTH - BALL_RADIUS - 2) &&
    Math.abs(Math.abs(ball.y - PITCH_CENTRE_Y) - GOAL_MOUTH_HALF) < BALL_RADIUS + 2 &&
    underBar;
  if (nearPost) {
    ball.vx = -ball.vx * 0.75;
    ball.vy = ball.vy * 0.75 + (ball.y < PITCH_CENTRE_Y ? -40 : 40);
    ball.x = Math.max(BALL_RADIUS + 2, Math.min(PITCH_WIDTH - BALL_RADIUS - 2, ball.x));
    return 'post';
  }

  // Touchlines and the goal line outside the mouth: the ball stays in play
  // with a bounce, so the match never stalls on a throw-in. Inside a goal
  // mouth and under the bar there is no bounce: the ball must be allowed to
  // cross the line, or the goal check above could never fire.
  const throughMouth = inMouth && underBar;
  if (ball.x < BALL_RADIUS) {
    if (throughMouth) return null;
    ball.x = BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.7;
  } else if (ball.x > PITCH_WIDTH - BALL_RADIUS) {
    if (throughMouth) return null;
    ball.x = PITCH_WIDTH - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  if (ball.y < BALL_RADIUS) {
    ball.y = BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.7;
  } else if (ball.y > PITCH_HEIGHT - BALL_RADIUS) {
    ball.y = PITCH_HEIGHT - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }
  return null;
}

// A player dribbling into the ball nudges it along. Called for the carrier
// and anyone close enough to touch it. A ball already travelling faster than
// the player runs is left alone: feet cannot slow a pass or a shot.
export function dribblePush(player, ball, dt) {
  const d = distance(player.x, player.y, ball.x, ball.y);
  if (d > PLAYER_RADIUS + BALL_RADIUS + 2) return;
  const push = 1.12;
  const speed = Math.hypot(player.vx, player.vy);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (speed <= 20 || ballSpeed > speed) return;
  ball.vx = player.vx * push;
  ball.vy = player.vy * push;
  // Keep the ball just ahead of the runner's feet.
  const nx = (ball.x - player.x) / (d || 1);
  const ny = (ball.y - player.y) / (d || 1);
  ball.x = player.x + nx * (PLAYER_RADIUS + BALL_RADIUS - 2);
  ball.y = player.y + ny * (PLAYER_RADIUS + BALL_RADIUS - 2);
}

// Kick the ball from a player toward (tx, ty). `lift` raises the shot.
export function kickBall(ball, fromX, fromY, tx, ty, speed, lift = 0) {
  const dx = tx - fromX;
  const dy = ty - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = lift;
  if (ball.z === 0 && lift > 0) ball.z = 0.5;
}

// Can this player reach the ball to kick it right now?
export function canKick(player, ball) {
  return distance(player.x, player.y, ball.x, ball.y) < PLAYER_RADIUS + BALL_RADIUS + 8 && ball.z < 26;
}

export { GOAL_DEPTH };
