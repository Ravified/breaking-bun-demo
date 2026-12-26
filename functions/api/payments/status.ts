import { json, type Env } from '../../_lib/http';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const square = Boolean(env.SQUARE_ACCESS_TOKEN && env.SQUARE_LOCATION_ID);
  const stripe = Boolean(env.STRIPE_SECRET_KEY);
  return json({
    square,
    stripe,
    demo: !square && !stripe,
    squareEnvironment: env.SQUARE_ENVIRONMENT || 'sandbox',
  });
};
