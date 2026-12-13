/* swsetup.js - Swordland leadership (VAL only): choose which team hits which building, who the rally leads are, and notes per plan.
   Uses the same leadership code as swadmin.js (checked by the script, never stored here). */
let ssData = null, ssNotes = {}, ssTab = 'b', ssLg = 0, ssPlan = 'A', ssLoading = false;
const SS_NOTE_MAX = 400, SS_GEN = '(General)';

function ssSync() {
  const card = document.getElementById('sa-setup');
  const on = !!(saState && saState.teamsBuilt);
  card.hidden = !on;
  if (!on) { ssData = null; return; }
  if (!ssData && !ssLoading) ssLoad(); else ssDraw();
}
function ssLoad() {
  ssLoading = true;
  return saCall({ action: 'setup' }).then(function (res) {
    if (res && res.ok && res.legions) {
      ssData = res; ssNotes = JSON.parse(JSON.stringify(res.notes || {}));
      if (ssLg >= res.legions.length) ssLg = 0;
      ssDraw();
    } else { ssData = null; ssDraw(res && res.error === 'no_teams' ? 'ssNoTeams' : null, res); }
  }).catch(function () { ssData = null; saMsg(errText('server'), 'err'); }).then(function () { ssLoading = false; });
}
function ssDraw(emptyKey, res) {
  const body = document.getElementById('ss-body'); body.textContent = '';
  const tabs = document.getElementById('ss-tabs'), legs = document.getElementById('ss-legions'), plans = document.getElementById('ss-plans');
  tabs.textContent = ''; legs.textContent = ''; plans.textContent = '';
  if (!ssData) { body.appendChild(el('p', 'fl-hint', emptyKey ? t(emptyKey) : t('loading'))); return; }
  [['b', 'ssTabB'], ['l', 'ssTabL'], ['n', 'ssTabN']].forEach(function (x) {
    const b = el('button', '', t(x[1])); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(ssTab === x[0]));
    b.addEventListener('click', function () { ssTab = x[0]; saMsg(''); ssDraw(); }); tabs.appendChild(b);
  });
  ssData.legions.forEach(function (lg, i) {
    const b = el('button', '', lgName(lg.name)); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === ssLg));
    b.addEventListener('click', function () { ssLg = i; saMsg(''); ssDraw(); }); legs.appendChild(b);
  });
  plans.hidden = ssTab === 'l';
  ['A', 'B'].forEach(function (p) {
    const b = el('button', '', t('planBtn', { p: p })); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(p === ssPlan));
    b.addEventListener('click', function () { ssPlan = p; saMsg(''); ssDraw(); }); plans.appendChild(b);
  });
  if (ssTab === 'b') ssDrawBuildings(body); else if (ssTab === 'l') ssDrawLeads(body); else ssDrawNotes(body);
}
function ssGroupLabel(g) { return g.g === 'Strike' ? t('ssStrike') : g.g; }
function ssBtn(txt, id, fn) { const b = el('button', 'fl-send', txt); b.type = 'button'; b.id = id; b.addEventListener('click', fn); return b; }

/* buildings: one row per building, one chip per team */
function ssDrawBuildings(body) {
  const lg = ssData.legions[ssLg], isB = ssPlan === 'B';
  const names = isB ? ssData.buildingsB : ssData.buildingsA, key = isB ? 'b' : 'a';
  body.appendChild(el('p', 'fl-hint', t('ssBldHelp')));
  const sum = el('div', 'ss-sum'); body.appendChild(sum);
  if (isB) body.appendChild(el('p', 'fl-hint', t('ssSwordB')));
  const rows = el('div', 'ss-rows'); body.appendChild(rows);
  let one = 0, check = 0, total = 0;
  const redrawSum = function () { sum.textContent = ''; sum.appendChild(el('span', 'ss-pill', t('ssSumN', { n: total }))); sum.appendChild(el('span', 'ss-pill ok', t('ssSumOne', { n: one }))); if (check) sum.appendChild(el('span', 'ss-pill warn', t('ssSumCheck', { n: check }))); };
  const rowEls = [];
  names.forEach(function (bn, bi) {
    if (isB && bn === 'Swordshrine') return;
    total++;
    const row = el('div', 'ss-row'); row.appendChild(el('div', 'ss-bn', bn));
    const chips = el('div', 'ss-tc'), st = el('div', 'ss-st');
    lg.groups.forEach(function (g) {
      const c = el('button', 'ss-c' + (g[key][bi] ? ' on' : ''), ssGroupLabel(g)); c.type = 'button'; c.setAttribute('aria-pressed', String(!!g[key][bi]));
      c.addEventListener('click', function () { g[key][bi] = !g[key][bi]; ssRecount(); c.className = 'ss-c' + (g[key][bi] ? ' on' : ''); c.setAttribute('aria-pressed', String(!!g[key][bi])); upd(); });
      chips.appendChild(c);
    });
    const upd = function () {
      const n = lg.groups.filter(function (g) { return g[key][bi]; }).length;
      row.className = 'ss-row ' + (n === 1 ? 'ok' : 'warn');
      st.textContent = n === 1 ? t('ssTeam1') : n === 0 ? t('ssNobody') : t('ssTeamsN', { n: n });
    };
    rowEls.push({ bi: bi, upd: upd });
    row.appendChild(chips); row.appendChild(st); rows.appendChild(row); upd();
  });
  function ssRecount() {
    one = 0; check = 0;
    rowEls.forEach(function (r) { const n = lg.groups.filter(function (g) { return g[key][r.bi]; }).length; if (n === 1) one++; else check++; });
    redrawSum();
  }
  ssRecount();
  body.appendChild(ssBtn(t('ssSaveB'), 'ss-save-b', function () {
    const data = {}; lg.groups.forEach(function (g) { data[g.g] = g[key].slice(); });
    ssSave({ action: 'savebuildings', legion: lg.name, plan: ssPlan, data: JSON.stringify(data) }, 'ssSavedPub');
  }));
}

/* rally leads: tap a player */
function ssDrawLeads(body) {
  const lg = ssData.legions[ssLg];
  body.appendChild(el('p', 'fl-hint', t('ssLeadHelp')));
  lg.groups.forEach(function (g) {
    const box = el('div', 'ss-team'); box.appendChild(el('h4', '', ssGroupLabel(g)));
    const wrap = el('div', 'ss-pl');
    g.members.forEach(function (m) {
      const b = el('button', 'ss-c' + (m.lead ? ' on' : ''), m.n); b.type = 'button'; b.setAttribute('aria-pressed', String(!!m.lead));
      b.addEventListener('click', function () { m.lead = !m.lead; b.className = 'ss-c' + (m.lead ? ' on' : ''); b.setAttribute('aria-pressed', String(m.lead)); });
      wrap.appendChild(b);
    });
    box.appendChild(wrap); body.appendChild(box);
  });
  body.appendChild(ssBtn(t('ssSaveL'), 'ss-save-l', function () {
    const leads = []; lg.groups.forEach(function (g) { g.members.forEach(function (m) { if (m.lead) leads.push(m.n); }); });
    ssSave({ action: 'saveleads', legion: lg.name, leads: JSON.stringify(leads) }, 'ssSavedPub');
  }));
}

/* notes: general + one per team, separate for Plan A and Plan B */
function ssNoteGet(l, p, g) { return ((ssNotes[l] || {})[p] || {})[g] || ''; }
function ssNoteSet(l, p, g, v) { ssNotes[l] = ssNotes[l] || {}; ssNotes[l][p] = ssNotes[l][p] || {}; ssNotes[l][p][g] = v; }
function ssDrawNotes(body) {
  const lg = ssData.legions[ssLg];
  body.appendChild(el('p', 'fl-hint', t('ssNoteHelp')));
  const fields = [{ g: SS_GEN, label: t('ssNoteGen') }].concat(lg.groups.map(function (g) { return { g: g.g, label: ssGroupLabel(g) }; }));
  fields.forEach(function (f) {
    const w = el('div', 'ss-note'); const id = 'ss-n-' + f.g.replace(/\W+/g, '');
    const lab = el('label', '', f.label); lab.htmlFor = id; w.appendChild(lab);
    const ta = document.createElement('textarea'); ta.id = id; ta.maxLength = SS_NOTE_MAX; ta.rows = 3; ta.placeholder = t('ssNotePh'); ta.value = ssNoteGet(lg.name, ssPlan, f.g);
    const cnt = el('small', 'ss-cnt', ta.value.length + '/' + SS_NOTE_MAX);
    ta.addEventListener('input', function () { ssNoteSet(lg.name, ssPlan, f.g, ta.value); cnt.textContent = ta.value.length + '/' + SS_NOTE_MAX; });
    w.appendChild(ta); w.appendChild(cnt); body.appendChild(w);
  });
  body.appendChild(ssBtn(t('ssSaveN'), 'ss-save-n', function () {
    const list = fields.map(function (f) { return { l: lg.name, p: ssPlan, g: f.g, t: ssNoteGet(lg.name, ssPlan, f.g).trim() }; });
    ssSave({ action: 'savenotes', notes: JSON.stringify(list) }, 'ssSavedN');
  }));
}

/* the local drafts stay as they are after a save, so unsaved work in another tab is never lost */
function ssSave(params, okKey) {
  saBusy(true); saMsg('');
  saCall(params).then(function (res) {
    if (res && res.ok) { saMsg(t(okKey), 'ok'); if (okKey === 'ssSavedPub' && typeof loadTeams === 'function') loadTeams(); }
    else saMsg(saErr(res && res.error), 'err');
  }).catch(function () { saMsg(errText('server'), 'err'); }).then(function () { saBusy(false); });
}
['sa-build', 'sa-new'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { ssData = null; }); });
document.getElementById('sa-lock').addEventListener('click', function () { ssData = null; ssNotes = {}; document.getElementById('sa-setup').hidden = true; });
LANG_HOOKS.push(function () { if (saState && saState.teamsBuilt) ssDraw(); });
