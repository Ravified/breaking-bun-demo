import { json, type Env } from '../../_lib/http';

function parseStripeSignature(header: string) {
  const parts = Object.fromEntries(
    header.split(',').map((piece) => {
      const [key, value] = piece.split('=');
      return [key.trim(), value];
    }),
  );
  return { timestamp: parts.t, signature: parts.v1 };
}

async function hmacHex(secret: string, payload: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const raw = await request.text();
  const header = request.headers.get('stripe-signature') || '';
  const secret = env.STRIPE_WEBHOOK_SECRET;

  if (secret) {
    const { timestamp, signature } = parseStripeSignature(header);
    if (!timestamp || !signature) return json({ error: 'Missing Stripe signature.' }, 401);
    const expected = await hmacHex(secret, `${timestamp}.${raw}`);
    if (expected !== signature) return json({ error: 'Invalid Stripe signature.' }, 401);
  }

  let event: { type?: string } = {};
  try {
    event = JSON.parse(raw) as { type?: string };
  } catch {
    return json({ error: 'Invalid webhook payload.' }, 400);
  }

  return json({
    received: true,
    demo: !secret,
    type: event.type || 'unknown',
  });
};
