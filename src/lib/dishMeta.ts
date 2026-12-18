import type { DishItem } from '../types';

export interface EnrichedDishMeta {
  rating: string;
  reviewCount: number;
  isVegetarian: boolean;
  discountPercent: number | null;
  technique: string;
  flavorProfile: string;
}

const TECHNIQUE_BY_CATEGORY: Record<string, string> = {
  'cat-starters': 'Chilled maceration & crisp botanical dressing',
  'cat-soups': '4-hour double-boiled bamboo charcoal clarification',
  'cat-dumplings': 'Hand-pleated to order & cedar-bamboo steamed',
  'cat-noodles': 'High-flame cast-iron wok tossing (wok-hei)',
  'cat-rice': 'Blistering claypot crisping & egg-yolk emulation',
  'cat-chicken': 'Shaoxing glaze & West Lake tea-leaf smoking',
  'cat-beef': '48-hour slow braise finished over live binchotan',
  'cat-seafood': 'Precision 7-minute steam & sizzling aromatic oil',
  'cat-vegetarian': 'Temple-style braising & aged black vinegar reduction',
  'cat-chef': '21-day cedar air-drying & jujube-wood hearth roasting',
  'cat-desserts': 'Hand-layered griddled crêpe & botanical infusion',
  'cat-beverages': '80°C mountain spring steep in Yixing glass',
};

const FLAVOR_BY_SPICE: Record<number, string> = {
  0: 'Delicate · Savory · Aromatic',
  1: 'Toasted · Gently Warm · Balanced',
  2: 'Bright Chili · Numbing · Rich Umami',
  3: 'Bold Peppercorn · Smoky · Fiery',
};

function stableHash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function getDishMeta(dish: DishItem): EnrichedDishMeta {
  const hash = stableHash(dish.id);
  const ratingValue = dish.chefSpecial ? 4.9 : dish.popular ? 4.8 : 4.6 + ((hash % 3) * 0.1);
  const reviewCount = 42 + (hash % 140) + (dish.popular ? 85 : 0) + (dish.chefSpecial ? 60 : 0);
  const isVegetarian = dish.dietary.some(
    (d) => d.toLowerCase().includes('vegetarian') || d.toLowerCase().includes('vegan')
  );
  const discountPercent =
    dish.compareAtPrice && dish.compareAtPrice > dish.price
      ? Math.round(((dish.compareAtPrice - dish.price) / dish.compareAtPrice) * 100)
      : null;

  return {
    rating: ratingValue.toFixed(1),
    reviewCount,
    isVegetarian,
    discountPercent,
    technique: TECHNIQUE_BY_CATEGORY[dish.categoryId] || 'Traditional Jiangnan hearth technique',
    flavorProfile: FLAVOR_BY_SPICE[dish.spiceLevel] || FLAVOR_BY_SPICE[0],
  };
}
