import { faqs, site } from '../data/site';
import { menuCategories, type MenuItem } from '../data/menu';

const dayMap: Record<string, string> = {
  Monday: 'https://schema.org/Monday',
  Tuesday: 'https://schema.org/Tuesday',
  Wednesday: 'https://schema.org/Wednesday',
  Thursday: 'https://schema.org/Thursday',
  Friday: 'https://schema.org/Friday',
  Saturday: 'https://schema.org/Saturday',
  Sunday: 'https://schema.org/Sunday',
};

function openingHours() {
  return [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [dayMap.Tuesday, dayMap.Wednesday, dayMap.Thursday],
      opens: '17:00',
      closes: '19:45',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayMap.Friday,
      opens: '17:00',
      closes: '20:15',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayMap.Saturday,
      opens: '11:30',
      closes: '14:15',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayMap.Saturday,
      opens: '17:00',
      closes: '20:15',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayMap.Sunday,
      opens: '11:00',
      closes: '14:15',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayMap.Sunday,
      opens: '17:00',
      closes: '19:45',
    },
  ];
}

export function menuItemNode(item: MenuItem) {
  return {
    '@type': 'MenuItem',
    name: item.title,
    description: item.description || `${item.title} from the Breaking Bun lab menu.`,
    url: `${site.url}/menu/${item.slug}`,
    image: item.image ? `${site.url}${item.image}` : `${site.url}/images/products/beef-lab-production--b01-orginal.webp`,
    offers: {
      '@type': 'Offer',
      price: item.price.toFixed(2),
      priceCurrency: 'AUD',
      availability: 'https://schema.org/InStock',
      url: `${site.url}/menu/${item.slug}`,
    },
  };
}

export function restaurantGraph(
  pageUrl: string,
  crumbs: { name: string; url: string }[],
  includeFullMenu = false,
) {
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Restaurant',
      '@id': `${site.url}/#restaurant`,
      name: site.name,
      image: `${site.url}/images/products/beef-lab-production--b01-orginal.webp`,
      url: site.url,
      telephone: site.phoneIntl,
      email: site.email,
      servesCuisine: ['Burgers', 'Chicken', 'Vegan'],
      priceRange: 'A$1 to A$25',
      address: {
        '@type': 'PostalAddress',
        streetAddress: site.address.street,
        addressLocality: site.address.suburb,
        addressRegion: site.address.state,
        postalCode: site.address.postcode,
        addressCountry: 'AU',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: site.geo.latitude,
        longitude: site.geo.longitude,
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: site.reputation.rating,
        reviewCount: site.reputation.reviewCount,
        bestRating: 5,
      },
      openingHoursSpecification: openingHours(),
      sameAs: [site.social.facebook, site.social.instagram, site.square],
      hasMenu: { '@id': `${site.url}/menu#menu` },
      acceptsReservations: false,
    },
  ];

  if (includeFullMenu) {
    graph.push({
      '@type': 'Menu',
      '@id': `${site.url}/menu#menu`,
      name: 'Breaking Bun lab menu',
      url: `${site.url}/menu`,
      hasMenuSection: menuCategories.map((category) => ({
        '@type': 'MenuSection',
        name: category.name,
        url: `${site.url}/menu#${category.slug}`,
        hasMenuItem: category.items.map(menuItemNode),
      })),
    });
  }

  graph.push(
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    },
  );

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
