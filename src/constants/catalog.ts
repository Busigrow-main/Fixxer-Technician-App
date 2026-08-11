import type { SymbolViewProps } from 'expo-symbols';

export interface ServiceCategory {
  slug: string;
  label: string;
  icon: SymbolViewProps['name'];
  emoji: string;
}

/**
 * Trades a technician can register for. The backend stores these as free-form
 * strings on `serviceCategories`, so the slug is what gets persisted.
 */
export const SERVICE_CATEGORIES: ServiceCategory[] = [
  { slug: 'ac-repair', label: 'AC Repair', icon: 'snowflake', emoji: '❄️' },
  { slug: 'refrigerator', label: 'Refrigerator', icon: 'refrigerator', emoji: '🧊' },
  { slug: 'washing-machine', label: 'Washing Machine', icon: 'washer', emoji: '🌀' },
  { slug: 'microwave', label: 'Microwave', icon: 'microwave', emoji: '📡' },
  { slug: 'water-purifier', label: 'Water Purifier', icon: 'drop.fill', emoji: '💧' },
  { slug: 'television', label: 'Television', icon: 'tv', emoji: '📺' },
  { slug: 'geyser', label: 'Geyser / Water Heater', icon: 'flame.fill', emoji: '🔥' },
  { slug: 'chimney', label: 'Chimney', icon: 'wind', emoji: '🌬️' },
];

export function categoryLabel(slug: string): string {
  return SERVICE_CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
}
