/* core.js - used by every part of the site: fallbacks for the config files, small helpers,
   the lists of form buttons and the page pictures. */

/* If config.js is missing or misnamed, the page still works (buttons, navigation) and shows a notice. */
if (typeof LINKS === 'undefined') { window.CONFIG_MISSING = true; window.LINKS = { kvk: {}, swordland: {} }; }
if (typeof POLL_URL === 'undefined') window.POLL_URL = '';
if (typeof TEAMS_URL === 'undefined') window.TEAMS_URL = '';
if (typeof TEAMS_URL_ICE === 'undefined') window.TEAMS_URL_ICE = '';   // ICE Swordland web app (new in config.js)
if (!LINKS.swordlandIce) LINKS.swordlandIce = {};                       // ICE Swordland forms (new in config.js)
if (typeof KVK_URL === 'undefined') window.KVK_URL = '';
if (typeof FLAME_URL === 'undefined') window.FLAME_URL = '';
if (typeof FTEST_URL === 'undefined') window.FTEST_URL = '';   // Formation Tests web app (new in config.js)
if (typeof SCHEDULE_URL === 'undefined') window.SCHEDULE_URL = '';   // VAL Schedule web app (new in config.js)

/* Small helpers */
function norm(s) { return String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); }   // names compared without case, spaces or symbols
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

/* A list of big buttons that open a form. items = [{ key, nameKey, noteKey, goKey, cls }] (texts come from lang/*.js); language tiles use { code, name, go } as they are (native names), links come from LINKS[event][key]. */
function renderList(event, items) {
  const ul = document.getElementById('list-' + event);
  items.forEach(function (it) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = (it.code ? 'tile' : 'btn') + (it.cls ? ' ' + it.cls : '');
    if (it.picture) a.setAttribute('data-picture', it.picture);
    a.setAttribute('data-key', it.key); a.setAttribute('data-go-text', it.go);
    const url = LINKS[event][it.key];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.setAttribute('aria-disabled', 'true'); }
    if (it.code) {   // small tile (code + name), used for the language row
      a.appendChild(el('span', 'code', it.code)); a.appendChild(el('small', '', it.name));
      a.setAttribute('aria-label', it.name);
      const g0 = el('span', 'go', url ? it.go : '…'); a.appendChild(g0);
      li.appendChild(a); ul.appendChild(li); return;
    }
    const left = document.createElement('span');
    const nm = el('span', '', t(it.nameKey)); nm.setAttribute('data-i18n', it.nameKey); left.appendChild(nm);
    if (it.noteKey) { const s = el('small', '', t(it.noteKey)); s.setAttribute('data-i18n', it.noteKey); left.appendChild(s); }
    const g = document.createElement('span');
    g.className = 'go';
    g.textContent = url ? t(it.goKey) : '…';
    a.appendChild(left); a.appendChild(g);
    li.appendChild(a); ul.appendChild(li);
  });
}

/* Page pictures. They come from config-images.js (IMAGES). A page without its own picture uses its parent's, then "default". */
const DEFAULT_IMAGES = { default: { file: 'images/kingshot.jpg', ratio: '2172 / 724' } };
const IMAGE_PARENT = { plan: 'swordland', flamereg: 'flame', flameplan: 'flame' };
const imageSizes = {};   // natural ratio of each picture, found once loaded

function imageEntry(view) {
  const set = (typeof IMAGES !== 'undefined' && IMAGES) ? IMAGES : DEFAULT_IMAGES;
  let e = set[view] || set[IMAGE_PARENT[view]] || set['default'] || DEFAULT_IMAGES['default'];
  if (typeof e === 'string') e = { file: e };
  return e;
}
function applyImages(view) {
  const e = imageEntry(view), root = document.documentElement.style;
  const url = new URL(e.file, document.baseURI).href;
  root.setProperty('--art', 'url("' + url + '")');
  root.setProperty('--hero-focus', e.focus || 'center');
  if (e.bg) root.setProperty('--bgart', 'url("' + new URL(e.bg, document.baseURI).href + '")'); else root.removeProperty('--bgart');   // optional separate page background
  // Banner shape: "ratio" in config-images.js (width / height), otherwise the picture's own shape.
  if (e.ratio) { root.setProperty('--hero-ratio', e.ratio); return; }
  if (imageSizes[url]) { root.setProperty('--hero-ratio', imageSizes[url]); return; }
  const img = new Image();
  img.onload = function () { imageSizes[url] = img.naturalWidth + ' / ' + img.naturalHeight; if (imageEntry(document.body.getAttribute('data-view') || 'home') === e) root.setProperty('--hero-ratio', imageSizes[url]); };
  img.src = url;
}

/* Buttons that are a picture (ICE, VAL on the first page). The pictures come from IMAGES.buttons in config-images.js.
   A button without a picture there stays a normal text button. */
function refreshButtonAlts() {   // after a language change the picture buttons get the new text as their alt/label
  document.querySelectorAll('.imgbtn').forEach(function (b) {
    const clone = b.cloneNode(true); const im = clone.querySelector('img.btnpic'); if (im) im.remove();
    const text = clone.textContent.replace(/\s+/g, ' ').trim();
    const img = b.querySelector('img.btnpic'); if (img) img.alt = text;
    b.setAttribute('aria-label', text);
  });
}
function applyButtonPictures() {
  const set = (typeof IMAGES !== 'undefined' && IMAGES && IMAGES.buttons) ? IMAGES.buttons : {};
  document.querySelectorAll('[data-picture]').forEach(function (b) {
    const file = set[b.getAttribute('data-picture')];
    if (!file || b.querySelector('img.btnpic')) return;
    const text = b.textContent.replace(/\s+/g, ' ').trim();
    const img = document.createElement('img');
    img.className = 'btnpic'; img.alt = text; img.src = file; img.draggable = false;
    img.onerror = function () { img.remove(); b.classList.remove('imgbtn'); };   // picture missing: show the text button
    b.classList.add('imgbtn');
    b.insertBefore(img, b.firstChild);
    b.setAttribute('aria-label', text);
  });
}
