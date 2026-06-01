import type { Beacon } from '../model/beacon';
import type { Timestamp } from '../model/timestamp';

export const ConnectionState = {
  Connecting: 'connecting',
  Connected: 'connected',
  Reconnecting: 'reconnecting',
  Failed: 'failed',
} as const;

export type ConnectionState =
  (typeof ConnectionState)[keyof typeof ConnectionState];

export type ConnectionStatus =
  | { readonly state: typeof ConnectionState.Connecting }
  | { readonly state: typeof ConnectionState.Connected }
  | {
      readonly state: typeof ConnectionState.Reconnecting;
      readonly attempt: number;
      readonly nextRetryMs: number;
    }
  | { readonly state: typeof ConnectionState.Failed };

export interface SignalStreamPort {
  connect(): void;
  disconnect(): void;
  reconnect(): void;
  onFrame(handler: (raw: unknown) => void): () => void;
  onStatusChange(handler: (status: ConnectionStatus) => void): () => void;
}

export interface ClockPort {
  now(): Timestamp;
  observeServerTime(ts: Timestamp): void;
}

export interface MapRendererPort {
  attachTo(host: HTMLElement): void;
  render(beacons: readonly Beacon[]): void;
  destroy(): void;
}

export interface BeaconStorePort {
  ingest(rawFrame: unknown): void;
  requestVisibleAt(time: Timestamp): void;
  evictOlderThan(oldestTimeToKeep: Timestamp): void;
  onVisibleChange(handler: (beacons: readonly Beacon[]) => void): () => void;
  destroy(): void;
}
