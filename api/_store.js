import { put, get, list } from '@vercel/blob';
export const STATUSES = ['en attente', 'paiement à vérifier', 'payé', 'annulé', 'terminé'];
const path = ref => `bookings/${ref}.json`;
export async function save(b) {
  await put(path(b.ref), JSON.stringify(b), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
  return b;
}
export async function load(ref) {
  const r = await get(path(ref), { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}
export async function all() {
  const out = []; let cursor; let more = true;
  while (more) { const p = await list({ prefix: 'bookings/', cursor, limit: 1000 }); out.push(...p.blobs); cursor = p.cursor; more = p.hasMore; }
  const items = await Promise.all(out.map(async x => {
    try { const r = await get(x.pathname, { access: 'private', useCache: false }); return r && r.statusCode === 200 ? JSON.parse(await new Response(r.stream).text()) : null; } catch { return null; }
  }));
  return items.filter(Boolean).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}
export const clean = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
