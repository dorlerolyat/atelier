import { PRINT_TEMPLATES } from './print';
import { SLIDE_TEMPLATES } from './slides';
import { SOCIAL_TEMPLATES } from './social';
import type { Template } from './types';

export const TEMPLATES: Template[] = [...SOCIAL_TEMPLATES, ...PRINT_TEMPLATES, ...SLIDE_TEMPLATES];
