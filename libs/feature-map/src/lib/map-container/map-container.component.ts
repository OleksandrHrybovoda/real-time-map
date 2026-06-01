import {
  Component,
  ElementRef,
  inject,
  effect,
  afterNextRender,
  viewChild,
  DestroyRef,
} from '@angular/core';
import { PlaybackFacade } from '@realtime-map/data-access';
import type { MapRendererPort } from '@realtime-map/domain';
import { LeafletRendererAdapter } from '../adapters/leaflet-renderer.adapter';

@Component({
  selector: 'lib-map-container',
  templateUrl: './map-container.component.html',
  styleUrl: './map-container.component.scss',
  providers: [LeafletRendererAdapter],
})
export class MapContainerComponent {
  private readonly playbackFacade = inject(PlaybackFacade);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mapHost =
    viewChild.required<ElementRef<HTMLElement>>('mapHost');

  private readonly mapRendererPort: MapRendererPort = inject(LeafletRendererAdapter);

  constructor() {
    afterNextRender(() => {
      this.mapRendererPort.attachTo(this.mapHost().nativeElement);
      this.playbackFacade.init();
      this.destroyRef.onDestroy(() => this.mapRendererPort.destroy());
    });

    effect(() => {
      this.mapRendererPort.render(this.playbackFacade.visibleBeacons());
    });
  }
}
