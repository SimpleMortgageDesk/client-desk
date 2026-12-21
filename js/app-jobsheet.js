'use strict';
/* MySimpleDesk app: the garage Job sheet.
   A one-page sheet made from the open job: the customer, the vehicle, the work asked for, empty lines for parts and labour,
   and a place for the customer to sign. It is printed (or saved as a PDF from the print window), so it can be filled in by hand in the workshop.
   All the app-*.js files share one page and use each other's functions. */
function jsLine(label, value) {
  return (
    '<div style="display:flex;gap:8px;padding:3px 0;border-bottom:1px solid #e3e3e3;font-size:14px"><span style="flex:0 0 38%;color:#555;font-size:12px;padding-top:1px">' +
    esc(label) +
    '</span><span style="flex:1;min-width:0;font-weight:600;word-break:break-word">' +
    (value ? esc(value) : '&nbsp;') +
    '</span></div>'
  );
}
function jsBox(title, rows) {
  return (
    '<div style="border:1.5px solid #bbb;border-radius:8px;padding:10px 12px;min-width:0"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#666;margin:0 0 4px">' +
    esc(title) +
    '</div>' +
    rows.join('') +
    '</div>'
  );
}
/* a ruled line to write on */
function jsRule(label) {
  return (
    '<div style="display:flex;gap:10px;align-items:flex-end;margin:14px 0 0;font-size:12px;color:#555"><span style="white-space:nowrap">' +
    esc(label) +
    '</span><span style="flex:1;border-bottom:1.2px solid #444;height:18px"></span></div>'
  );
}
function jobSheetHtml(c) {
  var gr = 'display:grid;grid-template-columns:minmax(0,1fr) 56px 84px 84px;gap:8px',
    a = (c.applicants && c.applicants[0]) || {},
    reg = String(c.regNo || '').toUpperCase(),
    rows = '',
    i;
  for (i = 0; i < 6; i++)
    rows +=
      '<div style="' +
      gr +
      ';height:24px;border-bottom:1px solid #ccc"><span></span><span></span><span></span><span></span></div>';
  var work = String(c.workDone || '').trim();
  return (
    '<div style="font:14px/1.45 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:12mm 10mm;color:#1b2a35;background:#fff">' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:3px solid #0A6B50;padding-bottom:10px;margin-bottom:14px"><div>' +
    (okLogo(BIZ.logo)
      ? '<img src="' +
        BIZ.logo +
        '" alt="" style="max-height:54px;max-width:180px;display:block;margin:0 0 6px">'
      : '') +
    '<b style="font-size:16px">' +
    esc(bizName() || 'Your business name') +
    '</b><div style="font-size:12px;color:#555">' +
    nl2br(bizLines()) +
    '</div></div><div style="text-align:right"><div style="font-size:26px;font-weight:800;color:#0A6B50;letter-spacing:.02em">JOB SHEET</div><div style="font-size:13px;color:#555">' +
    (c.clientNo ? 'Job ' + esc(c.clientNo) + '<br>' : '') +
    'Printed ' +
    esc(fd(iso(TODAY))) +
    '</div></div></div>' +
    '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0 0 12px">' +
    jsBox('Customer', [
      jsLine('Name', a.name),
      jsLine('Phone', a.phone),
      jsLine('Email', a.email),
      jsLine('Address', a.address)
    ]) +
    jsBox('Vehicle', [
      jsLine('Registration', reg),
      jsLine('Make and model', c.makeModel),
      jsLine('Fuel', c.fuel),
      jsLine('Mileage in', c.mileageIn ? Number(c.mileageIn).toLocaleString('en-GB') : ''),
      jsLine('MOT expires', c.motExpiry ? fd(c.motExpiry) : '')
    ]) +
    '</div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0 0 12px">' +
    jsBox('Job', [jsLine('Type', c.type)]) +
    jsBox('Booked in', [jsLine('For', c.bookedIn ? fd(c.bookedIn) : '')]) +
    jsBox('Promised', [jsLine('For', c.promised ? fd(c.promised) : '')]) +
    jsBox('Courtesy', [jsLine('Car or lift', c.courtesy)]) +
    '</div><div style="border:1.5px solid #bbb;border-radius:8px;padding:10px 12px;margin:0 0 12px"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#666;margin:0 0 4px">Work to do</div>' +
    (work
      ? '<div style="white-space:pre-wrap;min-height:60px">' + esc(work) + '</div>'
      : '<div style="min-height:70px"></div>') +
    '</div><div style="margin:0 0 6px"><div style="' +
    gr +
    ';font-size:11px;text-transform:uppercase;color:#666;padding:6px 0;border-bottom:2px solid #0A6B50"><span>Parts and labour</span><span>Qty</span><span>Price</span><span>Total</span></div>' +
    rows +
    '</div><div style="text-align:right;font-size:14px;margin:4px 0 14px">' +
    (c.quote ? 'Quote: <b>' + esc(money(c.quote)) + '</b>' : 'Quote: ______') +
    (c.deposit ? ' &nbsp; Deposit: <b>' + esc(money(c.deposit)) + '</b>' : '') +
    '</div><div style="border:1.5px solid #bbb;border-radius:8px;padding:10px 12px;margin:0 0 12px"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#666;margin:0 0 4px">Extra work agreed</div>' +
    jsRule('Work and price') +
    jsRule('Agreed by / date') +
    '</div><div style="border:1.5px solid #bbb;border-radius:8px;padding:10px 12px;margin:0 0 6px;break-inside:avoid"><b>I authorise the work described above.</b>' +
    '<div style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,2fr) minmax(0,1fr);gap:16px">' +
    jsRule('Signature') +
    jsRule('Print name') +
    jsRule('Date') +
    '</div></div><div style="border:1.5px solid #bbb;border-radius:8px;padding:10px 12px;break-inside:avoid"><b>Vehicle collected</b>' +
    '<div style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,2fr) minmax(0,1fr);gap:16px">' +
    jsRule('Signature') +
    jsRule('Print name') +
    jsRule('Date') +
    '</div></div></div>'
  );
}
/* the Job sheet button on an open garage job: made from what is on the screen now (saved or not) */
function jobSheetPrint() {
  var c0 = currentCase();
  if (!c0) return;
  printHtml(jobSheetHtml(Object.assign({}, c0, collectForm())));
}
