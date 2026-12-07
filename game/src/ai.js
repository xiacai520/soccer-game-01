import { GOAL, PITCH, clamp, distance } from './config.js';

function shiftedHome(state, player) {
  const attack = player.team === 0 ? 1 : -1;
  const owner = state.ball.owner === null ? null : state.players[state.ball.owner];
  const hasBall = owner?.team === player.team;
  const ballPull = (state.ball.x - 640) * (hasBall ? 0.16 : 0.11);
  const widthPull = (state.ball.y - 416) * 0.10;
  return {
    x: clamp(player.home.x + ballPull + (hasBall ? attack * 34 : -attack * 18), PITCH.left + 34, PITCH.right - 34),
    y: clamp(player.home.y + widthPull, PITCH.top + 34, PITCH.bottom - 34),
  };
}

function nearestOutfield(state, team, point, exclude = new Set()) {
  return state.players
    .filter((player) => player.team === team && player.role !== 'GK' && !exclude.has(player.id))
    .sort((a, b) => distance(a, point) - distance(b, point));
}

export function aiTarget(state, player) {
  const ball = state.ball;
  const owner = ball.owner === null ? null : state.players[ball.owner];

  if (player.role === 'GK') {
    const goalX = player.team === 0 ? PITCH.left + 42 : PITCH.right - 42;
    const danger = player.team === 0
      ? clamp(1 - (ball.x - PITCH.left) / 430, 0, 1)
      : clamp(1 - (PITCH.right - ball.x) / 430, 0, 1);
    const stepOut = (player.team === 0 ? 1 : -1) * danger * 38;
    return {
      x: goalX + stepOut,
      y: clamp(416 + (ball.y - 416) * (0.52 + danger * 0.3), GOAL.top + 22, GOAL.bottom - 22),
      pace: 1.28,
    };
  }

  if (owner?.id === player.id) {
    const goalX = player.team === 0 ? PITCH.right : PITCH.left;
    const lane = player.y < 416 ? 330 : 502;
    return { x: goalX, y: lane + Math.sin(state.time * 1.7 + player.phase) * 44, pace: 0.96 };
  }

  if (ball.receiver === player.id) return { x: ball.x, y: ball.y, pace: 1.08 };

  if (!owner) {
    const chasers = nearestOutfield(state, player.team, ball);
    if (chasers[0]?.id === player.id) return { x: ball.x, y: ball.y, pace: 1.05 };
    if (chasers[1]?.id === player.id) {
      const goalX = player.team === 0 ? PITCH.left : PITCH.right;
      return { x: (ball.x + goalX) / 2, y: ball.y, pace: 0.92 };
    }
  } else if (owner.team !== player.team) {
    const pressers = nearestOutfield(state, player.team, owner);
    if (pressers[0]?.id === player.id) {
      const goalSide = player.team === 0 ? -18 : 18;
      return { x: owner.x + goalSide, y: owner.y, pace: 1.13 };
    }
    if (pressers[1]?.id === player.id) {
      const goalX = player.team === 0 ? PITCH.left + 90 : PITCH.right - 90;
      return { x: (owner.x + goalX) / 2, y: clamp(owner.y + (player.y < owner.y ? -86 : 86), PITCH.top + 42, PITCH.bottom - 42), pace: 0.94 };
    }
  } else {
    const home = shiftedHome(state, player);
    if (player.role === 'FW') {
      const attack = player.team === 0 ? 1 : -1;
      return {
        x: clamp(Math.max(home.x, owner.x + attack * 190) * (attack > 0 ? 1 : 0) + Math.min(home.x, owner.x + attack * 190) * (attack < 0 ? 1 : 0), PITCH.left + 48, PITCH.right - 48),
        y: clamp(home.y + Math.sin(state.time * 0.9 + player.phase) * 58, PITCH.top + 52, PITCH.bottom - 52),
        pace: 0.98,
      };
    }
    if (player.role === 'MF') {
      return { x: home.x, y: clamp(home.y + (owner.y < 416 ? 92 : -92), PITCH.top + 48, PITCH.bottom - 48), pace: 0.9 };
    }
    return { ...home, pace: 0.82 };
  }

  return { ...shiftedHome(state, player), pace: 0.86 };
}

export function bestPassTarget(state, passer, aim) {
  const attack = passer.team === 0 ? 1 : -1;
  return state.players
    .filter((player) => player.team === passer.team && player.id !== passer.id && player.role !== 'GK')
    .map((player) => {
      const lead = { x: player.x + player.vx * 0.28 + attack * 24, y: player.y + player.vy * 0.28 };
      const aimError = Math.hypot(lead.x - aim.x, lead.y - aim.y);
      const forward = (lead.x - passer.x) * attack;
      const openness = Math.min(...state.players.filter((p) => p.team !== passer.team).map((p) => distance(p, lead)));
      return { player, lead, score: aimError - forward * 0.22 - openness * 0.35 };
    })
    .sort((a, b) => a.score - b.score)[0];
}

export function pressureOn(state, player) {
  const opponents = state.players.filter((candidate) => candidate.team !== player.team && candidate.role !== 'GK');
  return Math.min(...opponents.map((candidate) => distance(candidate, player)));
}
