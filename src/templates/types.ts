import type { Element } from '@/model/doc';

export type TemplateCategory = 'All' | 'Social' | 'Video' | 'Flyer' | 'Business Card' | 'Presentation';

export interface Template {
  id: string;
  name: string;
  category: Exclude<TemplateCategory, 'All'>;
  width: number;
  height: number;
  unit: 'px' | 'mm' | 'in';
  background: string;
  elements: Element[];
  tags: string[];
}
