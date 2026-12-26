import type { APIRoute } from 'astro';
import { menuItems } from '../data/menu';
import { site } from '../data/site';

const pages = [
  '/',
  '/menu',
  '/story',
  '/visit',
  '/catering',
  '/qr-kit',
  '/checkout',
  '/order-status',
  '/loyalty',
  '/gifts',
  '/vault',
  '/owner-hub',
  '/local/kelmscott',
  '/local/armadale',
  '/local/gosnells',
  '/local/roleystone',
  '/local/perth-hills',
];

export const GET: APIRoute = () => {
  const urls = [
    ...pages.map((path) => `${site.url}${path === '/' ? '/' : path}`),
    ...menuItems.map((item) => `${site.url}/menu/${item.slug}`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`;
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
