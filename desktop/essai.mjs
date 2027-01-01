// Essai de l'application installée, sous Windows : node desktop/essai.mjs <vigile.exe>
// Demande playwright-core. Pilote la vraie fenêtre et analyse de vrais projets.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const app = spawn(process.argv[2], {
  stdio: 'inherit',
  env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9222' },
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(ok ? 'ok   ' : 'ÉCHEC', name, detail);
};
try {
  let browser;
  for (let i = 0; i < 40 && !browser; i++) {
    await wait(500);
    browser = await chromium.connectOverCDP('http://127.0.0.1:9222').catch(() => null);
  }
  if (!browser) throw new Error('la fenêtre ne s’est pas ouverte');
  const page = browser.contexts()[0].pages()[0];
  await page.waitForSelector('#link');
  const direct = await page.evaluate(() =>
    fetch('https://pypi.org/').then(
      () => 'passe',
      () => 'bloqué',
    ),
  );
  check('la page n’a pas accès à internet', direct === 'bloqué');
  const refused = await page.evaluate(() =>
    window.__TAURI__.core.invoke('net_get', { url: 'https://example.com/' }).then(
      () => 'passe',
      (e) => String(e),
    ),
  );
  check('le noyau refuse un site non prévu', refused.includes('non autorisée'), refused);
  for (const [target, expected] of [
    ['npm:chalk', /Rien de louche/],
    ['pip install flask', /Rien de louche/],
    ['github.com/BanzoWorld/unapp', /Rien de louche/],
  ]) {
    await page.evaluate(() => (document.getElementById('state').textContent = ''));
    await page.fill('#link', target);
    await page.click('#go');
    await page.waitForFunction(
      () => /Terminé|Échec/.test(document.getElementById('state').textContent),
      null,
      {
        timeout: 90000,
      },
    );
    const verdict = (await page.innerText('#p-verdict')).replace(/\s+/g, ' ');
    check(target, expected.test(verdict), verdict.slice(0, 120));
  }
  await page.click('#a-save');
  await wait(800);
  const log = await page.innerText('#log div:last-child');
  check('rapport enregistré', /rapport enregistré/.test(log), log.replace(/\s+/g, ' '));
  await page.click('[data-p="README.md"], #tree .node >> nth=0').catch(() => {});
  await page.screenshot({ path: 'essai-windows.png' });
  await browser.close();
} catch (e) {
  check('essai', false, e.message);
} finally {
  app.kill();
}
process.exit(failed ? 1 : 0);
