import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { WebSocketServer } from 'ws';
import { createWorld, snapshot, addPlayer, movePlayer, applyEvent } from './world.js';
import { nextEvent } from './director.js';

export function start({ port = 8080, eventMs = 20000, tickMs = 1000 } = {}) {
  const world = createWorld();
  const http = createServer(async (req, res) => {
    if (req.url === '/' || req.url === '/index.html') {
      try {
        const html = await readFile(new URL('./public/index.html', import.meta.url));
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html);
      } catch { res.writeHead(500).end('client missing'); }
    } else res.writeHead(404).end('not found');
  });
  const wss = new WebSocketServer({ server: http });
  http.listen(port);
  let nextId = 1;

  const broadcast = (msg) => {
    const data = JSON.stringify(msg);
    for (const c of wss.clients) if (c.readyState === 1) c.send(data);
  };

  wss.on('connection', (ws) => {
    const id = nextId++;
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (m.type === 'join') { addPlayer(world, id, String(m.name || '').slice(0, 20)); ws.send(JSON.stringify({ type: 'welcome', id })); }
      else if (m.type === 'move') movePlayer(world, id, +m.dx || 0, +m.dy || 0);
    });
    ws.on('close', () => world.players.delete(id));
  });

  const tick = setInterval(() => { world.tick++; broadcast({ type: 'state', state: snapshot(world) }); }, tickMs);

  const fireEvent = async () => {
    if (world.players.size === 0) return;
    const ev = await nextEvent(snapshot(world));
    if (applyEvent(world, ev)) { console.log(`[event] ${ev.title}`); broadcast({ type: 'event', event: ev }); }
  };
  const director = setInterval(fireEvent, eventMs);

  return { world, wss, fireEvent, stop: () => { clearInterval(tick); clearInterval(director); wss.close(); http.close(); } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = +process.env.PORT || 8080;
  start({ port });
  console.log(`Game at http://localhost:${port} (${process.env.ANTHROPIC_API_KEY ? 'AI director' : 'fallback director'})`);
}
