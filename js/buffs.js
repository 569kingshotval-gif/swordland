/* buffs.js - Buffs Poll (VAL): vote box, numbered list, leadership ticks for who travelled.
   Data comes from the Buffs Poll web app (POLL_URL in config.js). */

/* ---------------- Buffs Poll ---------------- */
const ERRORS = {   // server error code -> text key in lang/*.js
  closed: 'err_closed', empty: 'err_empty', too_long: 'err_too_long', full: 'err_full', no_poll: 'err_no_poll',
  bad_code: 'err_bad_code', locked: 'err_locked', no_code: 'err_no_code', server: 'err_server', too_many: 'err_too_many', old_script: 'err_old_script', duplicate: 'err_duplicate', not_found: 'err_not_found'
};
function errText(code, vars) { return t(ERRORS[code] || ERRORS.server, vars); }
let pollTimer = null;
let leadCode = '';      // kept in memory only, never stored
let dirty = false;      // leadership ticked something that is not saved yet
let current = null;     // last list from the server

function pollCall(params) {
  if (!POLL_URL) return Promise.reject(new Error('not configured'));
  const q = new URLSearchParams(params);
  q.set('_', String(Date.now()));
  return fetch(POLL_URL + (POLL_URL.indexOf('?') === -1 ? '?' : '&') + q.toString()).then(function (r) { return r.json(); });
}

function setMsg(id, text, kind) {
  const m = document.getElementById(id);
  m.textContent = text || '';
  m.className = 'msg' + (kind ? ' ' + kind : '');
}

let stateShown = false;
/* The Vote button and the name box are disabled while the poll is closed (Friday 01:00 UTC to Monday 00:00 UTC,
   or closed by leadership) and as soon as all the votes of the week are taken (7, or 5 in a busy week). */
function applyOpen(res) {
  const closed = res.open === false;
  const full = !closed && res.full === true;
  document.getElementById('vote-btn').disabled = closed || full || !POLL_URL;
  document.getElementById('vote-name').disabled = closed || full;
  if (res.week === 'none') { setMsg('vote-msg', t('bwNoneMsg'), 'warn'); stateShown = true; }
  else if (closed) { setMsg('vote-msg', errText('closed'), 'err'); stateShown = true; }
  else if (full) { setMsg('vote-msg', t('votesFull', { n: res.limit }), 'warn'); stateShown = true; }
  else if (stateShown) { setMsg('vote-msg', ''); stateShown = false; }
}

function renderVotes(res) {
  const box = document.getElementById('vote-list');
  box.textContent = '';
  const count = document.getElementById('vote-count');
  if (!res || !res.ok || !Array.isArray(res.names) || typeof res.open !== 'boolean') {
    // No valid answer from the Buffs Poll web app: voting stays closed until the server says it is open.
    count.textContent = '';
    document.getElementById('vote-btn').disabled = true;
    document.getElementById('vote-name').disabled = true;
    const p = document.createElement('p'); p.className = 'empty';
    p.textContent = !POLL_URL ? t('pollNotSet')
      : (res && res.ok ? t('pollWrongUrl') : t('pollFail'));
    box.appendChild(p); return;
  }
  current = res;
  dirty = false;
  applyOpen(res);
  drawWeek();
  count.textContent = res.limit ? t('votesOf', { n: res.count, m: res.limit }) : (res.count === 1 ? t('votes1') : t('votesN', { n: res.count }));
  if (!res.names.length) {
    const p = document.createElement('p'); p.className = 'empty'; p.textContent = t('noVotes'); box.appendChild(p); return;
  }
  const tbl = document.createElement('table');
  res.names.forEach(function (n, i) {
    const tr = document.createElement('tr');
    const a = document.createElement('td'); a.className = 'n'; a.textContent = String(i + 1);
    const b = document.createElement('td');
    if (leadCode) { b.appendChild(nameCell(n.name)); } else b.textContent = n.name;
    const c = document.createElement('td'); c.className = 't';
    if (leadCode) {
      const lab = document.createElement('label'); lab.className = 'chk';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!n.travel; cb.setAttribute('data-name', n.name);
      cb.addEventListener('change', function () { dirty = true; });
      lab.appendChild(cb); lab.appendChild(document.createTextNode(t('travelled')));
      c.appendChild(lab);
    } else if (n.travel) {
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = t('travelledTag'); c.appendChild(tag);
    }
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); tbl.appendChild(tr);
  });
  box.appendChild(tbl);
}

/* Leadership: change a name (typing mistake) or remove it from this week's list */
function nameCell(name) {
  const w = document.createElement('div'); w.className = 'namecell';
  const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = name; w.appendChild(nm);
  const act = document.createElement('div'); act.className = 'nameact';
  const ed = document.createElement('button'); ed.type = 'button'; ed.className = 'linkbtn'; ed.textContent = t('nmEdit');
  const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'linkbtn'; rm.textContent = t('nmRemove');
  ed.addEventListener('click', function () { startRename(w, name); });
  rm.addEventListener('click', function () { removeName(name); });
  act.appendChild(ed); act.appendChild(rm); w.appendChild(act);
  return w;
}
function startRename(w, name) {
  dirty = true;   // keeps the 30 second refresh from erasing what is being typed
  w.textContent = '';
  const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 40; inp.value = name; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
  inp.setAttribute('aria-label', t('nmEdit'));
  const act = document.createElement('div'); act.className = 'nameact';
  const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'linkbtn'; ok.textContent = t('nmSave');
  const no = document.createElement('button'); no.type = 'button'; no.className = 'linkbtn'; no.textContent = t('nmCancel');
  const done = function () { dirty = false; if (current) renderVotes(current); };
  no.addEventListener('click', done);
  const save = function () {
    const to = inp.value.trim();
    if (!to || to === name) { done(); return; }
    ok.disabled = true; setMsg('lead-msg', t('saving'));
    pollCall({ action: 'rename', code: leadCode, from: name, to: to }).then(function (res) {
      if (res && res.ok) { setMsg('lead-msg', t('saved'), 'ok'); renderVotes(res); }
      else { setMsg('lead-msg', errText(res && res.error), 'err'); ok.disabled = false; }
    }).catch(function () { setMsg('lead-msg', errText('server'), 'err'); ok.disabled = false; });
  };
  ok.addEventListener('click', save);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } else if (e.key === 'Escape') done(); });
  act.appendChild(ok); act.appendChild(no); w.appendChild(inp); w.appendChild(act); inp.focus(); inp.select();
}
function removeName(name) {
  if (!window.confirm(t('nmRemoveAsk', { name: name }))) return;
  setMsg('lead-msg', t('saving'));
  pollCall({ action: 'remove', code: leadCode, name: name }).then(function (res) {
    if (res && res.ok) { setMsg('lead-msg', t('saved'), 'ok'); renderVotes(res); }
    else setMsg('lead-msg', errText(res && res.error), 'err');
  }).catch(function () { setMsg('lead-msg', errText('server'), 'err'); });
}

function loadVotes() {
  if (dirty) return;    // do not erase ticks that leadership has not saved yet
  pollCall({ action: 'list' }).then(renderVotes).catch(function () { renderVotes(null); });
}
function startPoll() {
  if (pollTimer) return;
  if (!current) { document.getElementById('vote-btn').disabled = true; document.getElementById('vote-name').disabled = true; }   // closed until the server answers
  if (!POLL_URL) { setMsg('vote-msg', t('pollNotSet'), 'err'); document.getElementById('vote-btn').disabled = true; }
  loadVotes();
  pollTimer = setInterval(loadVotes, 30000);
}
function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }

document.getElementById('vote-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const input = document.getElementById('vote-name');
  const btn = document.getElementById('vote-btn');
  const name = input.value.trim();
  if (!name) { setMsg('vote-msg', errText('empty'), 'err'); return; }
  btn.disabled = true; setMsg('vote-msg', t('sending'));
  pollCall({ action: 'vote', name: name }).then(function (res) {
    if (res && res.ok) {
      if (!res.duplicate) input.value = '';
      if (!dirty) renderVotes(res);
      const saved = res.duplicate ? t('alreadyVoted', { name: name }) : t('voteSaved', { name: name });
      const last = res.full && res.open !== false ? ' ' + t('votesFull', { n: res.limit }) : '';
      setMsg('vote-msg', res.duplicate ? saved : saved + (last || t('thanks')), last ? 'warn' : 'ok');
    } else if (res && res.error === 'not_eligible') {
      setMsg('vote-msg', t('notEligible', { name: name }), 'warn');
    } else if (res && res.error === 'closed') {
      applyOpen({ open: false });
    } else if (res && res.error === 'full') {
      applyOpen({ open: true, full: true, limit: res.limit });
      loadVotes();
    } else {
      setMsg('vote-msg', errText(res && res.error), 'err');
    }
  }).catch(function () { setMsg('vote-msg', errText('server'), 'err'); }).then(function () { btn.disabled = !POLL_URL || !!(current && (current.open === false || current.full)); });
});

/* Leadership: unlock with the code, tick who travelled, save. The code is checked by the script, not by this page. */
function leadUi(on) {
  document.getElementById('lead-on').hidden = !on;
  document.getElementById('lead-toggle').hidden = on;
  if (on) document.getElementById('lead-form').hidden = true;
}
document.getElementById('lead-toggle').addEventListener('click', function () {
  const f = document.getElementById('lead-form');
  f.hidden = !f.hidden;
  if (!f.hidden) document.getElementById('lead-code').focus();
});
document.getElementById('lead-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const code = document.getElementById('lead-code').value;
  const btn = document.getElementById('lead-btn');
  if (!code) return;
  btn.disabled = true; setMsg('lead-msg', t('checking'));
  pollCall({ action: 'check', code: code }).then(function (res) {
    if (res && res.ok) {
      leadCode = code;
      document.getElementById('lead-code').value = '';
      setMsg('lead-msg', '');
      leadUi(true);
      loadPicks();
      loadRule();
      if (current) renderVotes(current);
    } else {
      setMsg('lead-msg', errText(res && res.error), 'err');
    }
  }).catch(function () { setMsg('lead-msg', errText('server'), 'err'); }).then(function () { btn.disabled = !POLL_URL; });
});
document.getElementById('lead-lock').addEventListener('click', function () {
  leadCode = ''; dirty = false; picks = null; ruleData = null; renderRule(); renderPicks(); leadUi(false); setMsg('lead-msg', '');
  if (current) renderVotes(current);
});
document.getElementById('lead-save').addEventListener('click', function () {
  const btn = document.getElementById('lead-save');
  const yes = [], no = [];
  document.querySelectorAll('#vote-list input[type="checkbox"]').forEach(function (cb) {
    const n = cb.getAttribute('data-name');
    const was = current && current.names.some(function (x) { return x.name === n && x.travel; });
    if (cb.checked && !was) yes.push(n);
    if (!cb.checked && was) no.push(n);
  });
  if (!yes.length && !no.length) { setMsg('lead-msg', t('nothingChanged')); return; }
  btn.disabled = true; setMsg('lead-msg', t('saving'));
  pollCall({ action: 'travel', code: leadCode, yes: JSON.stringify(yes), no: JSON.stringify(no) }).then(function (res) {
    if (res && res.ok) { setMsg('lead-msg', t('saved'), 'ok'); renderVotes(res); }
    else {
      setMsg('lead-msg', errText(res && res.error), 'err');
      if (res && (res.error === 'bad_code' || res.error === 'locked' || res.error === 'no_code')) { leadCode = ''; dirty = false; leadUi(false); if (current) renderVotes(current); }
    }
  }).catch(function () { setMsg('lead-msg', errText('server'), 'err'); }).then(function () { btn.disabled = false; });
});

/* Chosen players (3 in a normal week, 5 in a busy week): typed by leadership, saved in the "Buff Picks" tab, never sent to the public. */
let picks = null;   // { limit, names } from the server, only while leadership mode is on
function readPickRows() {   // what is typed and ticked now: [{name, travel}]
  return Array.prototype.map.call(document.querySelectorAll('#picks-inputs .pickrow'), function (row) {
    return { name: row.querySelector('input[type="text"]').value, travel: row.querySelector('input[type="checkbox"]').checked };
  });
}
function renderPicks() {
  const box = document.getElementById('picks-inputs'); box.textContent = '';
  if (!picks) { document.getElementById('picks-note').textContent = ''; return; }
  document.getElementById('picks-note').textContent = t('picksNote', { n: picks.limit });
  const old = picks.typed || picks.items;
  for (let i = 0; i < picks.limit; i++) {
    const row = el('div'); row.className = 'pickrow';
    const inp = el('input'); inp.type = 'text'; inp.maxLength = 40; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
    inp.value = (old[i] && old[i].name) || ''; inp.placeholder = t('picksPlace', { n: i + 1 }); inp.setAttribute('aria-label', t('picksPlace', { n: i + 1 }));
    const lab = el('label'); lab.className = 'chk';
    const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!(old[i] && old[i].travel);
    lab.appendChild(cb); lab.appendChild(document.createTextNode(t('travelled')));
    row.appendChild(inp); row.appendChild(lab); box.appendChild(row);
  }
}
function loadPicks() {
  pollCall({ action: 'picks', code: leadCode }).then(function (res) {
    if (res && res.ok && res.picks === true && res.items) { picks = { limit: res.limit, items: res.items }; renderPicks(); }
    else if (res && res.ok) setMsg('picks-msg', errText('old_script'), 'err');
    else setMsg('picks-msg', errText(res && res.error), 'err');
  }).catch(function () { setMsg('picks-msg', errText('server'), 'err'); });
}
document.getElementById('picks-save').addEventListener('click', function () {
  const btn = document.getElementById('picks-save');
  const names = readPickRows().map(function (x) { return { name: x.name.trim(), travel: x.travel }; }).filter(function (x) { return x.name; });
  btn.disabled = true; setMsg('picks-msg', t('saving'));
  pollCall({ action: 'savepicks', code: leadCode, names: JSON.stringify(names) }).then(function (res) {
    if (res && res.ok && res.picks === true && res.items) { picks = { limit: res.limit, items: res.items }; renderPicks(); setMsg('picks-msg', t('saved'), 'ok'); }
    else if (res && res.ok) setMsg('picks-msg', errText('old_script'), 'err');
    else setMsg('picks-msg', errText(res && res.error, { n: res && res.limit }), 'err');
  }).catch(function () { setMsg('picks-msg', errText('server'), 'err'); }).then(function () { btn.disabled = !POLL_URL; });
});
LANG_HOOKS.push(function () {
  if (current) renderVotes(current);
  if (picks) { picks.typed = readPickRows(); renderPicks(); picks.typed = null; }
});


/* Leadership: week type (normal / busy / no buffs). Written in the poll tab of the sheet; no buffs = the poll stays closed. */
let weekDirty = false;
function drawWeek() {
  const sel = document.getElementById('week-type');
  if (!sel || !current || !current.weekOpts) return;
  const keep = weekDirty ? sel.value : current.week;
  sel.textContent = '';
  const o = current.weekOpts;
  [['normal', t('bwNormal', { v: o.normal.votes, p: o.normal.picks })], ['busy', t('bwBusy', { v: o.busy.votes, p: o.busy.picks })], ['none', t('bwNone')]].forEach(function (x) {
    const op = document.createElement('option'); op.value = x[0]; op.textContent = x[1]; sel.appendChild(op);
  });
  sel.value = keep || 'normal';
}
document.getElementById('week-type').addEventListener('change', function () { weekDirty = true; });
document.getElementById('week-save').addEventListener('click', function () {
  const btn = document.getElementById('week-save');
  btn.disabled = true; setMsg('week-msg', t('saving'));
  pollCall({ action: 'setweek', code: leadCode, week: document.getElementById('week-type').value }).then(function (res) {
    if (res && res.ok && res.week) {
      weekDirty = false; setMsg('week-msg', t('bwSaved'), 'ok');
      if (!dirty) renderVotes(res); else { current = res; drawWeek(); }
      loadPicks();
    } else if (res && res.ok) { setMsg('week-msg', t('err_old_script'), 'err'); }
    else {
      setMsg('week-msg', errText(res && res.error), 'err');
      if (res && (res.error === 'bad_code' || res.error === 'locked' || res.error === 'no_code')) { leadCode = ''; dirty = false; leadUi(false); if (current) renderVotes(current); }
    }
  }).catch(function () { setMsg('week-msg', errText('server'), 'err'); }).then(function () { btn.disabled = false; });
});
LANG_HOOKS.push(drawWeek);


/* Leadership: the "travelled last week" rule. Switch it off for this week, or allow single players. Ends by itself on Monday. */
let ruleData = null;   // { all, blocked:[{name, why, allowed}] }
function renderRule() {
  const list = document.getElementById('rule-list'); list.textContent = '';
  const title = document.getElementById('rule-title');
  if (!ruleData) { title.textContent = ''; return; }
  document.getElementById('rule-all').checked = !!ruleData.all;
  title.textContent = ruleData.blocked.length ? t('ruBlocked', { n: ruleData.blocked.length }) : t('ruNone');
  ruleData.blocked.forEach(function (b) {
    const row = document.createElement('label'); row.className = 'chk ruleitem';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!b.allowed; cb.setAttribute('data-name', b.name);
    const tx = document.createElement('span'); tx.className = 'rn'; tx.textContent = b.name;
    const why = document.createElement('span'); why.className = 'rw'; why.textContent = t(b.why === 'pick' ? 'ruWhyPick' : 'ruWhyPoll');
    const lab = document.createElement('span'); lab.className = 'ra'; lab.textContent = t('ruAllow');
    row.appendChild(cb); row.appendChild(tx); row.appendChild(lab); row.appendChild(why); list.appendChild(row);
  });
}
function loadRule() {
  pollCall({ action: 'rule', code: leadCode }).then(function (res) {
    if (res && res.ok && res.rule === true) { ruleData = { all: res.all, blocked: res.blocked || [] }; renderRule(); }
    else if (res && res.ok) setMsg('rule-msg', errText('old_script'), 'err');
    else setMsg('rule-msg', errText(res && res.error), 'err');
  }).catch(function () { setMsg('rule-msg', errText('server'), 'err'); });
}
document.getElementById('rule-save').addEventListener('click', function () {
  const btn = document.getElementById('rule-save');
  const allow = Array.prototype.map.call(document.querySelectorAll('#rule-list input:checked'), function (c) { return c.getAttribute('data-name'); });
  btn.disabled = true; setMsg('rule-msg', t('saving'));
  pollCall({ action: 'setrule', code: leadCode, all: document.getElementById('rule-all').checked ? '1' : '0', allow: JSON.stringify(allow) }).then(function (res) {
    if (res && res.ok && res.rule === true) { ruleData = { all: res.all, blocked: res.blocked || [] }; renderRule(); setMsg('rule-msg', res.all ? t('ruOff') : t('saved'), 'ok'); }
    else if (res && res.ok) setMsg('rule-msg', errText('old_script'), 'err');
    else setMsg('rule-msg', errText(res && res.error), 'err');
  }).catch(function () { setMsg('rule-msg', errText('server'), 'err'); }).then(function () { btn.disabled = !POLL_URL; });
});
LANG_HOOKS.push(function () { if (ruleData) renderRule(); });
