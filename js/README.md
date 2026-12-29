# The app's code (js/)

The page loads these files one after another (the order is in `index.html`). They are not separate
modules: they share one page, so a function or variable defined in one file can be used in any other.

| File | What is in it |
|---|---|
| `app-core.js` | Shared settings, helpers, pasted tables, saving, reminders made from record dates, search filters |
| `app-shell.js` | The main screen: menus, list pages (pipeline, cases, reminders), the record drawer |
| `app-clients.js` | Clients and appointments |
| `app-marketing.js` | Marketing contacts and messages, birthdays |
| `app-tools.js` | Connected clients, quick add, export, task tray, notebook, full backup |
| `app-events-nav.js` | Clicks, part 1: menus, the top bar, reminders, the trade picker, new case, portfolio, backup and the task tray. Each part is a function that returns true when it dealt with the click |
| `app-events-lists.js` | Clicks, part 2: filters, sorting, columns, the task tray list and the notebook buttons. Each part is a function that returns true when it dealt with the click |
| `app-events-record.js` | Clicks, part 3: the record window (close, save, add applicants or sections, book an appointment). Each part is a function that returns true when it dealt with the click |
| `app-events-marketing.js` | Clicks, part 4: marketing messages and birthday messages. Each part is a function that returns true when it dealt with the click |
| `app-events-appts.js` | Clicks, part 5: the appointment calendar. Each part is a function that returns true when it dealt with the click |
| `app-events-notes.js` | Clicks, part 6: tasks and notes on a record (edit, save, delete). Each part is a function that returns true when it dealt with the click |
| `app-events-misc.js` | Clicks, part 7: tables in notes, duplicates, delete, adding tasks and notes. Each part is a function that returns true when it dealt with the click |
| `app-events.js` | Hands each click to the parts above, and handles change, typing and keyboard events for the whole page |
| `app-trade.js` | Choosing and switching trades, auto save, business details |
| `app-legal.js` | Quotes and invoices, landlord legal-to-let, repairs, tax checks, rent statements |
| `app-home.js` | The person's own residential property |
| `app-recent.js` | Mortgage adviser: the last 20 cases worked on |
| `app-docreq.js` | Mortgage adviser: tick the documents a client must send, email the list, tick them off as they arrive |
| `app-materials.js` | Projects: a rough materials list with job calculators, guide prices and merchant search links |
| `app-projects.js` | Projects: renovations and extensions, with costs, people, steps and documents |
| `app-agreements.js` | Company let agreements |
| `app-property.js` | The rental property page, its folder and its uploaded documents |
| `app-rent.js` | Rent payments, rent status, expense reports |
| `app-receipts.js` | Photo scanning and receipts |
| `app-leases.js` | Tenancy and lease agreements |
| `app-assets.js` | Deleting uploads, documents for cars and the home, the My Properties and Cars page |
| `app-todo.js` | The To do list and the page that opens first |
| `app-dates.js` | Reading dates from uploaded documents, and the expiry reminders made from them |
| `app-import.js` | My tradesmen, import from Excel or CSV |
| `app-remind.js` | Appointment reminders: bar, list, device notification (every trade) |
| `app-dupes.js` | Duplicate finder: spots records entered twice, suggests merges, undo |
| `app-docread.js` | Document reader: read a document or a photo (every trade): the camera/file chooser, on-device text reading, what was found, new record or add to the open one, reminders from dates |
| `app-taxcalc.js` | The accountant's Tax Calculator: VAT, sole trader and limited company director planner for the previous, current and next tax year. All rates are in the `TAXY` and `TAXC` tables at the top |
| `app-appform.js` | Reads a mortgage application or fact-find FORM by its labels (names, dates of birth, contact details, loan, value, term) as a second layer under the lender-letter reader |
| `app-profile.js` | The My profile window. It used to be part of sync.js |
| `app-backup.js` | The Backup window (PDF and CSV backup, folders, password, automatic daily backup). It used to be part of sync.js |
| `app-account.js` | The Settings window. It used to be part of sync.js; sync.js hands it the few things it shares |
| `app-rcpt.js` | Accountants: "Ask for receipts": makes a client's private link and the message to send with it (the client page is receipts.html) |
| `app-nav.js` | Going back a step: the browser Back button, the iPhone swipe-back and the Back button at the top close the open window, leave a record or return to the earlier page |
| `app-sdlt.js` | The stamp duty (SDLT) calculator for mortgage advisers: England and Northern Ireland rates, worked out live |
| `app-bdcard.js` | The animated birthday card (a GIF with confetti, balloons and the name) to share into WhatsApp or save |
| `app-appts.js` | Appointment extras: the reminder and confirmation messages (WhatsApp, text, email), missed and rebook, notes turned into suggested tasks |
| `app-mortgage.js` | Mortgage adviser extras: where each applicant lives, directors' own properties, numbering cases that have no client number |
| `app-lender-pdf.js` | Mortgage adviser: reading a lender document (decision in principle or offer) and the review list |
| `app-portfolio.js` | Mortgage adviser: Portfolio summary as a PDF or a table to paste |
| `app-start.js` | Start-up: connects to storage and shows the first page |

The sign-in, storage and settings code is in `../sync.js`; the trades (plumber, landlord and so on) are in `../trades.js`.

## Rules that keep it working
- **Order matters only while the page starts.** Code that runs as a file loads (not inside a function that is called later)
  may only use things from the same file or an earlier one. `node tools/check-code.mjs` checks this and runs on every push.
- **Every name is shared.** Do not give a new function or variable the name of an existing one (the browser would silently use the later one).
- **Adding a file:** add its `<script>` line to `index.html` in the right place and add it to `FILES` in `sw.js`.
  `tools/check-code.mjs` reads `index.html` by itself, and `tools/build.mjs` stamps the `?v=` labels and the cache name on every build.
- **Deploying:** raise the `LATEST` number in `index.html` and `version.json` (they must match), then push to `main`.

## Layout of the code
The code is laid out by Prettier (settings in `../.prettierrc.json`), so lines stay short and every file looks the same.
Before you push, run `npx prettier --write js/*.js sync.js trades.js sw.js config.js "functions/**/*.js"`; the automatic check
on GitHub fails if a file is not laid out that way. Laying code out never changes what it does.
