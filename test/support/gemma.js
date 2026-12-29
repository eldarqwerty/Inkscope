// Stands in for the Cloudflare API in tests: no key and no network.
export function useGemma() {
  Object.assign(process.env, { VERCEL: '1', CLOUDFLARE_API_TOKEN: 'test-only', CLOUDFLARE_ACCOUNT_ID: 'test' });
  delete process.env.ALEM_API_KEY;
}
export const gemmaReply = value => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: JSON.stringify(value) }, finish_reason: 'stop' }] })}\n\ndata: [DONE]\n\n`);
