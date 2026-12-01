# Tests

These open the site in a real browser (Chromium, through Playwright) with **sample data only**. Nothing is sent anywhere and no real account is used.

```bash
npm install --no-save playwright && npx playwright install chromium   # once
node tests/run.mjs                    # every fast test (3 at a time)
node tests/run.mjs --filter mort      # only tests with "mort" in the name
node tests/run.mjs --slow             # also the slow ones (the click-everything crawl)
node tests/run.mjs --list             # what there is
```

The runner serves this folder on http://localhost:8766 (or uses what is already there), gives each test its own empty folder
(with the sample documents in `docs/`) so screenshots never land in the project, and prints PASS or FAIL for each.

- `tests/suites/*.js` are the browser tests. Each prints `PASS`/`FAIL` lines or `N failed of M`.
- `tests/server/*.mjs` test the sign-up, verify and admin functions without a network (they need Node 22 for `node:sqlite`).
- `tests/fixtures/docs/` are invented documents (a decision in principle, application forms, a gas record, Word files, CSVs).
- `tests/tests.json` lists them. Add a line there when you add a test.

GitHub runs all of this after each push (`.github/workflows/tests.yml`) and every night with the slow ones. A failure does not stop the site
going live: it is a warning to look at.

Some tests are tied to today's date (sample data is dated from "today"), so if one fails on a date, look at that first.
