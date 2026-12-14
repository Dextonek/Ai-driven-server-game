// The "AI director": looks at the world and picks the next dynamic event.
// Uses Claude when ANTHROPIC_API_KEY is set, otherwise a local random fallback.
const MODEL = process.env.DIRECTOR_MODEL || 'claude-sonnet-5-5';

const SYSTEM = `You are the game director of a small 20x20 multiplayer arena.
Given the world state, invent ONE dynamic event that keeps the game interesting
(help struggling players, challenge dominant ones, vary the weather).
Reply with JSON only: {"title": str, "story": str (1-2 sentences), "effects": [..up to 4..]}.
Allowed effects: {"type":"set_weather","weather":"clear|rain|storm|fog"},
{"type":"spawn_monsters","count":1-5,"kind":str,"damage":1-3}, {"type":"clear_monsters"},
{"type":"spawn_resources","count":1-10,"value":1-10}, {"type":"heal_all"}.`;

const FALLBACK = [
  { title: 'Goblin raid', story: 'Goblins pour out of the hills!', effects: [{ type: 'spawn_monsters', count: 3, kind: 'goblin', damage: 1 }] },
  { title: 'Golden rain', story: 'Glittering ore falls from the sky.', effects: [{ type: 'set_weather', weather: 'rain' }, { type: 'spawn_resources', count: 8, value: 5 }] },
  { title: 'Peace offering', story: 'A wandering healer clears the land.', effects: [{ type: 'clear_monsters' }, { type: 'heal_all' }] },
  { title: 'Thick fog', story: 'Fog rolls in; something stirs.', effects: [{ type: 'set_weather', weather: 'fog' }, { type: 'spawn_monsters', count: 2, kind: 'wraith', damage: 2 }] },
];

export async function nextEvent(state) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (key) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, max_tokens: 400, system: SYSTEM, messages: [{ role: 'user', content: JSON.stringify(state) }] }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      const text = data.content?.[0]?.text ?? '';
      return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    } catch (err) {
      console.warn('[director] AI failed, using fallback:', err.message);
    }
  }
  return FALLBACK[Math.floor(Math.random() * FALLBACK.length)];
}
