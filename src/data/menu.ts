import raw from './menu.json';

export type ModifierChoice = {
  name: string;
  price_aud: number;
};

export type ModifierGroup = {
  name: string;
  choices: ModifierChoice[];
};

export type MenuItem = {
  id: string;
  slug: string;
  order: number;
  specimen: string;
  title: string;
  titleExact: string;
  price: number;
  priceFormatted: string;
  description: string;
  squareUrl: string;
  image: string | null;
  hasPhoto: boolean;
  category: string;
  categorySlug: string;
  element: string;
  filters: string[];
  modifiers: ModifierGroup[];
};

export type MenuCategory = {
  order: number;
  name: string;
  slug: string;
  squareUrl: string;
  itemCount: number;
  items: MenuItem[];
};

function displayCopy(value: string): string {
  return value.replace(/\s*&\s*/g, ' and ').replace(/\s{2,}/g, ' ').trim();
}

function sanitizeItem(item: MenuItem): MenuItem {
  return {
    ...item,
    title: displayCopy(item.title),
    description: item.description ? displayCopy(item.description) : item.description,
    modifiers: item.modifiers.map((group) => ({
      ...group,
      name: displayCopy(group.name),
      choices: group.choices.map((choice) => ({
        ...choice,
        name: displayCopy(choice.name),
      })),
    })),
  };
}

const source = raw as {
  currency: string;
  itemCount: number;
  categoryCount: number;
  categories: MenuCategory[];
  items: MenuItem[];
};

export const menu = {
  ...source,
  categories: source.categories.map((category) => ({
    ...category,
    items: category.items.map(sanitizeItem),
  })),
  items: source.items.map(sanitizeItem),
};

export const menuItems = menu.items;
export const menuCategories = menu.categories;

export function getItem(slug: string): MenuItem | undefined {
  return menuItems.find((item) => item.slug === slug);
}

export function formatAud(value: number): string {
  return `A$${value.toFixed(2)}`;
}

export function productMetaDescription(item: MenuItem): string {
  const rawDetail = item.description?.replace(/\s+/g, ' ').trim();
  const detail = rawDetail ? (/[.!?]$/.test(rawDetail) ? rawDetail : `${rawDetail}.`) : '';
  const candidates = [
    detail
      ? `${item.title} at Breaking Bun Kelmscott, ${item.priceFormatted}. ${detail} Pickup from 2853 Albany Hwy.`
      : '',
    `${item.title}, ${item.priceFormatted}, from ${item.category} at Breaking Bun in Kelmscott. Order ahead and collect from 2853 Albany Hwy.`,
    `${item.title} at Breaking Bun Kelmscott. ${item.priceFormatted}. ${item.category} pickup from 2853 Albany Hwy, Kelmscott WA.`,
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate.length >= 110 && candidate.length <= 150) return candidate;
  }

  let text = candidates[candidates.length - 1];
  if (text.length > 150) {
    text = text.slice(0, 150).replace(/\s+\S*$/, '').replace(/[.,;:]$/, '');
  }
  while (text.length < 110) {
    text = `${text} Pickup in Kelmscott.`;
    if (text.length > 150) {
      text = text.slice(0, 150).replace(/\s+\S*$/, '');
      break;
    }
  }
  return text;
}

export const filterOptions = [
  { id: 'all', label: 'All' },
  { id: 'beef', label: 'Beef' },
  { id: 'chicken', label: 'Chicken' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'loaded-fries', label: 'Loaded Fries' },
  { id: 'sides', label: 'Sides' },
  { id: 'kids', label: 'Kids' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'extras', label: 'Extras' },
] as const;

export const featuredSlugs = [
  'b01-original',
  'ti-titanium-chix',
  'chilli-reactor',
  'b01-prime',
  'o2-oxygen',
  'shake',
];

export const bentoLayout: Record<string, 'hero' | 'medium'> = {
  'b01-original': 'hero',
  'ti-titanium-chix': 'hero',
  'chilli-reactor': 'medium',
  'b01-prime': 'medium',
  'o2-oxygen': 'medium',
  shake: 'medium',
};
