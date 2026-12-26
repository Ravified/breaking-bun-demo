import { priceCart, type CheckoutBody } from '../../_lib/cart';
import { json, readJson, siteOrigin, type Env } from '../../_lib/http';

function randomLetters(length: number) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join('');
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readJson<CheckoutBody>(request);
  if (!body) return json({ error: 'Invalid JSON body.' }, 400);

  const priced = priceCart(body);
  if (priced.error) return json({ error: priced.error }, 400);

  const secret = env.STRIPE_SECRET_KEY;
  if (!secret) {
    return json({
      demo: true,
      provider: 'stripe',
      message: 'Stripe keys are not configured. Continue in demo mode.',
      total: priced.total,
      lines: priced.lines,
    });
  }

  const origin = siteOrigin(request);
  const orderId = body.orderId || '';
  const cancelPath = body.kind === 'gift' ? '/gifts?cancelled=1' : '/checkout?cancelled=1';
  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set(
    'success_url',
    `${origin}/order-status?provider=stripe&order=${encodeURIComponent(orderId)}&session_id={CHECKOUT_SESSION_ID}`,
  );
  params.set('cancel_url', `${origin}${cancelPath}`);
  params.set('currency', 'aud');
  params.set('billing_address_collection', 'auto');
  params.set('integration_identifier', `breaking-bun-checkout-${randomLetters(8)}`);
  if (body.customer?.email) params.set('customer_email', body.customer.email);
  if (body.pickupSlot) params.set('metadata[pickup_slot]', body.pickupSlot);
  if (orderId) params.set('metadata[order_id]', orderId);
  params.set('metadata[kind]', body.kind || 'order');

  priced.lines.forEach((line, index) => {
    params.set(`line_items[${index}][quantity]`, String(line.qty));
    params.set(`line_items[${index}][price_data][currency]`, 'aud');
    params.set(`line_items[${index}][price_data][unit_amount]`, String(line.unitAmount));
    params.set(`line_items[${index}][price_data][product_data][name]`, line.title);
  });

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Stripe-Version': '2026-12-16.endive',
    },
    body: params,
  });

  const payload = (await response.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!response.ok || !payload.url) {
    return json({ error: payload.error?.message || 'Stripe checkout could not be created.' }, 502);
  }

  return json({
    demo: false,
    provider: 'stripe',
    checkoutUrl: payload.url,
    id: payload.id,
  });
};
