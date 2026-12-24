import type { ImageFilters } from './doc';

export interface FilterPreset {
  id: string;
  name: string;
  icon: string;
  filters: ImageFilters;
}

export const STOCK_FILTERS: FilterPreset[] = [
  { id: 'normal', name: 'Normal', icon: '✨', filters: { brightness: 0, contrast: 0, saturation: 0, blur: 0 } },
  { id: 'grayscale', name: 'B & W', icon: '🖤', filters: { brightness: 0, contrast: 0.1, saturation: -1, blur: 0 } },
  { id: 'sepia', name: 'Sepia', icon: '📜', filters: { brightness: 0.1, contrast: 0.2, saturation: -0.4, blur: 0 } },
  { id: 'vivid', name: 'Vivid', icon: '⚡', filters: { brightness: 0.05, contrast: 0.25, saturation: 0.5, blur: 0 } },
  { id: 'warm', name: 'Warm', icon: '🌅', filters: { brightness: 0.1, contrast: 0.05, saturation: 0.3, blur: 0 } },
  { id: 'cool', name: 'Cool', icon: '❄️', filters: { brightness: -0.05, contrast: 0.15, saturation: -0.25, blur: 0 } },
  { id: 'noir', name: 'Noir', icon: '📽️', filters: { brightness: -0.1, contrast: 0.4, saturation: -1, blur: 0 } },
  {
    id: 'soft',
    name: 'Soft Focus',
    icon: '🌫️',
    filters: { brightness: 0.05, contrast: -0.1, saturation: 0.1, blur: 0.25 },
  },
  {
    id: 'dramatic',
    name: 'Dramatic',
    icon: '🌗',
    filters: { brightness: -0.05, contrast: 0.45, saturation: 0.2, blur: 0 },
  },
];
