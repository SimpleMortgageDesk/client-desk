/* The words for each trade page. tools/make-trade-pages.mjs turns these into for/<slug>.html */
export const TRADES = [
  {
    slug: 'landlords',
    tid: 'landlord',
    slide: 'Home owners and landlords',
    name: 'home owners and landlords',
    title: 'Home owner and landlord diary and task app',
    h1: 'Never miss a mortgage deal end, an insurance renewal or a <em>boiler service</em>.',
    lead: 'A simple diary and file organiser for home owners, with a landlord toolkit too. Your mortgage deal end date, insurance, bills, boiler service, cars and receipts sit in one place, and you are reminded before anything runs out. Planning building work? Keep the quotes, builders and paperwork together. Free for ever for your own home.',
    desc: 'A simple app for home owners and landlords: your mortgage deal end, home insurance, energy and boiler dates, your cars, a budget planner with savings goals, and receipts. Landlords can add tenants, rent, gas safety, EICR and EPC dates and tenancy agreements. Saved in your own OneDrive or Google Drive. Free forever for home owners; first year free for landlords.',
    day: {
      title: 'A Tuesday as a home owner',
      rows: [
        ['8:30', 'Today shows your home insurance renews in 3 weeks, so there is time to compare prices.'],
        [
          '9:15',
          'A reminder says your mortgage deal ends in 4 months, so you can look at your options early.'
        ],
        ['12:40', 'You photograph a boiler service receipt. It is saved with your home records.'],
        [
          '14:20',
          'A builder sends a quote for your extension. You add it to the project and see what is left in your budget.'
        ]
      ]
    },
    cards: [
      [
        'Your own home',
        [
          'Mortgage deal end, early repayment charge and term end dates',
          'Home insurance, energy, phone and broadband renewal dates',
          'Boiler service and electrical check reminders'
        ]
      ],
      [
        'Your cars',
        [
          'MOT, insurance, road tax and service dates',
          'A quick DVLA check fills in the make, tax and MOT dates'
        ]
      ],
      [
        'Building work and projects',
        [
          'Keep the quotes, bills, builders and paperwork for an extension or renovation together',
          'See what you have agreed and paid against your budget',
          'Plan the steps, with a date and a tick when each is done'
        ]
      ],
      [
        'Budget planner and savings goals',
        ['What comes in and goes out each month', 'Savings goals that use what you have left over']
      ],
      [
        'Receipts and documents',
        ['Photograph receipts and scan documents', 'Kept together with your home, in your own drive']
      ],
      [
        'If you let out a property too',
        [
          'Tenants, rent and deposit for each property, with what is paid, due and overdue',
          'Gas safety, EICR and EPC dates, with a reminder well before each one runs out'
        ]
      ],
      [
        'Tenancy paperwork and reports',
        ['Tenancy agreement templates for England', 'Send a rent report to your accountant when you need to']
      ],
      [
        'A diary and to-do list',
        [
          'Book viewings, inspections and visits from tradespeople',
          'A reminder the day before an appointment'
        ]
      ]
    ],
    faqs: [
      [
        'Is it really free for home owners?',
        'Yes. Home owners use the app free, for ever, for their own home. If you let out a property or use it for work, the first year is free with no card needed, then the price is shown before you pay anything.'
      ],
      [
        'Do I need a mortgage to use it?',
        'No. If you own your home outright or rent, just skip the mortgage boxes. Everything else works the same.'
      ],
      [
        'Is this financial advice?',
        'No. It reminds you of the dates you enter and links to official guidance. For advice about a mortgage or insurance, speak to your lender or a regulated adviser.'
      ],
      [
        'Is the tenancy agreement legal advice?',
        'No. The agreements are templates for England that follow current government guidance. Always have important documents checked by a solicitor.'
      ],
      [
        'Can I keep track of building work?',
        'Yes. Add a project for an extension, loft conversion or other work on your home or on a rental property. Keep the quotes and bills, who is doing the work, the steps and the paperwork together, and see what you have agreed and paid against your budget.'
      ],
      [
        'Can I keep more than one property?',
        'Yes. Each rental property has its own tenants, rent, certificates and renewal dates, and the Today screen shows what is due across all of them.'
      ]
    ]
  },
  {
    slug: 'mortgage-advisers',
    tid: 'mortgage',
    slide: 'Mortgage advisers',
    name: 'mortgage advisers',
    title: 'Mortgage adviser client and case management app',
    h1: 'Stop chasing documents. Never miss a product end date or a <em>client review</em>.',
    lead: 'A simple client and case diary for mortgage and protection advisers. Tick the documents each client needs to send, email the list to both applicants in one press, and tick them off as they arrive. Review reminders come from each deal end date, and your client records stay in your own OneDrive or Google Drive, not on our computers.',
    desc: 'A simple app for mortgage advisers: tick the documents each client must send and email the list to both applicants, cases and security addresses, review reminders from deal end dates, reading lender documents, advice fee invoices. Records stay in your own OneDrive or Google Drive.',
    day: {
      title: 'A busy Wednesday for an adviser',
      rows: [
        ['9:00', 'Today lists a client whose fixed rate ends in 6 months, so a review is due.'],
        [
          '10:30',
          'A new client comes in. You tick the documents they need to send and email the list to both applicants in one press.'
        ],
        [
          '13:00',
          'Payslips arrive and you tick them off. A lender offer is read on your own device for the names and deal end date.'
        ],
        ['16:45', 'You create the advice fee invoice for a completed case as a PDF.']
      ]
    },
    cards: [
      [
        'Documents required, without the chasing',
        [
          'Tick the documents each client must send: ID, proof of address, payslips, bank statements and more',
          'One press emails the list to both applicants, from your own email, with a friendly message',
          'Tick each one off as it arrives and see what is still missing, or send a private link so documents land straight in the record'
        ]
      ],
      [
        'Cases, applicants and properties',
        [
          'Joint applicants, dates of birth and security addresses',
          'Each case moves from enquiry to completed',
          'Recent cases lists the last 20 you worked on, newest first'
        ]
      ],
      [
        'Reviews from deal end dates',
        [
          'A review reminder for every deal end date, for each property',
          'Reminders for buildings insurance and protection reviews'
        ]
      ],
      [
        'Read a lender document',
        [
          'Upload an offer or illustration and the app reads names and the deal end date',
          'It is read on your own device, not sent to us'
        ]
      ],
      [
        'Advice fee and invoices',
        [
          'Record the advice fee for each case, or no fee',
          'Create a PDF invoice with the client and property filled in'
        ]
      ],
      [
        'Appointments and reminders',
        [
          'Book appointments in the diary',
          'A prompt the day before to send a reminder by WhatsApp, text or email'
        ]
      ],
      [
        'Spot duplicates',
        [
          'The app suggests records to merge when it finds the same client twice',
          'Merge, and undo if you change your mind'
        ]
      ]
    ],
    faqs: [
      [
        'Does MySimpleDesk give mortgage advice?',
        'No. It is a diary and record keeper for advisers. It does not give advice and it is not a regulated firm. Your advice, and your duties to your clients and your regulator, stay with you.'
      ],
      [
        'How does the document list reach my client?',
        'It opens your own email app with the message ready, addressed to the applicants you choose. You read it, change anything you like and press Send, so it comes from your own email address. The app then marks those documents as asked for.'
      ],
      [
        "Where are my clients' details kept?",
        'In a folder in your own OneDrive or Google Drive. We do not run a database of your clients and cannot read your records. That makes it easier to meet your own data protection duties, but you remain responsible for them.'
      ],
      [
        'Can I bring in clients from another system?',
        'Yes. You can import a CSV file or a backup, and the app matches clients that are already there by name, date of birth and address and offers to merge them.'
      ]
    ]
  },
  {
    slug: 'gas-engineers',
    tid: 'gas',
    slide: 'Gas and heating engineers',
    name: 'gas and heating engineers',
    title: 'Gas and heating engineer job and service reminder app',
    h1: 'Never miss an annual service or a <em>gas safety record</em> renewal.',
    lead: 'A simple diary, job list and reminder app for gas and heating engineers. Customers, jobs, certificates and service dates in one place, with reminders before each one is due.',
    desc: 'A simple app for gas and heating engineers: customers, jobs, quotes, invoices, certificates and annual service reminders. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'A day on the van',
      rows: [
        ['8:00', "Today shows three jobs, with each customer's address and boiler details."],
        ['11:15', 'You save the safety certificate with the job it belongs to.'],
        ['14:30', "A reminder shows a customer's annual service is due in two weeks."],
        ['17:00', 'You send the invoice, and the unpaid list updates.']
      ]
    },
    cards: [
      [
        'Customers and jobs',
        [
          'Customer, address and boiler details for each job',
          'Enquiry, quote, booked, in progress, invoiced and paid'
        ]
      ],
      [
        'Service and safety reminders',
        ['Annual service reminder for each customer', 'Gas safety record renewals every year']
      ],
      [
        'Certificates with the job',
        [
          'Keep certificates with the job they belong to',
          'A reminder to notify the scheme after a new install'
        ]
      ],
      ['Quotes and invoices', ['Quotes with a follow up reminder', 'Invoices, and what is still unpaid']],
      ['Receipts', ['Photograph parts receipts and file them with the job', 'Handy for your tax return']],
      [
        'A diary with reminders',
        ['Book appointments in the diary', 'A prompt the day before to remind the customer']
      ]
    ],
    faqs: [
      [
        'Can it remind my customers about their annual service?',
        'The app shows you who is due a service and prompts you to send each customer a message by WhatsApp, text or email. You press send from your own phone.'
      ],
      [
        'Does it replace my gas safety certificate software?',
        'No. It keeps the certificates you already issue with each job and reminds you when they are due again.'
      ]
    ]
  },
  {
    slug: 'accountants',
    tid: 'accountant',
    slide: 'Accountants and bookkeepers',
    name: 'accountants and bookkeepers',
    title: 'Accountant and bookkeeper client deadline app',
    h1: 'Never miss a <em>filing deadline</em> or a client year end.',
    lead: "A simple client list and deadline diary for accountants and bookkeepers. Year ends, VAT quarters and filing dates are worked out from each client's details and shown before they are due.",
    desc: 'A simple app for accountants and bookkeepers: clients, year ends, VAT quarters, filing deadlines, engagement letters and AML checks. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'A week before a deadline',
      rows: [
        ['9:00', "Today shows a client's VAT quarter ends on Friday."],
        ['10:30', 'A new client is onboarded with an engagement letter and an ID check.'],
        [
          '14:00',
          'A client uploads their receipts through a private link, and they are filed in their record.'
        ],
        ['16:00', 'You book a client meeting, and the app prompts you the day before to send a reminder.']
      ]
    },
    cards: [
      [
        'Year ends and deadlines',
        [
          'Accounts and filing dates worked out from each year end',
          'VAT quarter dates and Self Assessment reminders'
        ]
      ],
      [
        'Client details',
        ['Sole trader, company and partnership details', 'MTD and VAT status for each client']
      ],
      ['Onboarding', ['Engagement letters and proposals', 'ID and AML checks with a yearly review reminder']],
      ['Fees', ['The annual fee for each client', 'Quotes, invoices and what is unpaid']],
      [
        'Papers kept with the client',
        [
          'File client papers with each client record',
          'Use the document reader to fill in details, on your own device'
        ]
      ],
      ['A diary and to-do list', ['Book client meetings', 'A prompt the day before to send a reminder']]
    ],
    faqs: [
      [
        'Does it file anything with HMRC or Companies House?',
        'No. It is a diary and client list that reminds you when things are due. You file as you do now.'
      ],
      [
        "Are my clients' details safe?",
        'Records are saved in a folder in your own OneDrive or Google Drive and are not on our computers. The app locks itself after a period of inactivity.'
      ]
    ]
  },
  {
    slug: 'plumbers',
    tid: 'plumber',
    slide: 'Plumbers',
    name: 'plumbers',
    title: 'Plumber job, quote and invoice app',
    h1: 'Never miss a <em>quote follow up</em> or an unpaid invoice.',
    lead: 'A simple diary, job list and reminder app for plumbers. Customers, jobs, quotes and invoices in one place, with reminders for guarantees and servicing.',
    desc: 'A simple app for plumbers: customers, jobs, appointments, quotes, invoices, photos, receipts and guarantee reminders. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'A Thursday of call-outs',
      rows: [
        ['8:30', 'Today lists two jobs and a quote that needs chasing.'],
        ['11:00', 'You photograph the finished work and file it with the job.'],
        ['15:00', 'A reminder shows a guarantee on an earlier job ends next month.'],
        ['17:30', 'You send an invoice, and it shows how many days late any unpaid invoice is.']
      ]
    },
    cards: [
      [
        'Customers and jobs',
        ['Customer and address for each job', 'Enquiry, quote, booked, in progress, invoiced and paid']
      ],
      ['Quotes that get chased', ['A reminder to follow up each quote', 'See quoted work in progress']],
      ['Invoices', ['Create and track invoices', 'Unpaid invoices shown by how many days late']],
      [
        'Guarantees and servicing',
        ['A reminder before a guarantee ends', 'Service reminders for cylinders and boilers']
      ],
      [
        'Photos and receipts',
        ['Photos of the work kept with the job', 'Receipts filed with the job it was for']
      ],
      [
        'A diary with reminders',
        ['Book appointments in the diary', 'A prompt the day before to remind the customer']
      ]
    ],
    faqs: [
      [
        'Does it work on my phone on site?',
        "Yes. Open it in your phone's browser or add it to your home screen like an app. You can add a job and take a photo on site."
      ],
      [
        'Can I send a customer their quote?',
        'Yes. Create the quote and send it from your own email or WhatsApp. The app reminds you to follow it up.'
      ]
    ]
  },
  {
    slug: 'electricians',
    tid: 'electrician',
    slide: 'Electricians',
    name: 'electricians',
    title: 'Electrician job, certificate and re-test reminder app',
    h1: 'Never miss an <em>EICR re-test</em> or a certificate that needs sending.',
    lead: 'A simple diary, job list and reminder app for electricians. Customers, jobs, test certificates and re-test dates in one place, with reminders before each one is due.',
    desc: 'A simple app for electricians: customers, jobs, test certificates, EICR and PAT re-test reminders, quotes, invoices and receipts. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'A day of testing',
      rows: [
        ['8:00', 'Today shows the jobs for the day and a certificate still to send.'],
        ['12:00', 'You file a test certificate with the job.'],
        ['14:30', 'A reminder shows an EICR re-test is due at a rental property.'],
        ['16:45', 'You chase a quote, and the unpaid invoices show how late they are.']
      ]
    },
    cards: [
      [
        'Customers and jobs',
        ['Customer and address for each job', 'Enquiry, quote, booked, in progress, invoiced and paid']
      ],
      ['Test certificates', ['File certificates with each job', 'A reminder to send the certificate']],
      [
        'Re-test reminders',
        ['EICR re-test dates for each property', 'PAT testing reminders for your commercial customers']
      ],
      [
        'Quotes and invoices',
        ['A follow up reminder for each quote', 'Unpaid invoices shown by how many days late']
      ],
      ['Parts and receipts', ['Photograph receipts and file them with the job', 'Handy for your tax return']],
      [
        'A diary with reminders',
        ['Book appointments in the diary', 'A prompt the day before to remind the customer']
      ]
    ],
    faqs: [
      [
        'Can it remind customers when their EICR is due again?',
        'The app shows you each re-test coming up and prompts you to message the customer by WhatsApp, text or email. You press send from your own phone.'
      ],
      [
        'Does it make the certificates?',
        'No. It keeps the certificates you already issue with each job and reminds you of the next date.'
      ]
    ]
  },
  {
    slug: 'builders',
    tid: 'builder',
    slide: 'Builders and general trades',
    name: 'builders and general trades',
    title: 'Builder and general trades job and quote app',
    h1: 'Never miss a <em>stage payment</em>, an inspection or a guarantee end date.',
    lead: 'A simple diary, job list and reminder app for builders and general trades. Quotes, jobs on site, payments and inspection dates in one place.',
    desc: 'A simple app for builders and general trades: customers, jobs, quotes, stage payments, plans, permits, site photos, guarantee dates and receipts. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'A day on site',
      rows: [
        ['7:45', 'Today shows the site visits and a building control inspection tomorrow.'],
        ['10:00', 'You photograph the work and file the photos with the job.'],
        ['13:30', 'A stage payment is due, so you create the stage invoice and send it.'],
        ['17:00', 'You photograph a materials receipt and file it with the job.']
      ]
    },
    cards: [
      [
        'Jobs on site',
        ['Each job with its customer and address', 'Enquiry, quote, booked, in progress, invoiced and paid']
      ],
      [
        'Quotes and stage payments',
        ['Quotes with a follow up reminder', 'Stage payments and invoices, and what is unpaid']
      ],
      ['Plans and permits', ['Keep plans and permits with the job', 'Site photos filed with the job']],
      [
        'Inspections and guarantees',
        ['Building control inspection dates', 'A reminder before a guarantee ends']
      ],
      ['Receipts', ['Photograph receipts and file them with the job', 'Handy for your tax return']],
      [
        'A diary with reminders',
        ['Book site visits and appointments', 'A prompt the day before to remind the customer']
      ]
    ],
    faqs: [
      [
        'Can I keep photos of the work?',
        'Yes. Add photos and documents to each job. They are saved in your own OneDrive or Google Drive.'
      ],
      [
        'Is it suitable for one-man bands?',
        'Yes. It is built for sole traders and small firms, and you only see the screens you need.'
      ]
    ]
  },
  {
    slug: 'hairdressers-and-beauticians',
    tid: 'beauty',
    slide: 'Barbers, hairdressers and beauticians',
    name: 'barbers, hairdressers and beauticians',
    title: 'Barber, hairdresser and beautician client and appointment app',
    h1: "Never miss a <em>rebooking</em>, a patch test or a regular's birthday.",
    lead: 'A simple client book and diary for barbers, hairdressers and beauticians. Client cards, appointments and reminders to rebook, with a prompt to send each client a reminder the day before.',
    desc: 'A simple app for barbers, hairdressers and beauticians: client cards, treatment notes, appointments, rebooking and patch test reminders, birthdays and consent forms. Saved in your own OneDrive or Google Drive.',
    day: {
      title: 'A Saturday in the salon',
      rows: [
        ['9:00', "Today shows the day's appointments, with each client's notes."],
        ['11:30', "A reminder shows a client's patch test is due before their colour appointment."],
        ['14:00', "You open a client's card to check their consent form is on file."],
        ['17:30', 'You see clients who have not visited for a while and send a message in a few taps.']
      ]
    },
    cards: [
      [
        'Client cards',
        ['Contact details and treatment notes for each client', 'Consent forms kept with the client']
      ],
      [
        'Appointments',
        [
          'Book in the diary',
          'The day before, a prompt to send the client a reminder by WhatsApp, text or email'
        ]
      ],
      [
        'Rebooking',
        ['See clients who have not visited for a while', 'A reminder to get in touch with lapsed clients']
      ],
      [
        'Patch tests',
        ['A reminder when a patch test is due or needs renewing', 'Keep the result with the client']
      ],
      ['Birthdays and offers', ["A reminder on a client's birthday", 'Send a message in a few taps']],
      [
        'Consent forms and documents',
        ['Keep signed consent forms with each client', 'Receipts filed for your tax return']
      ]
    ],
    faqs: [
      [
        'Will it send the reminders for me?',
        'The app prompts you the day before and opens a message ready to send in WhatsApp, text or email. You press send from your own phone, so it comes from your number.'
      ],
      [
        'Can I keep colour formulas and notes?',
        'Yes. Each client card has notes you can add to after every visit.'
      ]
    ]
  },
  {
    slug: 'driving-instructors',
    tid: 'driving',
    slide: 'Driving instructors',
    name: 'driving instructors',
    title: 'Driving instructor lesson and learner management app',
    h1: 'Never miss a <em>driving test</em>, a lesson or your ADI badge renewal.',
    lead: 'A simple diary and learner list for driving instructors. Lessons, test dates and what each learner owes in one place, with reminders for your badge, MOT and insurance.',
    desc: 'A simple app for driving instructors: learners, lessons, test dates, rebooking reminders, ADI badge, MOT and insurance renewals, lesson sheets and receipts. Saved in your own OneDrive or Google Drive.',
    day: {
      title: 'A day of lessons',
      rows: [
        ['8:00', "Today shows the day's lessons and which learners are on test this month."],
        ['12:30', "You open a learner's card and see their lesson count and test date at a glance."],
        ['15:00', 'You see a learner who has gone quiet and send a message to rebook.'],
        ['18:00', "A reminder shows your car's MOT is due next month."]
      ]
    },
    cards: [
      [
        'Learners and lessons',
        ['A card for each learner with lessons taken', 'Lesson count and test date at a glance']
      ],
      ['Test dates', ['Test dates shown with a reminder', 'Learners on test this month']],
      ['Rebooking', ['See learners who have gone quiet', 'A reminder to get in touch']],
      [
        'Your own renewals',
        ['ADI badge, car MOT and insurance renewal dates', 'Reminded well before each one']
      ],
      ['Money owed', ['What each learner has paid and owes', 'Receipts and lesson sheets filed']],
      [
        'A diary with reminders',
        ['Book lessons in the diary', 'A prompt the day before to remind the learner']
      ]
    ],
    faqs: [
      [
        'Can it remind learners about their lesson?',
        'The app prompts you the day before and opens a message ready to send by WhatsApp, text or email. You press send from your own phone.'
      ],
      [
        'Does it work on my phone in the car?',
        "Yes. Open it in your phone's browser or add it to your home screen like an app."
      ]
    ]
  },
  {
    slug: 'garages',
    tid: 'garage',
    slide: 'Garages and car repairs',
    name: 'garages and car repairers',
    title: 'Garage and car repair job book with MOT and service reminders',
    h1: 'Never miss an <em>MOT</em>, a service or an unpaid invoice.',
    lead: 'A simple job book for garages and car repairers. Customers, vehicles and jobs by stage, with a reminder for each customer’s MOT, service and road tax, and invoices that get chased.',
    desc: 'A simple app for garages and car repairers: customers and vehicles, jobs by stage, MOT, service and road tax reminders, quotes and invoices, warranty dates and ready-made messages. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'A day in the workshop',
      rows: [
        ['8:00', 'Today shows the cars booked in and which jobs are waiting for parts.'],
        ['10:30', 'You open a job and see the registration, the quote and what is still to do.'],
        [
          '14:00',
          'A customer’s MOT is due next month, so you send a ready-made reminder from your own phone.'
        ],
        [
          '17:00',
          'You print a job sheet for tomorrow’s first car, then mark one ready to collect and send a message.'
        ]
      ]
    },
    cards: [
      [
        'Customers and vehicles',
        ['A record for each customer and their car', 'Registration, make and model at a glance']
      ],
      [
        'Jobs by stage',
        [
          'Booked in, waiting for parts, ready to collect and paid',
          'Ready-made jobs from MOT to bodywork, or type your own'
        ]
      ],
      [
        'MOT and service reminders',
        ['MOT, service and road tax dates for each car', 'A ready-made message to send the customer']
      ],
      [
        'Quotes and invoices',
        ['Quotes and invoices with parts and labour', 'See who has not paid and for how long']
      ],
      ['Warranty dates', ['A 12-month warranty date worked out for you', 'A reminder before it ends']],
      [
        'Job sheets and notes',
        ['Print a job sheet with the customer, car and work', 'A notes box on every job']
      ]
    ],
    faqs: [
      [
        'Does it send reminders to my customers?',
        'The app shows you who is due and opens a message ready to send by WhatsApp, text or email. You press send from your own phone, so nothing goes out without you.'
      ],
      ['Where are my customers’ details kept?', 'In your own OneDrive or Google Drive, not on our servers.'],
      [
        'Can I use it on my phone in the workshop?',
        'Yes. Open it in your phone’s browser or add it to your home screen like an app.'
      ]
    ]
  },
  {
    slug: 'architects-and-designers',
    tid: 'architect',
    slide: 'Architects and designers',
    name: 'architects and designers',
    title: 'Architect and designer project and planning date app',
    h1: 'Never miss a <em>planning decision date</em> or a fee invoice.',
    lead: 'A simple project diary for architects and designers. Projects move through the work stages, with planning and building control dates and fees kept in one place.',
    desc: 'A simple app for architects and designers: projects by work stage, planning and building regulations dates, fees and invoices, drawings and site notes. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'Projects at different stages',
      rows: [
        ['9:00', 'Today shows a planning decision is due on one project.'],
        ['11:00', 'You file site photos and notes with the project.'],
        ['14:00', 'A client meeting is in the diary, and you are prompted the day before to remind them.'],
        ['16:30', 'You create a stage invoice, and the unpaid list updates.']
      ]
    },
    cards: [
      [
        'Projects by stage',
        ['From enquiry and brief to handover and use', 'See every live project and its stage']
      ],
      [
        'Planning dates',
        ['Planning submitted, decision and approval expiry dates', 'A reminder when a decision is due']
      ],
      [
        'Building control',
        ['Building regulations inspection dates', 'Practical completion and defects reminders']
      ],
      ['Fees and invoices', ['The fee for each project', 'Stage invoices and what is unpaid']],
      [
        'Drawings and notes',
        ['Keep drawings and site notes with the project', 'Photos from site filed with the project']
      ],
      [
        'A diary with reminders',
        ['Book client meetings and site visits', 'A prompt the day before to send a reminder']
      ]
    ],
    faqs: [
      [
        'Are the stages the RIBA work stages?',
        'The project stages run from 0 to 7 in line with the RIBA Plan of Work, plus an enquiry stage.'
      ],
      [
        'Can I keep large drawings in it?',
        'Documents are filed in your own OneDrive with the project. Large drawing sets are best kept in your usual drawing system, with a note in the project.'
      ]
    ]
  },
  {
    slug: 'solicitors',
    tid: 'solicitor',
    slide: 'Solicitors and legal services',
    name: 'solicitors and legal services',
    title: 'Solicitor and legal services matter and key date app',
    h1: 'Never miss a <em>completion date</em>, a hearing or a client ID check.',
    lead: 'A simple matter list and key date diary for solicitors and legal services. Checks, client care letters and time limits in one place, with reminders before each date.',
    desc: 'A simple app for solicitors and small legal practices: matters, conflict and ID checks, client care letters, key dates, time limits and reminders. Records stay in your own Outlook account. First year free.',
    day: {
      title: 'Matters with key dates',
      rows: [
        ['9:00', 'Today shows a completion date on Friday and a hearing next week.'],
        ['10:30', 'A new client still needs ID, so the matter shows that check is missing.'],
        ['13:00', 'You record that the client care letter was sent and file it with the matter.'],
        ['16:00', 'A closed matter is flagged for review after its retention period.']
      ]
    },
    cards: [
      [
        'Matters and stages',
        ['Enquiry, checks, client care letter sent, in progress and closed', 'See every open matter']
      ],
      ['Conflict and ID checks', ['Know which clients still need ID', 'AML review reminders']],
      ['Client care letters', ['Record when a letter was sent', 'Filed with the matter']],
      [
        'Key dates and time limits',
        ['Exchange, completion and hearing dates', 'A reminder before each date']
      ],
      [
        'Documents together',
        [
          'Keep matter documents with the matter',
          'Closed matters flagged for review after the retention period'
        ]
      ],
      ['A diary with reminders', ['Book client appointments', 'A prompt the day before to send a reminder']]
    ],
    faqs: [
      [
        'Is it a case management system?',
        'No. It is a simple matter list and diary for small practices, to make sure no date or check is missed. It does not replace a full case management system.'
      ],
      [
        'Where is client information kept?',
        'In a folder in your own OneDrive or Google Drive. We do not run a database of your matters and cannot read your records.'
      ]
    ]
  },
  {
    slug: 'travel-agents',
    tid: 'travel',
    slide: 'Travel agents',
    name: 'travel agents',
    title: 'Travel agent booking, passport and visa reminder app',
    h1: 'Never miss a <em>ticketing deadline</em>, a visa date or a final payment.',
    lead: 'A simple booking list and diary for small travel agents. Flights, holidays, group trips, parcels and cargo, each with its dates and a reminder before every deadline.',
    desc: 'A simple app for small travel agents: bookings from enquiry to travelled, ticketing deadlines, passport and visa reminders, deposits and balances, parcels and cargo, and tickets and invoices kept together. Saved in your own OneDrive or Google Drive. First year free.',
    day: {
      title: 'Bookings and deadlines',
      rows: [
        ['9:00', 'Today shows tickets must be issued by Friday for one booking.'],
        ['11:00', 'You add a traveller named exactly as on their passport and note the visa date.'],
        ['14:30', 'A balance payment is due next week, and the reminder is already set.'],
        ['16:00', 'You save the itinerary and receipt as one PDF in your own storage.']
      ]
    },
    cards: [
      [
        'Bookings from enquiry to travelled',
        [
          'Enquiry, quoted, deposit paid, booked and ticketed, travelled, closed',
          'See every booking and where it is'
        ]
      ],
      [
        'Deadlines you must not miss',
        ['The date tickets must be issued by', 'A reminder before departure and before each balance is due']
      ],
      [
        'Passports and visas',
        [
          'Travellers named as on their passports',
          'Reminders for the date a visa or travel permission is needed, and when a passport runs out'
        ]
      ],
      [
        'Parcels and cargo too',
        [
          'Tracking number, sender and receiver, weight or size',
          'A reminder for the collection or delivery date'
        ]
      ],
      [
        'Price, deposit and balance',
        ['What was quoted, what is paid and what is still owed', 'Quotes and invoices when you need them']
      ],
      [
        'Tickets and invoices together',
        ['Photograph or upload itineraries, tickets and receipts', 'Saved as one PDF, in your own storage']
      ]
    ],
    faqs: [
      [
        'Does it book flights or holidays?',
        'No. It is a simple booking list and diary to make sure no deadline, document or payment is missed. You keep booking through your usual suppliers.'
      ],
      [
        'Should I store passport numbers?',
        'No. Record the names as they appear on the passport and the dates that matter, such as when a passport runs out. Do not type passport numbers or card details into the app.'
      ],
      [
        'Where is customer information kept?',
        'In a folder in your own OneDrive or Google Drive. We do not run a database of your customers and cannot read your records.'
      ]
    ]
  },
  {
    slug: 'self-employed',
    tid: 'general',
    slide: 'Other self-employed businesses',
    name: 'self-employed people and small businesses',
    title: 'Diary, jobs and invoicing app for the self-employed',
    h1: 'Never miss a <em>quote</em>, an unpaid invoice or an insurance renewal.',
    lead: 'A simple diary, job list and reminder app for self-employed people and small businesses. Customers, jobs, quotes and invoices in one place, with reminders for every renewal.',
    desc: 'A simple app for the self-employed: customers, jobs, appointments, quotes, invoices, receipts and renewal reminders. Saved in your own OneDrive or Google Drive. First year free, no card needed.',
    day: {
      title: 'A day running your own business',
      rows: [
        ['8:30', "Today shows the day's jobs and a quote that needs chasing."],
        ['12:00', 'You photograph a receipt and file it with the job.'],
        ['15:00', 'A reminder shows your van insurance renews next month.'],
        ['17:00', 'You send an invoice, and the unpaid list shows what is still owed.']
      ]
    },
    cards: [
      [
        'Customers and jobs',
        ['Customer and address for each job', 'Enquiry, quote, booked, in progress, invoiced and paid']
      ],
      [
        'Quotes and invoices',
        ['A follow up reminder for each quote', 'Unpaid invoices shown by how many days late']
      ],
      ['Renewals', ['Insurance, vehicle and licence renewal dates', 'Reminded in good time before each one']],
      [
        'Receipts and documents',
        ['Photograph receipts and file them with the job', 'Keep certificates and paperwork together']
      ],
      [
        'Regular customers',
        ['A reminder for annual or regular work', 'Birthday and thank you messages in a few taps']
      ],
      [
        'A diary with reminders',
        ['Book appointments in the diary', 'A prompt the day before to remind the customer']
      ]
    ],
    faqs: [
      [
        'I do not see my trade. Can I still use it?',
        'Yes. Choose the general self-employed option when you register. You get customers, jobs, quotes, invoices and reminders that suit most trades.'
      ],
      [
        'Do I need to be registered as a business?',
        'No. It works for sole traders and anyone who is self-employed.'
      ]
    ]
  }
];
/* questions every trade page shares */
export const COMMON_FAQS = [
  [
    'What does it cost?',
    'The first year is free and needs no card. After that the price is shown before you pay anything, and you can leave at any time with your records still in your own account.'
  ],
  [
    'Where are my records kept?',
    "In a folder in your own OneDrive or Google Drive. We do not collect, sell or read your records. Your customers' details are not on our computers, apart from a document PDF a customer sends you with Ask for documents, which waits in our secure storage until your app saves it in your own folder and is then deleted."
  ]
];
