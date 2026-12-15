// Bug 4 : depuis les très vieux SW (ll-v3, atelier-v5, lt-camille-v10, qui effacent tous les caches du site),
// une seule visite de la nouvelle version suffit-elle à les remplacer ? Local : 127.0.0.1:38793 sert /tmp/lc-srv (lien symbolique).
import { chromium } from 'playwright-core';
import { execSync } from 'node:child_process';
const ROOT = 'http://127.0.0.1:38793/';
// AP n'enregistre son SW qu'en https : pas testable ici (vérifié en ligne seulement).
const APPS = { al: 'logic-lab-camille/', lt: 'logic-theorist-camille/' };
const NEW = { al: 'logic-lab-v7', ap: 'atelier-v8', lt: 'lt-camille-v13' };
const OLD = { al: 'logic-lab', ap: 'atelier-v5', lt: 'lt-camille-v10' };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const use = (w) => execSync('ln -sfn ' + w + ' /tmp/lc-srv');
use('/tmp/lc-old');
const ctx = await chromium.launchPersistentContext('/tmp/lc-oldsw-profile', { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], viewport: { width: 412, height: 915 } });
const page = ctx.pages()[0] || await ctx.newPage();
const keys = () => page.evaluate(() => caches.keys());
const swUrl = () => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.scriptURL || '');
for (const a of Object.keys(APPS)) { await page.goto(ROOT + APPS[a]); await page.waitForTimeout(2500); await page.reload(); await page.waitForTimeout(1500); }
console.log('vieux : caches ' + (await keys()).join(', '));
use('/tmp/lc-new');
for (const a of Object.keys(APPS)) {
  let n = 0, fresh = false;
  for (; n < 3 && !fresh; n++) {
    if (n === 0) await page.goto(ROOT + APPS[a]); else await page.reload();
    await page.waitForTimeout(4000);
    fresh = await page.evaluate(() => /liens\.css/.test([...document.querySelectorAll('link[rel=stylesheet]')].map((e) => e.href).join(' ')));
  }
  console.log('  ' + a + ' : nouvelle page après ' + n + ' visite(s)');
  ok(fresh, a + ' : toujours ancienne après 3 visites');
  const k = await keys();
  ok(k.includes(NEW[a]), a + ' : nouveau cache ' + NEW[a] + ' absent (' + k.join(',') + ')');
  ok(!k.some((x) => x.startsWith(OLD[a]) && x !== NEW[a]), a + ' : vieux cache encore là');
}
const k = await keys();
console.log('après 1 visite de chaque appli : ' + k.join(', '));
ok(['al', 'lt'].every((a) => k.includes(NEW[a])), 'les nouveaux caches ne sont pas tous là à la fin');
await ctx.close();
console.log((fail ? 'ÉCHEC' : 'OK') + ' : ' + pass + ' / ' + (pass + fail));
process.exitCode = fail ? 1 : 0;
