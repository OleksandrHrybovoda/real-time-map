import { type Provider } from '@angular/core';
import { PlaybackFacade } from './playback-facade';
import { PlaybackScheduler } from './playback-scheduler';
import { SystemClockAdapter } from '../adapters/system-clock.adapter';
import { WebSocketStreamAdapter } from '../adapters/web-socket-stream.adapter';
import { WorkerBeaconStoreAdapter } from '../adapters/worker-beacon-store.adapter';

export const provideMainPlayback = (): Provider[] => [
  PlaybackFacade,
  PlaybackScheduler,
  SystemClockAdapter,
  WebSocketStreamAdapter,
  WorkerBeaconStoreAdapter,
];
