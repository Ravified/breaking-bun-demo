import { priceCart, type CheckoutBody } from '../../_lib/cart';
import { json, readJson, siteOrigin, type Env } from '../../_lib/http';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readJson<CheckoutBody>(request);
  if (!body) return json({ error: 'Invalid JSON body.' }, 400);

  const priced = priceCart(body);
  if (priced.error) return json({ error: priced.error }, 400);

  const token = env.SQUARE_ACCESS_TOKEN;
  const locationId = env.SQUARE_LOCATION_ID;
  if (!token || !locationId) {
    return json({
      demo: true,
      provider: 'square',
      message: 'Square keys are not configured. Continue in demo mode.',
      total: priced.total,
      lines: priced.lines,
    });
  }

  const environment = (env.SQUARE_ENVIRONMENT || 'sandbox').toLowerCase();
  const host =
    environment === 'production'
      ? 'https://connect.squareup.com'
      : 'https://connect.squareupsandbox.com';
  const origin = siteOrigin(request);
  const orderQuery = body.orderId ? `&order=${encodeURIComponent(body.orderId)}` : '';

  const response = await fetch(`${host}/v2/online-checkout/payment-links`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Square-Version': '2025-10-16',
    },
    body: JSON.stringify({
      idempotency_key: crypto.randomUUID(),
      order: {
        location_id: locationId,
        line_items: priced.lines.map((line) => ({
          name: line.title,
          quantity: String(line.qty),
          base_price_money: { amount: line.unitAmount, currency: 'AUD' },
        })),
      },
      checkout_options: {
        redirect_url: `${origin}/order-status?provider=square${orderQuery}`,
        ask_for_shipping_address: false,
      },
      pre_populated_data: {
        buyer_email: body.customer?.email || undefined,
      },
      payment_note: body.pickupSlot ? `Pickup ${body.pickupSlot}` : 'Breaking Bun pickup',
    }),
  });

  const payload = (await response.json()) as {
    payment_link?: { url?: string; id?: string };
    errors?: unknown;
  };

  if (!response.ok || !payload.payment_link?.url) {
    return json({ error: 'Square checkout could not be created.', details: payload.errors || payload }, 502);
  }

  return json({
    demo: false,
    provider: 'square',
    checkoutUrl: payload.payment_link.url,
    id: payload.payment_link.id,
  });
};
