/* GET /api/receipts/<id>      download one receipt PDF the client sent
   DELETE /api/receipts/<id>   delete it from our server (the app does this once it has saved the PDF in the accountant's own folder)
   Both need the accountant's proof of sign-in (Authorization: Bearer <proof>) and only ever reach that accountant's own files. */
import { ensureTables, json, who } from '../receipt.js';

export async function onRequest({ request, env, params }) {
  if (!env.DB || !env.RECEIPTS) return json({ error: 'not set up' }, 503);
  if (request.method !== 'GET' && request.method !== 'DELETE') return json({ error: 'method' }, 405);
  const me = await who(request, env);
  if (!me) return json({ error: 'sign in again' }, 401);
  const id = String(params.id || '');
  if (!/^[a-f0-9]{24}$/.test(id)) return json({ error: 'not found' }, 404);
  await ensureTables(env.DB);
  const row = await env.DB.prepare('SELECT r2key FROM rcpt_files WHERE id = ?1 AND owner = ?2')
    .bind(id, me.sub)
    .first();
  if (!row) return json({ error: 'not found' }, 404);
  if (request.method === 'DELETE') {
    /* only forget the record once the file is really deleted, so nothing is left behind unseen */
    try {
      await env.RECEIPTS.delete(row.r2key);
    } catch (e) {
      return json({ error: 'could not delete, try again' }, 502);
    }
    await env.DB.prepare('DELETE FROM rcpt_files WHERE id = ?1').bind(id).run();
    return json({ ok: true });
  }
  const o = await env.RECEIPTS.get(row.r2key);
  if (!o) return json({ error: 'not found' }, 404);
  return new Response(o.body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'attachment; filename="receipts.pdf"',
      'Cross-Origin-Resource-Policy': 'same-origin'
    }
  });
}
