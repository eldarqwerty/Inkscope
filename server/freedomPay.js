// Offline test form only. No checkout endpoint is exposed during free beta.
// https://docs.freedompay.kz/create-payment-11620859e0
import { createHash, randomUUID } from 'node:crypto';
import { prices } from '../shared/plans.js';

export function testPaymentForm({ plan, merchantId, signingKey, orderId = randomUUID() }) {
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
  };
  const payload = ['payment.php', ...Object.keys(fields).sort().map(k => fields[k]), signingKey].join(';');
  fields.pg_sig = createHash('md5').update(payload).digest('hex');
  return { method:'POST', url:'https://api.freedompay.kz/payment.php', fields };
}
