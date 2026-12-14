// Optional page counts only. Never include URLs supplied by users, queries or form values.
export function countPage(path) {
  const domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN;
  if (!domain || domain !== location.hostname || navigator.doNotTrack === '1') return;
  if (!['/', '/create','/scan','/templates','/compare','/pricing'].includes(path)) return;
  fetch('https://plausible.io/api/event', {
    method:'POST', headers:{'Content-Type':'text/plain'}, credentials:'omit',
    referrerPolicy:'no-referrer', keepalive:true,
    body:JSON.stringify({ name:'pageview', domain, url:location.origin + path }),
  }).catch(() => {});
}
