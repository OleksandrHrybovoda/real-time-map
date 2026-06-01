import { InjectionToken } from '@angular/core';

const TWELVE_HOURS = 12 * 60 * 60 * 1000;

export const WINDOW_DURATION_MS = new InjectionToken<number>(
  'WINDOW_DURATION_MS',
  { providedIn: 'root', factory: () => TWELVE_HOURS },
);

export const WS_URL = new InjectionToken<string>('WS_URL', {
  providedIn: 'root',
  factory: () => 'ws://localhost:8080',
});

/**
 * Reconnect delays (ms) between automatic attempts. The array length is the attempt count:
 * five tries at 1s, 5s, 20s, 30s, 60s. After the last one fails the UI offers a manual retry.
 */
export const WS_RECONNECT_DELAYS_MS = new InjectionToken<readonly number[]>(
  'WS_RECONNECT_DELAYS_MS',
  { providedIn: 'root', factory: () => [1_000, 5_000, 20_000, 30_000, 60_000] },
);
