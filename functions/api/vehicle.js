/* POST /api/vehicle   (the Add a car window, "Check with DVLA")
   Body (JSON): { reg: "AB12 CDE" }
   Asks the DVLA Vehicle Enquiry Service about one registration number and gives back only what the app shows: make, colour, year, fuel,
   tax status and due date, MOT status and expiry date. The registration number is passed on and forgotten: nothing is stored or logged here.
   The DVLA key stays in this server's secret DVLA_API_KEY and never reaches the browser. Each sender is limited per hour.
   GET /api/vehicle gives { on: true } when the lookup is switched on, so the app can hide the button when it is not. */
import { rateLimit, ensureTable } from './signup.js';
import { json, sameSite } from './receipt.js';

const URL_DVLA = 'https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

export async function onRequestGet({ env }) {
  return json({ on: !!env.DVLA_API_KEY });
}

export async function onRequestPost({ request, env }) {
  if (!env.DVLA_API_KEY) return json({ error: 'not switched on' }, 503);
  if (!sameSite(request)) return json({ error: 'forbidden' }, 403);
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const reg = String((body && body.reg) || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{2,8}$/.test(reg)) return json({ error: 'bad registration' }, 400);
  if (env.DB) {
    try {
      await ensureTable(env.DB);
      if (await rateLimit(env.DB, request, new Date().toISOString(), 'vehicle', 40))
        return json({ error: 'too many' }, 429);
    } catch (e) {}
  }
  let r;
  try {
    r = await fetch(env.DVLA_URL || URL_DVLA, {
      method: 'POST',
      headers: {
        'x-api-key': env.DVLA_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ registrationNumber: reg })
    });
  } catch (e) {
    /* 424, not 502: Cloudflare replaces a 502 with its own plain page, which hides the reason */
    return json({ error: 'unavailable', why: 'could not reach DVLA' }, 424);
  }
  if (r.status === 404 || r.status === 400) return json({ error: 'not found' }, 404);
  if (r.status === 429) return json({ error: 'busy' }, 429);
  if (r.status === 401 || r.status === 403)
    return json({ error: 'unavailable', why: 'DVLA refused the key (' + r.status + ')' }, 424);
  if (!r.ok) return json({ error: 'unavailable', why: 'DVLA answered ' + r.status }, 424);
  let v = {};
  try {
    v = await r.json();
  } catch (e) {
    return json({ error: 'unavailable', why: 'DVLA reply not readable' }, 424);
  }
  const d = (x) => (DATE.test(String(x || '')) ? String(x) : '');
  return json({
    ok: true,
    reg: str(v.registrationNumber, 12) || reg,
    make: str(v.make, 40),
    colour: str(v.colour, 30),
    year: Number.isInteger(v.yearOfManufacture) ? v.yearOfManufacture : null,
    fuel: str(v.fuelType, 30),
    taxStatus: str(v.taxStatus, 40),
    taxDue: d(v.taxDueDate),
    motStatus: str(v.motStatus, 40),
    motExpiry: d(v.motExpiryDate)
  });
}
