/**
 * Font management and metadata system for Atelier.
 * Includes curated open-source font families and system fallbacks.
 */

export type FontCategory = 'sans-serif' | 'serif' | 'display' | 'handwriting' | 'monospace';

export interface FontMeta {
  id: string;
  name: string;
  family: string;
  category: FontCategory;
  weights: number[];
  styles: ('normal' | 'italic')[];
  system?: boolean;
}

export const CURATED_FONTS: FontMeta[] = [
  // System Fallbacks
  {
    id: 'system-sans',
    name: 'System Sans',
    family: 'system-ui, -apple-system, sans-serif',
    category: 'sans-serif',
    weights: [400, 500, 600, 700],
    styles: ['normal', 'italic'],
    system: true,
  },
  {
    id: 'system-serif',
    name: 'System Serif',
    family: 'Georgia, serif',
    category: 'serif',
    weights: [400, 700],
    styles: ['normal', 'italic'],
    system: true,
  },
  {
    id: 'system-mono',
    name: 'System Monospace',
    family: 'ui-monospace, monospace',
    category: 'monospace',
    weights: [400, 700],
    styles: ['normal'],
    system: true,
  },

  // Sans-Serif
  {
    id: 'inter',
    name: 'Inter',
    family: "'Inter', sans-serif",
    category: 'sans-serif',
    weights: [300, 400, 500, 600, 700, 800],
    styles: ['normal', 'italic'],
  },
  {
    id: 'roboto',
    name: 'Roboto',
    family: "'Roboto', sans-serif",
    category: 'sans-serif',
    weights: [300, 400, 500, 700],
    styles: ['normal', 'italic'],
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    family: "'Montserrat', sans-serif",
    category: 'sans-serif',
    weights: [300, 400, 500, 600, 700, 800],
    styles: ['normal', 'italic'],
  },
  {
    id: 'poppins',
    name: 'Poppins',
    family: "'Poppins', sans-serif",
    category: 'sans-serif',
    weights: [300, 400, 500, 600, 700],
    styles: ['normal', 'italic'],
  },
  {
    id: 'open-sans',
    name: 'Open Sans',
    family: "'Open Sans', sans-serif",
    category: 'sans-serif',
    weights: [300, 400, 600, 700],
    styles: ['normal', 'italic'],
  },
  {
    id: 'oswald',
    name: 'Oswald',
    family: "'Oswald', sans-serif",
    category: 'sans-serif',
    weights: [400, 500, 600, 700],
    styles: ['normal'],
  },
  {
    id: 'raleway',
    name: 'Raleway',
    family: "'Raleway', sans-serif",
    category: 'sans-serif',
    weights: [300, 400, 600, 700, 800],
    styles: ['normal', 'italic'],
  },

  // Serif
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    family: "'Playfair Display', serif",
    category: 'serif',
    weights: [400, 600, 700, 800],
    styles: ['normal', 'italic'],
  },
  {
    id: 'lora',
    name: 'Lora',
    family: "'Lora', serif",
    category: 'serif',
    weights: [400, 500, 600, 700],
    styles: ['normal', 'italic'],
  },
  {
    id: 'merriweather',
    name: 'Merriweather',
    family: "'Merriweather', serif",
    category: 'serif',
    weights: [300, 400, 700],
    styles: ['normal', 'italic'],
  },

  // Display / Decorative
  {
    id: 'bebas-neue',
    name: 'Bebas Neue',
    family: "'Bebas Neue', sans-serif",
    category: 'display',
    weights: [400],
    styles: ['normal'],
  },
  {
    id: 'abril-fatface',
    name: 'Abril Fatface',
    family: "'Abril Fatface', display",
    category: 'display',
    weights: [400],
    styles: ['normal'],
  },
  {
    id: 'lobster',
    name: 'Lobster',
    family: "'Lobster', display",
    category: 'display',
    weights: [400],
    styles: ['normal'],
  },

  // Handwriting
  {
    id: 'pacifico',
    name: 'Pacifico',
    family: "'Pacifico', cursive",
    category: 'handwriting',
    weights: [400],
    styles: ['normal'],
  },
  {
    id: 'caveat',
    name: 'Caveat',
    family: "'Caveat', cursive",
    category: 'handwriting',
    weights: [400, 600, 700],
    styles: ['normal'],
  },

  // Monospace
  {
    id: 'fira-code',
    name: 'Fira Code',
    family: "'Fira Code', monospace",
    category: 'monospace',
    weights: [400, 500, 700],
    styles: ['normal'],
  },
  {
    id: 'jetbrains-mono',
    name: 'JetBrains Mono',
    family: "'JetBrains Mono', monospace",
    category: 'monospace',
    weights: [400, 500, 700],
    styles: ['normal', 'italic'],
  },
];

/** Set of loaded font family names to prevent duplicate font loads */
const loadedFonts = new Set<string>();

/**
 * Ensures a font is loaded and available in the browser `document.fonts` set.
 * Returns true if font is ready for canvas rendering.
 */
export async function ensureFontLoaded(fontFamily: string): Promise<boolean> {
  if (loadedFonts.has(fontFamily)) return true;

  try {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      await document.fonts.load(`16px ${fontFamily}`);
      loadedFonts.add(fontFamily);
      return true;
    }
  } catch (err) {
    console.warn(`Font load warning for ${fontFamily}:`, err);
  }

  loadedFonts.add(fontFamily);
  return false;
}
