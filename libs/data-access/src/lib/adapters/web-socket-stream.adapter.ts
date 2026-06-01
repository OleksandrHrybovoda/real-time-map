import { Injectable, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Observable,
  Subject,
  defer,
  switchMap,
  retry,
  timer,
  catchError,
  EMPTY,
} from 'rxjs';
import {
  type SignalStreamPort,
  ConnectionState,
  type ConnectionStatus,
} from '@realtime-map/domain';
import { WS_URL, WS_RECONNECT_DELAYS_MS } from '../config/tokens';

@Injectable()
export class WebSocketStreamAdapter implements SignalStreamPort {
  private readonly url = inject(WS_URL);
  private readonly reconnectDelaysMs = inject(WS_RECONNECT_DELAYS_MS);
  private readonly destroyRef = inject(DestroyRef);

  private readonly control = new Subject<'connect' | 'stop'>();
  private readonly frameHandlers = new Set<(raw: unknown) => void>();
  private readonly statusHandlers = new Set<(status: ConnectionStatus) => void>();
  private currentStatus: ConnectionStatus = { state: ConnectionState.Connecting };

  constructor() {
    this.control
      .pipe(
        switchMap((command) =>
          command === 'connect' ? this.connectWithRetry() : EMPTY,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rawFrame) =>
        this.frameHandlers.forEach((handler) => handler(rawFrame)),
      );
  }

  public connect(): void {
    this.control.next('connect');
  }

  public reconnect(): void {
    this.control.next('connect');
  }

  public disconnect(): void {
    this.control.next('stop');
  }

  public onFrame(handler: (raw: unknown) => void): () => void {
    this.frameHandlers.add(handler);

    return () => this.frameHandlers.delete(handler);
  }

  public onStatusChange(handler: (status: ConnectionStatus) => void): () => void {
    this.statusHandlers.add(handler);
    handler(this.currentStatus);

    return () => this.statusHandlers.delete(handler);
  }

  private connectWithRetry(): Observable<unknown> {
    return defer(() => {
      this.setStatus({ state: ConnectionState.Connecting });
      return this.socket();
    }).pipe(
      retry({
        count: this.reconnectDelaysMs.length,
        delay: (_error, attemptNumber) => {
          const nextRetryMs = this.reconnectDelaysMs[attemptNumber - 1] ?? 0;
          this.setStatus({
            state: ConnectionState.Reconnecting,
            attempt: attemptNumber,
            nextRetryMs,
          });
          return timer(nextRetryMs);
        },
      }),
      catchError(() => {
        this.setStatus({ state: ConnectionState.Failed });
        return EMPTY;
      }),
    );
  }

  private socket(): Observable<unknown> {
    return new Observable<unknown>((subscriber) => {
      const ws = new WebSocket(this.url);

      ws.addEventListener('open', () => this.setStatus({ state: ConnectionState.Connected }));
      ws.addEventListener('message', (event: MessageEvent<string>) => {
        subscriber.next(JSON.parse(event.data) as unknown);
      });
      ws.addEventListener('error', () =>
        subscriber.error(new Error('WebSocket error')),
      );
      ws.addEventListener('close', () =>
        subscriber.error(new Error('WebSocket closed')),
      );

      return () => {
        if (
          ws.readyState === WebSocket.OPEN ||
          ws.readyState === WebSocket.CONNECTING
        ) {
          ws.close();
        }
      };
    });
  }

  private setStatus(status: ConnectionStatus): void {
    this.currentStatus = status;
    this.statusHandlers.forEach((handler) => handler(status));
  }
}
