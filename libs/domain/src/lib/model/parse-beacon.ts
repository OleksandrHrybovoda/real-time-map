import { type Beacon, type BeaconId, type GeoPoint } from './beacon';
import { asTimestamp } from './timestamp';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isRealNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isLatitude = (value: unknown): value is number =>
  isRealNumber(value) && value >= -90 && value <= 90;

const isLongitude = (value: unknown): value is number =>
  isRealNumber(value) && value >= -180 && value <= 180;

const parseGeoPoint = (value: unknown): GeoPoint | null => {
  if (!isObject(value) || !isLatitude(value['lat']) || !isLongitude(value['lon'])) {
    return null;
  }

  return { lat: value['lat'], lon: value['lon'] };
};

const parseZone = (value: unknown): readonly GeoPoint[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }

  const points = value.map(parseGeoPoint);

  return points.includes(null) ? null : (points as GeoPoint[]);
};

export const parseBeacon = (payload: unknown, id: BeaconId): Beacon | null => {
  if (!isObject(payload)) {
    return null;
  }

  const { timestamp, frequency } = payload;

  if (!isRealNumber(timestamp) || !Number.isInteger(timestamp)) {
    return null;
  }

  if (!isRealNumber(frequency)) {
    return null;
  }

  const point = parseGeoPoint(payload['point']);

  if (point === null) {
    return null;
  }

  const zone = parseZone(payload['zone']);
  
  if (zone === null) {
    return null;
  }

  return {
    id,
    timestamp: asTimestamp(timestamp),
    frequencyMhz: frequency,
    point,
    zone,
  };
};
