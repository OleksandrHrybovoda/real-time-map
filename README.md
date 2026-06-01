# Realtime Map

Built with **Angular 21 (zoneless, standalone, signals)**, **TypeScript strict**, **Nx**,
**Leaflet**, **Angular Material + CDK**, **RxJS** for streams.

---

## Architecture — layered Nx workspace (Hexagonal / Ports & Adapters)

Dependency direction is **enforced by ESLint** (`@nx/enforce-module-boundaries`).

- **`domain`** -> (time window, selection, FSM, buffer, validation), no DOM/HTTP/Angular.
- **Leaflet lives behind `MapRendererPort`** -> the app never imports Leaflet directly.
- **Smart/Dumb split is enforced** -> `ui` components are pure `input()`/`output()`, no service DI.

---

## Signals and RxJS

- **RxJS owns time & async:** the WebSocket lifecycle. Reconnection is declarative via `retry`
  — five attempts on a fixed delay schedule (1s, 5s, 20s, 30s, 60s). Each failed attempt raises
  a `reconnecting` status (toast + loader); exhausting them yields `failed`, after which a manual
  reconnect re-runs the whole pipeline (`switchMap` over a control stream). The connection status
  is pushed into a signal so the UI shows a spinner and a reconnect button.
- **Signals own view state:** `playhead`, `mode`, `window`, `visibleBeacons`,
  `connectionStatus`. The component layer is signals end-to-end.
- **Bridge:** the facade exposes signals; `effect()` is the single seam to imperative Leaflet.

---

## Rendering strategy: canvas

The map uses Leaflet's **canvas** renderer.

Markers are drawn as `circleMarker` (vector, canvas) rather than the default PNG icon — this
sidesteps the well-known Leaflet bundler icon-path breakage and is cheaper at high frequency.

if we have thousands of devices on the map or we have frame-by-frame animation of thousands of devices and other objects, in that case we will use WebGL

---

## Mock WebSocket server

A standalone Node server (`server/index.ts`) feeds the app with realistic data.

```bash
npm run server                 # default 1 Hz
npm run server -- --rate=10    # 10 beacons/sec
RATE_HZ=50 npm run server      # via env
```

**Changing the rate** — two ways, by design:
- *Static* (reproducible): `--rate=<hz>` CLI arg or `RATE_HZ` env at startup.
- *Runtime* (no restart): an HTTP control channel, separate from the WS data channel so the
  data stream stays clean.

```bash
curl http://localhost:8081/rate                                   # get current Hz
curl -X POST http://localhost:8081/rate -d '{"hz":50}' \
     -H 'Content-Type: application/json'                          # set Hz live
```

A runtime change retimes all connected live streams immediately. Rate is clamped to 1..1000 Hz
(the spec allows up to ~1 beacon/ms).

Ports: WS on `8080`, HTTP rate-control on `8081` (override via `WS_PORT` / `HTTP_PORT`).

---

## Off-main-thread storage (Web Worker)

Beacon parsing and the 12h buffer run inside a **Web Worker** by default.
The main thread sends raw frames and the current playhead; the worker parses, stores, evicts, posting the slice back. This keeps both parsing cost and the growing in-memory array off the UI thread.

## Getting started

```bash
npm install

# dev server
npx nx serve map-app          # http://localhost:4200

# production build
npx nx build map-app

# lint
npx nx run-many -t lint eslint:lint
```

### Connecting to data

The app expects a WebSocket at `ws://localhost:8080` emitting frames in the task's JSON shape.
Override via the `WS_URL` injection token (`@realtime-map/data-access`):

```ts
import { WS_URL } from '@realtime-map/data-access';
// in app.config.ts providers:
{ provide: WS_URL, useValue: 'ws://your-host:port' }
```

