import { lawLabel } from '../../shared/kzLaw.js';

// Privacy-safe shareable PNG: no names, addresses, IIN or phone numbers.
const SCRUB = [
  /\b\d{12}\b/g, // IIN / BIN
  /\+?\d[\d\s()-]{8,}\d/g, // phones, accounts
  /[\w.+-]+@[\w-]+\.[\w.]+/g, // emails
];
export function scrub(s) {
  return SCRUB.reduce((acc, re) => acc.replace(re, '•••'), String(s || ''));
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawRiskCard(analysis, t, lang) {
  await document.fonts?.ready;
  const W = 1080;
  const P = 72;
  const flags = analysis.flags.slice(0, 4);
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const sans = '"Golos Text Variable", system-ui, sans-serif';

  ctx.font = `500 30px ${sans}`;
  const blocks = flags.map(f => {
    ctx.font = `500 26px ${sans}`;
    const body = wrap(ctx, scrub(f.explanation), W - P * 2 - 40);
    return { f, body, h: 70 + body.length * 36 + (f.lawRefId ? 40 : 0) + 28 };
  });
  const H = 360 + blocks.reduce((a, b) => a + b.h, 0) + 120;
  c.width = W; c.height = H;

  ctx.fillStyle = '#F5F4F0'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFC83D'; ctx.fillRect(0, 0, W, 14);

  ctx.fillStyle = '#5B5F6B'; ctx.font = `600 24px ${sans}`;
  ctx.fillText(`INKSCOPE · ${t(`res.type.${analysis.summary.contractType}`).toUpperCase()}`, P, 88);

  const hi = analysis.flags.filter(f => f.risk === 'high').length;
  const viol = analysis.flags.filter(f => f.lawStatus === 'violates').length;
  const issues = analysis.flags.length + (analysis.missing?.length || 0);
  const verdict = hi ? t('res.verdict.high') : issues ? t('res.verdict.medium') : t('res.verdict.low');
  ctx.fillStyle = '#111318'; ctx.font = `600 60px ${sans}`;
  wrap(ctx, verdict, W - P * 2).slice(0, 2).forEach((l, i) => ctx.fillText(l, P, 170 + i * 72));

  ctx.font = `500 28px ${sans}`; ctx.fillStyle = '#3A3D47';
  const form = { one: '1', few: 'Few' };
  const count = (key, n) => `${n} ${t(key + (form[new Intl.PluralRules(lang).select(n)] || ''))}`;
  const sub = viol ? count('res.violations', viol) : count('res.issues', issues);
  ctx.fillText(sub, P, 290);

  let y = 340;
  const color = { high: '#B42318', medium: '#B26B00', low: '#18794E' };
  for (const { f, body, h } of blocks) {
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#DFDDD5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(P, y, W - P * 2, h - 20, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color[f.risk]; ctx.beginPath(); ctx.roundRect(P, y, 10, h - 20, [18, 0, 0, 18]); ctx.fill();
    ctx.fillStyle = '#111318'; ctx.font = `700 30px ${sans}`;
    ctx.fillText(scrub(f.title), P + 36, y + 50);
    ctx.fillStyle = '#3A3D47'; ctx.font = `500 26px ${sans}`;
    body.forEach((l, i) => ctx.fillText(l, P + 36, y + 94 + i * 36));
    if (f.lawRefId) {
      ctx.fillStyle = '#111318'; ctx.font = `600 22px ${sans}`;
      ctx.fillText(`§ ${lawLabel(f.lawRefId, lang)}`, P + 36, y + 94 + body.length * 36 + 10);
    }
    y += h;
  }
  ctx.fillStyle = '#5B5F6B'; ctx.font = `500 22px ${sans}`;
  ctx.fillText(t('footer.tag'), P, H - 60);
  return c;
}

export async function downloadRiskCard(analysis, t, lang) {
  const c = await drawRiskCard(analysis, t, lang);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = 'inkscope-risk-card.png';
  a.click();
}
