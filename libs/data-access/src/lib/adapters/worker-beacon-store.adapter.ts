import { Injectable } from '@angular/core';
import {
  type BeaconStorePort,
  type Beacon,
  type Timestamp,
} from '@realtime-map/domain';
import { StoreRequestType, type StoreRequest, type StoreResponse } from './beacon-store.messages';

@Injectable()
export class WorkerBeaconStoreAdapter implements BeaconStorePort {
  private readonly worker = new Worker(
    new URL('./beacon-store.worker', import.meta.url),
    { type: 'module' },
  );
  private readonly visibleHandlers = new Set<
    (beacons: readonly Beacon[]) => void
  >();

  constructor() {
    this.worker.addEventListener(
      'message',
      ({ data }: MessageEvent<StoreResponse>) => {
        if (data.type === 'visible') {
          this.visibleHandlers.forEach((handler) => handler(data.beacons));
        }
      },
    );
  }

  public ingest(rawFrame: unknown): void {
    this.send({ type: StoreRequestType.Ingest, rawFrame });
  }

  public requestVisibleAt(time: Timestamp): void {
    this.send({ type: StoreRequestType.RequestVisibleAt, time });
  }

  public evictOlderThan(oldestTimeToKeep: Timestamp): void {
    this.send({ type: StoreRequestType.EvictOlderThan, oldestTimeToKeep });
  }

  public onVisibleChange(handler: (beacons: readonly Beacon[]) => void): () => boolean {
    this.visibleHandlers.add(handler);
    return () => this.visibleHandlers.delete(handler);
  }

  public destroy(): void {
    this.worker.terminate();
    this.visibleHandlers.clear();
  }

  private send(request: StoreRequest): void {
    this.worker.postMessage(request);
  }
}
