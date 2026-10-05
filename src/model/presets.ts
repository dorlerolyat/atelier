export type Unit = 'px' | 'mm' | 'in';

export interface SizePreset {
  id: string;
  name: string;
  category: 'Social' | 'Video' | 'Print' | 'Presentation';
  width: number;
  height: number;
  unit: Unit;
}

export const SIZE_PRESETS: SizePreset[] = [
  { id: 'ig-post', name: 'Instagram Post', category: 'Social', width: 1080, height: 1080, unit: 'px' },
  { id: 'ig-story', name: 'Instagram Story', category: 'Social', width: 1080, height: 1920, unit: 'px' },
  { id: 'fb-post', name: 'Facebook Post', category: 'Social', width: 1200, height: 630, unit: 'px' },
  { id: 'x-post', name: 'X / Twitter Post', category: 'Social', width: 1600, height: 900, unit: 'px' },
  { id: 'li-banner', name: 'LinkedIn Banner', category: 'Social', width: 1584, height: 396, unit: 'px' },
  { id: 'yt-thumb', name: 'YouTube Thumbnail', category: 'Video', width: 1280, height: 720, unit: 'px' },
  { id: 'slide', name: 'Presentation 16:9', category: 'Presentation', width: 1920, height: 1080, unit: 'px' },
  { id: 'a4', name: 'A4 Document', category: 'Print', width: 210, height: 297, unit: 'mm' },
  { id: 'letter', name: 'US Letter', category: 'Print', width: 8.5, height: 11, unit: 'in' },
  { id: 'flyer', name: 'Flyer (A5)', category: 'Print', width: 148, height: 210, unit: 'mm' },
  { id: 'poster', name: 'Poster 18×24', category: 'Print', width: 18, height: 24, unit: 'in' },
  { id: 'biz-card', name: 'Business Card', category: 'Print', width: 3.5, height: 2, unit: 'in' },
];

export function formatSize(p: Pick<SizePreset, 'width' | 'height' | 'unit'>): string {
  return `${p.width} × ${p.height} ${p.unit}`;
}
