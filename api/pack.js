// Hands live/dist/worker.js to Cloudflare. Runs only on a protected preview, with a one-time token, for a few days.
import { createHash, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const TOKEN = '8007f38bf5cf78c568bef851b1e43dffce726e92d6c7ad79d80fb70c546efec7', UNTIL = Date.parse('2027-01-08T00:00:00Z');
export default function handler(req, res) {
  const t = createHash('sha256').update(String(req.query.t || '')).digest();
  if (process.env.VERCEL_ENV === 'production' || Date.now() > UNTIL || !timingSafeEqual(t, Buffer.from(TOKEN, 'hex'))) return res.status(404).end();
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.status(200).send(Buffer.from(JSON.stringify({ code: readFileSync(join(process.cwd(), 'live/dist/worker.js'), 'utf8') })).toString('base64'));
}
