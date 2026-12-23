import { put, get, del, BlobPreconditionFailedError } from '@vercel/blob';
export default async function handler(req, res) {
  const P = 'selftest/x.json', O = { access: 'private', contentType: 'application/json', addRandomSuffix: false }, out = {};
  const rd = async () => { const r = await get(P, { access: 'private', useCache: false }); return r && { v: JSON.parse(await new Response(r.stream).text()), e: r.blob.etag }; };
  try {
    out.missing = (await get('selftest/none.json', { access: 'private', useCache: false })) === null;
    await put(P, '{"n":1}', { ...O, allowOverwrite: true });
    try { await put(P, '{"n":9}', O); out.create = 'overwrote'; } catch (e) { out.create = 'refused ' + e.name; }
    const a = await rd(); out.etag = a.e;
    await put(P, '{"n":2}', { ...O, ifMatch: a.e }); out.fresh = (await rd()).v.n === 2;
    try { await put(P, '{"n":3}', { ...O, ifMatch: a.e }); out.stale = 'ACCEPTED'; } catch (e) { out.stale = e instanceof BlobPreconditionFailedError ? 'refused ok' : 'other: ' + e.message; }
    const b = await rd(); const r = await Promise.allSettled([4, 5, 6].map(n => put(P, `{"n":${n}}`, { ...O, ifMatch: b.e }))); out.race = r.map(x => x.status === 'fulfilled' ? 'ok' : x.reason instanceof BlobPreconditionFailedError ? 'precond' : x.reason.message);
    const g = async h => { const r = await get(P, { access: 'private', useCache: false, ...(h ? { headers: h } : {}) }); const t = await new Response(r.stream).text(); return { e: r.blob.etag, enc: r.headers.get('content-encoding'), len: t.length }; };
    out.sizes = [];
    for (const n of [500, 3000, 60000, 300000]) {
      const w = await put(P, JSON.stringify({ n: 'abc '.repeat(n / 4) }), { ...O, allowOverwrite: true });
      const p = await g(), id = await g({ 'accept-encoding': 'identity' }), row = { n, put: w.etag, plain: p, identity: id };
      for (const [k, e] of [['plain', p.e], ['identity', id.e], ['norm', p.e.replace(/^W\//, '')]]) { try { const x = await put(P, JSON.stringify({ n: 'abc '.repeat(n / 4) + k }), { ...O, ifMatch: e }); row['w_' + k] = 'ok'; await put(P, JSON.stringify({ n: 'abc '.repeat(n / 4) }), { ...O, ifMatch: x.etag }); } catch (z) { row['w_' + k] = z.message; } }
      out.sizes.push(row);
    }
    await del(P);
  } catch (e) { out.error = e.name + ' ' + e.message; }
  res.status(200).json(out);
}
