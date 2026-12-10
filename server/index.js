import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { LAW_REFS, lawListForPrompt } from '../shared/kzLaw.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = process.env.PORT || 3000;
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.1-flash-lite';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

process.on('unhandledRejection', err => console.error('[inkscope] unhandled rejection:', err?.stack || err));

// ---------- Security headers & CORS (frontend may be hosted separately) ----------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: '1mb' }));

// Files are kept in memory only and never written to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 8 },
});

// ---------- Simple per-IP rate limit for AI calls ----------
const rateBuckets = new Map();
function aiRateLimit(req, res, next) {
  const key = req.ip || 'local';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const hits = (rateBuckets.get(key) || []).filter(t => now - t < windowMs);
  if (hits.length >= 40) return res.status(429).json({ error: 'rate_limited' });
  hits.push(now);
  rateBuckets.set(key, hits);
  if (rateBuckets.size > 2000) rateBuckets.clear();
  next();
}

// ---------- RAM-only Q&A context (deleted after 20 min or on request) ----------
const QA_TTL_MS = 20 * 60 * 1000;
const qaSessions = new Map();
function saveQaSession(parts, language) {
  const now = Date.now();
  for (const [k, v] of qaSessions) if (now - v.createdAt > QA_TTL_MS) qaSessions.delete(k);
  while (qaSessions.size >= 40) qaSessions.delete(qaSessions.keys().next().value);
  const token = crypto.randomUUID();
  qaSessions.set(token, { parts, language, createdAt: now });
  return token;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of qaSessions) if (now - v.createdAt > QA_TTL_MS) qaSessions.delete(k);
}, 60 * 1000).unref();

// ---------- Gemini helpers ----------
function httpError(status, code, message, detail) {
  return Object.assign(new Error(message || code), { status, code, detail });
}

let aiClient = null;
function getAi() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw httpError(503, 'ai_not_configured', 'GEMINI_API_KEY is not set on the server.');
  if (!aiClient) aiClient = new GoogleGenAI({ apiKey });
  return aiClient;
}

function isTransient(err) {
  const s = err?.status;
  const m = String(err?.message || '').toLowerCase();
  return [429, 500, 502, 503, 504].includes(s) || err?.name === 'AbortError' ||
    /unavailable|high demand|timeout|aborted|econnreset|fetch failed/.test(m);
}

async function generateJson(model, systemInstruction, parts, schema, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const config = { systemInstruction, responseMimeType: 'application/json', responseSchema: schema, abortSignal: controller.signal };
    if (model.startsWith('gemini-4-')) config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    const response = await getAi().models.generateContent({ model, contents: [{ role: 'user', parts }], config });
    if (response?.candidates?.[0]?.finishReason === 'MAX_TOKENS') throw httpError(502, 'too_long');
    const text = String(response?.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    if (!text) throw httpError(502, 'empty_response');
    let parsed = JSON.parse(text);
    if (Array.isArray(parsed)) parsed = parsed[0];
    if (!parsed || typeof parsed !== 'object') throw httpError(502, 'bad_response');
    return parsed;
  } catch (err) {
    if (controller.signal.aborted) throw Object.assign(httpError(504, 'timeout'), { name: 'AbortError' });
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

let primaryCooldownUntil = 0;
// Vercel stops the function at 60 s (vercel.json maxDuration). All attempts must finish
// before that, otherwise the browser gets Vercel's own HTML error instead of our JSON.
const TIME_BUDGET_MS = Number(process.env.AI_TIME_BUDGET_MS || 52000);
// Last-resort alias that Google keeps pointed at a current Flash model.
const SAFETY_MODEL = process.env.GEMINI_SAFETY_MODEL || 'gemini-flash-latest';

// Google returns its error as a JSON string; keep only the human sentence.
function shortReason(msg) {
  let text = msg;
  try { text = JSON.parse(msg.slice(msg.indexOf('{')))?.error?.message || msg; } catch { /* plain text */ }
  return String(text).replace(/\s+/g, ' ').slice(0, 140);
}

function isKeyError(err) {
  return /API key not valid|API_KEY_INVALID|PERMISSION_DENIED|API key expired/i.test(String(err?.message || ''));
}

async function callModel(systemInstruction, parts, schema) {
  getAi();
  const deadline = Date.now() + TIME_BUDGET_MS;
  const usePrimary = Date.now() >= primaryCooldownUntil;
  const models = [...new Set([...(usePrimary ? [PRIMARY_MODEL] : []), FALLBACK_MODEL, SAFETY_MODEL])];
  let lastErr;
  for (const [i, model] of models.entries()) {
    const left = deadline - Date.now();
    if (left < 6000) break;
    if (i > 0) await new Promise(r => setTimeout(r, 400));
    const timeout = Math.min(model === PRIMARY_MODEL ? 22000 : 40000, deadline - Date.now());
    try {
      return await generateJson(model, systemInstruction, parts, schema, timeout);
    } catch (err) {
      lastErr = err;
      console.warn(`[inkscope] ${model} failed:`, err?.status || '', err?.code || '', err?.message);
      // A bad key fails the same way on every model; anything else (busy, timeout,
      // model retired or renamed, odd output) is worth one more try on the next model.
      if (isKeyError(err)) break;
      if (model === PRIMARY_MODEL) primaryCooldownUntil = Date.now() + 5 * 60 * 1000;
    }
  }
  const msg = String(lastErr?.message || '');
  const detail = `${lastErr?.status || ''} ${shortReason(msg)}`.trim();
  if (isKeyError(lastErr)) throw httpError(503, 'ai_key_invalid', msg, detail);
  if (lastErr?.status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) throw httpError(429, 'ai_busy', msg, detail);
  if (lastErr?.name === 'AbortError' || !lastErr) throw httpError(504, 'timeout', msg, detail);
  if (lastErr?.status === 404 || /not found|is not supported/i.test(msg)) throw httpError(502, 'ai_model', msg, detail);
  if (lastErr?.code && typeof lastErr.code === 'string') throw httpError(502, lastErr.code, msg, detail);
  throw httpError(502, 'ai_failed', msg, detail);
}

// ---------- Analysis ----------
const LANGS = { en: 'English', ru: 'Russian', kk: 'Kazakh (Cyrillic script)' };
const LAW_IDS = Object.keys(LAW_REFS);

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  required: ['summary', 'flags', 'missing'],
  properties: {
    summary: {
      type: Type.OBJECT,
      required: ['contractType', 'title', 'overview', 'parties', 'money', 'dates', 'term', 'deadlineISO', 'deadlineLabel'],
      properties: {
        contractType: { type: Type.STRING, enum: ['rent', 'job', 'loan', 'other'] },
        title: { type: Type.STRING },
        overview: { type: Type.STRING },
        parties: { type: Type.STRING },
        money: { type: Type.STRING },
        dates: { type: Type.STRING },
        term: { type: Type.STRING },
        deadlineISO: { type: Type.STRING },
        deadlineLabel: { type: Type.STRING },
      },
    },
    flags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['risk', 'title', 'explanation', 'quote', 'lawRefId', 'lawStatus', 'whatToSay'],
        properties: {
          risk: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          quote: { type: Type.STRING },
          lawRefId: { type: Type.STRING },
          lawStatus: { type: Type.STRING, enum: ['violates', 'below_default', 'unclear', 'none'] },
          whatToSay: { type: Type.STRING },
        },
      },
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['title', 'why', 'suggestedClause', 'lawRefId'],
        properties: {
          title: { type: Type.STRING },
          why: { type: Type.STRING },
          suggestedClause: { type: Type.STRING },
          lawRefId: { type: Type.STRING },
        },
      },
    },
  },
};

function systemPrompt(lang, jurisdiction) {
  const kz = jurisdiction === 'KZ';
  return `You are inkscope, a contract checker for young people in Kazakhstan signing their first rental, job or microloan contracts.
Write every human-readable field in ${LANGS[lang] || 'English'}. Short sentences, no legal jargon, explain like to a smart 17-year-old.
Keep enum values exactly as specified. "quote" must be copied verbatim from the contract in its original language.

${kz ? `Jurisdiction: Republic of Kazakhstan. You may cite ONLY the following verified law references by id. Never invent article numbers.
If no listed article fits, set lawRefId to "" and lawStatus to "none".
lawStatus meanings: "violates" = the clause contradicts a mandatory rule in the cited article; "below_default" = legal (the article allows the contract to differ) but worse for the user than the law's default; "unclear" = wording is vague so compliance cannot be confirmed.
Be conservative: use "violates" only when the article text clearly forbids it.

ALLOWED LAW REFERENCES (id | article | rule):
${lawListForPrompt()}` : `Jurisdiction: not Kazakhstan. Set every lawRefId to "" and lawStatus to "none". Do not cite specific laws.`}

Tasks:
1. summary: contractType (rent|job|loan|other), a short title, a one-sentence overview, parties, money (all amounts and fees), key dates, term and renewal. deadlineISO = YYYY-MM-DD of the most important upcoming deadline (opt-out, payment, notice) or "". deadlineLabel = what that deadline is, or "".
2. flags: every clause that can cost the user money, freedom or rights: hidden fees, deposits, penalties, auto-renewal, one-sided changes, termination traps, unpaid overtime, salary delays, deductions, non-competes, data sharing, vague terms. Order from highest risk. For each: risk, a 3-7 word title, a 1-2 sentence explanation of the real-life consequence, the verbatim quote, lawRefId and lawStatus, and whatToSay: a polite 2-3 sentence message the user can send to the other side to fix it.
3. missing: 2-4 protections that should be in this kind of contract but are absent (e.g. deposit return deadline, inventory list, salary date, effective annual rate). For each: title, why (1 sentence), a short suggestedClause, lawRefId or "".
If the document is not a contract, return empty flags and missing and say so in summary.overview.
This is information, not legal advice.`;
}

function resolveMime(file) {
  const mime = String(file.mimetype || '').toLowerCase();
  const name = String(file.originalname || '').toLowerCase();
  if (mime === 'image/jpg') return 'image/jpeg';
  if (mime && mime !== 'application/octet-stream') return mime;
  if (name.endsWith('.txt')) return 'text/plain';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (/\.(heic|heif)$/.test(name)) return 'image/heic';
  if (/\.jpe?g$/.test(name)) return 'image/jpeg';
  return 'application/pdf';
}

const ALLOWED_MIME = /^(application\/pdf|text\/plain|image\/(jpeg|png|webp|heic|heif))$/;

function sanitizeAnalysis(raw, jurisdiction) {
  const kz = jurisdiction === 'KZ';
  const str = v => (typeof v === 'string' ? v.trim() : '');
  const ref = id => (kz && LAW_IDS.includes(str(id)) ? str(id) : '');
  const risk = v => (['high', 'medium', 'low'].includes(v) ? v : 'medium');
  const s = raw.summary && typeof raw.summary === 'object' ? raw.summary : {};
  const order = { high: 0, medium: 1, low: 2 };
  const flags = (Array.isArray(raw.flags) ? raw.flags : []).map(f => {
    const lawRefId = ref(f.lawRefId);
    return {
      risk: risk(f.risk),
      title: str(f.title),
      explanation: str(f.explanation),
      quote: str(f.quote).replace(/^["«“]+|["»”]+$/g, ''),
      lawRefId,
      lawStatus: lawRefId && ['violates', 'below_default', 'unclear'].includes(f.lawStatus) ? f.lawStatus : 'none',
      whatToSay: str(f.whatToSay),
    };
  }).filter(f => f.title || f.explanation).sort((a, b) => order[a.risk] - order[b.risk]);
  const missing = (Array.isArray(raw.missing) ? raw.missing : []).map(m => ({
    title: str(m.title), why: str(m.why), suggestedClause: str(m.suggestedClause), lawRefId: ref(m.lawRefId),
  })).filter(m => m.title);
  const deadlineISO = /^\d{4}-\d{2}-\d{2}$/.test(str(s.deadlineISO)) ? str(s.deadlineISO) : '';
  return {
    summary: {
      contractType: ['rent', 'job', 'loan', 'other'].includes(s.contractType) ? s.contractType : 'other',
      title: str(s.title), overview: str(s.overview), parties: str(s.parties), money: str(s.money),
      dates: str(s.dates), term: str(s.term), deadlineISO, deadlineLabel: deadlineISO ? str(s.deadlineLabel) : '',
    },
    flags,
    missing,
  };
}

app.post('/api/analyze', aiRateLimit, upload.array('files', 8), async (req, res) => {
  const files = req.files || [];
  try {
    const lang = LANGS[req.body?.lang] ? req.body.lang : 'en';
    const jurisdiction = req.body?.jurisdiction === 'OTHER' ? 'OTHER' : 'KZ';
    const text = String(req.body?.text || '').trim().slice(0, 60000);
    const parts = [];

    if (files.length) {
      for (const f of files) {
        const mimeType = resolveMime(f);
        if (!ALLOWED_MIME.test(mimeType)) throw httpError(400, 'unsupported_file');
        if (!f.buffer?.length) throw httpError(400, 'empty_file');
        if (mimeType === 'text/plain') parts.push({ text: f.buffer.toString('utf8') });
        else parts.push({ inlineData: { mimeType, data: f.buffer.toString('base64') } });
      }
      parts.push({ text: 'Read every page (OCR scans and photos carefully) and return the structured analysis.' });
    } else if (text.length >= 40) {
      parts.push({ text: `Contract text:\n\n${text}` });
    } else {
      throw httpError(400, 'no_input');
    }

    const raw = await callModel(systemPrompt(lang, jurisdiction), parts, ANALYSIS_SCHEMA);
    const analysis = sanitizeAnalysis(raw, jurisdiction);
    if (!analysis.summary.overview && !analysis.flags.length) throw httpError(422, 'unreadable');

    res.json({ ...analysis, jurisdiction, lang, qaToken: saveQaSession(parts, lang) });
  } catch (err) {
    console.error('[inkscope] analyze failed:', err?.status || '', err?.code || '', err?.message);
    const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
    // detail: a short technical reason (status + provider message, never the key) shown in small print,
    // so the team can tell what broke without opening the server logs.
    const detail = err?.detail || (typeof err?.code === 'string' ? '' : String(err?.message || '').slice(0, 160));
    res.status(status).json({ error: typeof err?.code === 'string' ? err.code : 'analysis_failed', detail });
  } finally {
    for (const f of files) f.buffer = null;
  }
});

// ---------- Ask this contract ----------
const QA_SCHEMA = {
  type: Type.OBJECT,
  required: ['answer', 'quote'],
  properties: { answer: { type: Type.STRING }, quote: { type: Type.STRING } },
};

app.post('/api/ask', aiRateLimit, async (req, res) => {
  try {
    const question = String(req.body?.question || '').trim().slice(0, 500);
    if (question.length < 3) throw httpError(400, 'no_question');
    const lang = LANGS[req.body?.lang] ? req.body.lang : 'en';
    const session = req.body?.qaToken ? qaSessions.get(String(req.body.qaToken)) : null;
    const contractText = String(req.body?.contractText || '').slice(0, 30000);
    let parts;
    if (session) parts = [...session.parts];
    else if (contractText.length >= 40) parts = [{ text: `Contract text:\n\n${contractText}` }];
    else throw httpError(410, 'qa_expired');
    parts.push({ text: `Question: ${question}` });

    const sys = `You answer questions about the contract provided, in ${LANGS[lang]}. Use only what the contract says, in 2-4 plain sentences. If the contract does not say, answer that clearly. Put the most relevant verbatim quote in "quote", or "" if none. Information, not legal advice.`;
    res.json(await callModel(sys, parts, QA_SCHEMA));
  } catch (err) {
    res.status(err.status || 500).json({ error: err.code || 'qa_failed' });
  }
});

app.post('/api/qa/forget', (req, res) => {
  if (req.body?.qaToken) qaSessions.delete(String(req.body.qaToken));
  res.json({ ok: true });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ai: Boolean(process.env.GEMINI_API_KEY) });
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

// ---------- Static frontend ----------
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { index: false, maxAge: '1h' }));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'file_too_large' });
  if (err?.code === 'LIMIT_FILE_COUNT' || err?.code === 'LIMIT_UNEXPECTED_FILE') return res.status(400).json({ error: 'too_many_files' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'file_too_large' });
  res.status(err?.status || 500).json({ error: 'server_error' });
});

// On Vercel the app runs as a serverless function (api/index.js) and must not listen.
if (!process.env.VERCEL) {
  const server = app.listen(PORT, '0.0.0.0', () => console.log(`inkscope on http://localhost:${PORT}`));
  server.requestTimeout = 180000;
  server.headersTimeout = 65000;
  server.keepAliveTimeout = 65000;
}

export default app;
