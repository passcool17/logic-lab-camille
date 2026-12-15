// E2E des liens entre les 3 applis de Camille. Usage : node tests/liens.mjs [RACINE]
//   RACINE par défaut : http://127.0.0.1:38791/ (le dossier qui contient les 3 dépôts, servi en http).
//   En ligne : node tests/liens.mjs https://passcool17.github.io/
// Même fichier dans les 3 dépôts (logic-lab-camille, atelier-preuves, logic-theorist-camille).
// Vérifie : chaque lien affiché, dans les deux sens et depuis chaque ancre ; le tiroir (raison, étiquette, sources) ;
// l'arrivée sur le bon élément ; la pastille « Retour à … » visible et non couverte, et le retour exact ;
// les fiches à lire (verrouillé / ouvert) sans aucun changement de sauvegarde ; la constellation ; le glissement
// du tiroir ; prefers-reduced-motion ; la vibration seulement après un geste ; clair et sombre à 412x915 ;
// 0 erreur console, 0 requête externe, 0 débordement horizontal.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const ROOT = (process.argv.find((a) => /^https?:/.test(a)) || 'http://127.0.0.1:38791/').replace(/\/?$/, '/');
const LIVE = ROOT.includes('github.io');
const SHOTS = process.env.SHOTS || '/workspace/liens-camille/shots/' + (LIVE ? 'live' : 'local');
fs.mkdirSync(SHOTS, { recursive: true });
const D = JSON.parse(fs.readFileSync(new URL('../liens.json', import.meta.url)));
const PATH = { al: 'logic-lab-camille/', ap: 'atelier-preuves/', lt: 'logic-theorist-camille/' };
const SAVE = { ap: 'atelier-preuves-v1', lt: 'lt.camille.v1' };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const N = (s) => (s || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const allErrs = [];
async function ctxFor({ scheme = 'light', motion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-CA', colorScheme: scheme, reducedMotion: motion, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.__buzz = 0; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { window.__buzz++; return true; } }); });
  return ctx;
}
async function pageOf(ctx, label = '') {
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') allErrs.push(label + ' ' + m.type() + ' ' + m.text()); });
  page.on('pageerror', (e) => allErrs.push(label + ' PAGEERROR ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) allErrs.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(ROOT) && !u.startsWith('data:') && !u.startsWith('blob:')) allErrs.push(label + ' EXTERNAL ' + u); });
  return page;
}
const url = (app, ancre = '', q = '') => ROOT + PATH[app] + (ancre && ancre !== 'accueil' || q ? '#/' + (ancre === 'accueil' ? 'accueil' : ancre) + q : '');
const chipSel = (id, from) => '[data-lk="' + id + '"][data-lk-from="' + from + '"]';
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const ancres = (e) => e.ancres || [e.cible];
async function inView(page, sel) { return page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; }, sel); }
async function retourOk(page) {
  return page.evaluate(() => {
    const c = document.querySelector('.lk-retour'); if (!c) return 'absente';
    const r = c.getBoundingClientRect(); if (!(r.top >= 0 && r.bottom <= innerHeight && r.width > 0)) return 'hors écran';
    const a = c.querySelector('.lk-retour-a').getBoundingClientRect();
    const hit = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
    return hit && c.contains(hit) ? 'ok' : 'couverte par ' + (hit ? hit.className || hit.tagName : 'rien');
  });
}
// L'arrivée est sur le bon élément : la section de l'élément montre le même lien, et l'écran est le bon.
async function onTarget(page, app, cible, id) {
  try { await page.waitForSelector(chipSel(id, cible), { state: 'attached', timeout: 12000 }); } catch { return 'section absente'; }
  await page.waitForTimeout(700);
  const h = await page.evaluate(() => location.hash.replace(/^#\/?/, '').split('?')[0]);
  if (cible !== 'accueil' && h !== cible) return 'hash ' + h;
  if (app === 'al') {
    const [v, el] = cible.split('/');
    if (v === 'glossaire' && !(await inView(page, '#g-' + el))) return 'terme du glossaire hors vue';
    if (v === 'validite' && !(await page.evaluate(() => !document.getElementById('panel-validite').hidden && !!document.getElementById('premises').value))) return 'exemple non chargé';
    if (v === 'table' && !(await page.evaluate(() => !document.getElementById('panel-table').hidden && document.getElementById('formula').value === 'P ∨ ¬P'))) return 'table non chargée';
    if ((v === 'lecons' || v === 'cahier') && !(await inView(page, chipSel(id, cible)))) return 'section de leçon hors vue';
    if (v === 'accueil' && !(await page.evaluate(() => !!document.getElementById('accueil-foot')))) return 'pied absent';
  }
  if (app === 'ap') {
    const scr = await page.evaluate(() => document.querySelector('main')?.className || '');
    const want = /^(theoreme|bonus|niveau|tutoriel)\/|^aide\/axiomes$/.test(cible) ? 'screen-fiche' : cible === 'aide/glossaire' ? 'screen-help' : cible === 'credits' ? 'screen-credits' : cible === 'jardin' ? 'screen-garden' : 'screen-home';
    if (!scr.includes(want)) return 'écran ' + scr + ' au lieu de ' + want;
  }
  if (app === 'lt') {
    const scr = await page.evaluate(() => document.getElementById('app').dataset.screen);
    const want = cible === 'accueil' ? 'home' : 'fiche';
    if (scr !== want) return 'écran ' + scr + ' au lieu de ' + want;
  }
  return 'ok';
}

// ---------- 1. Chaque lien, dans les deux sens, depuis chaque ancre ----------
// Lien PL5 (théorème commun) : affiché des deux côtés seulement une fois le théorème prouvé. Pour ces parcours, les 2 parties ont les 8 théorèmes prouvés.
const LT_SAVE_ALL = JSON.stringify({ v: 1, chapter: 4, completed: { ch1: true, ch2: true, ch3: true }, proofs: { p207: true, p202: true, p201: true, p203: true, p206: true, p208: true, p22: true, p211: true }, badges: [], helpUsed: {}, settings: { reduceMotion: false, muted: true, music: 0.5, sfx: 0.8, proofMode: 'guided' }, updatedAt: 1765700000000 });
const AP_SAVE_ALL = JSON.stringify({ v: 1, proven: ['*2.07', '*2.02', '*2.01', '*2.03', '*2.06', '*2.08', '*2.2', '*2.11'], notation: 'simple', seenIntro: [1, 2], seenTuto: true, audio: { music: 0.5, sfx: 0.8, muted: true }, best: {} });
const runs = [];
for (const l of D.liens) { if (l.placement === 'constellation') continue; for (const [h, t] of [['a', 'b'], ['b', 'a']]) for (const an of ancres(l[h])) runs.push({ l, h, t, an }); }
console.log('Parcours de liens : ' + runs.length);
const ctx = await ctxFor();
const shotDone = new Set();
for (const { l, h, t, an } of runs) {
  const A = l[h], T = l[t], tag = l.id + ' ' + A.app + ':' + an + ' → ' + T.app + ':' + T.cible;
  const page = await pageOf(ctx, tag);
  try {
    const pl5 = /^PL5-/.test(l.id);
    if (pl5) { await page.goto(ROOT + PATH.lt); await page.evaluate(([x, y]) => { localStorage.setItem('lt.camille.v1', x); localStorage.setItem('atelier-preuves-v1', y); }, [LT_SAVE_ALL, AP_SAVE_ALL]); await page.goto('about:blank'); } // about:blank : sinon le lien profond n'est qu'un changement de # et la partie en mémoire reste l'ancienne
    await page.goto(url(A.app, an));
    const chip = page.locator(chipSel(l.id, an)).first();
    await chip.waitFor({ state: 'attached', timeout: 12000 });
    ok(await chip.isVisible(), tag + ' : puce invisible sur l’écran d’origine');
    ok((await overflow(page)) <= 0, tag + ' : débordement sur l’origine');
    await chip.click();
    await page.waitForSelector('dialog.lk-sheet[open]', { timeout: 5000 });
    await page.waitForTimeout(500);
    const sh = await page.evaluate(() => { const s = document.querySelector('dialog.lk-sheet'); return { title: s.querySelector('.lk-title').textContent, badge: s.querySelector('.lk-meta .lk-badge').textContent, why: s.querySelector('.lk-why').textContent, src: s.querySelectorAll('.lk-src li').length, ext: [...s.querySelectorAll('.lk-src a')].every((a) => a.target === '_blank' && a.rel.includes('noopener')), go: s.querySelector('.lk-go').textContent, buzz: window.__buzz }; });
    ok(N(sh.title) === N(T.court), tag + ' : titre du tiroir ' + sh.title);
    ok(N(sh.badge) === N(D.etiquettes[l.etiquette]), tag + ' : étiquette ' + sh.badge);
    ok(N(sh.why) === N(l.raison), tag + ' : raison');
    ok(sh.src === l.sources.length && sh.src >= 2 && sh.ext, tag + ' : sources ' + sh.src);
    ok(N(sh.go) === N('Ouvrir dans ' + D.applis[T.app].nom), tag + ' : bouton ' + sh.go);
    ok(sh.buzz >= 1, tag + ' : pas de vibration au toucher');
    const key = A.app + T.app;
    if (!shotDone.has(key)) { await page.screenshot({ path: SHOTS + '/tiroir-' + A.app + '-vers-' + T.app + '.png' }); }
    await Promise.all([page.waitForURL((u) => u.pathname.endsWith('/' + PATH[T.app]), { timeout: 15000 }), page.click('dialog.lk-sheet .lk-go')]);
    const arr = await onTarget(page, T.app, T.cible, l.id);
    ok(arr === 'ok', tag + ' : arrivée ' + arr);
    const rt = await retourOk(page);
    ok(rt === 'ok', tag + ' : pastille de retour ' + rt);
    ok(N(await page.textContent('.lk-retour-a').catch(() => '')) === N('Retour à ' + D.applis[A.app].court), tag + ' : texte de la pastille');
    ok((await overflow(page)) <= 0, tag + ' : débordement à l’arrivée');
    ok((await page.evaluate(() => window.__buzz)) === 0, tag + ' : vibration avant tout geste à l’arrivée');
    if (!shotDone.has(key)) { await page.screenshot({ path: SHOTS + '/arrivee-' + A.app + '-vers-' + T.app + '.png' }); shotDone.add(key); }
    await Promise.all([page.waitForURL((u) => u.pathname.endsWith('/' + PATH[A.app]), { timeout: 15000 }), page.click('.lk-retour-a')]);
    const back = await onTarget(page, A.app, an, l.id);
    ok(back === 'ok', tag + ' : retour ' + back);
    ok(!(await page.$('.lk-retour')), tag + ' : pastille encore là après le retour');
  } catch (e) { ok(false, tag + ' : ' + e.message.split('\n')[0]); }
  if (/^PL5-/.test(l.id)) { try { await page.goto(ROOT + PATH.lt); await page.evaluate(() => { localStorage.removeItem('lt.camille.v1'); localStorage.removeItem('atelier-preuves-v1'); }); } catch { /* rien */ } }
  await page.close();
}
await ctx.close();

// ---------- 2. Constellation (pied de page commun) ----------
{
  const ctx = await ctxFor();
  for (const app of ['al', 'ap', 'lt']) {
    const page = await pageOf(ctx, 'constellation ' + app);
    await page.goto(app === 'lt' ? url('lt') : url(app, app === 'ap' ? 'credits' : 'accueil'));
    await page.waitForSelector('.lk-const', { timeout: 12000 });
    const others = Object.keys(D.applis).filter((k) => k !== app);
    for (const k of others) {
      const want = D.liens.filter((l) => l.placement !== 'theoreme' && ((l.a.app === app && l.b.app === k) || (l.b.app === app && l.a.app === k)));
      await page.click('.lk-const [data-lk-app="' + k + '"]');
      await page.waitForSelector('dialog.lk-sheet[open] .lk-list', { timeout: 5000 });
      await page.waitForTimeout(400);
      const n = await page.$$eval('dialog.lk-sheet .lk-list [data-lk]', (b) => b.map((x) => x.dataset.lk));
      ok(n.length === want.length && want.every((l) => n.includes(l.id)), 'constellation ' + app + '→' + k + ' : ' + n.join(','));
      if (k === others[0]) await page.screenshot({ path: SHOTS + '/constellation-' + app + '.png' });
      await page.click('dialog.lk-sheet .lk-list [data-lk]');
      await page.waitForSelector('dialog.lk-sheet .lk-back', { timeout: 5000 });
      await page.click('dialog.lk-sheet .lk-back');
      await page.waitForSelector('dialog.lk-sheet .lk-list', { timeout: 5000 });
      await page.click('dialog.lk-sheet .lk-close');
      await page.waitForTimeout(400);
      ok(!(await page.evaluate(() => document.querySelector('dialog.lk-sheet').open)), 'constellation ' + app + ' : tiroir non fermé');
    }
    ok(app !== 'al' || !(await page.$('.bridges')), 'AL : ancien bloc « Pour t’entraîner » encore là');
    await page.close();
  }
  await ctx.close();
}

// ---------- 3. Fiches à lire : verrous, et la sauvegarde ne bouge jamais ----------
const dump = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
const AP_SAVE_MID = JSON.stringify({ v: 1, proven: ['*2.07', '*2.02', '*2.01', '*2.03', '*2.06'], notation: 'simple', seenIntro: [1, 2], seenTuto: true, audio: { music: 0.5, sfx: 0.8, muted: true }, best: { '*2.02': 3 } });
const LT_SAVE_MID = JSON.stringify({ v: 1, chapter: 4, completed: { ch1: true, ch2: true, ch3: true }, proofs: { p208: true }, badges: ['ch-ch1', 'ch-ch2', 'ch-ch3', 'proof-p208'], helpUsed: {}, settings: { reduceMotion: false, muted: true, music: 0.5, sfx: 0.8, proofMode: 'guided' }, updatedAt: 1765700000000 });
const routes = {
  ap: ['theoreme/2.07', 'theoreme/2.02', 'theoreme/2.01', 'theoreme/2.03', 'theoreme/2.06', 'theoreme/2.08', 'theoreme/2.2', 'bonus/2.11', 'niveau/1', 'niveau/2', 'niveau/3', 'tutoriel/1', 'tutoriel/6', 'aide/axiomes', 'aide/glossaire', 'credits', 'jardin', 'accueil'],
  lt: ['ch1/1', 'ch1/2', 'ch2', 'ch3', 'ch3/detachment', 'ch3/chain', 'ch4', 'ch4/p208', 'ch4/p202', 'ch4/p201', 'ch4/p206', 'libre/p207', 'libre/p203', 'libre/p22', 'libre/p211', 'ch5/1', 'accueil'],
};
for (const [label, seed] of [['vide', null], ['partie en cours', { ap: AP_SAVE_MID, lt: LT_SAVE_MID }]]) {
  const ctx = await ctxFor();
  for (const app of ['ap', 'lt']) {
    const page = await pageOf(ctx, 'sauvegarde ' + app + ' ' + label);
    await page.goto(url(app));
    await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); }, [SAVE[app], seed ? seed[app] : null]);
    await page.reload();
    await page.waitForTimeout(400);
    const before = await dump(page);
    for (const r of routes[app]) {
      await page.goto(url(app, r, '?de=al&retour=accueil'));
      await page.waitForTimeout(500);
      const chips = await page.$$(chipSel('', '').replace('[data-lk=""]', '[data-lk]').replace('[data-lk-from=""]', '[data-lk-from="' + r + '"]'));
      if (chips.length) { await chips[0].click(); await page.waitForSelector('dialog.lk-sheet[open]'); await page.click('dialog.lk-sheet .lk-close'); await page.waitForTimeout(350); }
      ok((await dump(page)) === before, app + ' ' + label + ' ' + r + ' : la sauvegarde a changé');
      ok((await retourOk(page)) === 'ok', app + ' ' + label + ' ' + r + ' : pastille');
    }
    // Statuts attendus
    const st = async (r) => { await page.goto(url(app, r)); await page.waitForTimeout(500); return N(await page.textContent('.lk-fiche-status').catch(() => '')); };
    const btn = (t) => page.evaluate((t) => [...document.querySelectorAll('main button')].some((b) => b.textContent.includes(t)), t);
    if (app === 'ap') {
      ok(/12 plantes/.test(await st('bonus/2.11')), 'ap ' + label + ' : *2.11 devrait être verrouillé');
      const s206 = await st('theoreme/2.06');
      if (seed) { ok(/Déjà prouvé/.test(s206) && (await btn('Rejouer cette preuve')), 'ap partie : *2.06 prouvé + Rejouer'); }
      else { ok(/Pas encore prouvé/.test(s206) && !(await btn('Rejouer')), 'ap vide : *2.06 pas prouvé, pas de Rejouer'); ok(/Pas encore ouvert/.test(await st('niveau/3')), 'ap vide : niveau 3 fermé'); ok(!(await btn('Revoir tout le tutoriel')), 'ap vide : pas de bouton tutoriel'); }
      await page.goto(url(app, 'bonus/2.11')); await page.waitForTimeout(400);
      await page.click('main button[data-action="home"]'); await page.waitForTimeout(400);
      ok((await page.evaluate(() => location.hash)) === '', 'ap ' + label + ' : l’adresse n’est pas nettoyée en quittant la fiche');
      ok((await dump(page)) === before, 'ap ' + label + ' : sauvegarde changée après « Accueil »');
    } else {
      const s5 = await st('ch5/1');
      ok(/s’ouvre quand le chapitre 4/.test(s5) && !(await btn('Lire ce chapitre')), 'lt ' + label + ' : ch5 verrouillé sans bouton (' + s5 + ')');
      const s211 = await st('libre/p211');
      ok(/s’ouvre/.test(s211) && !(await btn('Faire cette preuve')), 'lt ' + label + ' : *2.11 verrouillé (' + s211 + ')');
      const s202 = await st('ch4/p202');
      if (seed) ok(/Pas encore prouvée/.test(s202) && (await btn('Faire cette preuve')), 'lt partie : p202 ouverte (' + s202 + ')');
      else ok(/chapitre 4 s’ouvre/.test(s202) && !(await btn('Faire cette preuve')), 'lt vide : p202 verrouillée (' + s202 + ')');
      ok((await dump(page)) === before, 'lt ' + label + ' : sauvegarde changée');
    }
    await page.close();
  }
  await ctx.close();
}

// ---------- 4. Tiroir : glisser pour fermer, mouvement réduit, focus ----------
{
  const ctx = await ctxFor();
  const page = await pageOf(ctx, 'tiroir');
  await page.goto(url('ap', 'theoreme/2.06'));
  await page.click(chipSel('LA2', 'theoreme/2.06'));
  await page.waitForSelector('dialog.lk-sheet[open]'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => document.activeElement?.classList.contains('lk-close')), 'tiroir : le focus va sur Fermer');
  const box = await page.locator('dialog.lk-sheet .lk-top').boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const x = box.x + box.width / 2; let y = box.y + box.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 0; i < 8; i++) { y += 25; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  ok(!(await page.evaluate(() => document.querySelector('dialog.lk-sheet').open)), 'tiroir : glisser vers le bas ne ferme pas');
  ok(await page.evaluate(() => document.activeElement?.dataset?.lk === 'LA2'), 'tiroir : le focus ne revient pas sur la puce');
  await ctx.close();
  const rctx = await ctxFor({ motion: 'reduce' });
  const rp = await pageOf(rctx, 'mouvement réduit');
  await rp.goto(url('lt', 'ch4/p206'));
  await rp.click(chipSel('LL3', 'ch4/p206'));
  await rp.waitForSelector('dialog.lk-sheet[open]');
  ok(await rp.evaluate(() => getComputedStyle(document.querySelector('dialog.lk-sheet')).animationName === 'none'), 'mouvement réduit : le tiroir anime encore');
  await rp.click('dialog.lk-sheet .lk-close'); await rp.waitForTimeout(50);
  ok(!(await rp.evaluate(() => document.querySelector('dialog.lk-sheet').open)), 'mouvement réduit : fermeture pas immédiate');
  await rctx.close();
}

// ---------- 5. Clair et sombre à 412x915 : captures et débordement ----------
const views = [['al', 'glossaire/modus-ponens', 'al-glossaire'], ['al', 'accueil', 'al-pied'], ['al', 'table/ou-non', 'al-table'], ['ap', 'theoreme/2.06', 'ap-fiche-theoreme'], ['ap', 'bonus/2.11', 'ap-fiche-bonus-verrou'], ['ap', 'aide/axiomes', 'ap-axiomes'], ['ap', 'credits', 'ap-credits'], ['lt', 'ch3/detachment', 'lt-fiche-chapitre'], ['lt', 'ch4/p206', 'lt-fiche-preuve'], ['lt', 'ch4', 'lt-axiomes'], ['lt', 'accueil', 'lt-accueil']];
for (const scheme of ['light', 'dark']) {
  const ctx = await ctxFor({ scheme });
  for (const [app, r, name] of views) {
    const page = await pageOf(ctx, scheme + ' ' + name);
    await page.goto(url(app, r, '?de=' + (app === 'al' ? 'lt' : 'al') + '&retour=accueil'));
    await page.waitForTimeout(1200);
    if (r === 'accueil' || r === 'credits') await page.evaluate(() => document.querySelector('.lk-const')?.scrollIntoView({ block: 'end' }));
    await page.waitForTimeout(300);
    ok((await overflow(page)) <= 0, scheme + ' ' + name + ' : débordement');
    await page.screenshot({ path: SHOTS + '/' + name + '-' + scheme + '.png' });
    await page.close();
  }
  await ctx.close();
}

await browser.close();
// Seul bruit permis : l'avertissement de Playwright qui bloque les service workers dans ce test (voir tests/offline.mjs).
const errs = allErrs.filter((e) => !/Service Worker registration blocked by Playwright/.test(e));
ok(errs.length === 0, 'console / réseau : ' + errs.length + ' problème(s)\n    ' + errs.slice(0, 15).join('\n    '));
console.log((fail ? 'ÉCHEC' : 'OK') + ' : ' + pass + ' / ' + (pass + fail) + ' vérifications réussies (' + ROOT + ')');
process.exit(fail ? 1 : 0);
