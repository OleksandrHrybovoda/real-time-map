import {
  Component,
  input,
  computed,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import type { Beacon } from '@realtime-map/domain';
import { formatTimeWithMillis } from '../shared/format-time';

@Component({
  selector: 'lib-coordinates-inspector',
  imports: [DecimalPipe],
  templateUrl: './coordinates-inspector.component.html',
  styleUrl: './coordinates-inspector.component.scss',
})
export class CoordinatesInspectorComponent {
  protected readonly time = computed(() => {
    const beacon = this.beacon();

    if (!beacon) {
      return '';
    }

    return formatTimeWithMillis(beacon.timestamp);
  });

  public readonly beacon = input<Beacon | null>(null);
}
