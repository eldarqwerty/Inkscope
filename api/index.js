// Vercel serverless entry: every /api/* request is rewritten here (see vercel.json)
// and handed to the same Express app that `npm start` runs.
import app from '../server/index.js';

export default function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const sub = url.searchParams.get('__path');
  if (sub !== null) {
    url.searchParams.delete('__path');
    req.url = `/api/${sub}${url.search}`;
  }
  return app(req, res);
}

export const config = { api: { bodyParser: false } };
