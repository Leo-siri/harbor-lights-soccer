// Harbor Lights Soccer — all drawing.
// One job: paint the stadium, the pitch, the players, the ball, the
// scoreboard and the overlays on the canvas. Nothing here changes the game.

import {
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  PITCH_HEIGHT,
  PITCH_OFFSET_X,
  PITCH_OFFSET_Y,
  PITCH_WIDTH,
  PLAYER_RADIUS,
  STADIUM_NAME,
  TEAMS,
} from './config.js';

const CENTRE_Y = PITCH_HEIGHT / 2;
const PITCH_CENTRE_X = PITCH_WIDTH / 2;

// The crowd: one fixed scatter of dots in the stands, coloured like a
// harbour crowd, that bounces when excitement is high (after a goal).
const CROWD_COLORS = ['#f87171', '#fbbf24', '#60a5fa', '#f472b6', '#a3e635', '#e2e8f0', '#fb923c'];
const crowdDots = [];
{
  let seed = 20261208;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 900; i++) {
    const side = Math.floor(random() * 4);
    let x;
    let y;
    if (side === 0) {
      x = random() * CANVAS_WIDTH;
      y = 56 + random() * 18;
    } else if (side === 1) {
      x = random() * CANVAS_WIDTH;
      y = PITCH_OFFSET_Y + PITCH_HEIGHT + 4 + random() * 14;
    } else if (side === 2) {
      x = 4 + random() * 18;
      y = PITCH_OFFSET_Y + random() * PITCH_HEIGHT;
    } else {
      x = PITCH_OFFSET_X + PITCH_WIDTH + 4 + random() * 18;
      y = PITCH_OFFSET_Y + random() * PITCH_HEIGHT;
    }
    crowdDots.push({ x, y, color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)], phase: random() * Math.PI * 2 });
  }
}

function toScreenX(x) {
  return PITCH_OFFSET_X + x;
}
function toScreenY(y) {
  return PITCH_OFFSET_Y + y;
}

function formatClock(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function drawStands(ctx, excitement, time) {
  ctx.fillStyle = '#17233b';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Floodlight glow along the top edge.
  const glow = ctx.createLinearGradient(0, 0, 0, 60);
  glow.addColorStop(0, 'rgba(190, 220, 255, 0.20)');
  glow.addColorStop(1, 'rgba(190, 220, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 60);
  // The crowd, bouncing with excitement after a goal.
  for (const dot of crowdDots) {
    const bounce = excitement > 0.05 ? Math.abs(Math.sin(time * 7 + dot.phase)) * excitement * 5 : 0;
    ctx.fillStyle = dot.color;
    ctx.fillRect(dot.x, dot.y - bounce, 3, 3);
  }
  // Stadium name board.
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 18);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★ ${STADIUM_NAME} ★`, CANVAS_WIDTH / 2, 9);
}

function drawPitch(ctx) {
  const x0 = PITCH_OFFSET_X;
  const y0 = PITCH_OFFSET_Y;
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9b4f' : '#358a45';
    ctx.fillRect(x0 + (PITCH_WIDTH / stripes) * i, y0, PITCH_WIDTH / stripes + 1, PITCH_HEIGHT);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, PITCH_WIDTH, PITCH_HEIGHT);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x0 + PITCH_CENTRE_X, y0);
  ctx.lineTo(x0 + PITCH_CENTRE_X, y0 + PITCH_HEIGHT);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + PITCH_CENTRE_X, y0 + CENTRE_Y, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + PITCH_CENTRE_X, y0 + CENTRE_Y, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal areas and spots, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const bx = left ? x0 : x0 + PITCH_WIDTH - 150;
    ctx.strokeRect(bx, y0 + CENTRE_Y - 130, 150, 260);
    const gx = left ? x0 : x0 + PITCH_WIDTH - 62;
    ctx.strokeRect(gx, y0 + CENTRE_Y - 78, 62, 156);
    const px = left ? x0 + 108 : x0 + PITCH_WIDTH - 108;
    ctx.beginPath();
    ctx.arc(px, y0 + CENTRE_Y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [x0, y0, 0],
    [x0 + PITCH_WIDTH, y0, Math.PI / 2],
    [x0 + PITCH_WIDTH, y0 + PITCH_HEIGHT, Math.PI],
    [x0, y0 + PITCH_HEIGHT, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const y0 = PITCH_OFFSET_Y + CENTRE_Y - GOAL_MOUTH_HALF;
  const height = GOAL_MOUTH_HALF * 2;
  for (const side of [0, 1]) {
    const x = side === 0 ? PITCH_OFFSET_X - GOAL_DEPTH : PITCH_OFFSET_X + PITCH_WIDTH;
    // Net: pale mesh with a frame.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y0, GOAL_DEPTH, height);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gx = x + 6; gx < x + GOAL_DEPTH; gx += 6) {
      ctx.beginPath();
      ctx.moveTo(gx, y0);
      ctx.lineTo(gx, y0 + height);
      ctx.stroke();
    }
    for (let gy = y0 + 8; gy < y0 + height; gy += 8) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + GOAL_DEPTH, gy);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side === 0 ? x + GOAL_DEPTH : x, y0);
    ctx.lineTo(side === 0 ? x : x + GOAL_DEPTH, y0);
    ctx.moveTo(side === 0 ? x + GOAL_DEPTH : x, y0 + height);
    ctx.lineTo(side === 0 ? x : x + GOAL_DEPTH, y0 + height);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, isControlled, time) {
  const team = TEAMS[player.team];
  const sx = toScreenX(player.x);
  const sy = toScreenY(player.y);
  // Controlled player: a pulsing gold ring and a small arrow above.
  if (isControlled) {
    const pulse = 3 + Math.sin(time * 5) * 1.5;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, PLAYER_RADIUS + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(sx, sy - PLAYER_RADIUS - 14);
    ctx.lineTo(sx - 6, sy - PLAYER_RADIUS - 6);
    ctx.lineTo(sx + 6, sy - PLAYER_RADIUS - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow, body, trim ring, number, facing tick.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 3, PLAYER_RADIUS, PLAYER_RADIUS * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(sx, sy, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = team.trim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), sx, sy + 0.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + Math.cos(player.facing) * (PLAYER_RADIUS + 4), sy + Math.sin(player.facing) * (PLAYER_RADIUS + 4));
  ctx.stroke();
  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 34;
    const pct = Math.max(0, player.stamina / 100);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(sx - w / 2, sy + PLAYER_RADIUS + 6, w, 5);
    ctx.fillStyle = pct > 0.35 ? '#4ade80' : '#f87171';
    ctx.fillRect(sx - w / 2, sy + PLAYER_RADIUS + 6, w * pct, 5);
  }
}

function drawBall(ctx, ball) {
  const sx = toScreenX(ball.x);
  const sy = toScreenY(ball.y);
  // The shadow stays on the grass; the ball rises above it when shot.
  const lift = ball.z * 0.55;
  const shadowScale = Math.max(0.5, 1 - ball.z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 3, BALL_RADIUS * shadowScale, BALL_RADIUS * 0.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const radius = BALL_RADIUS * (1 + ball.z / 260);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy - lift, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // A spinning pentagon patch so the ball reads at speed.
  const a = ball.spin;
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(sx + Math.cos(a) * radius * 0.45, sy - lift + Math.sin(a) * radius * 0.45, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx - Math.cos(a + 1.2) * radius * 0.4, sy - lift - Math.sin(a + 1.2) * radius * 0.4, radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, state) {
  const { azure, crimson } = state.score;
  const y = 24;
  const cx = CANVAS_WIDTH / 2;
  // Board panel.
  ctx.fillStyle = 'rgba(6, 12, 24, 0.85)';
  roundRect(ctx, cx - 250, 18, 500, 40, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, cx - 250, 18, 500, 40, 9);
  ctx.stroke();
  // Team chips.
  teamChip(ctx, cx - 208, y + 5, TEAMS.azure, azure);
  teamChip(ctx, cx + 208, y + 5, TEAMS.crimson, crimson, true);
  // Score in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${azure}  –  ${crimson}`, cx, y + 14);
  // Clock just under the board, red in the last 10 seconds.
  const urgent = state.clock <= 10 && state.phase === 'playing';
  ctx.fillStyle = urgent ? '#f87171' : '#e2e8f0';
  ctx.font = `${urgent ? 'bold' : '600'} 13px system-ui, sans-serif`;
  ctx.fillText(`⏱ ${formatClock(state.clock)}`, cx, y + 46);
  // Match label and mute hint at the board's edges.
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : '2:00 MATCH', 16, y + 5);
  ctx.textAlign = 'right';
  ctx.fillText('M mute', CANVAS_WIDTH - 16, y + 5);
}

function teamChip(ctx, x, y, team, goals, flip = false) {
  ctx.fillStyle = team.kit;
  roundRect(ctx, flip ? x - 64 : x, y, 64, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${team.short} ${goals}`, flip ? x - 32 : x + 32, y + 12);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHints(ctx, state) {
  ctx.fillStyle = 'rgba(6, 12, 24, 0.7)';
  ctx.fillRect(0, CANVAS_HEIGHT - 24, CANVAS_WIDTH, 24);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hints = {
    title: 'WASD / arrows move · SPACE pass · J or click shoot · SHIFT sprint · ENTER kick off',
    playing: 'WASD / arrows move · SPACE pass · J or click shoot toward the mouse · SHIFT sprint · P pause',
    goal: 'GOAL! The crowd goes wild.',
    paused: 'Paused — press P to carry on.',
    fulltime: 'Press R to play again.',
  };
  ctx.fillText(hints[state.phase] ?? hints.playing, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 12);
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const cx = CANVAS_WIDTH / 2;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOR LIGHTS', cx, 218);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('SOCCER', cx, 278);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.azure.name}  vs  ${TEAMS.crimson.name}`, cx, 322);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('A 2:00 harbour derby — pass, sprint, shoot, and beat the clock.', cx, 350);
  // Kick-off button, gently pulsing so it reads as clickable.
  const pulse = 1 + Math.sin(time * 3) * 0.03;
  const bw = 240 * pulse;
  const bh = 52 * pulse;
  ctx.fillStyle = '#2563eb';
  roundRect(ctx, cx - bw / 2, 396 - bh / 2, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - bw / 2, 396 - bh / 2, bw, bh, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('▶  KICK OFF', cx, 397);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('or press ENTER', cx, 448);
}

function drawGoalBanner(ctx, state, time) {
  const t = state.goalTimer;
  const total = 2.4;
  const progress = 1 - t / total;
  const scale = progress < 0.18 ? 0.6 + (progress / 0.18) * 0.5 : 1.1 - Math.min(0.1, (progress - 0.18) * 0.1);
  const alpha = t < 0.5 ? Math.max(0, t / 0.5) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(CANVAS_WIDTH / 2, 250);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(6, 12, 24, 0.78)';
  roundRect(ctx, -230, -52, 460, 104, 14);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  roundRect(ctx, -230, -52, 460, 104, 14);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', 0, -6);
  const scorer = TEAMS[state.lastScorer ?? 'azure'];
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(`${scorer.name} score — ${state.score.azure} : ${state.score.crimson}`, 0, 30);
  ctx.restore();
  drawConfetti(ctx, state, time);
}

const confettiPieces = [];
{
  let seed = 777;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 140; i++) {
    confettiPieces.push({
      x: random() * CANVAS_WIDTH,
      y: -random() * 300,
      color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
      speed: 120 + random() * 160,
      sway: random() * Math.PI * 2,
      size: 4 + random() * 5,
    });
  }
}

function drawConfetti(ctx, state, time) {
  const age = 2.4 - state.goalTimer;
  for (const piece of confettiPieces) {
    const y = piece.y + age * piece.speed;
    if (y > CANVAS_HEIGHT + 10) continue;
    const x = piece.x + Math.sin(time * 3 + piece.sway) * 14;
    ctx.fillStyle = piece.color;
    ctx.fillRect(x, y, piece.size, piece.size * 0.6);
  }
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.74)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const cx = CANVAS_WIDTH / 2;
  const { azure, crimson } = state.score;
  let result = 'DRAW';
  let color = '#e2e8f0';
  if (azure > crimson) {
    result = 'AZURE FC WIN!';
    color = '#60a5fa';
  } else if (crimson > azure) {
    result = 'CRIMSON ROVERS WIN!';
    color = '#f87171';
  }
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', cx, 212);
  ctx.fillStyle = color;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(result, cx, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.azure.short} ${azure}  –  ${crimson} ${TEAMS.crimson.short}`, cx, 330);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.azure.name} ${azure} — ${crimson} ${TEAMS.crimson.name}  ·  ${STADIUM_NAME}`, cx, 368);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press R to play again', cx, 408);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 6);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press P to carry on', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 28);
}

// Paint one frame. `state` is the whole match state from main.js.
export function renderGame(ctx, state, time) {
  drawStands(ctx, state.excitement, time);
  drawPitch(ctx);
  drawGoals(ctx);
  const all = [...state.azure, ...state.crimson].sort((a, b) => a.y - b.y);
  for (const player of all) {
    drawPlayer(ctx, player, player === state.controlled, time);
  }
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  drawHints(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state, time);
  if (state.phase === 'goal') drawGoalBanner(ctx, state, time);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
}
