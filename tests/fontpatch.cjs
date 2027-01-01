/* Test helper (not part of the site). Makes every page Playwright opens use a chosen font, to see what happens on a computer that has no Inter:
   GitHub's test computer uses DejaVu Sans, which is wider, and twice a layout that was fine here failed there (the top menu ran off the screen, a link
   name broke across two lines). Use it to run any one suite the way GitHub's computer sees the pages:
     FONT_TEST="DejaVu Sans" NODE_OPTIONS="--require ./tests/fontpatch.cjs" node tests/suites/calcwidth.js
   (from the folder that has the site; needs NODE_PATH as for every other test). Without FONT_TEST it does nothing. */
const pw = require('playwright');
const FONT = process.env.FONT_TEST;
if (FONT) {
  const css = '*{font-family:"' + FONT + '",sans-serif!important}';
  const bt = pw.chromium;
  const launch = bt.launch.bind(bt);
  bt.launch = async (...a) => {
    const b = await launch(...a);
    const nc = b.newContext.bind(b);
    b.newContext = async (...x) => {
      const c = await nc(...x);
      c.on('page', (p) => {
        p.on('domcontentloaded', () => {
          p.addStyleTag({ content: css }).catch(() => {});
        });
      });
      return c;
    };
    return b;
  };
}
