'use strict';
/* ---------- Lenders: one tap to a lender's own website (mortgage advisers) ---------- */
/* Each entry is [name, web address]. The address is the lender's main site, so it cannot go out of date as pages move. */
var LENDERS = [
  [
    'Banks',
    [
      ['AIB (NI)', 'aibni.co.uk'],
      ['Al Rayan Bank', 'alrayanbank.co.uk'],
      ['Atom bank', 'atombank.co.uk'],
      ['Bank of Ireland UK', 'bankofirelanduk.com'],
      ['Bank of Scotland', 'bankofscotland.co.uk'],
      ['Barclays', 'barclays.co.uk'],
      ['Co-operative Bank', 'co-operativebank.co.uk'],
      ['Cynergy Bank', 'cynergybank.co.uk'],
      ['Danske Bank UK', 'danskebank.co.uk'],
      ['First Direct', 'firstdirect.com'],
      ['First Trust Bank', 'firsttrustbank.co.uk'],
      ['Gatehouse Bank', 'gatehousebank.com'],
      ['HSBC UK', 'hsbc.co.uk'],
      ['Halifax', 'halifax.co.uk'],
      ['Handelsbanken UK', 'handelsbanken.co.uk'],
      ['Julian Hodge Bank', 'jhodge.com'],
      ['Lloyds Bank', 'lloydsbank.com'],
      ['M&S Bank', 'bank.marksandspencer.com'],
      ['Metro Bank', 'metrobankonline.co.uk'],
      ['NatWest', 'natwest.com'],
      ['Nationwide', 'nationwide.co.uk'],
      ['Post Office Money', 'postoffice.co.uk'],
      ['Royal Bank of Scotland', 'rbs.co.uk'],
      ["Sainsbury's Bank", 'sainsburysbank.co.uk'],
      ['Santander UK', 'santander.co.uk'],
      ['TSB', 'tsb.co.uk'],
      ['Tesco Bank', 'tescobank.com'],
      ['Ulster Bank', 'ulsterbank.co.uk'],
      ['Virgin Money', 'uk.virginmoney.com']
    ]
  ],
  [
    'Building societies',
    [
      ['Bath Building Society', 'bathbuildingsociety.co.uk'],
      ['Beverley Building Society', 'beverleybs.co.uk'],
      ['Buckinghamshire Building Society', 'bucksbs.co.uk'],
      ['Cambridge Building Society', 'cambridgebs.co.uk'],
      ['Chorley Building Society', 'chorleybs.co.uk'],
      ['Coventry Building Society', 'coventrybuildingsociety.co.uk'],
      ['Cumberland Building Society', 'cumberland.co.uk'],
      ['Darlington Building Society', 'darlington.co.uk'],
      ['Dudley Building Society', 'dudleybuildingsociety.co.uk'],
      ['Earl Shilton Building Society', 'esbs.co.uk'],
      ['Ecology Building Society', 'ecology.co.uk'],
      ['Family Building Society', 'familybsoc.co.uk'],
      ['Furness Building Society', 'furnessbs.co.uk'],
      ['Hanley Economic Building Society', 'hanleyeconomic.co.uk'],
      ['Harpenden Building Society', 'harpendenbs.co.uk'],
      ['Hinckley & Rugby Building Society', 'hrbs.co.uk'],
      ['Holmesdale Building Society', 'holmesdale.co.uk'],
      ['Leeds Building Society', 'leedsbuildingsociety.co.uk'],
      ['Leek United Building Society', 'leekunited.co.uk'],
      ['Loughborough Building Society', 'theloughborough.co.uk'],
      ['Mansfield Building Society', 'mansfieldbs.co.uk'],
      ['Market Harborough Building Society', 'mhbs.co.uk'],
      ['Marsden Building Society', 'marsden-bs.co.uk'],
      ['Monmouthshire Building Society', 'monbs.com'],
      ['National Counties Building Society', 'ncbs.co.uk'],
      ['Newbury Building Society', 'newbury.co.uk'],
      ['Newcastle Building Society', 'newcastle.co.uk'],
      ['Nottingham Building Society', 'thenottingham.com'],
      ['Penrith Building Society', 'penrithbs.co.uk'],
      ['Principality Building Society', 'principality.co.uk'],
      ['Progressive Building Society', 'theprogressive.com'],
      ['Saffron Building Society', 'saffronbs.co.uk'],
      ['Scottish Building Society', 'scottishbs.co.uk'],
      ['Skipton Building Society', 'skipton.co.uk'],
      ['Stafford Railway Building Society', 'srbs.co.uk'],
      ['Swansea Building Society', 'swansea-bs.co.uk'],
      ['Teachers Building Society', 'teachersbs.co.uk'],
      ['Tipton & Coseley Building Society', 'tipton.co.uk'],
      ['Vernon Building Society', 'vernon.co.uk'],
      ['West Bromwich Building Society', 'westbrom.co.uk'],
      ['Yorkshire Building Society', 'ybs.co.uk']
    ]
  ],
  [
    'Specialist and buy-to-let lenders',
    [
      ['Accord Mortgages', 'accordmortgages.com'],
      ['Aldermore', 'aldermore.co.uk'],
      ['Bluestone Mortgages', 'bluestonemortgages.co.uk'],
      ['Chetwood Financial', 'chetwoodfinancial.co.uk'],
      ['Fleet Mortgages', 'fleetmortgages.co.uk'],
      ['Foundation Home Loans', 'foundationhomeloans.co.uk'],
      ['Hampshire Trust Bank', 'htb.co.uk'],
      ['Kensington Mortgages', 'kensingtonmortgages.co.uk'],
      ['Kent Reliance', 'kentreliance.co.uk'],
      ['Keystone Property Finance', 'keystonepf.co.uk'],
      ['Landbay', 'landbay.co.uk'],
      ['Masthaven', 'masthaven.co.uk'],
      ['Molo Finance', 'molo.co.uk'],
      ['Paragon Bank', 'paragonbank.co.uk'],
      ['Pepper Money', 'pepper.money'],
      ['Platform', 'platform.co.uk'],
      ['Precise Mortgages', 'precisemortgages.co.uk'],
      ['Secure Trust Bank', 'securetrustbank.com'],
      ['Shawbrook Bank', 'shawbrook.co.uk'],
      ['The Mortgage Works', 'themortgageworks.co.uk'],
      ['Together', 'togethermoney.com'],
      ['Vida Homeloans', 'vida.co.uk']
    ]
  ]
];
function lenShell() {
  return (
    '<div class="calcwrap"><div class="calchead"><h1>Lenders</h1>' +
    '<p class="muted">Tap a lender to open its own website in a new tab.</p></div>' +
    '<label class="f">Find a lender<input id="lenQ" type="search" autocomplete="off" placeholder="Type part of a name" aria-label="Find a lender"></label>' +
    '<div id="lenList"></div></div>'
  );
}
function lenUpdate() {
  var q = (($('#lenQ') || {}).value || '').trim().toLowerCase(),
    out = '';
  LENDERS.forEach(function (g) {
    var rows = g[1].filter(function (l) {
      return !q || l[0].toLowerCase().indexOf(q) > -1;
    });
    if (!rows.length) return;
    out +=
      '<h3 class="lenh">' +
      esc(g[0]) +
      '</h3><div class="lenbox">' +
      rows
        .map(function (l) {
          return (
            '<a class="lenb" href="https://' +
            esc(l[1]) +
            '" target="_blank" rel="noopener noreferrer">' +
            esc(l[0]) +
            '</a>'
          );
        })
        .join('') +
      '</div>';
  });
  $('#lenList').innerHTML = out || '<p class="muted">No lender matches that.</p>';
}
document.addEventListener('input', function (e) {
  if (e.target && e.target.id === 'lenQ') lenUpdate();
});
