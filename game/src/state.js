import { FORMATION, GOAL, MATCH_SECONDS, PITCH, pitchPoint, seededRandom } from './config.js';

const PLAYER_NAMES = [
  ['Mina', 'Rook', 'Vale', 'Jun', 'Ash'],
  ['Noor', 'Pax', 'Ilya', 'Ren', 'Sol'],
];

export function createMatch(seed = 7) {
  const random = seededRandom(seed);
  const players = [];
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((spot, index) => {
      const home = pitchPoint(team, spot);
      players.push({
        id: team * 5 + index,
        team,
        index,
        role: spot.role,
        name: PLAYER_NAMES[team][index],
        number: [1, 4, 5, 8, 9][index],
        home,
        x: home.x,
        y: home.y,
        vx: 0,
        vy: 0,
        facing: team === 0 ? 0 : Math.PI,
        speed: spot.speed,
        stamina: 1,
        cooldown: 0,
        lunge: 0,
        dive: 0,
        kickAnim: 0,
        phase: random() * Math.PI * 2,
      });
    });
  }

  const crowd = Array.from({ length: 420 }, (_, index) => ({
    x: 28 + random() * 1224,
    y: index < 210 ? 18 + random() * 72 : 724 + random() * 58,
    hue: [174, 205, 38, 350, 265][Math.floor(random() * 5)],
    phase: random() * Math.PI * 2,
    size: 2.2 + random() * 2.4,
  }));

  const state = {
    mode: 'menu',
    time: 0,
    clock: 0,
    score: [0, 0],
    players,
    ball: { x: 640, y: 416, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, receiver: null, shot: false },
    selected: 3,
    charge: 0,
    banner: '',
    bannerUntil: 0,
    message: 'Shape the move. Pick the pass. Finish under the lanterns.',
    celebration: 0,
    restartAt: 0,
    restartTeam: 0,
    goldenGoal: false,
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0], possession: [0, 0] },
    particles: [],
    trail: [],
    crowd,
    random,
    lastScorer: null,
  };
  resetKickoff(state, 0, true);
  return state;
}

export function resetKickoff(state, teamWithBall = 0, opening = false) {
  for (const player of state.players) {
    player.x = player.home.x;
    player.y = player.home.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = player.team === 0 ? 0 : Math.PI;
    player.cooldown = 0;
    player.lunge = 0;
    player.dive = 0;
  }
  const taker = state.players[teamWithBall * 5 + 3];
  taker.x = 640 + (teamWithBall === 0 ? -34 : 34);
  taker.y = 416;
  state.ball = {
    x: 640,
    y: 416,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    owner: taker.id,
    lastTouch: teamWithBall,
    receiver: null,
    shot: false,
  };
  state.selected = teamWithBall === 0 ? taker.id : 3;
  state.charge = 0;
  state.celebration = 0;
  state.trail.length = 0;
  if (!opening) state.message = teamWithBall === 0 ? 'Lantern restart — build through midfield.' : 'Comet restart — press the first pass.';
}

export function stageScreenshot(state, shot) {
  if (!shot) return;
  state.mode = 'playing';
  const place = (id, x, y, facing = 0) => {
    const player = state.players[id];
    player.x = x;
    player.y = y;
    player.facing = facing;
    player.vx = 0;
    player.vy = 0;
    return player;
  };

  // A readable attacking shape: every role, both goals and the ball are visible.
  place(0, 142, 416, 0);
  place(1, 338, 238, -0.2);
  place(2, 352, 596, 0.2);
  place(3, 650, 416, -0.08);
  place(4, 884, 300, -0.25);
  place(5, 1138, 416, Math.PI);
  place(6, 930, 238, Math.PI + 0.25);
  place(7, 944, 592, Math.PI - 0.2);
  place(8, 742, 512, Math.PI + 0.35);
  place(9, 560, 292, Math.PI - 0.3);
  state.selected = 3;
  state.players[3].stamina = 0.78;
  state.players[4].stamina = 0.88;
  state.stats = { shots: [6, 5], passes: [31, 27], tackles: [5, 4], possession: [54, 43] };

  if (shot === 'cover') {
    state.score = [2, 1];
    state.clock = 97;
    state.ball = { x: 686, y: 410, vx: 0, vy: 0, z: 0, vz: 0, owner: 3, lastTouch: 0, receiver: null, shot: false };
    state.message = 'Jun slips Ash beyond the last line…';
  } else if (shot === 'attack') {
    state.score = [2, 2];
    state.clock = 112;
    place(4, 918, 342, -0.18).kickAnim = 0.28;
    place(5, 1144, 382, Math.PI - 0.55).dive = 0.65;
    state.selected = 4;
    state.ball = { x: 1038, y: 374, vx: 760, vy: -58, z: 34, vz: 90, owner: null, lastTouch: 0, receiver: null, shot: true };
    state.trail = Array.from({ length: 12 }, (_, i) => ({ x: 1038 - i * 18, y: 374 + i * 1.4, z: 34 - i * 2.2, life: 1 - i / 14 }));
    state.message = 'Ash bends it toward the far lantern!';
  } else if (shot === 'goal') {
    state.score = [3, 2];
    state.clock = 113;
    place(4, 966, 356, -0.5);
    place(3, 782, 444, -0.2);
    place(5, 1148, 392, Math.PI - 0.4).dive = 0.8;
    state.ball = { x: PITCH.right + 18, y: 386, vx: 0, vy: 0, z: 18, vz: 0, owner: null, lastTouch: 0, receiver: null, shot: true };
    state.celebration = 2;
    state.banner = 'GOAL — LANTERN 3–2';
    state.bannerUntil = 999;
    state.message = 'The rooftop crowd erupts.';
    for (let i = 0; i < 130; i++) {
      state.particles.push({
        x: 180 + state.random() * 920,
        y: 120 + state.random() * 260,
        vx: -70 + state.random() * 140,
        vy: 35 + state.random() * 130,
        life: 1 + state.random(),
        hue: [45, 174, 350, 205][i % 4],
        size: 3 + state.random() * 5,
      });
    }
  } else if (shot === 'end') {
    state.score = [3, 2];
    state.clock = MATCH_SECONDS;
    state.mode = 'fulltime';
    state.ball = { x: 690, y: 428, vx: 0, vy: 0, z: 0, vz: 0, owner: 3, lastTouch: 0, receiver: null, shot: false };
    state.banner = '';
    state.bannerUntil = 0;
    state.message = 'Lantern take the rooftop derby.';
  }
}

export function goalMouthY() {
  return (GOAL.top + GOAL.bottom) / 2;
}
