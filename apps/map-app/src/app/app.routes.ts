import { Route } from '@angular/router';
import { provideMainPlayback } from '@realtime-map/data-access';

export const appRoutes: Route[] = [
  {
    path: '',
    providers: [provideMainPlayback()],
    loadComponent: () =>
      import('@realtime-map/feature-map').then((m) => m.MainScreenComponent),
  },
];
