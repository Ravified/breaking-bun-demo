import { catalogBySlug } from './catalog';

export type CartLine = { slug: string; qty: number };

export type GiftPayload = {
  amount: number;
  recipient?: string;
  message?: string;
};

export type CheckoutBody = {
  kind?: 'order' | 'gift';
  items?: CartLine[];
  gift?: GiftPayload;
  pickupSlot?: string;
  orderId?: string;
  customer?: { name?: string; phone?: string; email?: string };
};

export type PricedLine = {
  slug: string;
  title: string;
  qty: number;
  unitAmount: number;
  lineTotal: number;
};

const GIFT_PRESETS = new Set([25, 50, 75, 100]);

export function priceCart(body: CheckoutBody): { lines: PricedLine[]; total: number; error?: string } {
  if (body.kind === 'gift') {
    const amount = Number(body.gift?.amount);
    if (!Number.isFinite(amount) || amount < 10 || amount > 500) {
      return { lines: [], total: 0, error: 'Gift amount must be between A$10 and A$500.' };
    }
    if (!GIFT_PRESETS.has(amount) && Math.round(amount * 100) !== amount * 100) {
      return { lines: [], total: 0, error: 'Gift amount is invalid.' };
    }
    const cents = Math.round(amount * 100);
    return {
      lines: [
        {
          slug: 'gift-voucher',
          title: `Breaking Bun gift voucher A$${amount.toFixed(2)}`,
          qty: 1,
          unitAmount: cents,
          lineTotal: cents,
        },
      ],
      total: cents,
    };
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) return { lines: [], total: 0, error: 'Tray is empty.' };

  const lines: PricedLine[] = [];
  for (const item of items) {
    const catalogItem = catalogBySlug[item.slug];
    const qty = Math.floor(Number(item.qty));
    if (!catalogItem || qty < 1 || qty > 40) {
      return { lines: [], total: 0, error: 'Tray contains an unknown item or invalid quantity.' };
    }
    const unitAmount = Math.round(catalogItem.price * 100);
    lines.push({
      slug: catalogItem.slug,
      title: catalogItem.title,
      qty,
      unitAmount,
      lineTotal: unitAmount * qty,
    });
  }

  return { lines, total: lines.reduce((sum, line) => sum + line.lineTotal, 0) };
}
