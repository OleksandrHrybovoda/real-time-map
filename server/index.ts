import { WebSocketServer, WebSocket } from 'ws';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

interface GeoPoint {
  lat: number;
  lon: number;
}

interface BeaconFrame {
  timestamp: number;
  frequency: number;
  point: GeoPoint;
  zone: GeoPoint[];
}

const WS_PORT = Number(process.env['WS_PORT'] ?? 8080);
const HTTP_PORT = Number(process.env['HTTP_PORT'] ?? 8081);
const TWELVE_H_MS = 12 * 60 * 60 * 1000;
const MAX_RATE_HZ = 1000;

const clampRate = (hz: number): number => {
  if (!Number.isFinite(hz) || hz <= 0) return 1;
  return Math.min(hz, MAX_RATE_HZ);
};

const parseRateArg = (): number => {
  const arg = process.argv.find((value) => value.startsWith('--rate='));
  if (arg) return Number(arg.split('=')[1]);
  if (process.env['RATE_HZ']) return Number(process.env['RATE_HZ']);
  return 1;
};

let rateHz = clampRate(parseRateArg());

const BASE: GeoPoint = { lat: 50.45, lon: 30.52 };
let driftLat = 0;
let driftLon = 0;

const randomFrequencyMhz = (): number =>
  Math.round((100 + Math.random() * 900) * 10) / 10;

const makeZone = (lat: number, lon: number): GeoPoint[] => {
  const vertices = 6 + Math.floor(Math.random() * 4);
  const radius = 0.0004 + Math.random() * 0.0006;
  const zone: GeoPoint[] = [];
  for (let i = 0; i < vertices; i++) {
    const angle = (i / vertices) * Math.PI * 2;
    const r = radius * (0.7 + Math.random() * 0.6);
    zone.push({
      lat: Number((lat + Math.sin(angle) * r).toFixed(6)),
      lon: Number((lon + Math.cos(angle) * r).toFixed(6)),
    });
  }
  return zone;
};

const makeBeacon = (timestamp: number): BeaconFrame => {
  driftLat += (Math.random() - 0.5) * 0.0008;
  driftLon += (Math.random() - 0.5) * 0.0008;
  const lat = Number((BASE.lat + driftLat).toFixed(6));
  const lon = Number((BASE.lon + driftLon).toFixed(6));
  return {
    timestamp,
    frequency: randomFrequencyMhz(),
    point: { lat, lon },
    zone: Math.random() < 0.85 ? makeZone(lat, lon) : [],
  };
};

const safeSend = (socket: WebSocket, beacon: BeaconFrame): void => {
  if (socket.readyState === socket.OPEN) {
    socket.send(JSON.stringify(beacon));
  }
};

const sendBackfill = (socket: WebSocket): void => {
  const now = Date.now();
  const stepMs = 10_000;
  const count = Math.floor(TWELVE_H_MS / stepMs);
  for (let i = count; i > 0; i--) {
    safeSend(socket, makeBeacon(now - i * stepMs));
  }
};

const rescheduleCallbacks = new Set<() => void>();

const startLiveStream = (socket: WebSocket): void => {
  let timer: ReturnType<typeof setInterval> | null = null;

  const schedule = (): void => {
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      const now = Date.now();
      const burst = Math.random() < 0.15 ? 2 + Math.floor(Math.random() * 2) : 1;
      for (let i = 0; i < burst; i++) safeSend(socket, makeBeacon(now));
    }, 1000 / rateHz);
  };

  schedule();
  rescheduleCallbacks.add(schedule);

  socket.on('close', () => {
    if (timer) clearInterval(timer);
    rescheduleCallbacks.delete(schedule);
  });
};

const wss = new WebSocketServer({ port: WS_PORT });

wss.on('connection', (socket) => {
  console.info(`[ws] client connected (rate=${rateHz}Hz)`);
  sendBackfill(socket);
  startLiveStream(socket);
  socket.on('error', (error) => console.error('[ws] socket error', error.message));
});

console.info(`[ws] listening on ws://localhost:${WS_PORT}`);

const handleRateControl = (
  req: IncomingMessage,
  res: ServerResponse,
): void => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }

  if (req.method === 'GET' && req.url === '/rate') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ hz: rateHz }));
    return;
  }

  if (req.method === 'POST' && req.url === '/rate') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        const { hz } = JSON.parse(body) as { hz: number };
        rateHz = clampRate(Number(hz));
        rescheduleCallbacks.forEach((reschedule) => reschedule());
        console.info(`[http] rate changed to ${rateHz}Hz`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ hz: rateHz }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'expected body {"hz": number}' }));
      }
    });
    return;
  }

  res.writeHead(404).end();
};

createServer(handleRateControl).listen(HTTP_PORT, () => {
  console.info(`[http] rate control on http://localhost:${HTTP_PORT}/rate`);
  console.info(`       GET  /rate            -> current rate`);
  console.info(`       POST /rate {"hz":N}   -> set rate`);
});
