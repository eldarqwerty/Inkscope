// Freedom Pay checkout, test mode only: pg_testing_mode is always 1, so no money moves.
// It switches on when both FREEDOMPAY_* keys are set on the server. Before charging for real,
// paid checks must be tied to an account, otherwise a buyer would get nothing extra.
// https://docs.freedompay.kz/create-payment-11620859e0
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { prices } from '../shared/plans.js';

const SITE = () => (process.env.PUBLIC_URL || 'https://inkscope-kz.vercel.app').replace(/\/$/, '');
const keys = () => ({
  merchantId: (process.env.FREEDOMPAY_MERCHANT_ID || '').trim(),
  signingKey: (process.env.FREEDOMPAY_SECRET_KEY || '').trim(),
});

// md5 of the script name, the values sorted by field name, and the secret key.
export function sign(script, fields, signingKey) {
  const values = Object.keys(fields).filter(k => k !== 'pg_sig').sort().map(k => fields[k]);
  return createHash('md5').update([script, ...values, signingKey].join(';')).digest('hex');
}

export function testPaymentForm({ plan, merchantId, signingKey, orderId = randomUUID(), urls = {} }) {
  if (!['single','pro','business'].includes(plan) || !merchantId || !signingKey) {
    throw new Error('Missing test merchant configuration or unsupported plan');
  }
  const fields = {
    pg_merchant_id:String(merchantId),
    pg_amount:String(prices[plan]),
    pg_currency:'KZT',
    pg_description:'Inkscope test ' + plan,
    pg_order_id:orderId,
    pg_testing_mode:'1',
    pg_salt:randomUUID(),
    ...urls,
  };
  fields.pg_sig = sign('payment.php', fields, signingKey);
  return { method:'POST', url:'https://api.freedompay.kz/payment.php', fields };
}

export function checkoutConfig() {
  const { merchantId, signingKey } = keys();
  return { enabled: Boolean(merchantId && signingKey), test: true };
}

export function startPayment(req, res) {
  if (!checkoutConfig().enabled) return res.status(503).json({ error: 'payments_off' });
  const { plan, lang } = req.body || {};
  if (!['single','pro','business'].includes(plan)) return res.status(400).json({ error: 'unknown_plan' });
  const page = `${SITE()}/${['ru','kz','en'].includes(lang) ? lang : 'ru'}/pricing`;
  res.json(testPaymentForm({ plan, ...keys(), orderId: `${plan}-${randomUUID()}`, urls: {
    pg_result_url: `${SITE()}/api/pay/result`,
    pg_request_method: 'POST',
    pg_success_url: `${page}?pay=ok`,
    pg_failure_url: `${page}?pay=fail`,
  } }));
}

// Freedom Pay reports the outcome here. Only a correctly signed message with the right price
// is accepted. Nothing is unlocked: this is a test payment.
export function paymentResult(req, res) {
  const { merchantId, signingKey } = keys();
  if (!merchantId || !signingKey) return res.sendStatus(503);
  const body = req.body || {};
  const given = Buffer.from(String(body.pg_sig || ''));
  const expected = Buffer.from(sign('result', body, signingKey));
  const signed = given.length === expected.length && timingSafeEqual(given, expected);
  const plan = String(body.pg_order_id || '').split('-')[0];
  const priced = Object.hasOwn(prices, plan) && Number(body.pg_amount) === prices[plan] && body.pg_currency === 'KZT';
  const reply = { pg_status: signed && priced ? 'ok' : 'error', pg_description: signed && priced ? 'Accepted' : 'Rejected', pg_salt: randomUUID() };
  reply.pg_sig = sign('result', reply, signingKey);
  const xml = Object.entries(reply).map(([k, v]) => `<${k}>${v}</${k}>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="utf-8"?><response>${xml}</response>`);
}
