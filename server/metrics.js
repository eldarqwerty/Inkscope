import { randomUUID } from 'node:crypto';

// Minimal server-only Sentry envelope. Never include request URLs, bodies, user fields or exception messages.
export function reportFailure(route, status) {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn || !['/api/lease','/api/ask','/api/analyze','/api/account'].includes(route)) return;
  try {
    const target = new URL(dsn);
    const id = target.pathname.split('/').pop();
    if (target.protocol !== 'https:' || !target.hostname.endsWith('.sentry.io') || !/^\d+$/.test(id)) return;
    const event_id = randomUUID().replaceAll('-','');
    const event = { event_id, platform:'node', level:'error', timestamp:Date.now()/1000,
      message:'Inkscope API unavailable', tags:{ route, status:String(status) } };
    const body = [{ event_id, dsn },{type:'event'},event].map(o => JSON.stringify(o)).join('\n')+'\n';
    return fetch(target.origin + '/api/' + id + '/envelope/', {
      method:'POST', body, headers:{ 'Content-Type':'application/x-sentry-envelope' },
      signal:AbortSignal.timeout(1500),
    }).catch(() => {});
  } catch { /* Optional monitoring must not interrupt requests. */ }
}
