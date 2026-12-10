// New Year mode: on from 1 December to 14 January. Force it with ?snow=1 / ?snow=0 to check.
export function isHolidaySeason(now = new Date()) {
  try {
    const q = new URLSearchParams(window.location.search).get('snow');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch { /* no window */ }
  const m = now.getMonth(), d = now.getDate();
  return m === 11 || (m === 0 && d <= 14);
}
