import { Injectable } from '@angular/core';
import {
  type ClockPort,
  type Timestamp,
  asTimestamp,
} from '@realtime-map/domain';

@Injectable()
export class SystemClockAdapter implements ClockPort {
  private lastServerTs = 0;

  public now(): Timestamp {
    return asTimestamp(Math.max(Date.now(), this.lastServerTs));
  }

  public observeServerTime(timestamp: Timestamp): void {
    if (timestamp > this.lastServerTs) {
      this.lastServerTs = timestamp;
    }
  }
}
