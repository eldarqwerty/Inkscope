// People sign in with a login and a password. There is no email, phone or name, so an account holds
// no personal data. Supabase needs an address, so it gets one in .invalid, a zone that never receives mail.
const DOMAIN = '@login.invalid';
export const MIN_PASSWORD = 8;

/** Latin letters, digits, dot, dash and underscore. A letter is required: a phone or an IIN cannot be a login. */
export function cleanLogin(value) {
  const login = String(value ?? '').trim().toLowerCase();
  return /^(?=.*[a-z])[a-z0-9][a-z0-9._-]{2,23}$/.test(login) ? login : null;
}
export const loginAddress = login => login + DOMAIN;
export const loginName = user => user?.email?.endsWith(DOMAIN) ? user.email.slice(0, -DOMAIN.length) : user?.email || '';
