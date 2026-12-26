# Breaking Bun

Static Astro site for Breaking Bun, the Kelmscott burger lab at 2853 Albany Hwy from the Brookton Burger Co crew.

## Stack

- Astro static output in `dist/`
- Cloudflare Pages Functions in `functions/` for Square and Stripe checkout
- TypeScript for lab status, menu filters, Lab Tray, checkout, loyalty, gifts and the vault
- Installable PWA with `public/manifest.webmanifest`

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Cloudflare Pages

- Build command: `npm run build`
- Output directory: `dist`
- Functions directory: `functions`
- Optional env: `PUBLIC_FORM_ENDPOINT` for VIP and catering posts
- Payments: `SQUARE_ACCESS_TOKEN`, `SQUARE_LOCATION_ID`, `SQUARE_ENVIRONMENT`, `SQUARE_WEBHOOK_SIGNATURE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`

Until Square and Stripe keys are set, checkout runs in labelled demo mode and lands on `/order-status`.

Square Online fallback: https://breakingbun.square.site/

Sold-out banner: set `soldOutTonight` to `true` in `src/data/site-status.ts`.

## Content rules

Menu items, prices, hours and contact details come from the verified Square menu and brand brief. Display labels fix two Square typos: B01 Original and Korean mayo. Square product URLs stay exact.
