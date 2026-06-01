/// <reference lib="webworker" />
import { BeaconStoreCore } from './beacon-store-core';
import type { StoreRequest } from './beacon-store.messages';

const core = new BeaconStoreCore((response) => postMessage(response));

addEventListener('message', ({ data }: MessageEvent<StoreRequest>) => {
  core.handle(data);
});
