/* swadmin.js - Swordland leadership panel (VAL only): week settings, players' power, build teams, plan, publish, new week.
   Everything is saved in the Google Sheet by the Swordland script; the code is checked by the script (TEAMS_URL in config.js). */
let saCode = '', saState = null, saPlayers = null, saEdited = {}, saLegionsKey = '';

function saCall(params) {
  if (!TEAMS_URL) return Promise.reject(new Error('not configured'));
  const q = new URLSearchParams(params); q.set('code', saCode); q.set('_', String(Date.now()));
  return fetch(TEAMS_URL + (TEAMS_URL.indexOf('?') === -1 ? '?' : '&') + q.toString()).then(function (r) { return r.json(); });
}
function saMsg(text, kind, id) { const m = document.getElementById(id || 'sa-msg'); m.hidden = !text; m.className = 'fl-msg' + (kind ? ' ' + kind : ''); m.textContent = text || ''; }
const SA_ERR = { no_players: 'swErrNoPlayers', no_teams: 'swErrNoTeams', no_legions: 'swErrNoLegions', too_big: 'swErrTooBig', bad_number: 'swErrNumber', no_legion: 'swErrLegion', bad_legions: 'swErrLegion' };
function saErr(code) { return SA_ERR[code] ? t(SA_ERR[code]) : errText(code); }
function saBusy(on) { Array.prototype.forEach.call(document.querySelectorAll('#sa-on button'), function (b) { b.disabled = on; }); }
function saNum(id) { return document.getElementById(id).value; }

function syncSwAdmin(al) { document.getElementById('sa-wrap').hidden = al === 'ice'; }

function drawLegions() {
  const box = document.getElementById('sa-legions'); box.textContent = '';
  const st = saState.settings;
  [0, 1].forEach(function (i) {
    const d = el('div', 'sa-lg'); d.appendChild(el('h4', '', t('legion', { n: i + 1 })));
    const sel = document.createElement('select'); sel.id = 'sa-type' + i; sel.setAttribute('aria-label', t('swPlayingQ'));
    [['Summit', t('swSummit')], ['Showdown', t('swShowdown')], ['Not playing', t('swNotPlaying')]].forEach(function (o) { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
    sel.value = st.types[i] || 'Summit'; d.appendChild(sel);
    const h = document.createElement('input'); h.type = 'text'; h.id = 'sa-hour' + i; h.placeholder = t('swHour'); h.setAttribute('aria-label', t('swHour')); h.value = String(st.hours[i] || '').replace(/\s*UTC$/i, ''); h.maxLength = 30; d.appendChild(h);
    const o = document.createElement('input'); o.type = 'text'; o.id = 'sa-opp' + i; o.placeholder = t('swOpp'); o.setAttribute('aria-label', t('swOpp')); o.inputMode = 'numeric'; o.value = st.opp[i] ? String(st.opp[i]) : ''; d.appendChild(o);
    box.appendChild(d);
  });
  const mode = document.getElementById('sa-mode'); mode.textContent = '';
  [['Auto', t('swModeAuto')], ['Plan A', t('swModeA')], ['Plan B', t('swModeB')]].forEach(function (o) { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; mode.appendChild(op); });
  mode.value = st.mode === 'A' ? 'Plan A' : st.mode === 'B' ? 'Plan B' : 'Auto';
}
function saLegionsNow() { return { types: [saValue('sa-type0'), saValue('sa-type1')], hours: [saValue('sa-hour0'), saValue('sa-hour1')] }; }
function saValue(id) { const e = document.getElementById(id); return e ? e.value : ''; }

function drawInfo() {
  const s = saState;
  document.getElementById('sa-info').textContent = t('swRegCount', { a: s.registered[0], b: s.registered[1] }) + ' · ' + (s.published ? t('swPublishedNow', { t: s.stamp }) : t('swNotPublished'));
  document.getElementById('sa-nopower').textContent = t('swNoPowerN', { n: s.noPower });
  const pt = document.getElementById('sa-plantext'); pt.hidden = !s.plan.length; pt.textContent = s.plan.join('\n');
}
function applySaState(res, redrawForm) {
  saState = res;
  const st = res.settings;
  if (redrawForm) {
    drawLegions();
    document.getElementById('sa-event').value = st.event || '';
    document.getElementById('sa-thresh').value = st.thresh;
    [['teams', 'teams'], ['strike', 'strike'], ['carts', 'carts'], ['active', 'active'], ['subs', 'subs'], ['regmin', 'regMin'], ['topmin', 'topMin'], ['bmin', 'bMin']].forEach(function (x) { document.getElementById('sa-' + x[0]).value = st[x[1]]; });
    saLegionsKey = JSON.stringify(saLegionsNow());
  }
  drawInfo();
  if (typeof ssSync === 'function') ssSync();
}
function saLoad(extra) {
  return saCall(Object.assign({ action: 'state' }, extra || {})).then(function (res) {
    if (res && res.ok && res.settings) { applySaState(res, true); return res; }
    saMsg(res && res.ok ? t('swErrOld') : saErr(res && res.error), 'err'); return null;
  });
}
function saDo(params, okKey, redrawForm) {
  saBusy(true); saMsg('');
  return saCall(params).then(function (res) {
    if (res && res.ok && res.settings) { applySaState(res, redrawForm !== false); if (okKey) saMsg(t(okKey), 'ok'); if (typeof loadTeams === 'function') loadTeams(); return res; }
    saMsg(res && res.ok ? t('swErrOld') : saErr(res && res.error), 'err'); return null;
  }).catch(function () { saMsg(errText('server'), 'err'); }).then(function (r) { saBusy(false); return r; });
}

/* players' power */
function drawPlayers() {
  const box = document.getElementById('sa-plist'); box.textContent = '';
  if (!saPlayers) return;
  const q = norm(document.getElementById('sa-pq').value), none = document.getElementById('sa-pnone').checked;
  let n = 0;
  saPlayers.forEach(function (p) {
    if (q && norm(p.n).indexOf(q) === -1) return;
    const cur = saEdited[p.n] !== undefined ? saEdited[p.n] : (p.p || '');
    if (none && (p.p || String(cur).trim())) return;
    if (++n > 150) return;
    const row = el('div', 'sa-prow'); const left = el('div'); left.appendChild(el('div', 'nm', p.n));
    left.appendChild(el('div', 'meta', (p.l ? t('legion', { n: p.l }) : '–') + (p.sq && !p.p ? ' · ' + p.sq : '')));
    row.appendChild(left);
    const inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.value = cur ? String(cur) : ''; inp.setAttribute('aria-label', p.n);
    inp.addEventListener('input', function () { saEdited[p.n] = inp.value; });
    row.appendChild(inp); box.appendChild(row);
  });
}
function saLoadPlayers() {
  return saCall({ action: 'players' }).then(function (res) { if (res && res.ok && res.players) { saPlayers = res.players; saEdited = {}; drawPlayers(); } });
}

/* unlock */
document.getElementById('sa-toggle').addEventListener('click', function () {
  const f = document.getElementById('sa-form'); f.hidden = !f.hidden; if (!f.hidden) document.getElementById('sa-code').focus();
});
document.getElementById('sa-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const code = document.getElementById('sa-code').value, btn = document.getElementById('sa-btn');
  if (!code) return;
  if (!TEAMS_URL) { saMsg(t('regNotSet', { key: 'TEAMS_URL' }), 'err', 'sa-lmsg'); return; }
  btn.disabled = true; saMsg(t('checking'), '', 'sa-lmsg'); saCode = code;
  saLoad().then(function (res) {
    if (res) {
      document.getElementById('sa-code').value = ''; saMsg('', '', 'sa-lmsg');
      document.getElementById('sa-on').hidden = false; document.getElementById('sa-toggle').hidden = true; document.getElementById('sa-form').hidden = true;
      saLoadPlayers();
    } else { saMsg(document.getElementById('sa-msg').textContent, 'err', 'sa-lmsg'); saMsg('', '', 'sa-msg'); saCode = ''; }
  }).catch(function () { saCode = ''; saMsg(errText('server'), 'err', 'sa-lmsg'); }).then(function () { btn.disabled = false; });
});
document.getElementById('sa-lock').addEventListener('click', function () {
  saCode = ''; saState = null; saPlayers = null; saEdited = {};
  document.getElementById('sa-on').hidden = true; document.getElementById('sa-toggle').hidden = false; saMsg('');
});

/* save settings (the legions and the forms are updated only when they changed) */
document.getElementById('sa-save-settings').addEventListener('click', function () {
  const settings = {
    event: saNum('sa-event'), opp: [saValue('sa-opp0'), saValue('sa-opp1')], mode: saValue('sa-mode'), thresh: saNum('sa-thresh'),
    teams: saNum('sa-teams'), strike: saNum('sa-strike'), carts: saNum('sa-carts'), active: saNum('sa-active'), subs: saNum('sa-subs'),
    regMin: saNum('sa-regmin'), topMin: saNum('sa-topmin'), bMin: saNum('sa-bmin')
  };
  const lg = saLegionsNow(), key = JSON.stringify(lg);
  const params = { action: 'setsettings', settings: JSON.stringify(settings) };
  if (key !== saLegionsKey) params.legions = key;
  saDo(params, 'swSaved', true);
});
document.getElementById('sa-pq').addEventListener('input', drawPlayers);
document.getElementById('sa-pnone').addEventListener('change', drawPlayers);
document.getElementById('sa-save-power').addEventListener('click', function () {
  const list = Object.keys(saEdited).map(function (n) { return { n: n, p: saEdited[n] }; });
  if (!list.length) { saMsg(t('swPowerSaved'), 'ok'); return; }
  saDo({ action: 'setpower', list: JSON.stringify(list) }, 'swPowerSaved', false).then(function (r) { if (r) saLoadPlayers(); });
});
document.getElementById('sa-build').addEventListener('click', function () {
  const keep = saState && saState.teamsBuilt ? window.confirm(t('swKeepLeads')) : false;
  saDo({ action: 'build', keepleads: keep ? '1' : '0' }, 'swBuilt', false);
});
document.getElementById('sa-plan').addEventListener('click', function () { saDo({ action: 'plan' }, 'swPlanDone', false); });
document.getElementById('sa-publish').addEventListener('click', function () { saDo({ action: 'publish' }, 'swPublished', false); });
document.getElementById('sa-unpublish').addEventListener('click', function () { saDo({ action: 'unpublish' }, 'swUnpublished', false); });
document.getElementById('sa-new').addEventListener('click', function () {
  if (!window.confirm(t('swNewConfirm'))) return;
  saDo({ action: 'newevent', finished: saNum('sa-finished'), next: saNum('sa-next') }, 'swNewDone', true).then(function (r) { if (r) { saLoadPlayers(); document.getElementById('sa-finished').value = ''; document.getElementById('sa-next').value = ''; } });
});
LANG_HOOKS.push(function () { if (saState) { applySaState(saState, true); drawPlayers(); } });
