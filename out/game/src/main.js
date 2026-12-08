// Harbor Lights Soccer — match flow and the game loop.
// One job: own the match state (title, playing, goal, paused, full time),
// wire input to the controlled player, run the clock, and call the other
// modules in order every frame. Azure FC (blue) is the user's team.

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FORMATION,
  GOAL_CELEBRATION_SECONDS,
  GOAL_MOUTH_HALF,
  MATCH_SECONDS,
  MIN_STAMINA_TO_SPRINT,
  PASS_SPEED,
  PITCH_HEIGHT,
  PITCH_WIDTH,
  SHOT_LIFT,
  SHOT_SPEED,
  SPRINT_DRAIN_PER_SECOND,
  SPRINT_SPEED,
  STAMINA_REGEN_PER_SECOND,
  TEAMS,
  WALK_SPEED,
} from './config.js';
import { playGoalCheer, playKick, playPass, playPostClang, playWhistle, toggleMute, unlockAudio } from './audio.js';
import { createInput } from './input.js';
import { pickControlledPlayer, pickPassTarget, updateTeamAI } from './ai.js';
import { canKick, clampToPitch, createBall, createPlayer, dribblePush, kickBall, stepBall } from './physics.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const CENTRE_Y = PITCH_HEIGHT / 2;

// ---- match state ---------------------------------------------------------

function createTeams() {
  const azure = [];
  const crimson = [];
  for (const [fx, fy, number, role] of FORMATION) {
    azure.push(createPlayer('azure', number, role, fx, fy));
    crimson.push(createPlayer('crimson', number, role, PITCH_WIDTH - fx, PITCH_HEIGHT - fy));
  }
  return { azure, crimson };
}

function resetPositions(state) {
  const { azure, crimson } = createTeams();
  state.azure = azure;
  state.crimson = crimson;
  state.ball = createBall();
  state.controlled = pickControlledPlayer(
    azure.filter((p) => p.role !== 'goalkeeper'),
    state.ball,
  );
}

const state = {
  phase: 'title', // title | playing | goal | paused | fulltime
  clock: MATCH_SECONDS,
  score: { azure: 0, crimson: 0 },
  goalTimer: 0,
  lastScorer: null,
  excitement: 0, // crowd energy 0..1, decays over time
  kickoffGrace: 0, // seconds after a kick-off during which Crimson holds shape
  azure: [],
  crimson: [],
  ball: createBall(),
  controlled: null,
  time: 0,
};
resetPositions(state);

// ---- match flow ----------------------------------------------------------

function startMatch() {
  state.score = { azure: 0, crimson: 0 };
  state.clock = MATCH_SECONDS;
  state.lastScorer = null;
  state.excitement = 0;
  resetPositions(state);
  state.kickoffGrace = 1.5;
  state.phase = 'playing';
  playWhistle(1);
}

function onGoal(scorer) {
  state.score[scorer] += 1;
  state.lastScorer = scorer;
  state.goalTimer = GOAL_CELEBRATION_SECONDS;
  state.excitement = 1;
  state.phase = 'goal';
  playGoalCheer();
  playWhistle(1);
}

function endMatch() {
  state.phase = 'fulltime';
  state.excitement = 0.4;
  playWhistle(3);
}

function kickoffReset() {
  resetPositions(state);
  state.kickoffGrace = 1.5;
  state.phase = 'playing';
}

// ---- the user's player ---------------------------------------------------

function updateControlledPlayer(dt) {
  const player = state.controlled;
  if (!player) return;
  const move = input.moveVector();
  const wantSprint = input.sprinting && player.stamina > MIN_STAMINA_TO_SPRINT && (move.x !== 0 || move.y !== 0);
  player.sprinting = wantSprint;
  const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  // The player's velocity is the movement itself, every frame — including
  // zero when standing still — so dribbling reads the real run, never a
  // stale velocity left over from the AI's last move.
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  if (move.x !== 0 || move.y !== 0) {
    player.x += move.x * speed * dt;
    player.y += move.y * speed * dt;
    player.facing = Math.atan2(move.y, move.x);
    clampToPitch(player);
  }
  if (wantSprint) {
    player.stamina = Math.max(0, player.stamina - SPRINT_DRAIN_PER_SECOND * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + STAMINA_REGEN_PER_SECOND * dt);
  }
  dribblePush(player, state.ball, dt);

  // Space: pass to the most open teammate upfield. J or a mouse click:
  // shoot toward the pointer (or the goal when no pointer is set).
  if (input.wasPressed('Space') && canKick(player, state.ball)) {
    const mates = state.azure.filter((p) => p.role !== 'goalkeeper');
    const target = pickPassTarget(player, mates, state.crimson);
    if (target) {
      kickBall(state.ball, player.x, player.y, target.x, target.y, PASS_SPEED, 0);
      playPass();
      // Control switches to the receiver, so a pass feels like a pass.
      state.controlled = target;
    }
  }
  if (input.wasPressed('KeyJ') && canKick(player, state.ball)) {
    shootAtGoal(player);
  }
  const click = input.consumeClick();
  if (click && canKick(player, state.ball)) {
    // Canvas pixels map 1:1 to pitch space, offset by the pitch origin.
    const px = click.x - 30;
    const py = click.y - 84;
    shootToward(player, px, py);
  }
}

function shootAtGoal(player) {
  const goalX = PITCH_WIDTH;
  const goalY = CENTRE_Y + (Math.random() - 0.5) * GOAL_MOUTH_HALF * 1.4;
  kickBall(state.ball, player.x, player.y, goalX, goalY, SHOT_SPEED, SHOT_LIFT);
  playKick(1);
}

function shootToward(player, tx, ty) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 20) return;
  kickBall(state.ball, player.x, player.y, tx, ty, SHOT_SPEED, SHOT_LIFT);
  playKick(1);
}

// ---- per-frame update ----------------------------------------------------

function update(dt) {
  state.time += dt;
  state.excitement = Math.max(0, state.excitement - dt * 0.25);

  if (input.wasPressed('KeyM')) toggleMute();

  if (state.phase === 'title') {
    unlockAudio();
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      startMatch();
    } else {
      const click = input.consumeClick();
      if (click) {
        // The kick-off button spans x 380..620, y 370..422 on the canvas.
        if (click.x >= 380 && click.x <= 620 && click.y >= 370 && click.y <= 422) startMatch();
      }
    }
    return;
  }

  if (state.phase === 'fulltime') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter')) startMatch();
    return;
  }

  if (state.phase === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) state.phase = 'playing';
    return;
  }

  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    stepBall(state.ball, dt);
    if (state.goalTimer <= 0) kickoffReset();
    return;
  }

  // Playing.
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    state.phase = 'paused';
    return;
  }
  if (state.kickoffGrace > 0) state.kickoffGrace -= dt;
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    endMatch();
    return;
  }

  updateControlledPlayer(dt);
  updateTeamAI(state, dt);
  // The ball carrier's teammates may have the ball; keep the dribble honest
  // for whoever touches it last.
  for (const player of [...state.azure, ...state.crimson]) {
    if (player !== state.controlled) dribblePush(player, state.ball, dt);
  }
  const result = stepBall(state.ball, dt);
  if (result === 'azure' || result === 'crimson') {
    onGoal(result);
  } else if (result === 'post') {
    playPostClang();
  }
  // Control follows the ball: whoever on Azure is nearest to it becomes the
  // controlled player when the ball is loose or changes hands.
  const outfield = state.azure.filter((p) => p.role !== 'goalkeeper');
  const nearest = pickControlledPlayer(outfield, state.ball);
  const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
  const holder = [...state.azure, ...state.crimson].find((p) => canKick(p, state.ball) && ballSpeed < 200);
  if (holder && holder.team === 'azure' && holder !== state.controlled) {
    state.controlled = holder;
  } else if (!holder && nearest !== state.controlled && ballSpeed < 120) {
    state.controlled = nearest;
  }
}

// ---- loop ----------------------------------------------------------------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  renderGame(ctx, state, state.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A small hook for the maker's own play-tests and screenshots: it only
// drives the same state the game itself uses (score, clock, goal banner).
// It ships in the game because the screenshots are taken from this code.
window.__soccer = {
  state,
  startMatch,
  scoreGoal(team) {
    if (state.phase === 'playing') onGoal(team);
  },
  setClock(seconds) {
    state.clock = seconds;
  },
  setScore(azure, crimson) {
    state.score = { azure, crimson };
  },
};

requestAnimationFrame(frame);
