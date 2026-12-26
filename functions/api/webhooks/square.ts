import { json, type Env } from '../../_lib/http';

async function hmacBase64(secret: string, payload: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const raw = await request.text();
  const signature = request.headers.get('x-square-hmacsha256-signature') || '';
  const signatureKey = env.SQUARE_WEBHOOK_SIGNATURE_KEY;

  if (signatureKey) {
    const expected = await hmacBase64(signatureKey, request.url + raw);
    if (expected !== signature) return json({ error: 'Invalid Square signature.' }, 401);
  }

  let event: { type?: string } = {};
  try {
    event = JSON.parse(raw) as { type?: string };
  } catch {
    return json({ error: 'Invalid webhook payload.' }, 400);
  }

  return json({
    received: true,
    demo: !signatureKey,
    type: event.type || 'unknown',
  });
};
