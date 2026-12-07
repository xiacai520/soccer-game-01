import { GOAL, MATCH_SECONDS, PITCH, TEAM_STYLE, VIEW, clamp, formatClock } from './config.js';

function rounded(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawBackdrop(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#071827');
  sky.addColorStop(0.55, '#0d2b3a');
  sky.addColorStop(1, '#07131f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.fillStyle = '#0a2033';
  const buildings = [0, 92, 188, 292, 405, 520, 640, 758, 870, 982, 1090, 1190];
  buildings.forEach((x, index) => {
    const height = 58 + ((index * 37) % 54);
    ctx.fillRect(x, 104 - height, 104, height);
    ctx.fillStyle = 'rgba(255,209,102,.72)';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        if ((index + row + col) % 3 !== 0) ctx.fillRect(x + 14 + col * 22, 112 - height + row * 16, 7, 4);
      }
    }
    ctx.fillStyle = '#0a2033';
  });

  for (const person of state.crowd) {
    const bounce = Math.sin(state.time * (state.celebration > 0 ? 9 : 2.2) + person.phase) * (state.celebration > 0 ? 3.2 : 0.8);
    ctx.fillStyle = `hsl(${person.hue} 72% ${58 + Math.sin(person.phase) * 10}%)`;
    ctx.beginPath();
    ctx.arc(person.x, person.y + bounce, person.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255,224,138,.55)';
  ctx.lineWidth = 2;
  for (const y of [92, 724]) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.quadraticCurveTo(640, y + (y < 400 ? 28 : -28), 1246, y);
    ctx.stroke();
    for (let i = 0; i < 25; i++) {
      const x = 52 + i * 49;
      const sag = Math.sin((i / 24) * Math.PI) * (y < 400 ? 24 : -24);
      const glow = ctx.createRadialGradient(x, y + sag, 0, x, y + sag, 18);
      glow.addColorStop(0, 'rgba(255,209,102,.9)');
      glow.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y + sag, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe6a3';
      ctx.beginPath();
      ctx.arc(x, y + sag, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPitch(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#177245';
  rounded(ctx, PITCH.left - 28, PITCH.top - 24, PITCH.right - PITCH.left + 56, PITCH.bottom - PITCH.top + 48, 28);
  ctx.fill();
  ctx.restore();

  const stripeWidth = (PITCH.right - PITCH.left) / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#1b7d4b' : '#218653';
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
  }
  const sheen = ctx.createLinearGradient(PITCH.left, PITCH.top, PITCH.right, PITCH.bottom);
  sheen.addColorStop(0, 'rgba(255,255,255,.10)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,.13)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);

  ctx.strokeStyle = 'rgba(255,255,255,.92)';
  ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(640, PITCH.top);
  ctx.lineTo(640, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 416, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(640, 416, 5, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [0, 1]) {
    const edge = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(edge, edge + dir * 154), 250, 154, 332);
    ctx.strokeRect(Math.min(edge, edge + dir * 66), 322, 66, 188);
    ctx.beginPath();
    ctx.arc(edge + dir * 112, 416, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(edge + dir * 154, 416, 62, side === 0 ? -0.94 : Math.PI - 0.94, side === 0 ? 0.94 : Math.PI + 0.94);
    ctx.stroke();
  }

  for (const [x, y, start] of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, Math.PI * 1.5],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 18, start, start + Math.PI / 2);
    ctx.stroke();
  }

  for (const side of [0, 1]) {
    const edge = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? -1 : 1;
    const x = edge + dir * GOAL.depth;
    ctx.fillStyle = 'rgba(240,248,255,.18)';
    ctx.fillRect(Math.min(edge, x), GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);
    ctx.strokeStyle = 'rgba(255,255,255,.48)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(edge + dir * i * 8.5, GOAL.top);
      ctx.lineTo(edge + dir * i * 8.5, GOAL.bottom);
      ctx.stroke();
    }
    for (let i = 0; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(edge, x), GOAL.top + i * 15);
      ctx.lineTo(Math.max(edge, x), GOAL.top + i * 15);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(edge, GOAL.top);
    ctx.lineTo(x, GOAL.top);
    ctx.lineTo(x, GOAL.bottom);
    ctx.lineTo(edge, GOAL.bottom);
    ctx.stroke();
  }
}

function drawPlayer(ctx, state, player) {
  const style = TEAM_STYLE[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(state.time * 13 + player.phase) * clamp(speed / 260, 0, 1);
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(1.18, 1.18);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath();
  ctx.ellipse(3, 18, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(player.facing);

  ctx.strokeStyle = style.skin[player.index];
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-14 - stride * 5, -15);
  ctx.moveTo(-4, 8);
  ctx.lineTo(-14 + stride * 5, 15);
  ctx.stroke();

  ctx.fillStyle = style.shorts;
  rounded(ctx, -13, -11, 17, 22, 6);
  ctx.fill();
  ctx.fillStyle = style.shirt;
  ctx.beginPath();
  ctx.ellipse(2, 0, 17, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = style.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -13);
  ctx.lineTo(12, 13);
  ctx.stroke();

  ctx.strokeStyle = style.skin[player.index];
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(4, -13);
  ctx.lineTo(14 + stride * 4, -19);
  ctx.moveTo(4, 13);
  ctx.lineTo(14 - stride * 4, 19);
  ctx.stroke();

  ctx.fillStyle = style.skin[player.index];
  ctx.beginPath();
  ctx.arc(7, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.index % 2 ? '#2b211c' : '#111827';
  ctx.beginPath();
  ctx.arc(4.5, 0, 8, Math.PI * 0.55, Math.PI * 1.45);
  ctx.fill();

  ctx.rotate(-player.facing);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), -3, 1);
  ctx.restore();

  if (player.id === state.selected && state.mode === 'playing') {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(player.x, player.y + 3, 27, state.time * 1.8, state.time * 1.8 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(4,18,28,.78)';
    rounded(ctx, player.x - 29, player.y + 31, 58, 7, 4);
    ctx.fill();
    ctx.fillStyle = player.stamina > 0.28 ? '#7bf1a8' : '#ff5964';
    rounded(ctx, player.x - 27, player.y + 33, 54 * player.stamina, 3, 2);
    ctx.fill();
  }
  if (state.ball.owner === player.id) {
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y + 3, 23, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBall(ctx, state) {
  for (const point of state.trail) {
    ctx.fillStyle = `rgba(255,224,138,${point.life * 0.35})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y - point.z, 5 + point.life * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const ball = state.ball;
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 9, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const y = ball.y - ball.z;
  const gradient = ctx.createRadialGradient(ball.x - 4, y - 5, 2, ball.x, y, 14);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(ball.x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#172033';
  for (const [dx, dy] of [[0, 0], [-8, -5], [8, -5], [-7, 7], [8, 7]]) {
    ctx.beginPath();
    ctx.arc(ball.x + dx, y + dy, dx === 0 ? 4.2 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(23,32,51,.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
}

function drawScoreboard(ctx, state) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.38)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = 'rgba(5,20,32,.92)';
  rounded(ctx, 386, 18, 508, 72, 18);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,.55)';
  ctx.lineWidth = 2;
  rounded(ctx, 386, 18, 508, 72, 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = '900 25px Inter, sans-serif';
  ctx.fillStyle = TEAM_STYLE[0].shirt;
  ctx.textAlign = 'right';
  ctx.fillText('LANTERN', 548, 43);
  ctx.fillStyle = TEAM_STYLE[1].shirt;
  ctx.textAlign = 'left';
  ctx.fillText('COMET', 732, 43);
  ctx.fillStyle = '#fff8e6';
  ctx.font = '950 42px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score[0]} – ${state.score[1]}`, 640, 43);
  ctx.font = '800 17px Inter, sans-serif';
  ctx.fillStyle = state.goldenGoal ? '#ffd166' : '#bfe8dc';
  const clock = state.goldenGoal ? `+${formatClock(state.clock - MATCH_SECONDS)} GOLDEN GOAL` : formatClock(state.clock);
  ctx.fillText(clock, 640, 74);
  ctx.font = '700 12px Inter, sans-serif';
  ctx.fillStyle = '#9fb8c8';
  ctx.textAlign = 'right';
  ctx.fillText(`SHOTS ${state.stats.shots[0]}`, 548, 74);
  ctx.textAlign = 'left';
  ctx.fillText(`SHOTS ${state.stats.shots[1]}`, 732, 74);
}

function drawAim(ctx, state, input) {
  const owner = state.ball.owner === null ? null : state.players[state.ball.owner];
  if (!owner || owner.id !== state.selected || state.mode !== 'playing') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,.72)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(state.ball.x, state.ball.y);
  ctx.lineTo(input.mouse.x, input.mouse.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(input.mouse.x, input.mouse.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  if (state.charge > 0) {
    ctx.fillStyle = 'rgba(4,18,28,.82)';
    rounded(ctx, owner.x - 42, owner.y - 48, 84, 13, 7);
    ctx.fill();
    const gradient = ctx.createLinearGradient(owner.x - 40, 0, owner.x + 40, 0);
    gradient.addColorStop(0, '#7bf1a8');
    gradient.addColorStop(0.65, '#ffd166');
    gradient.addColorStop(1, '#ff5964');
    ctx.fillStyle = gradient;
    rounded(ctx, owner.x - 40, owner.y - 46, 80 * state.charge, 9, 5);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.x * 0.03 + state.time * 4);
    ctx.fillStyle = `hsla(${particle.hue} 90% 64% / ${clamp(particle.life, 0, 1)})`;
    ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
    ctx.restore();
  }
}

function drawOverlay(ctx, state) {
  if (state.mode === 'menu') {
    ctx.fillStyle = 'rgba(3,14,24,.58)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 24px Inter, sans-serif';
    ctx.fillText('ROOFTOP FIVE-A-SIDE', 640, 282);
    ctx.fillStyle = '#fff8e6';
    ctx.font = '950 76px Inter, sans-serif';
    ctx.fillText('LANTERN LEAGUE', 640, 350);
    ctx.font = '600 24px Inter, sans-serif';
    ctx.fillStyle = '#d9f4ec';
    ctx.fillText('Pass through pressure. Press as a team. Finish under the lights.', 640, 398);
    ctx.fillStyle = '#13b8a6';
    rounded(ctx, 500, 438, 280, 58, 29);
    ctx.fill();
    ctx.fillStyle = '#06231f';
    ctx.font = '900 24px Inter, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER', 640, 468);
  }

  if (state.banner && state.time < state.bannerUntil) {
    ctx.save();
    ctx.translate(640, 416);
    const scale = 1 + Math.sin(state.time * 8) * 0.018;
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(5,20,32,.88)';
    rounded(ctx, -330, -58, 660, 116, 24);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    rounded(ctx, -330, -58, 660, 116, 24);
    ctx.stroke();
    ctx.fillStyle = '#fff8e6';
    ctx.font = '950 54px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, 0, 2);
    ctx.restore();
  }

  if (state.mode === 'paused') {
    ctx.fillStyle = 'rgba(3,14,24,.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff8e6';
    ctx.font = '950 58px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 400);
    ctx.font = '700 22px Inter, sans-serif';
    ctx.fillText('Press P to resume', 640, 446);
  }

  if (state.mode === 'fulltime') {
    const winner = state.score[0] === state.score[1] ? 'HONOURS EVEN' : state.score[0] > state.score[1] ? 'LANTERN WIN' : 'COMET WIN';
    ctx.fillStyle = 'rgba(3,14,24,.48)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = 'rgba(5,20,32,.94)';
    rounded(ctx, 360, 218, 560, 360, 28);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    rounded(ctx, 360, 218, 560, 360, 28);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 24px Inter, sans-serif';
    ctx.fillText('FULL TIME', 640, 272);
    ctx.fillStyle = '#fff8e6';
    ctx.font = '950 58px Inter, sans-serif';
    ctx.fillText(winner, 640, 332);
    ctx.font = '950 76px Inter, sans-serif';
    ctx.fillText(`${state.score[0]} – ${state.score[1]}`, 640, 416);
    const possession = Math.round(100 * state.stats.possession[0] / Math.max(1, state.stats.possession[0] + state.stats.possession[1]));
    ctx.font = '700 21px Inter, sans-serif';
    ctx.fillStyle = '#d9f4ec';
    ctx.fillText(`Possession ${possession}% · Shots ${state.stats.shots[0]}–${state.stats.shots[1]} · Passes ${state.stats.passes[0]}`, 640, 478);
    ctx.fillStyle = '#13b8a6';
    rounded(ctx, 500, 508, 280, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#06231f';
    ctx.font = '900 21px Inter, sans-serif';
    ctx.fillText('PRESS R FOR REMATCH', 640, 533);
  }
}

export function render(ctx, state, input) {
  drawBackdrop(ctx, state);
  drawPitch(ctx);
  drawAim(ctx, state, input);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, state, player);
  drawBall(ctx, state);
  drawParticles(ctx, state);
  drawScoreboard(ctx, state);

  if (state.mode === 'playing') {
    ctx.fillStyle = 'rgba(5,20,32,.78)';
    rounded(ctx, 350, 709, 580, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#e9fff7';
    ctx.font = '700 17px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.message, 640, 725);
  }
  drawOverlay(ctx, state);
}
