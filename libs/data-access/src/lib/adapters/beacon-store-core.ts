import {
  TimelineBuffer,
  parseBeacon,
  asBeaconId,
  type Beacon,
  type Timestamp,
} from '@realtime-map/domain';
import { StoreRequestType, StoreResponseType, type StoreRequest, type StoreResponse } from './beacon-store.messages';

type GenerateId = () => string;

export class BeaconStoreCore {
  private readonly buffer = new TimelineBuffer();
  private lastRequestedTime: Timestamp | null = null;

  constructor(
    private readonly post: (response: StoreResponse) => void,
    private readonly generateId: GenerateId = () => crypto.randomUUID(),
  ) {}

  public handle(request: StoreRequest): void {
    switch (request.type) {
      case StoreRequestType.Ingest:
        this.ingest(request.rawFrame);
        return;
      case StoreRequestType.RequestVisibleAt:
        this.lastRequestedTime = request.time;
        this.postVisibleAt(request.time);
        return;
      case StoreRequestType.EvictOlderThan:
        this.buffer.removeBeaconsOlderThan(request.oldestTimeToKeep);
        return;
    }
  }

  private ingest(rawFrame: unknown): void {
    const beacon = parseBeacon(rawFrame, asBeaconId(this.generateId()));

    if (beacon === null) {
      return;
    }

    this.buffer.add(beacon);

    if (this.lastRequestedTime !== null) {
      this.postVisibleAt(this.lastRequestedTime as Timestamp);
    }
  }

  private postVisibleAt(time: Timestamp): void {
    const beacons: readonly Beacon[] = this.buffer.selectVisibleAt(time);
    this.post({ type: StoreResponseType.Visible, beacons });
  }
}
