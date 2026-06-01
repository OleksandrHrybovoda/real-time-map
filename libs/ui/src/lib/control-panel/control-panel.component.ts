import {
  Component,
  input,
  output,
  computed,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PlaybackMode } from '@realtime-map/domain';

@Component({
  selector: 'lib-control-panel',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './control-panel.component.html',
  styleUrl: './control-panel.component.scss',
})
export class ControlPanelComponent {
  protected readonly isAdvancing = computed(
    () =>
      this.mode() === PlaybackMode.Playing ||
      this.mode() === PlaybackMode.Live,
  );

  protected readonly isLive = computed(
    () => this.mode() === PlaybackMode.Live,
  );

  protected onToggle(): void {
    if (this.isAdvancing()) {
      this.pauseRequested.emit();
      return;
    }

    this.playRequested.emit();
  }

  public readonly mode = input.required<PlaybackMode>();

  public readonly playRequested = output<void>();
  public readonly pauseRequested = output<void>();
  public readonly goLiveRequested = output<void>();
}
