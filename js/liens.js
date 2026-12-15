// Liens entre les 3 applis de Camille (Atelier Logique, L’atelier des preuves, Logic Theorist · Camille).
// Module commun : copie identique dans les 3 dépôts (avec liens.json et liens.css). Le modifier partout à la fois.
// Repris du module des liens du 13 déc. 2026 (Arbre, Cabinet, Géométrie sacrée), adapté à ces 3 applis.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Vibration seulement après un premier geste (sinon Chrome la bloque et écrit un avertissement).
const buzz = () => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(10); } catch { /* non pris en charge */ } };
const typo = (s) => String(s).replace(/ ([;!?])/g, '\u202F$1').replace(/ ([:»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
const esc = (s) => typo(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVG = (p, s = 20) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
export const APP_ICON = {
  // Atelier Logique : une table de vérité (grille V/F).
  al: (s) => SVG('<rect x="3" y="3.5" width="18" height="17" rx="2.5"/><path d="M3 9h18M12 3.5v17"/><path d="m5.6 14.2 1.5 1.5 2.6-2.8M14.6 13l3.2 3.2M17.8 13l-3.2 3.2"/>', s),
  // L’atelier des preuves : une pousse du jardin zen.
  ap: (s) => SVG('<path d="M12 21v-9"/><path d="M12 12C12 8 9.5 5.5 5 5.5c0 4.2 2.6 6.5 7 6.5Z"/><path d="M12 14.5c0-3.4 2.3-5.5 6.5-5.5 0 3.6-2.4 5.5-6.5 5.5Z"/><path d="M7 21h10"/>', s),
  // Logic Theorist : la tête du robot JOHNNIAC.
  lt: (s) => SVG('<rect x="4.5" y="7" width="15" height="12" rx="2.5"/><path d="M12 7V4"/><circle cx="12" cy="3.2" r="1"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><path d="M9.5 15.8h5M2.5 11.5v3M21.5 11.5v3"/>', s),
};
const I = { x: '<path d="M18 6 6 18M6 6l12 12"/>', back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', link: '<path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>', off: '<path d="M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.8M19 12.9a10 10 0 0 0-2-1.5M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5M12 20h.01"/>' };

let D = { applis: {}, etiquettes: {}, liens: [] };
try { const r = await fetch(new URL('../liens.json', import.meta.url)); if (r.ok) D = await r.json(); } catch { /* hors ligne sans cache : aucune section de liens */ }
export const DATA = D;
let APP = '', HEADER = 'header';
const ancres = (e) => e.ancres || [e.cible];
const src = (s) => (typeof s === 'string' ? { t: s } : s);

// URL d'une autre appli : chemin depuis la racine sur le même site (GitHub Pages ou serveur local), sinon adresse complète.
function baseOf(app) { const a = D.applis[app]; if (!a) return '#'; return /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) ? a.chemin : a.base; }
export function urlTo(app, cible, retour) {
  const q = retour !== undefined ? '?de=' + APP + '&retour=' + encodeURIComponent(retour) : '';
  return baseOf(app) + (cible || q ? '#/' + (cible || '') + q : '');
}
// Hash : #/<vue>/<élément>[?de=<appli>&retour=<chemin>]
export function parseHash(h = location.hash) {
  const s = h.replace(/^#\/?/, ''), i = s.indexOf('?');
  const path = i < 0 ? s : s.slice(0, i), params = new URLSearchParams(i < 0 ? '' : s.slice(i + 1));
  return { path, parts: path.split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } }), params };
}
function sideOf(l, ancre) { if (l.a.app === APP && ancres(l.a).includes(ancre)) return ['a', 'b']; if (l.b.app === APP && ancres(l.b).includes(ancre)) return ['b', 'a']; return null; }
export function linksFor(ancre) { return D.liens.filter((l) => l.placement !== 'constellation' && sideOf(l, ancre)); }
const pairLinks = (k) => D.liens.filter((l) => l.placement !== 'theoreme' && ((l.a.app === APP && l.b.app === k) || (l.b.app === APP && l.a.app === k)));

function chip(l, there, from) {
  const t = l[there], ap = D.applis[t.app];
  return '<li><button type="button" class="lk-chip" data-lk="' + l.id + '" data-lk-from="' + esc(from) + '" aria-haspopup="dialog"><span class="lk-ico lk-' + t.app + '">' + APP_ICON[t.app](22) + '</span><span class="lk-txt"><span class="lk-app">' + esc(ap.nom) + '</span><span class="lk-t">' + esc(t.court) + '</span></span><span class="lk-badge lk-' + l.etiquette + '">' + esc(D.etiquettes[l.etiquette]) + '</span></button></li>';
}
// Section « Liens avec les autres applis » pour un ou plusieurs éléments (chaîne vide s'il n'y a aucun lien).
// skip (facultatif) : (lien) => true pour ne pas montrer ce lien ici (ex. PL5 avant la preuve).
export function section(anchors, id, skip) {
  const seen = new Set(), items = [];
  for (const a of [].concat(anchors)) for (const l of linksFor(a)) if (!seen.has(l.id) && !(skip && skip(l))) { seen.add(l.id); items.push(chip(l, sideOf(l, a)[1], a)); }
  if (!items.length) return '';
  return '<section class="lk-sec"' + (id ? ' id="' + id + '"' : '') + ' aria-label="Liens avec les autres applis"><p class="lk-h">' + SVG(I.link, 18) + '<span>' + esc('Liens avec les autres applis') + '</span></p><ul class="lk-list">' + items.join('') + '</ul></section>';
}
// Pied de page commun : les 3 applis reliées (constellation).
export function constellation(from) {
  const others = Object.keys(D.applis).filter((k) => k !== APP); if (others.length < 2) return '';
  const pos = { [APP]: [60, 22] }; pos[others[0]] = [22, 88]; pos[others[1]] = [98, 88];
  const node = (k) => { const [x, y] = pos[k]; return '<g class="lk-node' + (k === APP ? ' lk-here' : '') + '"><circle cx="' + x + '" cy="' + y + '" r="15"/><g transform="translate(' + (x - 10) + ' ' + (y - 10) + ')">' + APP_ICON[k](20) + '</g></g>'; };
  const n = (k) => pairLinks(k).length;
  return '<section class="lk-const" aria-labelledby="lk-const-h"><h2 id="lk-const-h" class="lk-const-h">' + esc('Les 3 applis de Camille') + '</h2><p class="lk-const-p">' + esc('Trois applis sur la même logique. Touche une appli pour voir ce qui les relie, avec la source de chaque lien.') + '</p>'
    + '<svg class="lk-const-svg" viewBox="0 0 120 110" aria-hidden="true"><path class="lk-edge" d="M60 22 22 88M60 22 98 88"/><path class="lk-edge lk-edge-far" d="M22 88h76"/>' + Object.keys(pos).map(node).join('') + '</svg>'
    + '<ul class="lk-const-list"><li class="lk-const-here">' + APP_ICON[APP](20) + '<span>' + esc('Tu es ici : ' + D.applis[APP].nom) + '</span></li>' + others.map((k) => '<li><button type="button" class="lk-chip lk-node-b" data-lk-app="' + k + '" data-lk-from="' + esc(from) + '" aria-haspopup="dialog"><span class="lk-ico lk-' + k + '">' + APP_ICON[k](22) + '</span><span class="lk-txt"><span class="lk-app">' + esc(D.applis[k].nom) + '</span><span class="lk-t">' + esc(D.applis[k].desc || '') + '</span><span class="lk-n">' + esc(n(k) + (n(k) > 1 ? ' liens' : ' lien') + ' avec cette appli') + '</span></span>' + SVG(I.go, 20) + '</button></li>').join('') + '</ul></section>';
}

// ---- Tiroir du bas des liens
let sheet, body, opener = null;
function detailHTML(l, from, back) {
  const [h, t] = sideOf(l, from) || (l.a.app === APP ? ['a', 'b'] : ['b', 'a']), T = l[t], ap = D.applis[T.app];
  const sources = l.sources.map(src);
  return (back ? '<button type="button" class="lk-back" data-lk-app="' + back + '" data-lk-from="' + esc(from) + '">' + SVG(I.back, 18) + '<span>' + esc('Tous les liens') + '</span></button>' : '')
    + '<p class="lk-eyebrow"><span class="lk-ico lk-' + T.app + '">' + APP_ICON[T.app](20) + '</span>' + esc(ap.nom) + '</p><h2 id="lk-t" class="lk-title">' + esc(T.court) + '</h2>'
    + '<p class="lk-meta"><span class="lk-badge lk-' + l.etiquette + '">' + esc(D.etiquettes[l.etiquette]) + '</span><span class="lk-from">' + esc('Depuis : ' + l[h].court) + '</span></p>'
    + '<h3 class="lk-h3">' + esc('Pourquoi ce lien ?') + '</h3><p class="lk-why">' + esc(l.raison) + '</p>'
    + (l.prudence ? '<p class="lk-care">' + SVG(I.info, 18) + '<span>' + esc(l.prudence) + '</span></p>' : '')
    + '<h3 class="lk-h3">' + esc(sources.length > 1 ? 'Sources' : 'Source') + '</h3><ul class="lk-src">' + sources.map((s) => '<li>' + SVG(I.book, 16) + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.t) + '</a>' : '<span>' + esc(s.t) + '</span>') + '</li>').join('') + '</ul>'
    + '<a class="lk-go" data-lk-to="' + T.app + '" href="' + esc(urlTo(T.app, T.cible, l.placement === 'constellation' ? l[h].cible : from)) + '">' + APP_ICON[T.app](20) + '<span>' + esc('Ouvrir dans ' + ap.nom) + '</span>' + SVG(I.go, 20) + '</a><p class="lk-off" role="status" hidden></p>';
}
function listHTML(k, from) {
  const ls = pairLinks(k);
  return '<p class="lk-eyebrow"><span class="lk-ico lk-' + k + '">' + APP_ICON[k](20) + '</span>' + esc('Les 3 applis de Camille') + '</p><h2 id="lk-t" class="lk-title">' + esc('Liens avec ' + D.applis[k].nom) + '</h2>'
    + '<ul class="lk-list">' + ls.map((l) => { const mine = l.a.app === APP ? 'a' : 'b', t = mine === 'a' ? 'b' : 'a'; return '<li><button type="button" class="lk-chip" data-lk="' + l.id + '" data-lk-list="' + k + '" data-lk-from="' + esc(l[mine].cible) + '"><span class="lk-ico lk-' + k + '">' + APP_ICON[k](22) + '</span><span class="lk-txt"><span class="lk-app">' + esc(l[mine].court) + '</span><span class="lk-t">' + esc('→ ' + l[t].court) + '</span></span><span class="lk-badge lk-' + l.etiquette + '">' + esc(D.etiquettes[l.etiquette]) + '</span></button></li>'; }).join('') + '</ul>'
    + '<a class="lk-go" data-lk-to="' + k + '" href="' + esc(urlTo(k, '', from)) + '">' + APP_ICON[k](20) + '<span>' + esc('Ouvrir ' + D.applis[k].nom) + '</span>' + SVG(I.go, 20) + '</a><p class="lk-off" role="status" hidden></p>';
}
function show(html) {
  body.innerHTML = html; body.scrollTop = 0;
  if (!sheet.open) { opener = document.activeElement; sheet.classList.remove('lk-leaving'); sheet.style.transform = ''; sheet.showModal(); buzz(); }
  else if (!reduced()) body.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
  sheet.querySelector('.lk-close').focus({ preventScroll: true });
}
export function openLink(id, from, back) { const l = D.liens.find((x) => x.id === id); if (l) show(detailHTML(l, from, back)); }
export function openList(k, from) { if (D.applis[k]) show(listHTML(k, from)); }
let closing = 0;
export function closeLinks() {
  if (!sheet?.open || closing) return;
  if (reduced()) { sheet.close(); return; }
  sheet.classList.add('lk-leaving'); sheet.style.transform = 'translateY(100%)';
  closing = setTimeout(() => { closing = 0; sheet.close(); sheet.classList.remove('lk-leaving'); sheet.style.transform = ''; }, 220);
}
function initSwipe() {
  let y0 = 0, t0 = 0, dy = 0, on = false, drag = false, fromTop = false;
  const start = (y, top) => { y0 = y; t0 = performance.now(); dy = 0; on = true; drag = false; fromTop = top; };
  const move = (y) => { if (!on) return false; dy = y - y0; if (!drag && dy > 8 && (fromTop || body.scrollTop <= 0)) { drag = true; sheet.classList.add('lk-drag'); } if (drag) { sheet.style.transform = 'translateY(' + Math.max(0, dy) + 'px)'; return true; } return false; };
  const end = () => { if (!on) return; on = false; sheet.classList.remove('lk-drag'); if (!drag) return; const v = dy / Math.max(1, performance.now() - t0); if (dy > 90 || (dy > 30 && v > 0.6)) closeLinks(); else sheet.style.transform = ''; drag = false; };
  for (const [el, top] of [[sheet.querySelector('.lk-top'), true], [body, false]]) {
    el.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && !e.target.closest('.lk-close')) start(e.touches[0].clientY, top); else on = false; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (e.touches.length === 1 && move(e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
  const top = sheet.querySelector('.lk-top');
  top.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.target.closest('.lk-close')) return; start(e.clientY, true); top.setPointerCapture(e.pointerId); });
  top.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientY); });
  top.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') end(); });
}

// ---- Hors ligne : ne pas envoyer vers une appli jamais ouverte (page d'erreur du navigateur).
// Les 3 applis sont sur le même site : leurs caches sont visibles d'ici.
async function cachedApp(app) {
  try { const p = D.applis[app].chemin; return !!(await caches.match(p, { ignoreSearch: true }) || await caches.match(p + 'index.html', { ignoreSearch: true })); } catch { return false; }
}
function offlineGuard(e) {
  const a = e.target.closest('a[data-lk-to]'); if (!a || navigator.onLine !== false || !('caches' in window)) return;
  e.preventDefault(); e.stopPropagation();
  const app = a.dataset.lkTo, href = a.href;
  cachedApp(app).then((ok) => {
    if (ok) { location.href = href; return; }
    const msg = esc(D.applis[app].nom + ' n’est pas encore sur ce téléphone pour le mode hors ligne. Ouvre-la une fois avec Internet, puis ce lien marchera même sans réseau.');
    const box = a.parentElement.querySelector('.lk-off');
    if (box) { box.innerHTML = SVG(I.off, 18) + '<span>' + msg + '</span>'; box.hidden = false; } else alert(msg.replace(/&[a-z]+;/g, ' '));
  });
}

// ---- Pastille « Retour à … » : dans une bande collée sous la barre du haut, dans le flux normal.
// La bande pousse le contenu (elle ne se pose jamais sur un bouton) et reste visible en défilant,
// comme la barre du haut ; scroll-padding-top garde les cibles des liens sous la bande.
const RKEY = 'liens.retour.' + location.pathname;
let chipEl, barEl, padBefore = null;
export function placeRetour() {
  const h = document.querySelector(HEADER);
  const root = document.documentElement;
  if (!chipEl) {
    barEl?.remove(); barEl = null;
    if (padBefore !== null) { root.style.scrollPaddingTop = padBefore; padBefore = null; }
    return;
  }
  if (!barEl) { barEl = document.createElement('div'); barEl.className = 'lk-retour-bar'; }
  if (chipEl.parentElement !== barEl) barEl.append(chipEl);
  if (h) { if (h.nextElementSibling !== barEl) h.after(barEl); }
  else if (!barEl.isConnected) document.body.prepend(barEl);
  const top = h && /sticky|fixed/.test(getComputedStyle(h).position) ? h.offsetHeight : 0;
  barEl.style.top = top + 'px';
  if (h) { const bg = getComputedStyle(h).backgroundColor; if (bg && !/rgba?\(0, 0, 0, 0\)|transparent/.test(bg)) barEl.style.setProperty('--lk-bar-bg', bg); }
  if (padBefore === null) padBefore = root.style.scrollPaddingTop;
  root.style.scrollPaddingTop = (top + barEl.offsetHeight + 8) + 'px';
}
function readRetour() { try { const r = JSON.parse(sessionStorage.getItem(RKEY) || 'null'); return r && D.applis[r.de] && r.de !== APP ? r : null; } catch { return null; } }
function renderRetour() {
  const r = readRetour();
  if (!r) { chipEl?.remove(); chipEl = null; placeRetour(); return; }
  if (!chipEl) { chipEl = document.createElement('div'); chipEl.className = 'lk-retour'; }
  const ap = D.applis[r.de];
  chipEl.innerHTML = '<a class="lk-retour-a" data-lk-to="' + r.de + '" href="' + esc(urlTo(r.de, r.retour)) + '">' + SVG(I.back, 18) + '<span class="lk-ico lk-' + r.de + '">' + APP_ICON[r.de](18) + '</span><span>' + esc('Retour à ' + ap.court) + '</span></a><button type="button" class="lk-retour-x" aria-label="' + esc('Masquer le retour') + '">' + SVG(I.x, 18) + '</button><p class="lk-off" role="status" hidden></p>';
  chipEl.querySelector('.lk-retour-x').onclick = () => { try { sessionStorage.removeItem(RKEY); } catch { /* rien */ } chipEl.remove(); chipEl = null; placeRetour(); buzz(); };
  chipEl.querySelector('.lk-retour-a').addEventListener('click', () => { buzz(); if (navigator.onLine !== false) { try { sessionStorage.removeItem(RKEY); } catch { /* rien */ } } });
  placeRetour();
}
// À appeler à chaque arrivée par lien : mémorise ?de=…&retour=… et affiche la pastille.
export function noteRetour() {
  const { params } = parseHash();
  if (params.get('de') && D.applis[params.get('de')]) { try { sessionStorage.setItem(RKEY, JSON.stringify({ de: params.get('de'), retour: params.get('retour') || '' })); } catch { /* rien */ } }
  renderRetour();
}
// Mise en évidence d'un élément atteint par lien profond.
// Bas réel de ce qui reste collé en haut : barre du haut (si collante) + bande de retour, mesurés à chaque fois.
function stuckBottom() {
  const h = document.querySelector(HEADER);
  let b = h && /sticky|fixed/.test(getComputedStyle(h).position) ? h.offsetHeight : 0;
  if (barEl && barEl.isConnected) b += barEl.offsetHeight;
  return b;
}
export function highlight(el) {
  if (!el) return false;
  placeRetour();
  // La cible arrive juste sous la barre du haut et la bande de retour (hauteurs réelles, pas une valeur fixe).
  // Puis on revérifie : la mise en page peut encore bouger (rendu, polices, bande qui apparaît).
  let touched = false;
  const stop = () => { touched = true; };
  addEventListener('touchstart', stop, { once: true, passive: true });
  addEventListener('wheel', stop, { once: true, passive: true });
  addEventListener('keydown', stop, { once: true });
  // Marge de 8 px sous la bande, ou moins si l'élément d'avant est plus proche : il reste alors entièrement caché, jamais coupé.
  const offset = () => {
    const p = el.previousElementSibling;
    let g = 8;
    if (p) { const gp = el.getBoundingClientRect().top - p.getBoundingClientRect().bottom; if (gp >= 0 && gp < 8) g = gp; }
    return stuckBottom() + g;
  };
  // Si un bouton (même dans une autre colonne) serait coupé par le bas de la bande, on remonte un peu pour le montrer en entier.
  const revealCut = (y) => {
    const line0 = stuckBottom();
    const ctrls = [...document.querySelectorAll('a[href], button, summary, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((c) => !c.closest('dialog, .lk-retour-bar, [hidden]') && c.offsetParent !== null)
      .map((c) => { const r = c.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; });
    for (let i = 0; i < 4; i++) {
      const line = y + line0;
      const cut = ctrls.filter(([t, bt]) => t < line - 0.5 && bt > line + 0.5);
      if (!cut.length) break;
      y = Math.max(0, Math.min(...cut.map(([t]) => t)) - line0);
    }
    return y;
  };
  const place = (behavior) => {
    if (touched || !el.isConnected) return;
    const off = offset();
    const top = el.getBoundingClientRect().top;
    if (behavior === 'check' && top >= off - 1 && Math.abs(revealCut(Math.max(0, scrollY + top - off)) - scrollY) <= 2) return;
    if (behavior === 'check' && top > off && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) return; // bas de page : on ne peut pas monter plus
    scrollTo({ top: revealCut(Math.max(0, scrollY + top - off)), behavior: behavior === 'check' ? 'auto' : behavior });
  };
  place(reduced() ? 'auto' : 'smooth');
  for (const t of [450, 1000, 1800]) setTimeout(() => place('check'), t);
  el.classList.remove('lk-hl'); void el.offsetWidth; el.classList.add('lk-hl');
  setTimeout(() => el.classList.remove('lk-hl'), 2600);
  return true;
}

export function initLiens({ app, header = 'header' }) {
  APP = app; HEADER = header;
  sheet = document.createElement('dialog'); sheet.className = 'lk-sheet'; sheet.id = 'lk-sheet'; sheet.setAttribute('aria-labelledby', 'lk-t');
  sheet.innerHTML = '<div class="lk-top"><span class="lk-grip" aria-hidden="true"></span><button type="button" class="lk-close" aria-label="Fermer">' + SVG(I.x, 22) + '</button></div><div class="lk-body"></div>';
  document.body.append(sheet); body = sheet.querySelector('.lk-body');
  sheet.querySelector('.lk-close').addEventListener('click', closeLinks);
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeLinks(); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeLinks(); });
  sheet.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  sheet.addEventListener('close', () => { if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; });
  initSwipe();
  document.addEventListener('click', (e) => {
    if (e.target.closest('a[data-lk-to]')) { offlineGuard(e); return; }
    const b = e.target.closest('[data-lk], [data-lk-app]'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.lk) openLink(b.dataset.lk, b.dataset.lkFrom || '', b.dataset.lkList || ''); else openList(b.dataset.lkApp, b.dataset.lkFrom || '');
  }, true);
  addEventListener('resize', placeRetour);
  noteRetour();
}
