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

export const menu = raw as {
  currency: string;
  itemCount: number;
  categoryCount: number;
  categories: MenuCategory[];
  items: MenuItem[];
};

export const menuItems = menu.items;
export const menuCategories = menu.categories;

export function getItem(slug: string): MenuItem | undefined {
  return menuItems.find((item) => item.slug === slug);
}

export function formatAud(value: number): string {
  return `A$${value.toFixed(2)}`;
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
  'c-12-carbon',
  'b01-original',
  'b01-prime',
  'ti-titanium-chix',
  'o2-oxygen',
  'loaded-reactor',
  'loaded-vx',
  'chilli-reactor',
];
