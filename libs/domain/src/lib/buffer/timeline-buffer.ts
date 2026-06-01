import type { Beacon } from '../model/beacon';
import type { Timestamp } from '../model/timestamp';
import {
  selectVisibleBeaconsAt,
} from '../playback/select-visible';

export class TimelineBuffer {
  private beaconsSortedByTime: Beacon[] = [];

  public add(beacon: Beacon): void {
    this.beaconsSortedByTime.push(beacon);
  }

  public removeBeaconsOlderThan(oldestTimeToKeep: Timestamp): void {
    this.beaconsSortedByTime = this.beaconsSortedByTime.filter(
      (beacon) => beacon.timestamp >= oldestTimeToKeep,
    );
  }

  public selectVisibleAt(time: Timestamp): readonly Beacon[] {
    return selectVisibleBeaconsAt(this.beaconsSortedByTime, time);
  }

  public toArray(): readonly Beacon[] {
    return this.beaconsSortedByTime;
  }
}
