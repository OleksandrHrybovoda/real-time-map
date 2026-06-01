import type { Timestamp } from './timestamp';

export interface GeoPoint {
  readonly lat: number;
  readonly lon: number;
}

export type Zone = readonly GeoPoint[];

export type BeaconId = string & { readonly __brand: 'BeaconId' };

export const asBeaconId = (id: string): BeaconId => id as BeaconId;

export interface Beacon {
  readonly id: BeaconId;
  readonly timestamp: Timestamp;
  readonly frequencyMhz: number;
  readonly point: GeoPoint;
  readonly zone: Zone;
}