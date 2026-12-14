import assert from 'node:assert';
import WebSocket from 'ws';
import { start } from './server.js';

const srv = start({ port: 8099, eventMs: 60000, tickMs: 100 });
const ws = new WebSocket('ws://localhost:8099');
const got = [];
ws.on('message', (d) => got.push(JSON.parse(d)));
await new Promise((r) => ws.on('open', r));
ws.send(JSON.stringify({ type: 'join', name: 'tester' }));
ws.send(JSON.stringify({ type: 'move', dx: 1, dy: 0 }));
await new Promise((r) => setTimeout(r, 300));
await srv.fireEvent();
await new Promise((r) => setTimeout(r, 300));
assert(got.some((m) => m.type === 'welcome'), 'welcome');
assert(got.some((m) => m.type === 'state' && m.state.players.length === 1), 'state');
assert(got.some((m) => m.type === 'event'), 'event broadcast');
console.log('OK:', got.find((m) => m.type === 'event').event.title);
ws.close(); srv.stop();
