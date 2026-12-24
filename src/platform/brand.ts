import { create } from 'zustand';
import { db } from './db';

/** A person's own colors, fonts and logos, offered in every design. Kept on this device. */
export interface BrandKit {
  colors: string[];
  headingFont: string | null;
  bodyFont: string | null;
  /** Picture references (see assets.ts). */
  logos: string[];
}

const EMPTY: BrandKit = { colors: [], headingFont: null, bodyFont: null, logos: [] };

export const useBrand = create<BrandKit>()(() => EMPTY);

export async function loadBrand(): Promise<BrandKit> {
  const saved = (await db.settings.get('brand'))?.value as Partial<BrandKit> | undefined;
  const brand = { ...EMPTY, ...saved };
  useBrand.setState(brand);
  return brand;
}

export async function updateBrand(patch: Partial<BrandKit>): Promise<void> {
  useBrand.setState(patch);
  await db.settings.put({ key: 'brand', value: { ...useBrand.getState() } });
}
