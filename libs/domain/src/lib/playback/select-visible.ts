import type { Beacon } from '../model/beacon';
import type { Timestamp } from '../model/timestamp';

export const selectVisibleBeaconsAt = (
  beaconsSortedByTime: readonly Beacon[],
  atTime: Timestamp,
): readonly Beacon[] => {
  const newestVisible = beaconsSortedByTime.findLast(
    (beacon) => beacon.timestamp <= atTime,
  );

  if (newestVisible === undefined) {
    return [];
  }

  return beaconsSortedByTime.filter(
    (beacon) => beacon.timestamp === newestVisible.timestamp,
  );
};
