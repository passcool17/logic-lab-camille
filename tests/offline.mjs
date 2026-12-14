// Hors ligne et service worker des 3 applis de Camille. Usage : node tests/offline.mjs [RACINE]
//   Local (défaut http://127.0.0.1:38791/) : AL et LT (AP n'enregistre son service worker qu'en https), plus la garde
//   « fichier vide » avec un petit serveur qui sert un liens.json vide.
//   En ligne : node tests/offline.mjs https://passcool17.github.io/  (les 3 applis).
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = (process.argv.find((a) => /^https?:/.test(a)) || 'http://127.0.0.1:38791/').replace(/\/?$/, '/');
const LIVE = ROOT.startsWith('https:');
const SHOTS = process.env.SHOTS || '/workspace/liens-camille/shots/' + (LIVE ? 'live' : 'local');
fs.mkdirSync(SHOTS, { recursive: true });
const PATH = { al: 'logic-lab-camille/', ap: 'atelier-preuves/', lt: 'logic-theorist-camille/' };
const CACHE = { al: 'logic-lab-v4', ap: 'atelier-v6', lt: 'lt-camille-v11' };
const APPS = LIVE ? ['al', 'ap', 'lt'] : ['al', 'lt'];
const DEEP = { al: ['glossaire/syllogisme-hypothetique', 'LL3'], ap: ['theoreme/2.06', 'LA2'], lt: ['ch4/p206', 'LL3'] };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const errs = [];
const newCtx = () => browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'fr-CA', serviceWorkers: 'allow' });
function watch(page, label) {
  page.on('pageerror', (e) => errs.push(label + ' PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(label + ' ' + m.text()); });
}
async function controlled(page, root, app) {
  await page.goto(root + PATH[app]);
  for (let i = 0; i < 30; i++) {
    const s = await page.evaluate(async (c) => ({ ctl: !!navigator.serviceWorker.controller, keys: await caches.keys(), n: (await caches.open(c).then((x) => x.keys())).length }), CACHE[app]);
    if (s.ctl && s.keys.includes(CACHE[app]) && s.n > 5) return s;
    await page.waitForTimeout(500);
    if (i === 10) await page.reload();
  }
  return null;
}

// 1. Les 3 applis visitées en ligne : chacune garde son cache (aucune n'efface celui des autres), puis tout marche hors ligne.
{
  const ctx = await newCtx(); const page = await ctx.newPage(); watch(page, 'hors ligne');
  for (const app of APPS) ok(!!(await controlled(page, ROOT, app)), app + ' : service worker pas actif ou cache ' + CACHE[app] + ' incomplet');
  const keys = await page.evaluate(() => caches.keys());
  for (const app of APPS) ok(keys.includes(CACHE[app]), 'cache ' + CACHE[app] + ' effacé par une autre appli (caches : ' + keys.join(', ') + ')');
  await ctx.setOffline(true);
  for (const app of APPS) {
    const [r, id] = DEEP[app];
    await page.goto(ROOT + PATH[app] + '#/' + r);
    const got = await page.waitForSelector('[data-lk="' + id + '"][data-lk-from="' + r + '"]', { state: 'attached', timeout: 10000 }).then(() => true, () => false);
    ok(got, app + ' hors ligne : la section de liens ne s’affiche pas sur ' + r);
    await page.screenshot({ path: SHOTS + '/hors-ligne-' + app + '.png' });
  }
  // Lien d'une appli à l'autre, hors ligne, vers une appli déjà ouverte : ça marche.
  await page.goto(ROOT + PATH.al + '#/glossaire/syllogisme-hypothetique');
  await page.click('[data-lk="LL3"][data-lk-from="glossaire/syllogisme-hypothetique"]');
  await page.waitForSelector('dialog.lk-sheet[open]');
  await Promise.all([page.waitForURL((u) => u.pathname.endsWith('/' + PATH.lt), { timeout: 10000 }).catch(() => null), page.click('dialog.lk-sheet .lk-go')]);
  ok(await page.waitForSelector('[data-lk="LL3"][data-lk-from="ch4/p206"]', { state: 'attached', timeout: 10000 }).then(() => true, () => false), 'hors ligne : lien AL → LT (déjà en cache) ne s’ouvre pas');
  await ctx.close();
}

// 2. Hors ligne, vers une appli jamais ouverte : petit avis au lieu de la page d'erreur du navigateur.
{
  const ctx = await newCtx(); const page = await ctx.newPage(); watch(page, 'appli jamais ouverte');
  ok(!!(await controlled(page, ROOT, 'al')), 'al : service worker (test 2)');
  const others = await page.evaluate(() => caches.keys());
  ok(!others.some((k) => k.startsWith('lt-camille-')), 'test 2 : LT déjà en cache, test faussé');
  await ctx.setOffline(true);
  await page.goto(ROOT + PATH.al + '#/glossaire/syllogisme-hypothetique');
  await page.click('[data-lk="LL3"][data-lk-from="glossaire/syllogisme-hypothetique"]');
  await page.waitForSelector('dialog.lk-sheet[open]');
  await page.click('dialog.lk-sheet .lk-go');
  await page.waitForTimeout(800);
  const st = await page.evaluate(() => ({ path: location.pathname, msg: document.querySelector('dialog.lk-sheet .lk-off:not([hidden])')?.textContent || '' }));
  ok(st.path.endsWith('/' + PATH.al) && /Ouvre-la une fois avec Internet/.test(st.msg), 'avis hors ligne absent : ' + JSON.stringify(st));
  await page.screenshot({ path: SHOTS + '/hors-ligne-avis.png' });
  await ctx.close();
}

// 3. (local) Garde : un .json vide servi par le serveur ne doit jamais entrer dans le cache, et l'installation échoue.
if (!LIVE) {
  const dir = '/workspace/apps/liens-camille';
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    if (p.endsWith('/liens.json')) { res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': '0' }); res.end(); return; }
    const f = path.join(dir, p); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => srv.listen(38792, '127.0.0.1', r));
  const ctx = await newCtx(); const page = await ctx.newPage();
  for (const app of APPS) {
    await page.goto('http://127.0.0.1:38792/' + PATH[app]);
    await page.waitForTimeout(3500);
    const s = await page.evaluate(async (c) => {
      const reg = await navigator.serviceWorker.getRegistration();
      const keys = await caches.keys(); let empty = 0, n = 0;
      for (const k of keys) { const cache = await caches.open(k); for (const req of await cache.keys()) { if (!/\.(js|css|json)(\?|$)/.test(req.url)) continue; n++; const r = await cache.match(req); if ((await r.arrayBuffer()).byteLength === 0) empty++; } }
      return { active: !!reg?.active, empty, n, ui: !!document.querySelector('.topbar, main, #main') };
    }, CACHE[app]);
    ok(!s.active, app + ' : le service worker s’est installé malgré un liens.json vide');
    ok(s.empty === 0, app + ' : ' + s.empty + ' fichier(s) vide(s) en cache');
    ok(s.ui, app + ' : l’appli ne s’affiche plus sans liens');
  }
  await ctx.close(); srv.close();
}

await browser.close();
ok(errs.length === 0, 'erreurs : ' + errs.slice(0, 8).join(' | '));
console.log((fail ? 'ÉCHEC' : 'OK') + ' : ' + pass + ' / ' + (pass + fail) + ' vérifications hors ligne réussies (' + ROOT + ')');
process.exit(fail ? 1 : 0);
