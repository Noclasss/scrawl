// Hands Scrawl players a short-lived Cloudflare TURN login (relay on port 443).
// Secrets (set with `wrangler secret put`): TURN_KEY_ID, TURN_KEY_TOKEN.
const ORIGINS = ['https://noclasss.github.io'];

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], Vary: 'Origin' };
    // shortcut: Origin can be faked outside a browser; fine while the free 1 TB/month allowance is the only thing at stake
    if (!ORIGINS.includes(origin)) return new Response('forbidden', { status: 403, headers: cors });
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.TURN_KEY_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 14400 }),
    });
    if (!r.ok) return new Response('turn error', { status: 502, headers: cors });
    const { iceServers } = await r.json();
    // browsers choke on the port-53 URLs Cloudflare includes
    const clean = [].concat(iceServers).map(s => ({ ...s, urls: [].concat(s.urls).filter(u => !/:53(\?|$)/.test(u)) }));
    return Response.json({ iceServers: clean }, { headers: { ...cors, 'Cache-Control': 'no-store' } });
  },
};
