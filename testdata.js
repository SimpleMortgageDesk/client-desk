/* MySimpleDesk: the sample data for the test links (?test=landlord, ?test=gas and so on).
   Everything here is invented. sync.js asks for it when a test link is opened and keeps it in memory only: nothing is saved or sent.
   Loaded before sync.js. */
window.CD_testData = function (kind, D, now) {
  var out = [];
  var put = function (col, id, data) {
    data.updatedAt = now;
    out.push([col, id, data]);
  };
  put(
    'settings',
    'trade',
    kind === 'both' ? { trade: 'landlord', trades: ['landlord', 'gas'], main: 'landlord' } : { trade: kind }
  );
  put('settings', 'profile', { name: 'Test User', email: 'test@example.com', phone: '' });
  if (kind === 'landlord' || kind === 'both') {
    put('cases', 'p1', {
      clientNo: 'C001',
      type: 'House',
      propertyAddress: '1 Example Road',
      postcode: 'AB1 2CD',
      bedrooms: 3,
      stage: 'let',
      gsrDate: D(-340),
      gsrDue: D(25),
      eicrDate: D(-400),
      epcRating: 'C',
      tasks: [],
      notes: [{ id: 'n1', ts: now, text: 'Tenant prefers email.' }],
      expenses: [
        {
          id: 'e1',
          date: D(-20),
          cat: 'Repairs and maintenance',
          amount: 120,
          to: 'A. Plumber',
          desc: 'Tap repair'
        }
      ],
      tenancies: [
        {
          id: 't1',
          status: 'current',
          tenantType: 'private',
          people: [{ name: 'A. Sample', phone: '07700900111', email: 'a.sample@example.com' }],
          rent: 1150,
          rentFreq: 'Monthly',
          rentDay: 1,
          tenancyStart: D(-300),
          deposit: 1150
        }
      ]
    });
    put('cases', 'p2', {
      clientNo: 'C002',
      type: 'Flat',
      propertyAddress: 'Flat 1, 2 Sample Street',
      postcode: 'AB3 4EF',
      bedrooms: 2,
      stage: 'let',
      gsrDate: D(-200),
      insuranceRenewal: D(40),
      tasks: [],
      notes: [],
      expenses: [],
      tenancies: [
        {
          id: 't2',
          status: 'current',
          tenantType: 'private',
          people: [{ name: 'B. Test' }, { name: 'C. Test' }],
          rent: 875,
          rentFreq: 'Monthly',
          rentDay: 15,
          tenancyStart: D(-120)
        }
      ]
    });
    put('cases', 'p3', {
      clientNo: 'C003',
      type: 'House',
      propertyAddress: '3 Demo Lane',
      postcode: 'AB5 6GH',
      bedrooms: 4,
      stage: 'vacant',
      tasks: [],
      notes: [],
      expenses: [],
      tenancies: []
    });
    put('settings', 'home', { addr1: '9 Home Close', postcode: 'AB7 8IJ', savedAt: now });
    put('appointments', 'a1', {
      date: D(2),
      time: '10:00',
      dur: 30,
      type: 'Viewing',
      who: 'J. Viewer',
      status: 'booked'
    });
  }
  if (kind === 'gas' || kind === 'both') {
    put('cases', 'j1', {
      tr: 'gas',
      clientNo: 'C004',
      type: 'Boiler service',
      stage: 'booked',
      applicants: [{ name: 'A. Sample', phone: '07700900111', email: 'a.sample@example.com' }],
      jobAddress: '14 Example Road',
      postcode: 'AB1 2CD',
      appliance: 'Worcester Greenstar 30i',
      lastService: D(-350),
      nextService: D(15),
      quote: 95,
      tasks: [],
      notes: [{ id: 'n1', ts: now, text: 'Customer prefers mornings.' }],
      expenses: []
    });
    put('cases', 'j2', {
      tr: 'gas',
      clientNo: 'C005',
      type: 'Boiler installation',
      stage: 'quoted',
      applicants: [{ name: 'B. Test', phone: '07700900222' }],
      jobAddress: '2 Sample Street',
      appliance: 'Vaillant ecoTEC plus',
      quote: 2950,
      installDate: D(-10),
      notifyBy: D(20),
      tasks: [],
      notes: [],
      expenses: []
    });
    put('cases', 'j3', {
      tr: 'gas',
      clientNo: 'C006',
      type: 'Landlord gas safety record (CP12)',
      stage: 'invoiced',
      applicants: [{ name: 'C. Demo' }],
      jobAddress: '3 Demo Lane',
      gsrDate: D(-360),
      gsrDue: D(5),
      invoiceNo: 'INV-12',
      invoiceAmount: 80,
      tasks: [],
      notes: [],
      expenses: []
    });
    put('appointments', 'a1', {
      date: D(0),
      time: '09:00',
      dur: 60,
      type: 'Job',
      who: 'A. Sample',
      status: 'booked'
    });
    put('appointments', 'a2', {
      date: D(3),
      time: '14:00',
      dur: 60,
      type: 'Quote visit',
      who: 'B. Test',
      status: 'booked'
    });
  }
  var KT = ((window.CD_TRADES || {}).all || {})[kind];
  if (
    KT &&
    kind !== 'landlord' &&
    kind !== 'gas' &&
    kind !== 'accountant' &&
    kind !== 'both' &&
    kind !== 'travel' &&
    kind !== 'mortgage'
  ) {
    put('cases', 'k1', {
      clientNo: 'C001',
      type: (KT.types || [''])[0] || '',
      stage: KT.defaultStage,
      applicants: [{ name: 'A. Sample', phone: '07700900111', email: 'a.sample@example.com' }]
    });
    put('appointments', 'a1', {
      date: D(1),
      time: '11:00',
      dur: 60,
      type: 'Visit',
      who: 'A. Sample',
      status: 'booked'
    });
  }
  /* invented sample cases only: one person with two properties, a joint case, a limited company */
  if (kind === 'mortgage') {
    var mk = function (id, o) {
      o.tasks = o.tasks || [];
      o.notes = o.notes || [];
      o.repayment = o.repayment || 'repayment';
      put('cases', id, o);
    };
    mk('m1', {
      clientNo: 'C001',
      type: 'Purchase',
      stage: 'completed',
      propUse: 'main',
      propertyAddress: '1 Example Road, AB1 2CD',
      lender: 'Sample Building Society',
      lenderRef: 'REF-0001',
      loanAmount: 180000,
      propertyValue: 240000,
      fixedUntil: D(40),
      reviewDate: D(25),
      applicants: [
        {
          name: 'A. Sample',
          dob: '1985-04-12',
          phone: '07700900111',
          email: 'a.sample@example.com',
          address: '1 Example Road, AB1 2CD',
          resStatus: 'owner',
          resMort: 'yes',
          resLender: 'Sample Building Society',
          resType: 'repayment',
          resDealEnd: D(40),
          resRate: 4.1,
          resBalance: 150000,
          resOwn: 'joint'
        }
      ]
    });
    mk('m2', {
      clientNo: 'C001',
      type: 'Buy to let',
      stage: 'offer',
      propUse: 'btl',
      propertyAddress: '2 Sample Street, AB3 4EF',
      lender: 'Demo Bank',
      loanAmount: 120000,
      propertyValue: 170000,
      applicants: [
        { name: 'A. Sample', dob: '1985-04-12', phone: '07700900111', email: 'a.sample@example.com' }
      ]
    });
    mk('m3', {
      clientNo: 'C002',
      type: 'Remortgage',
      stage: 'dip',
      propUse: 'main',
      propertyAddress: '3 Demo Lane, AB5 6GH',
      lender: 'Sample Building Society',
      loanAmount: 150000,
      fixedUntil: D(150),
      reviewDate: D(80),
      applicants: [
        { name: 'B. Test', dob: '1979-09-03', phone: '07700900222' },
        { name: 'C. Demo', dob: '1981-01-20' }
      ]
    });
    mk('m4', {
      clientNo: 'C003',
      type: 'Buy to let',
      stage: 'factfind',
      propUse: 'btl',
      borrowerType: 'spv',
      companyName: 'Sample Holdings Ltd',
      companyNumber: '01234567',
      propertyAddress: '4 Example Court, AB7 8IJ',
      applicants: [{ name: 'D. Director', dob: '1975-06-30' }]
    });
    mk('m5', {
      clientNo: 'C003',
      type: 'Buy to let',
      stage: 'enquiry',
      propUse: 'btl',
      borrowerType: 'spv',
      companyName: 'Sample Holdings Ltd',
      companyNumber: '01234567',
      propertyAddress: '5 Demo Mews, AB9 0KL',
      applicants: [{ name: 'D. Director', dob: '1975-06-30' }]
    });
    mk('m6', {
      clientNo: 'C004',
      type: 'Buy to let',
      stage: 'application',
      propUse: 'btl',
      propertyAddress: '6 Sample Close, AB2 3CD',
      applicants: [
        { name: 'D. Director', dob: '1975-06-30' },
        { name: 'E. Partner', dob: '1977-02-02' }
      ]
    });
    put('appointments', 'a2', {
      caseId: 'm1',
      date: D(-1),
      time: '15:00',
      dur: 30,
      type: 'Mortgage review',
      who: 'A. Sample',
      status: 'booked'
    });
    put('appointments', 'a1', {
      caseId: 'm3',
      date: D(2),
      time: '10:00',
      dur: 60,
      type: 'Fact-find',
      who: 'B. Test & C. Demo',
      status: 'booked'
    });
  }
  if (kind === 'driving') {
    put('cases', 'k2', {
      clientNo: 'C002',
      type: 'Test preparation',
      stage: 'test',
      applicants: [{ name: 'B. Test', phone: '07700900222' }],
      transmission: 'Manual',
      lessonPrice: 40,
      lessonsDone: 32,
      lastLesson: D(-3),
      testDate: D(9),
      testCentre: 'Sample Test Centre',
      pickup: 'Demo Lane area',
      contactPref: 'WhatsApp'
    });
    put('cases', 'k3', {
      clientNo: 'C003',
      type: 'My badge and car',
      stage: 'paused',
      applicants: [{ name: 'My badge and car' }],
      adiBadge: D(120),
      carIns: D(20),
      carMot: D(45),
      dbs: D(200)
    });
  }
  if (kind === 'garage') {
    put('cases', 'g1', {
      clientNo: 'C001',
      type: 'MOT',
      stage: 'booked',
      applicants: [{ name: 'A. Sample', phone: '07700900111', email: 'a.sample@example.com' }],
      regNo: 'AB12 CDE',
      makeModel: 'Ford Fiesta',
      fuel: 'Petrol',
      motExpiry: D(12),
      serviceDue: D(40),
      taxDue: D(70),
      bookedIn: D(3),
      quote: 55
    });
    put('cases', 'g2', {
      clientNo: 'C002',
      type: 'Brakes',
      stage: 'parts',
      applicants: [{ name: 'B. Test', phone: '07700900222' }],
      regNo: 'XY34 ZAB',
      makeModel: 'Vauxhall Astra',
      fuel: 'Diesel',
      mileageIn: 68400,
      motExpiry: D(150),
      promised: D(2),
      workDone: 'Front pads and discs. Waiting for discs.',
      quote: 320
    });
    put('cases', 'g3', {
      clientNo: 'C003',
      type: 'Full service',
      stage: 'invoiced',
      applicants: [{ name: 'C. Demo', phone: '07700900333' }],
      regNo: 'LM56 NOP',
      makeModel: 'Toyota Yaris',
      fuel: 'Hybrid',
      motExpiry: D(-5),
      completedDate: D(-10),
      quote: 210,
      invoiceNo: 'INV-1001',
      invoiceAmount: 210,
      invoiceDate: D(-9),
      payDue: D(21)
    });
    put('appointments', 'a1', {
      caseId: 'g1',
      date: D(3),
      time: '09:00',
      dur: 60,
      type: 'MOT',
      who: 'A. Sample',
      status: 'booked'
    });
  }
  if (kind === 'accountant') {
    put('cases', 'a1', {
      clientNo: 'C001',
      type: 'Self Assessment',
      stage: 'active',
      applicants: [{ name: 'A. Sample', phone: '07700900111', email: 'a.sample@example.com' }],
      bizName: 'Sample Plumbing',
      bizType: 'Sole trader',
      fee: 480,
      feeBasis: 'Annually',
      yearEnd: D(-200),
      saDue: D(75),
      amlCheck: D(-300),
      stNature: 'Plumbing and heating',
      stStart: D(-1900),
      stBasis: 'Cash basis',
      stTurnover: 62000,
      stExpenses: 21500,
      stProfit: 40500,
      stVat: 'No',
      stBooks: 'Spreadsheet',
      stCis: 'Not in CIS',
      stMtd: 'In scope from April 2026 (income over £50,000)',
      stPoa: 'Yes',
      stPoaDue: D(60),
      stSaYear: '2025/26',
      tasks: [],
      notes: [{ id: 'n1', ts: now, text: 'Sends records every quarter.' }],
      expenses: []
    });
    put('cases', 'a2', {
      clientNo: 'C002',
      type: 'Limited company accounts',
      stage: 'active',
      applicants: [{ name: 'B. Test', phone: '07700900222' }],
      bizName: 'Test Trading Ltd',
      bizType: 'Limited company',
      companyNo: '12345678',
      fee: 1500,
      feeBasis: 'Annually',
      yearEnd: D(-120),
      vatQuarterEnd: D(-20),
      confirmationDue: D(40),
      tasks: [{ id: 'k1', text: 'Chase bank statements', due: D(2), done: false }],
      notes: [],
      expenses: []
    });
    put('cases', 'a3', {
      clientNo: 'C003',
      type: 'VAT returns',
      stage: 'proposal',
      applicants: [{ name: 'C. Demo' }],
      bizName: 'Demo Cafe',
      bizType: 'Partnership',
      fee: 900,
      feeBasis: 'Quarterly',
      tasks: [],
      notes: [],
      expenses: []
    });
    put('appointments', 'a1', {
      date: D(1),
      time: '11:00',
      dur: 60,
      type: 'Year-end meeting',
      who: 'B. Test',
      status: 'booked'
    });
  }
  if (kind === 'travel') {
    put('cases', 't1', {
      clientNo: 'C001',
      type: 'Flight',
      stage: 'booked',
      applicants: [{ name: 'A. Sample', phone: '07700900111', email: 'a.sample@example.com' }],
      destination: 'Sample City',
      supplier: 'Demo Airways',
      travellers: 'A. Sample and family (4)',
      departDate: D(32),
      returnDate: D(46),
      bookingRef: 'DEMO42',
      ticketBy: D(5),
      passportExpiry: D(400),
      price: 2480,
      deposit: 500,
      depositPaid: D(-20),
      balanceDue: D(12),
      tasks: [{ id: 'k1', text: 'Send the e-tickets', due: D(2), done: false }],
      notes: [{ id: 'n1', ts: now, text: 'Family of four. Wants seats together.' }]
    });
    put('cases', 't2', {
      clientNo: 'C002',
      type: 'Holiday or package',
      stage: 'quoted',
      applicants: [{ name: 'B. Test', phone: '07700900222' }],
      destination: 'Example Island',
      supplier: 'Test Holidays',
      travellers: 'B. Test and partner (2)',
      departDate: D(75),
      returnDate: D(85),
      visaBy: D(40),
      price: 3150,
      tasks: [],
      notes: []
    });
    put('cases', 't3', {
      clientNo: 'C003',
      type: 'Parcel or cargo',
      stage: 'deposit',
      applicants: [{ name: 'C. Demo', phone: '07700900333' }],
      destination: 'Demo Town',
      parcelRef: 'PCL-0091',
      parcelDue: D(4),
      sender: 'C. Demo, 07700900333',
      receiver: 'D. Receiver, Demo Town',
      parcelSize: '20 kg box',
      price: 85,
      tasks: [],
      notes: []
    });
    put('appointments', 't1', {
      date: D(1),
      time: '12:00',
      dur: 30,
      type: 'Ticket handover',
      who: 'A. Sample',
      status: 'booked'
    });
  }
  return out;
};
