import { Component, input, output, computed } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { ConnectionState, type ConnectionStatus } from '@realtime-map/domain';

@Component({
  selector: 'lib-connection-overlay',
  imports: [MatProgressSpinnerModule, MatButtonModule],
  templateUrl: './connection-overlay.component.html',
  styleUrl: './connection-overlay.component.scss',
})
export class ConnectionOverlayComponent {
  protected readonly isConnected = computed(
    () => this.status().state === ConnectionState.Connected,
  );

  protected readonly isReconnecting = computed(() => {
    const state = this.status().state;
    return (
      state === ConnectionState.Connecting ||
      state === ConnectionState.Reconnecting
    );
  });
  protected readonly hasFailed = computed(
    () => this.status().state === ConnectionState.Failed,
  );

  protected readonly message = computed(() => {
    const status = this.status();
    switch (status.state) {
      case ConnectionState.Connecting:
        return 'Connecting…';
      case ConnectionState.Reconnecting:
        return `Reconnecting… (attempt ${status.attempt})`;
      case ConnectionState.Failed:
        return 'Could not connect to the data stream.';
      case ConnectionState.Connected:
      default:
        return '';
    }
  });

  public readonly status = input.required<ConnectionStatus>();
  public readonly reconnectRequested = output<void>();
}
