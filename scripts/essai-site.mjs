// Ouvre le site publié dans Chrome et y analyse de vrais projets. Lancé après chaque mise en ligne.
// Usage : npm install --no-save playwright-core && node scripts/essai-site.mjs <adresse>
import { chromium } from 'playwright-core';
const site = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0;
await Promise.all(
  ['npm:chalk', 'pypi:flask', 'github.com/BanzoWorld/unapp', 'huggingface.co/prajjwal1/bert-tiny'].map(
    async (x) => {
      const page = await (await browser.newContext({ locale: 'en-US' })).newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('requestfailed', (r) => errors.push(`${r.url()} ${r.failure()?.errorText}`));
      await page.goto(`${site}#scan=${x}`);
      await page
        .waitForFunction(() => /Done|Failed/.test(document.getElementById('state').textContent), null, {
          timeout: 60000,
        })
        .catch(() => errors.push('trop long'));
      const verdict = (await page.locator('#p-verdict .vx').innerText()).replace(/\s+/g, ' ');
      const ok = /No known dangerous behavior/.test(verdict);
      if (!ok) failed++;
      console.log(ok ? 'ok   ' : 'ÉCHEC', x, ':', verdict, errors.slice(0, 3).join(' ; '));
    },
  ),
);
await browser.close();
process.exit(failed ? 1 : 0);
