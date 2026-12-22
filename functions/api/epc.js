/* POST /api/epc   (a landlord's property, "Find the EPC")
   Body (JSON): { postcode: "M20 4AP", address: "12 Example Road" }
   Looks the property up in the official GOV.UK energy certificate register (England and Wales) and gives back the best matches: the energy
   rating band, the date the certificate was registered and the certificate number, with the first line of the address so the person can
   pick the right one. Nothing about the property is stored or logged here: the address is passed on and forgotten.
   The token stays in this server's secret EPC_API_TOKEN (from the GOV.UK "Get energy performance of buildings data" service) and never reaches the browser.
   Each sender is limited per hour. GET /api/epc gives { on: true } when the lookup is switched on, so the app can hide the button when it is not. */
import { rateLimit, ensureTable } from './signup.js';
import { json, sameSite } from './receipt.js';

const BASE = 'https://api.get-energy-performance-data.communities.gov.uk';
const POSTCODE = /^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/;
const DATE = /^\d{4}-\d{2}-\d{2}/;
const BANDS = 'ABCDEFG';
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
/* words and numbers in an address, lower case: "Flat 1, 2 Sample St." -> flat 1 2 sample st */
const words = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
const ABBR = {
  street: 'st',
  road: 'rd',
  avenue: 'ave',
  lane: 'ln',
  drive: 'dr',
  close: 'cl',
  court: 'ct',
  gardens: 'gdns',
  crescent: 'cres'
};
const norm = (w) => ABBR[w] || w;

export async function onRequestGet({ env }) {
  return json({ on: !!env.EPC_API_TOKEN });
}

export async function onRequestPost({ request, env }) {
  if (!env.EPC_API_TOKEN) return json({ error: 'not switched on' }, 503);
  if (!sameSite(request)) return json({ error: 'forbidden' }, 403);
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const pc = String((body && body.postcode) || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const address = str(body && body.address, 100).trim();
  if (!POSTCODE.test(pc) || address.length < 2) return json({ error: 'bad address' }, 400);
  if (env.DB) {
    try {
      await ensureTable(env.DB);
      if (await rateLimit(env.DB, request, new Date().toISOString(), 'epc', 40))
        return json({ error: 'too many' }, 429);
    } catch (e) {}
  }
  let r;
  try {
    r = await fetch(
      BASE +
        '/api/domestic/search?postcode=' +
        encodeURIComponent(pc.slice(0, -3) + ' ' + pc.slice(-3)) +
        '&page_size=1000',
      {
        headers: { Authorization: 'Bearer ' + env.EPC_API_TOKEN, Accept: 'application/json' }
      }
    );
  } catch (e) {
    /* 424, not 502: Cloudflare replaces a 502 with its own plain page, which hides the reason */
    return json({ error: 'unavailable', why: 'could not reach the EPC register' }, 424);
  }
  if (r.status === 404) return json({ ok: true, matches: [], seen: 0 });
  if (r.status === 429) return json({ error: 'busy' }, 429);
  if (r.status === 401 || r.status === 403)
    return json({ error: 'unavailable', why: 'the EPC register refused the token (' + r.status + ')' }, 424);
  if (!r.ok) return json({ error: 'unavailable', why: 'the EPC register answered ' + r.status }, 424);
  let v = {};
  try {
    v = await r.json();
  } catch (e) {
    return json({ error: 'unavailable', why: 'the EPC register reply was not readable' }, 424);
  }
  const rows = Array.isArray(v && v.data) ? v.data : [];
  const want = words(address).map(norm);
  /* how much of what the person typed appears in the certificate's address (numbers and names count the same) */
  const score = (row) => {
    const have = new Set(words([row.addressLine1, row.addressLine2].filter(Boolean).join(' ')).map(norm));
    if (!want.length) return 0;
    /* a house or flat number you typed must be in the certificate's address, or it is a different home */
    if (want.some((w) => /^[0-9]+[a-z]?$/.test(w) && !have.has(w))) return 0;
    let hit = 0;
    want.forEach((w) => {
      if (have.has(w)) hit++;
    });
    return hit / want.length;
  };
  /* one certificate for each property (UPRN, or the address when there is none): the newest */
  const best = new Map();
  rows.forEach((row) => {
    if (
      !row ||
      !DATE.test(String(row.registrationDate || '')) ||
      BANDS.indexOf(String(row.currentEnergyEfficiencyBand || '')) < 0
    )
      return;
    const s = score(row);
    if (s < 0.6) return;
    const key = row.uprn
      ? 'u' + row.uprn
      : 'a' + words(row.addressLine1 + ' ' + (row.addressLine2 || '')).join(' ');
    const cur = best.get(key);
    const d = String(row.registrationDate).slice(0, 10);
    if (!cur || d > cur.date)
      best.set(key, {
        cert: str(row.certificateNumber, 30),
        line1: str([row.addressLine1, row.addressLine2].filter(Boolean).join(', '), 80),
        band: row.currentEnergyEfficiencyBand,
        date: d,
        score: s
      });
  });
  const matches = [...best.values()]
    .sort((a, b) => b.score - a.score || (a.date < b.date ? 1 : -1))
    .slice(0, 6)
    .map((m) => ({ cert: m.cert, line1: m.line1, band: m.band, date: m.date }));
  return json({ ok: true, matches, seen: rows.length });
}
