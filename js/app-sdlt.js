/* ---------- Stamp duty (SDLT) calculator for mortgage advisers: England and Northern Ireland, worked out live ---------- */
/* Rates for purchases completing on or after 1 April 2025. Each band: [up to, rate %]. */
var SD_STD = [
    [125000, 0],
    [250000, 2],
    [925000, 5],
    [1500000, 10],
    [Infinity, 12]
  ],
  SD_FTB = [
    [300000, 0],
    [500000, 5]
  ],
  SD_FTB_MAX = 500000,
  SD_EXTRA = 5,
  SD_NONRES = 2;
function sdBands(price, type, nonRes) {
  var tbl = type === 'ftb' && price <= SD_FTB_MAX ? SD_FTB : SD_STD,
    add = (type === 'extra' || type === 'company' ? SD_EXTRA : 0) + (nonRes ? SD_NONRES : 0),
    from = 0,
    rows = [];
  for (var i = 0; i < tbl.length && from < price; i++) {
    var to = Math.min(tbl[i][0], price),
      amt = to - from,
      rate = tbl[i][1] + add;
    rows.push({ from: from, to: to, rate: rate, amt: amt, tax: (amt * rate) / 100 });
    from = tbl[i][0];
  }
  return rows;
}
function sdTotal(rows) {
  return Math.floor(
    rows.reduce(function (s, r) {
      return s + r.tax;
    }, 0) + 1e-6
  );
}
function sdMoney(n) {
  return '£' + Math.round(n).toLocaleString('en-GB');
}
function sdlBodyHTML() {
  return (
    '<p class="muted">Stamp Duty Land Tax for England and Northern Ireland. The answer updates as you type. Scotland and Wales have their own taxes, so do not use this for them.</p>' +
    '<div id="sdMain" class="calc"><div class="calcin"><div class="calcgrid">' +
    '<label class="f">Purchase price<span class="ig"><i>£</i><input id="sdPrice" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 350000"></span></label>' +
    '<label class="f">The buyer is<select id="sdType">' +
    '<option value="mover">Buying a main home (not first-time)</option>' +
    '<option value="ftb">A first-time buyer</option>' +
    '<option value="extra">Buying an additional property (second home or buy to let)</option>' +
    '<option value="company">A company buying a residential property</option>' +
    '</select></label></div>' +
    '<label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" id="sdNR"> Buyer is not resident in the UK (adds 2%)</label>' +
    '</div><div id="sdOut"></div></div>' +
    calcDomBtns('sdlt')
  );
}
function sdlUpdate() {
  var out = $('#sdOut');
  if (!out) return;
  var price = parseFloat($('#sdPrice').value),
    type = $('#sdType').value,
    nr = $('#sdNR').checked;
  if (!(price > 0)) {
    out.innerHTML = '<div class="calcempty">Enter the purchase price and the stamp duty appears here.</div>';
    return;
  }
  var rows = sdBands(price, type, nr),
    tot = sdTotal(rows),
    notes = [];
  if (type === 'ftb' && price > SD_FTB_MAX)
    notes.push(
      'First-time buyer relief is not available above ' +
        sdMoney(SD_FTB_MAX) +
        ', so the standard rates are used.'
    );
  if (type === 'ftb')
    notes.push('Every buyer on the purchase must be a first-time buyer for the relief to apply.');
  if (type === 'extra')
    notes.push(
      'Includes the 5% higher rate. If the buyer is replacing their main home and sells the old one within 3 years, part of it can be claimed back.'
    );
  if (type === 'company') {
    notes.push('A company pays the 5% higher rate on every band.');
    if (price > SD_FTB_MAX)
      notes.push(
        'Above ' +
          sdMoney(SD_FTB_MAX) +
          ' a company buying a home can face a flat 17% unless a relief applies (for example a property rental business). Check the relief with the client’s solicitor or accountant.'
      );
  }
  out.innerHTML =
    '<div class="calcres"><div class="calcbox"><div class="ct">Stamp duty to pay</div><div class="cbig">' +
    gbp2(tot) +
    '</div></div><div class="calcbox"><div class="ct">Share of the price</div><div class="cbig">' +
    ((tot / price) * 100).toFixed(2) +
    '%</div></div></div>' +
    '<div class="tw" style="margin-top:14px" tabindex="0" role="region" aria-label="Table: how the stamp duty is worked out"><table><thead><tr><th>Slice of the price</th><th>Working</th><th>Stamp duty</th></tr></thead><tbody>' +
    rows
      .map(function (r) {
        return (
          '<tr><td>' +
          sdMoney(r.from) +
          ' to ' +
          sdMoney(r.to) +
          '</td><td>' +
          sdMoney(r.amt) +
          ' × ' +
          r.rate +
          '%</td><td>' +
          gbp2(r.tax) +
          '</td></tr>'
        );
      })
      .join('') +
    '<tr><td colspan="2"><b>Total (rounded down to the pound)</b></td><td><b>' +
    gbp2(tot) +
    '</b></td></tr></tbody></table></div>' +
    '<p class="muted" style="font-size:13px;margin:8px 0"><b>Adding it up:</b> ' +
    rows
      .map(function (r) {
        return gbp2(r.tax);
      })
      .join(' + ') +
    ' = ' +
    gbp2(
      rows.reduce(function (t, r) {
        return t + r.tax;
      }, 0)
    ) +
    (Math.abs(
      rows.reduce(function (t, r) {
        return t + r.tax;
      }, 0) - tot
    ) > 0.004
      ? ', rounded down to ' + gbp2(tot)
      : '') +
    '</p>' +
    notes
      .map(function (n) {
        return '<p class="muted" style="font-size:13px;margin:8px 0">' + esc(n) + '</p>';
      })
      .join('') +
    '<p class="muted" style="font-size:12px;margin:10px 0">Rates for purchases completing on or after 1 April 2025. This is a guide, not tax advice: the solicitor confirms the exact figure.</p>';
}
document.addEventListener('input', function (e) {
  if (e.target && /^sd(Price|NR|Type)$/.test(e.target.id || '')) sdlUpdate();
});
document.addEventListener('change', function (e) {
  if (e.target && /^sd(Price|NR|Type)$/.test(e.target.id || '')) sdlUpdate();
});
