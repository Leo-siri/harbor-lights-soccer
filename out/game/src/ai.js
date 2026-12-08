// Harbor Lights Soccer — team AI.
// One job: decide where every player who is not under the user's control
// runs. Teammates hold a shape and offer for a pass; opponents press the
// ball, mark, and tackle; goalkeepers guard their line and rush a close shot.

import { FORMATION, GOAL_MOUTH_HALF, PITCH_HEIGHT, PITCH_WIDTH, SPRINT_SPEED, WALK_SPEED } from './config.js';
import { canKick, clampToPitch, dribblePush, kickBall, movePlayerToward } from './physics.js';

const CENTRE_Y = PITCH_HEIGHT / 2;

// Mirror a formation spot for the side defending the right goal.
function formationSpot(player) {
  const [fx, fy] = FORMATION.find(([, , num]) => num === player.number) ?? [300, CENTRE_Y, 0, ''];
  return player.team === 'azure' ? { x: fx, y: fy } : { x: PITCH_WIDTH - fx, y: PITCH_HEIGHT - fy };
}

// Where a player should stand when the shape shifts toward the ball: the
// whole team leans a little toward the ball's x so the game reads as a unit.
function shapeSpot(player, ball) {
  const base = formationSpot(player);
  const lean = (ball.x - PITCH_WIDTH / 2) * 0.22;
  const leanY = (ball.y - CENTRE_Y) * 0.12;
  return {
    x: Math.max(40, Math.min(PITCH_WIDTH - 40, base.x + lean)),
    y: Math.max(40, Math.min(PITCH_HEIGHT - 40, base.y + leanY)),
  };
}

function nearestPlayer(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return { player: best, distance: bestDist };
}

// The user controls the blue outfielder nearest the ball. This picks them;
// the game switches control to the pass receiver after a pass.
export function pickControlledPlayer(azureOutfield, ball) {
  return nearestPlayer(azureOutfield, ball.x, ball.y).player;
}

// A simple pass target: the teammate furthest upfield who is not marked
// tight, preferring one ahead of the passer. Returns null when nobody is open.
export function pickPassTarget(passer, teammates, opponents) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer) continue;
    const ahead = mate.x - passer.x; // azure attacks right: ahead is +x
    const dist = Math.hypot(mate.x - passer.x, mate.y - passer.y);
    if (dist < 30 || dist > 520) continue;
    const { distance: nearestFoe } = nearestPlayer(opponents, mate.x, mate.y);
    const score = ahead * 1.2 + nearestFoe * 1.5 - dist * 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Opponents and the user's teammates, one shared update. `controlled` is the
// player the user drives; everyone else runs their job. Right after a
// kick-off (state.kickoffGrace > 0) Crimson holds its shape instead of
// pressing, so the opening touch belongs to the user.
export function updateTeamAI(state, dt) {
  const { ball, azure, crimson, controlled } = state;
  const all = [...azure, ...crimson];

  for (const player of all) {
    if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
    if (player === controlled) continue;

    if (player.role === 'goalkeeper') {
      updateGoalkeeper(player, ball, dt, all);
      continue;
    }

    const mine = player.team === 'azure' ? azure : crimson;
    const theirs = player.team === 'azure' ? crimson : azure;
    const { player: closestMate, distance: mateDist } = nearestPlayer(mine, ball.x, ball.y);
    const ballSpeed = Math.hypot(ball.vx, ball.vy);
    const ballLoose = ballSpeed > 260 || mateDist > 60;

    if (player.team === 'crimson') {
      // Crimson presses: the nearest two hunt the ball, the rest mark goalside.
      const foes = [...crimson].sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
      const pressing = foes.indexOf(player) < 2 && state.kickoffGrace <= 0;
      if (pressing) {
        const lead = 0.25; // chase where the ball will be, not where it is
        movePlayerToward(player, ball.x + ball.vx * lead, ball.y + ball.vy * lead, SPRINT_SPEED * 0.92, dt, all);
        tryTackle(player, ball, dt);
      } else {
        const spot = shapeSpot(player, ball);
        // Stay goalside of the nearest blue shirt.
        const { player: mark } = nearestPlayer(azure, player.x, player.y);
        const gx = player.team === 'crimson' ? PITCH_WIDTH : 0;
        const mx = mark ? (mark.x + gx) / 2 : spot.x;
        const my = mark ? (mark.y + CENTRE_Y) / 2 : spot.y;
        movePlayerToward(player, (spot.x + mx) / 2, (spot.y + my) / 2, WALK_SPEED * 0.85, dt, all);
      }
    } else {
      // Azure teammates: the nearest offers for the ball when it is loose,
      // the rest hold the shape and stay available for a pass.
      if (closestMate === player && ballLoose) {
        movePlayerToward(player, ball.x, ball.y, WALK_SPEED, dt, all);
      } else {
        const spot = shapeSpot(player, ball);
        movePlayerToward(player, spot.x, spot.y, WALK_SPEED * 0.8, dt, all);
      }
    }
    dribblePush(player, ball, dt);
  }
}

// A goalkeeper shuffles along the goal line tracking the ball, and rushes
// out when a fast ball is heading for the goal from close range — but only
// after a short reaction delay, so a well-placed shot from close range can
// beat them.
function updateGoalkeeper(keeper, ball, dt, all) {
  const ownGoalX = keeper.team === 'azure' ? 0 : PITCH_WIDTH;
  const goalX = keeper.team === 'azure' ? 34 : PITCH_WIDTH - 34;
  const closingFast = Math.hypot(ball.vx, ball.vy) > 380;
  const headingAtGoal =
    (keeper.team === 'azure' && ball.vx < -120) || (keeper.team === 'crimson' && ball.vx > 120);
  const nearGoal = Math.abs(ball.x - ownGoalX) < 300;
  const danger = closingFast && headingAtGoal && nearGoal;
  if (danger && keeper.reactTimer <= 0) {
    movePlayerToward(keeper, ball.x, ball.y, SPRINT_SPEED, dt, all);
  } else {
    if (danger) keeper.reactTimer -= dt;
    else keeper.reactTimer = 0.28;
    const targetY = Math.max(
      CENTRE_Y - GOAL_MOUTH_HALF + 14,
      Math.min(CENTRE_Y + GOAL_MOUTH_HALF - 14, CENTRE_Y + (ball.y - CENTRE_Y) * 0.45),
    );
    movePlayerToward(keeper, goalX, targetY, WALK_SPEED * 0.9, dt, all);
  }
  dribblePush(keeper, ball, dt);
}

// A defender close to the ball carrier pokes it loose: the ball pops free
// and the tackler cannot try again for a second, so tackles cost a miss.
function tryTackle(player, ball, dt) {
  if (player.tackleCooldown > 0) return;
  if (!canKick(player, ball)) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 200) return; // only a ball under control can be won
  const away = player.team === 'crimson' ? 1 : -1;
  kickBall(ball, player.x, player.y, player.x + away * 120, player.y + (Math.random() - 0.5) * 70, 300, 0);
  player.tackleCooldown = 1.0;
}
