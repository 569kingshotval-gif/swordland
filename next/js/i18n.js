/* i18n.js - languages. The player picks a language once (buttons at the top of every page);
   it is remembered on this phone and applies to all pages. Texts live in lang/xx.js (I18N_LANG.xx = {key: text}).
   A missing text in a language falls back to English, so the site never shows an empty label. */
const LANGS = ['en', 'it', 'es', 'de', 'th', 'zh', 'ar'];
const RTL_LANGS = ['ar'];
let LANG = 'en';
const LANG_HOOKS = [];   // functions that redraw dynamic parts after a language change (each part registers its own)

/* t('key', {n: 3}) - the text in the current language; {n} placeholders are filled from vars. */
function t(key, vars) {
  const d = (window.I18N_LANG && I18N_LANG[LANG]) || {}, en = (window.I18N_LANG && I18N_LANG.en) || {};
  let s = d[key] != null ? d[key] : (en[key] != null ? en[key] : key);
  if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  return s;
}

function detectLang() {
  let l = '';
  try { l = new URLSearchParams(location.search).get('lang') || ''; } catch (e) { /* ignore */ }
  if (LANGS.indexOf(l) === -1) { try { l = localStorage.getItem('lang') || ''; } catch (e) { l = ''; } }
  if (LANGS.indexOf(l) === -1) {
    const nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
    l = 'en';
    for (let i = 0; i < nav.length; i++) { const c = String(nav[i]).toLowerCase().slice(0, 2); if (LANGS.indexOf(c) !== -1) { l = c; break; } }
  }
  return l;
}

/* Static texts: data-i18n="key" (text), data-i18n-attr="placeholder:key;aria-label:key2" (attributes). */
function applyI18n() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = RTL_LANGS.indexOf(LANG) !== -1 ? 'rtl' : 'ltr';
  document.title = t('pageTitle');
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (e) { e.textContent = t(e.getAttribute('data-i18n')); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-attr]'), function (e) {
    e.getAttribute('data-i18n-attr').split(';').forEach(function (p) { const kv = p.split(':'); if (kv.length === 2) e.setAttribute(kv[0].trim(), t(kv[1].trim())); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.langbar button'), function (b) {
    const on = b.getAttribute('data-l') === LANG; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  });
}

function setLang(l, save) {
  if (LANGS.indexOf(l) === -1) l = 'en';
  LANG = l;
  if (save) { try { localStorage.setItem('lang', l); } catch (e) { /* private mode: still works for this visit */ } }
  applyI18n();
  LANG_HOOKS.forEach(function (f) { try { f(); } catch (e) { /* one broken part must not stop the others */ } });
}

document.addEventListener('click', function (e) {
  const b = e.target.closest('.langbar button');
  if (b) setLang(b.getAttribute('data-l'), true);
});
LANG = detectLang();
