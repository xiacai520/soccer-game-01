import { GOAL, PITCH, clamp, distance, normalize } from './config.js';

export function movePlayer(player, target, dt, pace = 1) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  const desired = dist < 8 ? { x: 0, y: 0 } : normalize(dx, dy);
  const speed = player.speed * pace * (0.82 + player.stamina * 0.18);
  const response = player.lunge > 0 ? 3.2 : 8.5;
  player.vx += (desired.x * speed - player.vx) * Math.min(1, dt * response);
  player.vy += (desired.y * speed - player.vy) * Math.min(1, dt * response);
  player.x = clamp(player.x + player.vx * dt, PITCH.left + 18, PITCH.right - 18);
  player.y = clamp(player.y + player.vy * dt, PITCH.top + 18, PITCH.bottom - 18);
  if (Math.hypot(player.vx, player.vy) > 18) player.facing = Math.atan2(player.vy, player.vx);
}

export function separatePlayers(state) {
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) {
      const a = state.players[i];
      const b = state.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < 34) {
        const push = (34 - dist) / 2;
        const n = normalize(dx, dy);
        a.x -= n.x * push;
        a.y -= n.y * push;
        b.x += n.x * push;
        b.y += n.y * push;
      }
    }
  }
}

export function dribbleBall(state, dt) {
  const ball = state.ball;
  if (ball.owner === null) return;
  const owner = state.players[ball.owner];
  const speed = Math.hypot(owner.vx, owner.vy);
  const lead = 25 + Math.min(16, speed * 0.035);
  const target = {
    x: owner.x + Math.cos(owner.facing) * lead,
    y: owner.y + Math.sin(owner.facing) * lead,
  };
  const blend = Math.min(1, dt * 13);
  ball.x += (target.x - ball.x) * blend;
  ball.y += (target.y - ball.y) * blend;
  ball.vx = owner.vx;
  ball.vy = owner.vy;
  ball.z = Math.max(0, ball.z - dt * 180);
  ball.shot = false;
}

export function updateLooseBall(state, dt) {
  const ball = state.ball;
  if (ball.owner !== null) return null;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 520 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 95 ? -ball.vz * 0.42 : 0;
  }
  const friction = Math.pow(ball.z > 2 ? 0.985 : 0.925, dt * 60);
  ball.vx *= friction;
  ball.vy *= friction;

  for (const postX of [PITCH.left, PITCH.right]) {
    for (const postY of [GOAL.top, GOAL.bottom]) {
      const post = { x: postX, y: postY };
      if (distance(ball, post) < 13 && ball.z < 58) {
        const n = normalize(ball.x - post.x, ball.y - post.y);
        const dot = ball.vx * n.x + ball.vy * n.y;
        ball.vx = (ball.vx - 2 * dot * n.x) * 0.72;
        ball.vy = (ball.vy - 2 * dot * n.y) * 0.72;
        ball.x = post.x + n.x * 14;
        ball.y = post.y + n.y * 14;
        return { type: 'post' };
      }
    }
  }

  if (ball.x < PITCH.left - 12 && ball.y > GOAL.top && ball.y < GOAL.bottom && ball.z < 62) return { type: 'goal', team: 1 };
  if (ball.x > PITCH.right + 12 && ball.y > GOAL.top && ball.y < GOAL.bottom && ball.z < 62) return { type: 'goal', team: 0 };
  if (ball.y < PITCH.top - 10 || ball.y > PITCH.bottom + 10) return { type: 'throw', side: ball.y < PITCH.top ? -1 : 1 };
  if (ball.x < PITCH.left - 12) return { type: 'end', defendingTeam: 0 };
  if (ball.x > PITCH.right + 12) return { type: 'end', defendingTeam: 1 };
  return null;
}

export function tryPickup(state) {
  const ball = state.ball;
  if (ball.owner !== null || (ball.pickupDelay || 0) > 0) return null;
  const speed = Math.hypot(ball.vx, ball.vy);
  const candidates = state.players
    .map((player) => ({ player, dist: distance(player, ball) }))
    .filter(({ player, dist }) => dist < (ball.shot && player.role === 'GK' ? 46 : 34))
    .sort((a, b) => a.dist - b.dist);
  if (!candidates.length) return null;
  const { player } = candidates[0];

  if (ball.shot && player.role === 'GK' && player.team !== ball.lastTouch) {
    const away = player.team === 0 ? 1 : -1;
    ball.vx = away * (330 + Math.random() * 130);
    ball.vy = (ball.y < 416 ? -1 : 1) * (190 + Math.random() * 120);
    ball.vz = 150;
    ball.shot = false;
    ball.receiver = null;
    player.dive = 0.75;
    return { type: 'save', player };
  }
  if (speed > 560 && ball.z > 18) {
    ball.vx *= -0.28;
    ball.vy += (Math.random() - 0.5) * 260;
    ball.shot = false;
    return { type: 'block', player };
  }
  if (speed > 760) return null;

  ball.owner = player.id;
  ball.lastTouch = player.team;
  ball.receiver = null;
  ball.shot = false;
  ball.vx = player.vx;
  ball.vy = player.vy;
  ball.z = 0;
  ball.vz = 0;
  if (player.team === 0 && player.role !== 'GK') state.selected = player.id;
  return { type: 'pickup', player };
}
