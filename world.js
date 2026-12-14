// Authoritative game state. Events are validated, data-only effects applied here.
export const SIZE = 20;

export function createWorld() {
  return { tick: 0, weather: 'clear', players: new Map(), monsters: [], resources: [], log: [] };
}

const rnd = (n) => Math.floor(Math.random() * n);
const clamp = (v) => Math.max(0, Math.min(SIZE - 1, v));

export function snapshot(w) {
  return {
    tick: w.tick, weather: w.weather,
    players: [...w.players.values()].map(({ id, name, x, y, hp, score }) => ({ id, name, x, y, hp, score })),
    monsters: w.monsters, resources: w.resources, recent: w.log.slice(-5),
  };
}

export function addPlayer(w, id, name) {
  const p = { id, name: name || `player-${id}`, x: rnd(SIZE), y: rnd(SIZE), hp: 10, score: 0 };
  w.players.set(id, p);
  return p;
}

export function movePlayer(w, id, dx, dy) {
  const p = w.players.get(id);
  if (!p) return;
  p.x = clamp(p.x + Math.sign(dx)); p.y = clamp(p.y + Math.sign(dy));
  // pick up resources
  w.resources = w.resources.filter((r) => {
    if (r.x === p.x && r.y === p.y) { p.score += r.value; return false; }
    return true;
  });
  // monster contact
  for (const m of w.monsters) if (m.x === p.x && m.y === p.y) p.hp = Math.max(0, p.hp - m.damage);
  if (p.hp === 0) { p.hp = 10; p.score = Math.floor(p.score / 2); p.x = rnd(SIZE); p.y = rnd(SIZE); }
}

// Whitelisted event effects: the AI can only choose among these, with clamped parameters.
const EFFECTS = {
  set_weather: (w, a) => { if (['clear', 'rain', 'storm', 'fog'].includes(a.weather)) w.weather = a.weather; },
  spawn_monsters: (w, a) => {
    for (let i = 0; i < Math.min(5, a.count | 0); i++)
      w.monsters.push({ x: rnd(SIZE), y: rnd(SIZE), kind: String(a.kind || 'goblin').slice(0, 20), damage: Math.min(3, Math.max(1, a.damage | 0 || 1)) });
    w.monsters = w.monsters.slice(-15);
  },
  clear_monsters: (w) => { w.monsters = []; },
  spawn_resources: (w, a) => {
    for (let i = 0; i < Math.min(10, a.count | 0); i++)
      w.resources.push({ x: rnd(SIZE), y: rnd(SIZE), value: Math.min(10, Math.max(1, a.value | 0 || 1)) });
    w.resources = w.resources.slice(-40);
  },
  heal_all: (w) => { for (const p of w.players.values()) p.hp = 10; },
};

export function applyEvent(w, ev) {
  if (!ev || typeof ev.title !== 'string' || !Array.isArray(ev.effects)) return false;
  for (const e of ev.effects.slice(0, 4)) EFFECTS[e?.type]?.(w, e);
  w.log.push({ tick: w.tick, title: ev.title.slice(0, 80), story: String(ev.story || '').slice(0, 300) });
  return true;
}
