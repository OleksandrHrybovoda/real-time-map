import type { Beacon, Timestamp } from '@realtime-map/domain';

export const StoreRequestType = {
  Ingest: 'ingest',
  RequestVisibleAt: 'request-visible-at',
  EvictOlderThan: 'evict-older-than',
} as const;

export type StoreRequestType =
  (typeof StoreRequestType)[keyof typeof StoreRequestType];

export const StoreResponseType = {
  Visible: 'visible',
} as const;

export type StoreResponseType =
  (typeof StoreResponseType)[keyof typeof StoreResponseType];

export type StoreRequest =
  | { readonly type: typeof StoreRequestType.Ingest; readonly rawFrame: unknown }
  | { readonly type: typeof StoreRequestType.RequestVisibleAt; readonly time: Timestamp }
  | {
      readonly type: typeof StoreRequestType.EvictOlderThan;
      readonly oldestTimeToKeep: Timestamp;
    };

export type StoreResponse = {
  readonly type: typeof StoreResponseType.Visible;
  readonly beacons: readonly Beacon[];
};
