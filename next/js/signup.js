/* signup.js - Swordland sign-up on the site (VAL). Replaces the Google Forms for players; the forms stay as a backup.
   The answer goes to the Swordland web app (TEAMS_URL) as action=signup and is written in the same Players tab as the forms.
   Spam protection lives in the script (limits per name / per minute / new names, hidden field, minimum time, paused switch);
   here the page only checks the basics and shows the messages. Only the last answer is remembered in this browser (localStorage). */

const SU = { legion: -1, tele: 0, know: '', t0: Date.now(), busy: false, sugN: 0, sugTimer: null, done: null, sig: '', shown: false };
const SU_KEY = 'su_last';

function suEl(id) { return document.getElementById(id); }
function suLegions() { return registered && registered.legions ? registered.legions : []; }
function suActive() { return swAl === 'val' && !!TEAMS_URL && !teams; }
function suNum(lg) { const m = /(\d+)\s*$/.exec(String(lg.name || '')); return m ? parseInt(m[1], 10) : 0; }
function suLegionText(n) {
  const lg = suLegions().filter(function (x) { return suNum(x) === n; })[0];
  if (!lg) return t('legion', { n: n });
  return t('legion', { n: n }) + (lg.type ? ' · Swordland ' + lg.type : '') + (lg.hour ? ' · ' + lg.hour : '');
}
function suStore(v) { try { if (v) localStorage.setItem(SU_KEY, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(SU_KEY) || 'null'); } catch (e) { /* no storage */ } return null; }
function suCall(params) {
  const q = new URLSearchParams(params);
  return fetch(TEAMS_URL + (TEAMS_URL.indexOf('?') === -1 ? '?' : '&') + q.toString()).then(function (r) { return r.json(); });
}

/* ---- drawing ---- */
function suOpt(box, items, pick, cls) {
  box.textContent = '';
  items.forEach(function (it) {
    const b = el('button', cls + (it.on ? ' on' : ''));
    b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(!!it.on));
    if (cls === 'su-tile') {
      b.appendChild(el('span', 'r'));
      const d = el('span', 'tx'); d.appendChild(el('b', '', it.text)); if (it.sub) d.appendChild(el('small', '', it.sub)); b.appendChild(d);
    } else b.textContent = it.text;
    b.addEventListener('click', function () { pick(it.v); });
    box.appendChild(b);
  });
}
function suDraw() {
  const tiles = suLegions().map(function (lg) {
    const n = suNum(lg);
    return { v: n, on: SU.legion === n, text: t('legion', { n: n }) + (lg.type ? ' · Swordland ' + lg.type : ''), sub: lg.hour || '' };
  });
  tiles.push({ v: 0, on: SU.legion === 0, text: t('suNotPresent'), sub: '' });
  suOpt(suEl('su-legions'), tiles, function (v) { SU.legion = v; suDraw(); }, 'su-tile');
  suEl('su-more').hidden = SU.legion < 1;
  suOpt(suEl('su-teles'), [1, 2, 3, 4, 5].map(function (i) { return { v: i, on: SU.tele === i, text: t('suTele' + i) }; }), function (v) { SU.tele = v; suDraw(); }, 'su-chip');
  suOpt(suEl('su-know'), [{ v: 'y', on: SU.know === 'y', text: t('suYes') }, { v: 'n', on: SU.know === 'n', text: t('suNo') }], function (v) { SU.know = v; suDraw(); }, 'su-chip');
  suEl('su-squadbox').hidden = SU.know !== 'y';
  suDrawDone();
}
function suDrawDone() {
  const d = SU.done; if (!d) return;
  suEl('su-thanks').textContent = t(d.l === 0 ? 'suThanksNo' : 'suThanks', { name: d.name });
  const sum = suEl('su-sum'); sum.textContent = '';
  const row = function (k, v) { const r = el('div', ''); r.appendChild(el('span', '', k)); r.appendChild(el('b', '', v)); sum.appendChild(r); };
  row(t('suRowLegion'), d.l === 0 ? t('suNotPresent') : suLegionText(d.l));
  if (d.l > 0) {
    row(t('suRowTele'), t('suTele' + d.tele));
    if (d.squad > 0) row(t('suRowSquad'), String(Math.round(d.squad)).replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  }
  suEl('su-repl').hidden = !d.replaced;
}

/* ---- show / hide (called every time the Swordland data is refreshed) ---- */
function suSync() {
  const on = suActive(), box = suEl('su');
  if (!box) return;
  box.hidden = !on;
  suEl('sw-intro').hidden = on;
  const bk = suEl('su-bk');
  bk.hidden = swAl !== 'val';
  bk.classList.toggle('plain', !on);
  if (!on) { bk.open = true; return; }
  const lg = suLegions();
  const loadMsg = suEl('su-load');
  loadMsg.hidden = !!lg.length && !!registered;
  loadMsg.textContent = t(registered || !regMsgKey ? 'suLoading' : 'suNoLegions');
  if (!registered && regMsgKey) bk.open = true;
  const sig = JSON.stringify(lg.map(function (l) { return [l.name, l.type, l.hour]; }));
  const ready = !!registered && lg.length > 0;
  suEl('su-form').hidden = !ready || !!SU.done;
  suEl('su-done').hidden = !SU.done;
  if (ready && !SU.shown) { SU.shown = true; suPrefill(); SU.t0 = Date.now(); }
  if (sig !== SU.sig) { SU.sig = sig; if (SU.legion > 0 && !lg.some(function (l) { return suNum(l) === SU.legion; })) SU.legion = -1; }
  suDraw();
}
function suPrefill() {
  const last = suStore(); if (!last || suEl('su-name').value) return;
  suEl('su-name').value = String(last.name || '').slice(0, 24);
  if (last.l === 0 || suLegions().some(function (l) { return suNum(l) === last.l; })) SU.legion = last.l;
  SU.tele = last.tele >= 1 && last.tele <= 5 ? last.tele : 0;
  SU.know = last.know === 'y' || last.know === 'n' ? last.know : '';
  suEl('su-squad').value = last.squad ? String(last.squad) : '';
}

/* ---- name suggestions (names that registered before) ---- */
function suHideSug() { suEl('su-sug').hidden = true; }
suEl('su-name').addEventListener('input', function () {
  const v = suEl('su-name').value.trim(), n = ++SU.sugN;
  clearTimeout(SU.sugTimer);
  if (v.length < 2 || !TEAMS_URL) { suHideSug(); return; }
  SU.sugTimer = setTimeout(function () {
    suCall({ action: 'suggest', q: v }).then(function (res) {
      if (n !== SU.sugN || !res || !res.ok) return;
      const names = (res.names || []).filter(function (x) { return x.toLowerCase() !== v.toLowerCase(); });
      const box = suEl('su-sug'); box.textContent = '';
      names.slice(0, 5).forEach(function (nm) {
        const b = el('button', 'su-s'); b.type = 'button';
        b.appendChild(el('span', '', nm)); b.appendChild(el('small', '', t('suSugNote')));
        b.addEventListener('click', function () { suEl('su-name').value = nm; suHideSug(); });
        box.appendChild(b);
      });
      box.hidden = !names.length;
    }).catch(function () { suHideSug(); });
  }, 250);
});
document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#su-name, #su-sug')) suHideSug(); });

/* ---- sending ---- */
function suErr(text) { const e = suEl('su-err'); e.hidden = !text; e.textContent = text || ''; }
function suNameOk(v) {
  return v.length >= 2 && v.length <= 24 && !/^[=+\-@'"]/.test(v) && !/https?:|www\.|[<>{}\[\]\\|`]/i.test(v) && /[\p{L}\p{N}]/u.test(v);
}
suEl('su-form').addEventListener('submit', function (ev) {
  ev.preventDefault();
  if (SU.busy) return;
  const name = suEl('su-name').value.replace(/\s+/g, ' ').trim(), prev = suEl('su-prev').value.replace(/\s+/g, ' ').trim();
  if (!suNameOk(name) || (prev && !suNameOk(prev))) { suErr(t('suNameBad')); return; }
  if (SU.legion < 0) { suErr(t('suPickLegion')); return; }
  if (SU.legion > 0 && !SU.tele) { suErr(t('suPickTele')); return; }
  const squad = SU.legion > 0 && SU.know === 'y' ? suEl('su-squad').value.trim() : '';
  if (squad && !/^[\d.,]+\s*[kKmM]?$/.test(squad)) { suErr(t('suErr_bad_squad')); return; }
  suErr('');
  const btn = suEl('su-send');
  SU.busy = true; btn.disabled = true; btn.textContent = t('suSending');
  const params = { action: 'signup', name: name, l: String(SU.legion), ms: String(Date.now() - SU.t0), website: suEl('su-web').value };
  if (prev) params.prev = prev;
  if (SU.legion > 0) { params.tele = String(SU.tele); if (squad) params.squad = squad; }
  suCall(params).then(function (res) {
    if (res && res.ok) {
      const s = res.saved || {};
      SU.done = { name: name, l: SU.legion, tele: SU.tele, squad: s.squad || 0, replaced: !!res.replaced };
      suStore({ name: name, l: SU.legion, tele: SU.tele, know: SU.know, squad: squad });
      suSync(); window.scrollTo(0, 0);
      loadTeams();
    } else {
      const code = res && res.error;
      const known = ['closed', 'paused', 'too_fast', 'busy', 'busy_new', 'too_many', 'full', 'bad_squad', 'server'];
      suErr(code === 'bad_name' ? t('suNameBad') : code === 'bad_legion' ? t('suPickLegion') : code === 'bad_tele' ? t('suPickTele')
        : t('suErr_' + (known.indexOf(code) !== -1 ? code : 'server')));
      if (code === 'closed' || code === 'paused') loadTeams();
    }
  }).catch(function () { suErr(t('suErr_net')); })
    .then(function () { SU.busy = false; btn.disabled = false; btn.textContent = t('suSend'); });
});
suEl('su-change').addEventListener('click', function () {
  const d = SU.done; SU.done = null;
  if (d) { suEl('su-name').value = d.name; }
  SU.t0 = Date.now(); suSync();
  suEl('su-name').focus();
});
suEl('su-seereg').addEventListener('click', function () { const r = suEl('reg'); if (r && !r.hidden) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
LANG_HOOKS.push(function () { suSync(); if (SU.busy) suEl('su-send').textContent = t('suSending'); });
suSync();
