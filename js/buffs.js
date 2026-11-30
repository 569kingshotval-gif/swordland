/* buffs.js - Buffs Poll (VAL): vote box, numbered list, leadership ticks for who travelled.
   Data comes from the Buffs Poll web app (POLL_URL in config.js). */

/* ---------------- Buffs Poll ---------------- */
const ERRORS = {
  closed: 'Voting is closed. It opens again on Monday at 00:00 UTC.',
  empty: 'Write your in-game name first.',
  too_long: 'That name is too long (40 characters at most).',
  full: 'All the votes are taken. Voting is full.',
  no_poll: 'The poll is not ready yet. Ask leadership.',
  bad_code: 'Wrong code.',
  locked: 'Too many wrong codes. Try again in 10 minutes.',
  no_code: 'Leadership code is not set yet.',
  server: 'Something went wrong. Try again in a moment.'
};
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
  if (closed) { setMsg('vote-msg', ERRORS.closed, 'err'); stateShown = true; }
  else if (full) { setMsg('vote-msg', 'All ' + res.limit + ' votes are taken. Voting is full.', 'warn'); stateShown = true; }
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
    p.textContent = !POLL_URL ? 'The poll is not set up yet.'
      : (res && res.ok ? 'The poll address in config.js is not the Buffs Poll web app. Leadership: check POLL_URL.' : 'Could not load the poll. Try again in a moment.');
    box.appendChild(p); return;
  }
  current = res;
  dirty = false;
  applyOpen(res);
  count.textContent = res.limit ? res.count + ' / ' + res.limit + ' votes' : res.count + (res.count === 1 ? ' vote' : ' votes');
  if (!res.names.length) {
    const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'No votes yet. Be the first.'; box.appendChild(p); return;
  }
  const t = document.createElement('table');
  res.names.forEach(function (n, i) {
    const tr = document.createElement('tr');
    const a = document.createElement('td'); a.className = 'n'; a.textContent = String(i + 1);
    const b = document.createElement('td'); b.textContent = n.name;
    const c = document.createElement('td'); c.className = 't';
    if (leadCode) {
      const lab = document.createElement('label'); lab.className = 'chk';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!n.travel; cb.setAttribute('data-name', n.name);
      cb.addEventListener('change', function () { dirty = true; });
      lab.appendChild(cb); lab.appendChild(document.createTextNode('Travelled'));
      c.appendChild(lab);
    } else if (n.travel) {
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = '✓ Travelled'; c.appendChild(tag);
    }
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); t.appendChild(tr);
  });
  box.appendChild(t);
}

function loadVotes() {
  if (dirty) return;    // do not erase ticks that leadership has not saved yet
  pollCall({ action: 'list' }).then(renderVotes).catch(function () { renderVotes(null); });
}
function startPoll() {
  if (pollTimer) return;
  if (!current) { document.getElementById('vote-btn').disabled = true; document.getElementById('vote-name').disabled = true; }   // closed until the server answers
  if (!POLL_URL) { setMsg('vote-msg', 'The poll is not set up yet.', 'err'); document.getElementById('vote-btn').disabled = true; }
  loadVotes();
  pollTimer = setInterval(loadVotes, 30000);
}
function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }

document.getElementById('vote-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const input = document.getElementById('vote-name');
  const btn = document.getElementById('vote-btn');
  const name = input.value.trim();
  if (!name) { setMsg('vote-msg', ERRORS.empty, 'err'); return; }
  btn.disabled = true; setMsg('vote-msg', 'Sending…');
  pollCall({ action: 'vote', name: name }).then(function (res) {
    if (res && res.ok) {
      if (!res.duplicate) input.value = '';
      if (!dirty) renderVotes(res);
      const saved = res.duplicate ? name + ' had already voted.' : 'Vote saved for ' + name + '.';
      const last = res.full && res.open !== false ? ' All ' + res.limit + ' votes are taken. Voting is full.' : '';
      setMsg('vote-msg', res.duplicate ? saved : saved + (last || ' Thank you!'), last ? 'warn' : 'ok');
    } else if (res && res.error === 'not_eligible') {
      setMsg('vote-msg', 'Warning: ' + name + ' is not eligible to receive buffs this week due to having received last week.', 'warn');
    } else if (res && res.error === 'closed') {
      applyOpen({ open: false });
    } else if (res && res.error === 'full') {
      applyOpen({ open: true, full: true, limit: res.limit });
      loadVotes();
    } else {
      setMsg('vote-msg', ERRORS[res && res.error] || ERRORS.server, 'err');
    }
  }).catch(function () { setMsg('vote-msg', ERRORS.server, 'err'); }).then(function () { btn.disabled = !POLL_URL || !!(current && (current.open === false || current.full)); });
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
  btn.disabled = true; setMsg('lead-msg', 'Checking…');
  pollCall({ action: 'check', code: code }).then(function (res) {
    if (res && res.ok) {
      leadCode = code;
      document.getElementById('lead-code').value = '';
      setMsg('lead-msg', '');
      leadUi(true);
      if (current) renderVotes(current);
    } else {
      setMsg('lead-msg', ERRORS[res && res.error] || ERRORS.server, 'err');
    }
  }).catch(function () { setMsg('lead-msg', ERRORS.server, 'err'); }).then(function () { btn.disabled = !POLL_URL; });
});
document.getElementById('lead-lock').addEventListener('click', function () {
  leadCode = ''; dirty = false; leadUi(false); setMsg('lead-msg', '');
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
  if (!yes.length && !no.length) { setMsg('lead-msg', 'Nothing changed.'); return; }
  btn.disabled = true; setMsg('lead-msg', 'Saving…');
  pollCall({ action: 'travel', code: leadCode, yes: JSON.stringify(yes), no: JSON.stringify(no) }).then(function (res) {
    if (res && res.ok) { setMsg('lead-msg', 'Saved.', 'ok'); renderVotes(res); }
    else {
      setMsg('lead-msg', ERRORS[res && res.error] || ERRORS.server, 'err');
      if (res && (res.error === 'bad_code' || res.error === 'locked' || res.error === 'no_code')) { leadCode = ''; dirty = false; leadUi(false); if (current) renderVotes(current); }
    }
  }).catch(function () { setMsg('lead-msg', ERRORS.server, 'err'); }).then(function () { btn.disabled = false; });
});
