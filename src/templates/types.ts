import type { Element, GradientStyle, Size } from '@/model/doc';
import type { Unit } from '@/model/presets';

export const TEMPLATE_CATEGORIES = ['Social', 'Story', 'Video', 'Print', 'Business card', 'Presentation'] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export interface TemplatePage {
  background: string;
  gradient?: GradientStyle;
  elements: Element[];
}

export interface Template extends Size {
  id: string;
  name: string;
  category: TemplateCategory;
  unit: Unit;
  /** Extra words people might search for. */
  tags: string[];
  pages: TemplatePage[];
}
