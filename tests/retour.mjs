// La pastille « ← Retour à … » ne cache aucun contrôle à l'arrivée d'un lien (P2 QA du 14 déc. 2026).
// Usage : node tests/retour.mjs [RACINE]. Portrait 412x915 et paysage 915x412, chaque arrivée de chaque lien,
// avec une partie vide et une partie en cours. Vérifie aussi : bande sous la barre du haut (pas par-dessus),
// pastille touchable, et le lien PL5 de Logic Theorist seulement sur une preuve résolue.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const ROOT = (process.argv.find((a) => /^https?:/.test(a)) || 'http://127.0.0.1:38791/').replace(/\/?$/, '/');
const LIVE = ROOT.includes('github.io');
const SHOTS = process.env.SHOTS || '/workspace/liens-camille/shots/' + (LIVE ? 'live' : 'local') + '/retour';
fs.mkdirSync(SHOTS, { recursive: true });
const D = JSON.parse(fs.readFileSync(new URL('../liens.json', import.meta.url)));
const PATH = { al: 'logic-lab-camille/', ap: 'atelier-preuves/', lt: 'logic-theorist-camille/' };
const HEADER = { al: '.topbar', ap: 'header.top', lt: 'header.topbar' };
const SAVE = { ap: 'atelier-preuves-v1', lt: 'lt.camille.v1' };
const MID = {
  ap: JSON.stringify({ v: 1, proven: ['*2.07', '*2.02', '*2.01', '*2.03', '*2.06'], notation: 'simple', seenIntro: [1, 2], seenTuto: true, audio: { music: 0.5, sfx: 0.8, muted: true }, best: { '*2.02': 3 } }),
  lt: JSON.stringify({ v: 1, chapter: 4, completed: { ch1: true, ch2: true, ch3: true }, proofs: { p208: true }, badges: ['ch-ch1', 'ch-ch2', 'ch-ch3', 'proof-p208'], helpUsed: {}, settings: { reduceMotion: false, muted: true, music: 0.5, sfx: 0.8, proofMode: 'guided' }, updatedAt: 1765700000000 }),
};
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let targets = 0;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const errs = [];
// Toutes les arrivées distinctes : (appli cible, élément cible, appli d'origine, élément d'origine).
const arr = new Map();
for (const l of D.liens) for (const [h, t] of [['a', 'b'], ['b', 'a']]) {
  const A = l[h], T = l[t];
  for (const an of (A.ancres || [A.cible])) { const k = T.app + '|' + T.cible + '|' + A.app; if (!arr.has(k)) arr.set(k, { T, A, an }); }
}
console.log('Arrivées distinctes : ' + arr.size + ' × 2 orientations × 2 parties');
const check = (hdr) => {
  const bar = document.querySelector('.lk-retour-bar'), chip = document.querySelector('.lk-retour');
  if (!bar || !chip) return { err: 'pastille absente' };
  const b = bar.getBoundingClientRect(), h = document.querySelector(hdr)?.getBoundingClientRect();
  const out = { err: '', covered: [] };
  if (h && b.top < h.bottom - 1) out.err = 'bande sous la barre du haut ? top ' + b.top + ' < ' + h.bottom;
  const a = chip.querySelector('.lk-retour-a').getBoundingClientRect();
  if (!(a.top >= 0 && a.bottom <= innerHeight && a.height >= 44)) out.err += ' pastille hors écran ou < 44 px';
  const hit = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
  if (!hit || !chip.contains(hit)) out.err += ' pastille couverte';
  // Contrôles, plus les titres et la ligne « Tu es ici » : rien ne doit être coupé par le bas de la bande.
  const sel = 'a[href], button, input, select, textarea, summary, [role="button"], [role="tab"], [tabindex]:not([tabindex="-1"]), h2, h3, .lk-const-here';
  for (const e of document.querySelectorAll(sel)) {
    if (bar.contains(e) || e.closest('dialog:not([open])') || e.closest('[hidden]')) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (r.bottom <= b.bottom + 0.5 || r.top >= innerHeight) continue; // entièrement sous la barre du haut (défilé) ou plus bas : pas visible
    // Partie visible du contrôle : le centre de cette partie doit être le contrôle lui-même, et pas la bande.
    const top = Math.max(r.top, b.bottom), bot = Math.min(r.bottom, innerHeight);
    const pts = [[r.left + r.width / 2, (top + bot) / 2], [r.left + 4, top + 2], [r.right - 4, top + 2]];
    for (const [x, y] of pts) { if (x < 0 || x > innerWidth) continue; const t = document.elementFromPoint(x, y); if (t && bar.contains(t)) { out.covered.push((e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40)); break; } }
    if (r.top < b.bottom - 0.5) out.covered.push('en partie sous la bande : ' + (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40));
  }
  return out;
};
for (const [vw, vh, ori] of [[412, 915, 'portrait'], [915, 412, 'paysage']]) for (const partie of ['vide', 'en cours']) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'fr-CA', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  page.on('pageerror', (e) => errs.push(ori + ' PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(ori + ' ' + m.text()); });
  for (const app of ['ap', 'lt']) { await page.goto(ROOT + PATH[app]); await page.evaluate(([k, v]) => { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); }, [SAVE[app], partie === 'vide' ? null : MID[app]]); }
  let shots = 0;
  for (const { T, A, an } of arr.values()) {
    const tag = ori + '/' + partie + ' ' + A.app + ':' + an + ' → ' + T.app + ':' + T.cible;
    try {
      await page.goto('about:blank');
      await page.goto(ROOT + PATH[T.app] + '#/' + T.cible + '?de=' + A.app + '&retour=' + encodeURIComponent(an));
      await page.waitForSelector('.lk-retour-bar .lk-retour-a', { timeout: 12000 });
      await page.waitForTimeout(1100);
      await page.evaluate(() => { window.__lkT = document.querySelector('.lk-hl'); });
      const r = await page.evaluate(check, HEADER[T.app]);
      await page.waitForTimeout(1300);
      const tg = await page.evaluate(() => { const e = window.__lkT, bar = document.querySelector('.lk-retour-bar'); if (!e || !bar) return 'aucune'; const r = e.getBoundingClientRect(), b = bar.getBoundingClientRect(); return r.top >= b.bottom - 0.5 ? 'ok' : 'cible ' + Math.round(r.top) + ' px, bande jusqu’à ' + Math.round(b.bottom) + ' px'; });
      ok(tg === 'ok' || tg === 'aucune', tag + ' : ' + tg);
      if (tg === 'ok') targets++;
      ok(!r.err, tag + ' :' + r.err);
      ok(r.covered.length === 0, tag + ' : contrôles cachés par la pastille : ' + r.covered.join(' | '));
      if (shots < 4 && partie === 'en cours' && (T.app === 'al' || shots < 2)) { await page.screenshot({ path: SHOTS + '/' + ori + '-' + T.app + '-' + T.cible.replace(/\//g, '_') + '.png' }); shots++; }
    } catch (e) { ok(false, tag + ' : ' + e.message.split('\n')[0]); }
  }
  await ctx.close();
}
// PL5 dans L'atelier des preuves : fiche d'un théorème pas prouvé = pas de lien PL5 ; prouvé = lien PL5 (choix de Pascal du 14 déc. 2026).
{
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const provenMid = ['*2.07', '*2.02', '*2.01', '*2.03', '*2.06'];
  for (const partie of ['vide', 'en cours']) {
    await page.goto(ROOT + PATH.ap); await page.evaluate(([k, v]) => { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); }, [SAVE.ap, partie === 'vide' ? null : MID.ap]);
    const before = await page.evaluate((k) => localStorage.getItem(k), SAVE.ap);
    for (const l of D.liens.filter((x) => /^PL5-/.test(x.id))) {
      const c = l.a.cible, proved = partie === 'en cours' && provenMid.includes('*' + c.split('/')[1]);
      await page.goto('about:blank'); await page.goto(ROOT + PATH.ap + '#/' + c);
      await page.waitForSelector('main.screen-fiche', { timeout: 12000 });
      await page.waitForTimeout(400);
      const n = await page.locator('[data-lk="' + l.id + '"]').count();
      ok(proved ? n >= 1 : n === 0, 'AP fiche ' + c + ' (' + partie + ') : PL5 ' + (proved ? 'absent sur théorème prouvé' : 'affiché sur théorème pas prouvé') + ' (' + n + ')');
      if (c === 'theoreme/2.06' || c === 'theoreme/2.02') ok(await page.locator('[data-lk^="LA"]').count() >= 1, 'AP fiche ' + c + ' : lien vers l’Atelier Logique disparu');
    }
    ok(before === await page.evaluate((k) => localStorage.getItem(k), SAVE.ap), 'AP : sauvegarde modifiée par les fiches (' + partie + ')');
  }
  await ctx.close();
}
// PL5 dans Logic Theorist : fiche d'une preuve pas résolue = pas de lien PL5 ; preuve résolue = lien PL5.
{
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  for (const partie of ['vide', 'en cours']) {
    await page.goto(ROOT + PATH.lt); await page.evaluate(([k, v]) => { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); }, [SAVE.lt, partie === 'vide' ? null : MID.lt]);
    const before = await page.evaluate((k) => localStorage.getItem(k), SAVE.lt);
    for (const l of D.liens.filter((x) => /^PL5-/.test(x.id))) {
      const c = l.b.cible, id = c.split('/')[1], solved = partie === 'en cours' && id === 'p208';
      await page.goto('about:blank'); await page.goto(ROOT + PATH.lt + '#/' + c);
      await page.waitForFunction(() => document.getElementById('app')?.dataset.screen === 'fiche', null, { timeout: 12000 });
      await page.waitForTimeout(400);
      const n = await page.locator('[data-lk="' + l.id + '"]').count();
      ok(solved ? n >= 1 : n === 0, 'LT fiche ' + c + ' (' + partie + ') : PL5 ' + (solved ? 'absent sur preuve résolue' : 'affiché sur preuve pas résolue') + ' (' + n + ')');
      if (c === 'ch4/p206' || c === 'libre/p211') ok(await page.locator('[data-lk^="LL"]').count() >= 1, 'LT fiche ' + c + ' : lien vers l’Atelier Logique disparu');
    }
    ok(before === await page.evaluate((k) => localStorage.getItem(k), SAVE.lt), 'LT : sauvegarde modifiée par les fiches (' + partie + ')');
  }
  await ctx.close();
}
// Bug 2 : une leçon ou un exercice de l'Atelier Logique ouvert par lien ne change pas la progression (logic-lab-learn-v3).
{
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const K = 'logic-lab-learn-v3';
  await page.goto(ROOT + PATH.al); await page.waitForTimeout(600);
  const seed = JSON.stringify({ v: 3, lessonsSeen: ['toujours'], lastLesson: 'toujours', exercises: {} });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [K, seed]);
  const before = await page.evaluate((k) => localStorage.getItem(k), K);
  const cibles = [...new Set(D.liens.flatMap((l) => [l.a, l.b]).filter((e) => e.app === 'al').flatMap((e) => e.ancres || [e.cible]).filter((c) => /^(lecons|cahier)\//.test(c)))];
  for (const c of cibles) {
    await page.goto('about:blank'); await page.goto(ROOT + PATH.al + '#/' + c + '?de=ap&retour=accueil');
    await page.waitForSelector('.lk-retour-bar', { timeout: 12000 }); await page.waitForTimeout(800);
    ok(await page.evaluate((k) => localStorage.getItem(k), K) === before, 'AL : progression changée par le lien ' + c);
  }
  // Règle normale inchangée : toucher « Leçon suivante » marque bien la leçon.
  await page.goto('about:blank'); await page.goto(ROOT + PATH.al + '#/lecons/toujours?de=ap&retour=accueil');
  await page.waitForSelector('#lecons-view .lesson-dot:not(.current)', { timeout: 12000 });
  await page.click('#lecons-view .lesson-dot:not(.current)'); // navigation normale : un point de leçon
  await page.waitForTimeout(300);
  const after = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), K));
  ok(after.lessonsSeen.length > 1, 'AL : toucher une leçon ne la marque plus (règle normale cassée)');
  console.log('Bug 2 : ' + cibles.length + ' leçon(s)/exercice(s) par lien vérifiés : ' + cibles.join(', '));
  await ctx.close();
}
console.log('Cibles entièrement sous la bande : ' + targets);
await browser.close();
ok(errs.length === 0, 'erreurs console : ' + errs.slice(0, 5).join(' || '));
console.log((fail ? 'ÉCHEC' : 'OK') + ' : ' + pass + ' / ' + (pass + fail) + ' vérifications réussies (' + ROOT + ')');
process.exitCode = fail ? 1 : 0;
