export const VIEW = { width: 1280, height: 800 };
export const PITCH = { left: 96, right: 1184, top: 126, bottom: 706 };
export const GOAL = { top: 356, bottom: 476, depth: 34 };
export const MATCH_SECONDS = 120;

export const TEAM_STYLE = [
  {
    name: 'LANTERN',
    short: 'LAN',
    shirt: '#13b8a6',
    trim: '#ffe08a',
    shorts: '#123c4a',
    skin: ['#f2c29b', '#c9825a', '#8d5a3b', '#f6d2ae', '#a96b45'],
  },
  {
    name: 'COMET',
    short: 'COM',
    shirt: '#ff5964',
    trim: '#fff3e4',
    shorts: '#25264f',
    skin: ['#d99a6c', '#f0bd93', '#7c4a32', '#c9825a', '#f6d2ae'],
  },
];

export const FORMATION = [
  { role: 'GK', x: 0.055, y: 0.50, speed: 238 },
  { role: 'DF', x: 0.24, y: 0.25, speed: 252 },
  { role: 'DF', x: 0.24, y: 0.75, speed: 252 },
  { role: 'MF', x: 0.43, y: 0.50, speed: 272 },
  { role: 'FW', x: 0.62, y: 0.50, speed: 292 },
];

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const length = (x, y) => Math.hypot(x, y);
export const normalize = (x, y) => {
  const size = Math.hypot(x, y) || 1;
  return { x: x / size, y: y / size };
};

export function pitchPoint(team, spot) {
  const width = PITCH.right - PITCH.left;
  const height = PITCH.bottom - PITCH.top;
  const x = team === 0 ? PITCH.left + spot.x * width : PITCH.right - spot.x * width;
  return { x, y: PITCH.top + spot.y * height };
}

export function seededRandom(seed = 7) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}
