import { nearbyPoiCategories, nearbyPoiResultLimit } from './poi';

export type MapLayerTheme = 'light' | 'dark' | 'mixed';

export interface MapLayerConfig {
  id: string;
  labelKey: string;
  urlTemplate: string;
  attribution: string;
  theme: MapLayerTheme;
  maxZoom?: number;
}

export const defaultMapLayerId = 'roadmap';

export const mapLayers: MapLayerConfig[] = [
  {
    id: 'roadmap',
    labelKey: 'map.layers.roadmap',
    urlTemplate: 'https://mt0.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    attribution: 'Map data &copy; Google',
    theme: 'mixed',
    maxZoom: 21,
  },
  {
    id: 'satellite',
    labelKey: 'map.layers.satellite',
    urlTemplate: 'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    attribution: 'Imagery &copy; Google',
    theme: 'mixed',
    maxZoom: 21,
  },
  {
    id: 'hybrid',
    labelKey: 'map.layers.hybrid',
    urlTemplate: 'https://mt0.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    attribution: 'Map data & imagery &copy; Google',
    theme: 'mixed',
    maxZoom: 21,
  },
];

export const mapPoiLimit = Math.min(nearbyPoiResultLimit, 20);

export const mapPoiCategories = nearbyPoiCategories.filter((category) =>
  ['food', 'culture', 'transport', 'parks'].includes(category.id)
);
