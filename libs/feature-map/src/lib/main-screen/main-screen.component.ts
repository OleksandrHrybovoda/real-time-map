import {
  Component,
  inject,
} from '@angular/core';
import {
  CoordinatesInspectorComponent,
  ControlPanelComponent,
  ProgressBarComponent,
  ConnectionOverlayComponent,
} from '@realtime-map/ui';
import { PlaybackFacade } from '@realtime-map/data-access';
import { MapContainerComponent } from '../map-container/map-container.component';

@Component({
  selector: 'lib-main-screen',
  imports: [
    MapContainerComponent,
    CoordinatesInspectorComponent,
    ControlPanelComponent,
    ProgressBarComponent,
    ConnectionOverlayComponent
  ],
  templateUrl: './main-screen.component.html',
  styleUrl: './main-screen.component.scss',
})
export class MainScreenComponent {
  public readonly playbackFacade = inject(PlaybackFacade);

  protected onScrub(position: number): void {
    this.playbackFacade.scrubToPosition(position);
  }
}
