import { GOAL, MATCH_SECONDS, PITCH, clamp, distance, normalize } from './config.js';
import { MatchAudio } from './audio.js';
import { Input } from './input.js';
import { createMatch, resetKickoff, stageScreenshot } from './state.js';
import { aiTarget, bestPassTarget, pressureOn } from './ai.js';
import { dribbleBall, movePlayer, separatePlayers, tryPickup, updateLooseBall } from './physics.js';
import { render } from './render.js';

const canvas = document.querySelector('#pitch');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new MatchAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = createMatch(Number(params.get('seed') || 7));
stageScreenshot(state, shot);
if (shot) state.time = 42;

function announce(text, seconds = 2.2) {
  state.banner = text;
  state.bannerUntil = state.time + seconds;
}

function startMatch() {
  const crowd = state.crowd;
  state = createMatch(11);
  state.crowd = crowd;
  state.mode = 'playing';
  state.message = 'Kick-off — find Jun between the lines.';
  announce('KICK OFF', 1.25);
  audio.unlock();
  audio.whistle();
}

function releaseBall(owner, target, speed, options = {}) {
  const direction = normalize(target.x - state.ball.x, target.y - state.ball.y);
  state.ball.owner = null;
  state.ball.receiver = options.receiver ?? null;
  state.ball.lastTouch = owner.team;
  state.ball.shot = Boolean(options.shot);
  state.ball.pickupDelay = options.pickupDelay ?? 0.12;
  state.ball.vx = direction.x * speed;
  state.ball.vy = direction.y * speed;
  state.ball.vz = options.lift ?? 0;
  state.ball.z = Math.max(state.ball.z, options.startZ ?? 0);
  owner.kickAnim = 0.3;
  owner.cooldown = Math.max(owner.cooldown, 0.28);
}

function passBall(owner, aim) {
  const choice = bestPassTarget(state, owner, aim);
  if (!choice) return;
  const dist = distance(state.ball, choice.lead);
  releaseBall(owner, choice.lead, clamp(430 + dist * 0.85, 520, 860), { receiver: choice.player.id });
  state.stats.passes[owner.team]++;
  state.message = owner.team === 0
    ? `${owner.name} finds ${choice.player.name} in stride.`
    : `${owner.name} switches the point of attack.`;
  audio.pass();
}

function shootBall(owner, aim, power = 0.72) {
  const goalX = owner.team === 0 ? PITCH.right + 18 : PITCH.left - 18;
  const target = aim && Math.abs(aim.x - goalX) < 260
    ? { x: goalX, y: clamp(aim.y, GOAL.top + 12, GOAL.bottom - 12) }
    : { x: goalX, y: owner.y < 416 ? GOAL.bottom - 24 : GOAL.top + 24 };
  releaseBall(owner, target, 690 + power * 520, {
    shot: true,
    lift: 90 + power * 190,
    startZ: 2,
    pickupDelay: 0.08,
  });
  state.stats.shots[owner.team]++;
  state.message = owner.team === 0 ? `${owner.name} lets fly!` : `${owner.name} drives it toward Mina's goal!`;
  audio.kick(power);
}

function switchPlayer() {
  const candidates = state.players
    .filter((player) => player.team === 0 && player.role !== 'GK' && player.id !== state.selected)
    .sort((a, b) => distance(a, state.ball) - distance(b, state.ball));
  if (candidates[0]) {
    state.selected = candidates[0].id;
    state.message = `You control ${candidates[0].name}.`;
  }
}

function tackle() {
  const player = state.players[state.selected];
  if (!player || player.cooldown > 0 || state.ball.owner === player.id) return;
  const owner = state.ball.owner === null ? null : state.players[state.ball.owner];
  const target = owner || state.ball;
  const direction = normalize(target.x - player.x, target.y - player.y);
  player.vx += direction.x * 330;
  player.vy += direction.y * 330;
  player.lunge = 0.28;
  player.cooldown = 0.72;
  player.stamina = clamp(player.stamina - 0.08, 0, 1);
  audio.tackle();
  if (owner && owner.team !== player.team && distance(player, owner) < 54) {
    state.stats.tackles[0]++;
    if (Math.random() < 0.68) {
      state.ball.owner = player.id;
      state.ball.lastTouch = 0;
      state.ball.receiver = null;
      state.message = `${player.name} wins it cleanly — counter!`;
    } else {
      state.ball.owner = null;
      state.ball.receiver = null;
      state.ball.vx = direction.x * 360;
      state.ball.vy = direction.y * 360 + (Math.random() - 0.5) * 180;
      state.ball.pickupDelay = 0.18;
      state.message = `${player.name} pokes it loose.`;
    }
  }
}

function confetti(team) {
  for (let i = 0; i < 150; i++) {
    state.particles.push({
      x: 120 + Math.random() * 1040,
      y: 96 + Math.random() * 250,
      vx: -90 + Math.random() * 180,
      vy: 30 + Math.random() * 150,
      life: 1.2 + Math.random() * 1.4,
      hue: team === 0 ? [45, 174, 150, 205][i % 4] : [350, 20, 265, 45][i % 4],
      size: 3 + Math.random() * 6,
    });
  }
}

function awardGoal(team) {
  state.score[team]++;
  state.lastScorer = team;
  state.celebration = 2.35;
  state.restartTeam = 1 - team;
  state.ball.owner = null;
  state.ball.receiver = null;
  state.ball.vx *= 0.12;
  state.ball.vy *= 0.12;
  announce(team === 0 ? `GOAL — LANTERN ${state.score[0]}–${state.score[1]}` : `GOAL — COMET ${state.score[0]}–${state.score[1]}`, 2.3);
  state.message = team === 0 ? 'The lanterns shake — what a finish!' : 'Comet silence the rooftop. Respond.';
  confetti(team);
  audio.goal();
}

function restartFromOut(event) {
  const lastTouch = state.ball.lastTouch;
  let team;
  let x = clamp(state.ball.x, PITCH.left + 36, PITCH.right - 36);
  let y = clamp(state.ball.y, PITCH.top + 36, PITCH.bottom - 36);
  let label;
  if (event.type === 'throw') {
    team = 1 - lastTouch;
    y = event.side < 0 ? PITCH.top + 34 : PITCH.bottom - 34;
    label = 'Throw-in';
  } else {
    const attackingTeam = 1 - event.defendingTeam;
    if (lastTouch === event.defendingTeam) {
      team = attackingTeam;
      x = event.defendingTeam === 0 ? PITCH.left + 42 : PITCH.right - 42;
      y = state.ball.y < 416 ? PITCH.top + 42 : PITCH.bottom - 42;
      label = 'Corner';
    } else {
      team = event.defendingTeam;
      x = event.defendingTeam === 0 ? PITCH.left + 92 : PITCH.right - 92;
      y = 416;
      label = 'Goal kick';
    }
  }
  const taker = state.players
    .filter((player) => player.team === team && player.role !== 'GK')
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  taker.x = x;
  taker.y = y;
  taker.vx = 0;
  taker.vy = 0;
  state.ball = { x, y, vx: 0, vy: 0, z: 0, vz: 0, owner: taker.id, lastTouch: team, receiver: null, shot: false, pickupDelay: 0 };
  if (team === 0) state.selected = taker.id;
  state.message = `${label} to ${team === 0 ? 'Lantern' : 'Comet'} — reset and go again.`;
  audio.whistle();
}

function opponentDecision(owner, dt) {
  state.aiDecision = (state.aiDecision || 0) - dt;
  if (state.aiDecision > 0) return;
  state.aiDecision = 0.42;
  const pressure = pressureOn(state, owner);
  const goalDistance = owner.x - PITCH.left;
  if (goalDistance < 330 && Math.random() < 0.72) {
    shootBall(owner, { x: PITCH.left, y: owner.y < 416 ? GOAL.bottom - 28 : GOAL.top + 28 }, 0.62 + Math.random() * 0.3);
  } else if (pressure < 92 || Math.random() < 0.24) {
    const forwardAim = { x: Math.max(PITCH.left + 70, owner.x - 260), y: clamp(owner.y + (Math.random() - 0.5) * 360, PITCH.top + 60, PITCH.bottom - 60) };
    passBall(owner, forwardAim);
  }
}

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 95 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  for (const point of state.trail) point.life -= dt * 2.4;
  state.trail = state.trail.filter((point) => point.life > 0);
}

function update(dt) {
  if (shot) return;
  state.time += dt;
  updateParticles(dt);

  if (input.wasPressed('m')) {
    audio.muted = !audio.muted;
    state.message = audio.muted ? 'Sound off.' : 'Sound on.';
  }
  if (state.mode === 'menu') {
    if (input.wasPressed('enter', ' ') || input.mouse.clicked) startMatch();
    return;
  }
  if (input.wasPressed('r')) {
    startMatch();
    return;
  }
  if (state.mode === 'fulltime') return;
  if (input.wasPressed('p', 'escape')) {
    state.mode = state.mode === 'paused' ? 'playing' : 'paused';
    return;
  }
  if (state.mode !== 'playing') return;

  state.clock += dt;
  if (state.clock >= MATCH_SECONDS && state.score[0] !== state.score[1] && state.celebration <= 0) {
    state.mode = 'fulltime';
    audio.whistle(true);
    return;
  }
  if (state.clock >= MATCH_SECONDS && state.score[0] === state.score[1] && !state.goldenGoal) {
    state.goldenGoal = true;
    announce('GOLDEN GOAL', 1.8);
    state.message = 'Next goal wins the rooftop derby.';
  }

  if (state.celebration > 0) {
    state.celebration -= dt;
    if (state.celebration <= 0) {
      if (state.goldenGoal || state.clock >= MATCH_SECONDS) {
        state.mode = 'fulltime';
        audio.whistle(true);
      } else resetKickoff(state, state.restartTeam);
    }
    return;
  }

  for (const player of state.players) {
    player.cooldown = Math.max(0, player.cooldown - dt);
    player.lunge = Math.max(0, player.lunge - dt);
    player.dive = Math.max(0, player.dive - dt);
    player.kickAnim = Math.max(0, player.kickAnim - dt);
    player.stamina = clamp(player.stamina + dt * 0.045, 0, 1);
  }
  state.ball.pickupDelay = Math.max(0, (state.ball.pickupDelay || 0) - dt);

  const selected = state.players[state.selected];
  const axis = input.axis();
  const sprinting = input.keys.has('shift') && selected.stamina > 0.04 && axis.active;
  if (sprinting) selected.stamina = clamp(selected.stamina - dt * 0.24, 0, 1);
  movePlayer(selected, { x: selected.x + axis.x * 120, y: selected.y + axis.y * 120 }, dt, axis.active ? (sprinting ? 1.34 : 1.02) : 0);

  for (const player of state.players) {
    if (player.id === state.selected) continue;
    const target = aiTarget(state, player);
    const ownerPace = state.ball.owner === player.id ? 0.94 : target.pace;
    movePlayer(player, target, dt, ownerPace);
  }
  separatePlayers(state);

  const owner = state.ball.owner === null ? null : state.players[state.ball.owner];
  if (owner) {
    state.stats.possession[owner.team] += dt;
    if (owner.id === state.selected) owner.facing = Math.atan2(input.mouse.y - owner.y, input.mouse.x - owner.x);
    if (owner.team === 1) opponentDecision(owner, dt);
  }

  if (input.wasPressed('q', 'tab')) switchPlayer();
  if (input.wasPressed('e', 'j')) tackle();
  if (owner?.id === state.selected && (input.wasPressed(' ', 'x') || input.mouse.clicked)) {
    passBall(owner, input.mouse);
  }
  const charging = owner?.id === state.selected && (input.keys.has('k') || input.keys.has('l') || input.mouse.rightDown);
  if (charging) state.charge = clamp(state.charge + dt * 1.55, 0, 1);
  if (owner?.id === state.selected && state.charge > 0 && !charging) {
    shootBall(owner, input.mouse, 0.35 + state.charge * 0.65);
    state.charge = 0;
  }
  if (!owner || owner.id !== state.selected) state.charge = 0;

  if (state.ball.owner !== null) {
    dribbleBall(state, dt);
    const ball = state.ball;
    if (ball.x > PITCH.right + 10 && ball.y > GOAL.top && ball.y < GOAL.bottom) awardGoal(0);
    else if (ball.x < PITCH.left - 10 && ball.y > GOAL.top && ball.y < GOAL.bottom) awardGoal(1);
  } else {
    state.trail.unshift({ x: state.ball.x, y: state.ball.y, z: state.ball.z, life: 0.72 });
    state.trail = state.trail.slice(0, 16);
    const event = updateLooseBall(state, dt);
    if (event?.type === 'goal') awardGoal(event.team);
    else if (event?.type === 'throw' || event?.type === 'end') restartFromOut(event);
    else if (event?.type === 'post') {
      state.message = 'Off the post! The whole roof gasps.';
      audio.tone(720, 0.16, 'triangle', 0.04, -180);
    } else {
      const pickup = tryPickup(state);
      if (pickup?.type === 'save') {
        state.message = `${pickup.player.name} parries it away!`;
        audio.noise(0.45, 0.045, 1050);
      } else if (pickup?.type === 'block') {
        state.message = `${pickup.player.name} throws a body in the way.`;
      } else if (pickup?.type === 'pickup' && pickup.player.team === 0) {
        state.message = `${pickup.player.name} takes it in stride.`;
      }
    }
  }
}

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - previous) / 1000);
  previous = now;
  update(dt);
  render(ctx, state, input);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
