import { createClient } from '@supabase/supabase-js';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const admin = url && key ? createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
}) : null;

const month = () => new Date().toISOString().slice(0, 7);

// Only the server-verified Supabase user ID can confer founder access.
export function isFounder(userId, ids = process.env.FOUNDER_USER_IDS || '') {
  return Boolean(userId) && ids.split(',').some(id => id.trim() === userId);
}

async function member(req) {
  if (!admin || !req.headers.authorization?.startsWith('Bearer ')) return null;
  const { data, error } = await admin.auth.getUser(req.headers.authorization.slice(7));
  return error ? null : data.user?.id;
}

export async function account(req, res) {
  res.set('Cache-Control', 'no-store');
  if (!admin) return res.sendStatus(503);
  const user_id = await member(req);
  if (!user_id) return res.sendStatus(401);
  const { action, plan } = req.body || {};
  if (action === 'delete') {
    const { error } = await admin.auth.admin.deleteUser(user_id);
    return res.status(error ? 503 : 200).json({ ok: !error });
  }
  if (action === 'interest' && ['pro','business','single',null].includes(plan)) {
    const { error } = await admin.from('plan_interest').upsert({ user_id, plan });
    if (error) return res.sendStatus(503);
  } else if (action !== 'profile') return res.sendStatus(400);
  const [usage, interest] = await Promise.all([
    admin.from('beta_usage').select('scans,questions,drafts').eq('user_id', user_id).eq('period', month()).maybeSingle(),
    admin.from('plan_interest').select('plan').eq('user_id', user_id).maybeSingle(),
  ]);
  if (usage.error || interest.error) return res.sendStatus(503);
  res.json({ role: isFounder(user_id) ? 'founder' : 'member', usage: usage.data, interest: interest.data?.plan || null });
}

// Successful operations only. No document text, file names or questions in analytics.
export async function countUsage(req, res, next) {
  if (admin && req.headers.authorization) {
    const uid = await member(req);
    if (!uid) return res.status(401).json({ error: 'account' });
    res.locals.founder = isFounder(uid);
    const metric = { '/api/analyze':'scans', '/api/ask':'questions', '/api/lease':'drafts' }[req.path];
    req.record = async () => {
      try {
        const { error } = await admin.rpc('record_beta_use', { uid, metric, bucket: month() });
        if (error) console.warn('Usage counter unavailable');
      } catch { console.warn('Usage counter unavailable'); }
    };
  }
  next();
}

// Optional shared daily ceiling across serverless instances, including retries.
export async function reserveCall() {
  const cap = Number(process.env.AI_DAILY_CALL_LIMIT);
  if (!cap) return;
  if (admin && Number.isSafeInteger(cap) && cap > 0) {
    const { data, error } = await admin.rpc('reserve_model_call', { cap });
    if (!error && data === true) return;
  }
  throw Object.assign(Error('AI budget unavailable'), { code:'rate_limited', status:429 });
}
