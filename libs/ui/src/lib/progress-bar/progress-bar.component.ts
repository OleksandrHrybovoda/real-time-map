import {
  Component,
  input,
  output,
  computed,
} from '@angular/core';
import { MatSliderModule } from '@angular/material/slider';
import type { PlaybackMode } from '@realtime-map/domain';
import { formatTime } from '../shared/format-time';

const SLIDER_RESOLUTION = 1000;

@Component({
  selector: 'lib-progress-bar',
  imports: [MatSliderModule],
  templateUrl: './progress-bar.component.html',
  styleUrl: './progress-bar.component.scss',
})
export class ProgressBarComponent {
  protected readonly sliderMax = SLIDER_RESOLUTION;

  protected readonly sliderValue = computed(() =>
    Math.round(this.position() * SLIDER_RESOLUTION),
  );

  protected readonly formatTooltip = (sliderValue: number): string => {
    const normalizedPosition = sliderValue / SLIDER_RESOLUTION;
    const time = this.windowStart() + normalizedPosition * (this.windowEnd() - this.windowStart());
    
    return formatTime(time);
  };

  protected onValueChange(sliderValue: number): void {
    this.scrubPreview.emit(sliderValue / SLIDER_RESOLUTION);
  }

  protected onDragEnd(sliderValue: number): void {
    this.scrub.emit(sliderValue / SLIDER_RESOLUTION);
  }

  public readonly position = input.required<number>();
  public readonly windowStart = input.required<number>();
  public readonly windowEnd = input.required<number>();
  public readonly mode = input.required<PlaybackMode>();

  public readonly scrubPreview = output<number>();
  public readonly scrub = output<number>();
}
