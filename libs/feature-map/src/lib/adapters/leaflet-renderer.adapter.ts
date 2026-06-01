import * as L from 'leaflet';
import type { Beacon, BeaconId, MapRendererPort } from '@realtime-map/domain';
import { Injectable } from '@angular/core';

interface BeaconLayers {
  readonly marker: L.CircleMarker;
  readonly polygon: L.Polygon | null;
}

const POINT_STYLE: L.CircleMarkerOptions = {
  radius: 7,
  color: '#ff5252',
  weight: 2,
  fillColor: '#ff5252',
  fillOpacity: 0.9,
};

const ZONE_STYLE: L.PolylineOptions = {
  color: '#ff5252',
  weight: 1,
  fillColor: '#ff5252',
  fillOpacity: 0.15,
};

@Injectable()
export class LeafletRendererAdapter implements MapRendererPort {
  private map: L.Map | null = null;
  private layerGroup: L.LayerGroup | null = null;
  private canvasRenderer: L.Canvas | null = null;
  private layers = new Map<BeaconId, BeaconLayers>();

  public attachTo(host: HTMLElement): void {
    this.canvasRenderer = L.canvas({ padding: 0.5 });
    this.map = L.map(host, {
      center: [50.01, 30.01],
      zoom: 15,
      preferCanvas: true,
      renderer: this.canvasRenderer,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
    }).addTo(this.map);

    this.layerGroup = L.layerGroup().addTo(this.map);
  }

  public render(beacons: readonly Beacon[]): void {
    if (this.layerGroup === null) {
      return;
    }

    const visibleIds = new Set<BeaconId>(beacons.map((beacon) => beacon.id));

    for (const [id, group] of this.layers) {
      if (!visibleIds.has(id)) {
        this.removeLayers(group);
        this.layers.delete(id);
      }
    }

    for (const beacon of beacons) {
      if (!this.layers.has(beacon.id)) {
        this.layers.set(beacon.id, this.createLayers(beacon));
      }
    }
  }

  public destroy(): void {
    this.layerGroup?.clearLayers();
    this.layers.clear();
    this.map?.remove();
  }

  private removeLayers(group: BeaconLayers): void {
    this.layerGroup?.removeLayer(group.marker);
    if (group.polygon) {
      this.layerGroup?.removeLayer(group.polygon);
    }
  }

  private createLayers(beacon: Beacon): BeaconLayers {
    const group = this.layerGroup as L.LayerGroup;
    const renderer = this.canvasRenderer as L.Canvas;

    const marker = L.circleMarker([beacon.point.lat, beacon.point.lon], {
      ...POINT_STYLE,
      renderer,
    }).addTo(group);

    let polygon: L.Polygon | null = null;
    if (beacon.zone.length > 0) {
      const outline: L.LatLngExpression[] = beacon.zone.map((point) => [
        point.lat,
        point.lon,
      ]);
      polygon = L.polygon(outline, { ...ZONE_STYLE, renderer }).addTo(group);
    }

    return { marker, polygon };
  }
}
