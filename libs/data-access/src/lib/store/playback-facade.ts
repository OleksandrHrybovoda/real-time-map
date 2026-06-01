import {
  Injectable,
  signal,
  computed,
  effect,
  inject,
  DestroyRef,
} from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  createPlaybackMachine,
  createWindowEndingAt,
  positionOfTimeInWindow,
  timeAtPositionInWindow,
  type Beacon,
  type PlaybackState,
  type PlaybackEvent,
  PlaybackMode,
  PlaybackEventType,
  ConnectionState,
  type Timestamp,
  type ConnectionStatus,
  type ClockPort,
  type SignalStreamPort,
  type BeaconStorePort,
} from '@realtime-map/domain';
import { WINDOW_DURATION_MS } from '../config/tokens';
import { SystemClockAdapter } from '../adapters/system-clock.adapter';
import { WebSocketStreamAdapter } from '../adapters/web-socket-stream.adapter';
import { WorkerBeaconStoreAdapter } from '../adapters/worker-beacon-store.adapter';
import { PlaybackScheduler } from './playback-scheduler';

@Injectable()
export class PlaybackFacade {
  private readonly windowMs = inject(WINDOW_DURATION_MS);
  private readonly clock: ClockPort = inject(SystemClockAdapter);
  private readonly stream: SignalStreamPort = inject(WebSocketStreamAdapter);
  private readonly store: BeaconStorePort = inject(WorkerBeaconStoreAdapter);
  private readonly scheduler = inject(PlaybackScheduler);
  private readonly destroyRef = inject(DestroyRef);
  private readonly snackBar = inject(MatSnackBar);

  private readonly machine = createPlaybackMachine(this.windowMs);

  private readonly state = signal<PlaybackState>({
    mode: PlaybackMode.Live,
    playhead: this.clock.now(),
  });

  private readonly visibleBeaconsState = signal<readonly Beacon[]>([]);

  private readonly scaleAnchor = signal(this.clock.now());
  private readonly connectionStatusState = signal<ConnectionStatus>({
    state: ConnectionState.Connecting,
  });

  public readonly connectionStatus = this.connectionStatusState.asReadonly();

  public readonly mode = computed(() => this.state().mode);
  public readonly playhead = computed(() => this.state().playhead);

  public readonly window = computed(() =>
    createWindowEndingAt(this.scaleAnchor(), this.windowMs),
  );

  public readonly playheadPosition = computed(() =>
    positionOfTimeInWindow(this.state().playhead, this.window()),
  );

  public readonly visibleBeacons = this.visibleBeaconsState.asReadonly();

  public readonly selectedBeacon = computed(
    () => this.visibleBeacons()?.[0] ?? null,
  );

  constructor() {
    effect(() => {
      this.store.requestVisibleAt(this.state().playhead);
    });
  }

  public init(): void {
    const unsubscribeFrames = this.stream.onFrame((raw) => this.ingest(raw));
    const unsubscribeStatus = this.stream.onStatusChange((status) =>
      this.handleConnectionStatus(status),
    );
    const unsubscribeVisible = this.store.onVisibleChange((beacons) =>
      this.visibleBeaconsState.set(beacons),
    );

    this.stream.connect();
    this.startTicking();

    this.destroyRef.onDestroy(() => {
      unsubscribeFrames();
      unsubscribeStatus();
      unsubscribeVisible();
      this.stream.disconnect();
      this.store.destroy();
      this.scheduler.stop();
    });
  }

  public reconnect(): void {
    this.stream.reconnect();
  }

  public play(): void {
    this.dispatch({ type: PlaybackEventType.Play });
  }

  public pause(): void {
    this.dispatch({ type: PlaybackEventType.Pause });
  }

  public goLive(): void {
    this.dispatch({ type: PlaybackEventType.GoLive, currentTime: this.clock.now() });
  }

  public scrubToPosition(position: number): void {
    const anchor = this.clock.now();
    this.scaleAnchor.set(anchor);
    const window = createWindowEndingAt(anchor, this.windowMs);
    const targetTime = timeAtPositionInWindow(position, window);
    this.dispatch({ type: PlaybackEventType.Scrub, targetTime, currentTime: anchor });
  }

  private handleConnectionStatus(status: ConnectionStatus): void {
    this.connectionStatusState.set(status);

    if (status.state === ConnectionState.Reconnecting) {
      const seconds = Math.round(status.nextRetryMs / 1000);
      this.snackBar.open(
        `Connection lost. Retrying in ${seconds}s (attempt ${status.attempt}).`,
        'Dismiss',
        { duration: status.nextRetryMs },
      );
    }

    if (status.state === ConnectionState.Failed) {
      this.snackBar.open(
        'Could not reconnect. Use the reconnect button to try again.',
        'Dismiss',
        { duration: 8000 },
      );
    }
  }

  private ingest(rawFrame: unknown): void {
    this.observeServerTimeFrom(rawFrame);
    this.store.ingest(rawFrame);
    this.store.evictOlderThan(
      createWindowEndingAt(this.clock.now(), this.windowMs).startTime,
    );
  }

  private observeServerTimeFrom(rawFrame: unknown): void {
    if (typeof rawFrame !== 'object' || rawFrame === null) {
      return;
    }

    const timestamp = (rawFrame as Record<string, unknown>)['timestamp'] as Timestamp;
    
    if (typeof timestamp === 'number' && Number.isInteger(timestamp)) {
      this.clock.observeServerTime(timestamp);
    }
  }

  private startTicking(): void {
    this.scheduler.start((dtMs) => {
      const wallNow = this.clock.now();

      const isLive = this.state().mode === PlaybackMode.Live;
      const now = isLive ? wallNow : this.scaleAnchor();
      this.dispatch({ type: PlaybackEventType.Tick, currentTime: now, elapsedMs: dtMs });

      const isLiveAfterTick = this.state().mode === PlaybackMode.Live;
      if (isLiveAfterTick) {
        this.scaleAnchor.set(wallNow);
      }
    });
  }

  private dispatch(event: PlaybackEvent): void {
    this.state.update((current) => this.machine.reduce(current, event));
  }
}
