/* ftest.js - Tools > Formation Test. The player types the numbers of 5 to 10 runs, the page works out the Efficiency Index
   (EI = enemy killed / your casualties), drops the highest and lowest run and shows the trimmed mean.
   Saving, history and the leadership read-only list use the Formation Tests web app (FTEST_URL in config.js).
   The password is only kept in memory while the page is open. */
let ftUnsaved = false, ftN = 7, ftVals = [], ftUser = null, ftHist = [], ftTab = 'new', ftLeadCode = '', ftLeadAll = [], ftReady = false;

function ftEiOf(a, b) { a = Number(a); b = Number(b); return (a > 0 && b > 0) ? a / b : null; }
/* One highest and one lowest run are dropped (if two runs tie, only one of them). Needs all runs filled. */
function ftCalc(pairs) {
  const eis = pairs.map(function (p) { return ftEiOf(p[0], p[1]); });
  const done = eis.filter(function (e) { return e !== null; }).length;
  if (done !== pairs.length || pairs.length < 5) return { eis: eis, done: done, avg: null, hi: -1, lo: -1 };
  const order = eis.map(function (_, i) { return i; }).sort(function (a, b) { return eis[a] - eis[b]; });
  let sum = 0; for (let i = 1; i < order.length - 1; i++) sum += eis[order[i]];
  return { eis: eis, done: done, avg: sum / (pairs.length - 2), hi: order[order.length - 1], lo: order[0] };
}
function ftPairsFromString(s) { return String(s || '').split(',').map(function (x) { return x.split(':'); }); }
function ftFmt(x, d) { return Number(x).toFixed(d == null ? 3 : d); }
function ftMsg(id, text, kind) { const m = document.getElementById(id); m.hidden = !text; m.className = 'fl-msg' + (kind ? ' ' + kind : ''); m.textContent = text || ''; }
function ftErr(code) {
  const map = { bad_name: 'ftErrName', bad_pass: 'ftErrPass', bad_login: 'ftBadLogin', locked: 'ftLocked', bad_runs: 'ftNeedRuns', no_formation: 'ftNeedForm', too_many_tests: 'ftTooMany', no_setup: 'ftNotSet', not_found: 'ftNotFound' };
  return map[code] ? t(map[code]) : errText(code);
}
function ftCall(params) {
  if (!FTEST_URL) return Promise.reject(new Error('not configured'));
  const q = new URLSearchParams(params); q.set('_', String(Date.now()));
  return fetch(FTEST_URL + (FTEST_URL.indexOf('?') === -1 ? '?' : '&') + q.toString()).then(function (r) { return r.json(); });
}

/* ---------- new test ---------- */
function ftDrawChecklist() {
  const ul = document.getElementById('ft-chklist'), on = {};
  Array.prototype.forEach.call(ul.querySelectorAll('input'), function (c, i) { on[i] = c.checked; });
  ul.textContent = '';
  for (let i = 1; i <= 7; i++) {
    const li = document.createElement('li'), lb = document.createElement('label'), c = document.createElement('input');
    c.type = 'checkbox'; c.checked = !!on[i - 1];
    c.addEventListener('change', ftCountChk);
    lb.appendChild(c); lb.appendChild(document.createTextNode(' ' + t('ftChk' + i))); li.appendChild(lb); ul.appendChild(li);
  }
  ftCountChk();
}
function ftCountChk() { document.getElementById('ft-chkn').textContent = document.querySelectorAll('#ft-chklist input:checked').length + ' / 7'; }
function ftDrawRuns() {
  const box = document.getElementById('ft-runs'); box.textContent = '';
  for (let n = 5; n <= 10; n++) {
    const b = el('button', '', String(n)); b.type = 'button'; b.setAttribute('aria-pressed', String(n === ftN));
    b.addEventListener('click', function () { ftN = n; ftDrawRuns(); ftDrawRows(); });
    box.appendChild(b);
  }
}
function ftDrawRows() {
  const box = document.getElementById('ft-rows'); box.textContent = '';
  for (let i = 0; i < ftN; i++) {
    ftVals[i] = ftVals[i] || ['', ''];
    const row = el('div', 'ft-row'); row.dataset.i = String(i);
    row.appendChild(el('span', 'n', String(i + 1)));
    [0, 1].forEach(function (k) {
      const inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.maxLength = 8; inp.autocomplete = 'off';
      inp.value = ftVals[i][k]; inp.setAttribute('aria-label', t(k ? 'ftColLoss' : 'ftColKill') + ' ' + (i + 1));
      inp.addEventListener('input', function () { inp.value = inp.value.replace(/\D/g, ''); ftVals[i][k] = inp.value; ftUnsaved = true; ftCalcDraw(); });
      row.appendChild(inp);
    });
    row.appendChild(el('span', 'ei', '–'));
    row.appendChild(el('span', 'tag'));
    box.appendChild(row);
  }
  ftCalcDraw();
}
function ftCalcDraw() {
  const c = ftCalc(ftVals.slice(0, ftN)), rows = document.getElementById('ft-rows').children;
  for (let i = 0; i < ftN; i++) {
    const r = rows[i], e = c.eis[i], ei = r.querySelector('.ei'), tg = r.querySelector('.tag');
    r.classList.toggle('drop', i === c.hi || i === c.lo);
    ei.textContent = e === null ? '–' : ftFmt(e, 2); ei.className = 'ei' + (e === null ? '' : e >= 1 ? ' good' : ' bad');
    tg.textContent = i === c.hi ? t('ftDropHi') : i === c.lo ? t('ftDropLo') : '';
  }
  const R = document.getElementById('ft-res'); R.textContent = '';
  if (c.avg === null) {
    R.className = 'ft-res';
    R.appendChild(el('div', 'l', t('ftFinalShort'))); R.appendChild(el('div', 'big', '–'));
    R.appendChild(el('div', 'l', t('ftFill', { n: ftN, d: c.done })));
    return;
  }
  const good = c.avg >= 1;
  R.className = 'ft-res ' + (good ? 'g' : 'b');
  R.appendChild(el('div', 'l', t('ftFinal', { n: ftN - 2 })));
  R.appendChild(el('div', 'big ' + (good ? 'good' : 'bad'), ftFmt(c.avg)));
  R.appendChild(el('div', 'v', t(good ? 'ftGood' : 'ftBad')));
}
function ftSave() {
  const name = document.getElementById('ft-user').value.trim(), pass = document.getElementById('ft-pass').value;
  const formation = document.getElementById('ft-form').value.trim(), heroes = document.getElementById('ft-heroes').value.trim(), note = document.getElementById('ft-opp').value.trim();
  const c = ftCalc(ftVals.slice(0, ftN));
  if (!FTEST_URL) { ftMsg('ft-save-msg', t('ftNotSet'), 'err'); return; }
  if (c.avg === null) { ftMsg('ft-save-msg', t('ftNeedRuns'), 'err'); return; }
  if (!formation) { ftMsg('ft-save-msg', t('ftNeedForm'), 'err'); return; }
  if (name.length < 2 || pass.length < 4) { ftMsg('ft-save-msg', t('ftNeedName'), 'err'); return; }
  const btn = document.getElementById('ft-save'); btn.disabled = true; ftMsg('ft-save-msg', t('checking'), '');
  const runs = ftVals.slice(0, ftN).map(function (p) { return p[0] + ':' + p[1]; }).join(',');
  ftCall({ action: 'save', name: name, pass: pass, formation: formation, heroes: heroes, note: note, runs: runs }).then(function (res) {
    if (res && res.ok) {
      ftUser = { name: res.name || name, pass: pass };
      try { localStorage.setItem('ftName', ftUser.name); } catch (e) { /* ignore */ }
      ftUnsaved = false;
      ftMsg('ft-save-msg', t(res.created ? 'ftSavedNew' : 'ftSaved', { name: ftUser.name }), 'ok');
    } else ftMsg('ft-save-msg', ftErr(res && res.error), 'err');
  }).catch(function () { ftMsg('ft-save-msg', errText('server'), 'err'); }).then(function () { btn.disabled = false; });
}

/* ---------- my results ---------- */
function ftDate(iso) { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(LANG === 'zh' ? 'zh-CN' : LANG, { day: 'numeric', month: 'short', year: 'numeric' }); }
function ftRunsDetail(s) {
  const ul = el('ul', 'ft-runs');
  const pairs = ftPairsFromString(s), c = ftCalc(pairs);
  pairs.forEach(function (p, i) {
    const e = ftEiOf(p[0], p[1]);
    ul.appendChild(el('li', i === c.hi || i === c.lo ? 'drop' : '', (i + 1) + ' · ' + p[0] + ' / ' + p[1] + ' = ' + (e === null ? '–' : ftFmt(e, 2)) + (i === c.hi ? ' ↑' : i === c.lo ? ' ↓' : '')));
  });
  return ul;
}
function ftCard(x, pickable, del) {
  const lb = el('div', 'ft-h'); 
  if (pickable) { const c = document.createElement('input'); c.type = 'checkbox'; c.dataset.id = x.id; c.setAttribute('aria-label', x.formation); lb.appendChild(c); } else lb.appendChild(el('span'));
  const mid = el('div', 'mid');
  mid.appendChild(el('div', 'nm', x.formation));
  if (x.heroes) mid.appendChild(el('div', 'm', t('ftHeroesIs', { h: x.heroes })));
  if (x.note) mid.appendChild(el('div', 'm', t('ftOppIs', { o: x.note })));
  mid.appendChild(el('div', 'm', (x.player ? x.player + ' · ' : '') + ftDate(x.date) + ' · ' + t('ftRunsN', { n: x.n })));
  if (x.runs) {
    const d = document.createElement('details'); d.appendChild(el('summary', 'm', t('ftDetails'))); d.appendChild(ftRunsDetail(x.runs));
    mid.appendChild(d);
  }
  if (del) { const b = el('button', 'ft-del', t('ftDel')); b.type = 'button'; b.addEventListener('click', function () { ftDelete(x.id); }); mid.appendChild(b); }
  lb.appendChild(mid); lb.appendChild(el('div', 'e ' + (x.ei >= 1 ? 'good' : 'bad'), ftFmt(x.ei)));
  return lb;
}
function ftDrawHist() {
  const box = document.getElementById('ft-hist'); box.textContent = '';
  document.getElementById('ft-who').textContent = ftUser.name + ' · ' + t('ftCount', { n: ftHist.length });
  if (!ftHist.length) { box.appendChild(el('p', 'muted', t('ftMineEmpty'))); }
  const best = ftHist.reduce(function (m, x) { return Math.max(m, x.ei); }, 0);
  ftHist.forEach(function (x) { const w = ftCard(x, true, true); w.classList.add('hrow'); if (x.ei === best) w.classList.add('best'); box.appendChild(w); });
  ftCompare();
}
function ftCompare() {
  const box = document.getElementById('ft-cmp'); box.textContent = '';
  box.hidden = ftHist.length < 2;
  const ch = Array.prototype.slice.call(document.querySelectorAll('#ft-hist input:checked'));
  if (ch.length > 2) { ch[ch.length - 1].checked = false; ch.pop(); }
  box.appendChild(el('b', '', t('ftCmpTitle')));
  if (ch.length !== 2) { box.appendChild(el('p', 'fl-hint', t('ftCmpPick'))); return; }
  const a = ftHist.filter(function (x) { return x.id === ch[0].dataset.id; })[0], b = ftHist.filter(function (x) { return x.id === ch[1].dataset.id; })[0];
  const d = Math.abs(a.ei - b.ei), w = a.ei > b.ei ? a : b;
  box.appendChild(el('p', '', d < 0.03 ? t('ftCmpEqual', { d: ftFmt(d) }) : t('ftCmpWin', { d: ftFmt(d), name: w.formation + (w.heroes ? ' (' + w.heroes + ')' : '') })));
}
function ftLoadMine() {
  if (!ftUser) return Promise.resolve();
  return ftCall({ action: 'mine', name: ftUser.name, pass: ftUser.pass }).then(function (res) {
    if (res && res.ok) { ftUser.name = res.name; ftHist = res.tests || []; ftShowMine(); }
    else { ftUser = null; ftShowMine(); ftMsg('ft-login-msg', ftErr(res && res.error), 'err'); }
  }).catch(function () { ftMsg('ft-login-msg', errText('server'), 'err'); });
}
function ftShowMine() {
  document.getElementById('ft-login').hidden = !!ftUser;
  document.getElementById('ft-mine-on').hidden = !ftUser;
  if (ftUser) ftDrawHist();
}
function ftDelete(id) {
  if (!window.confirm(t('ftDelAsk'))) return;
  ftCall({ action: 'delete', name: ftUser.name, pass: ftUser.pass, id: id }).then(function (res) {
    if (res && res.ok) ftLoadMine(); else window.alert(ftErr(res && res.error));
  }).catch(function () { window.alert(errText('server')); });
}

document.getElementById('ft-hist').addEventListener('change', ftCompare);

/* ---------- leadership (read only) ---------- */
function ftDrawLead() {
  const q = norm(document.getElementById('ft-lead-q').value), box = document.getElementById('ft-lead-list'); box.textContent = '';
  const list = ftLeadAll.filter(function (x) { return !q || norm(x.player + x.formation + x.heroes).indexOf(q) !== -1; });
  document.getElementById('ft-lead-count').textContent = t('ftLeadCount', { n: list.length, m: ftLeadAll.length });
  list.slice(0, 150).forEach(function (x) { const w = ftCard(x, false, false); w.classList.add('hrow'); box.appendChild(w); });
}
document.getElementById('ft-lead-toggle').addEventListener('click', function () {
  const f = document.getElementById('ft-lead-form'); f.hidden = !f.hidden; if (!f.hidden) document.getElementById('ft-lead-code').focus();
});
document.getElementById('ft-lead-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const code = document.getElementById('ft-lead-code').value, btn = document.getElementById('ft-lead-btn');
  if (!code) return;
  if (!FTEST_URL) { ftMsg('ft-lead-msg', t('ftNotSet'), 'err'); return; }
  btn.disabled = true; ftMsg('ft-lead-msg', t('checking'), '');
  ftCall({ action: 'all', code: code }).then(function (res) {
    if (res && res.ok) {
      ftLeadCode = code; ftLeadAll = res.tests || [];
      document.getElementById('ft-lead-code').value = ''; document.getElementById('ft-lead-form').hidden = true; ftMsg('ft-lead-msg', '');
      document.getElementById('ft-lead-on').hidden = false; ftDrawLead();
    } else ftMsg('ft-lead-msg', ftErr(res && res.error), 'err');
  }).catch(function () { ftMsg('ft-lead-msg', errText('server'), 'err'); }).then(function () { btn.disabled = false; });
});
document.getElementById('ft-lead-lock').addEventListener('click', function () {
  ftLeadCode = ''; ftLeadAll = []; document.getElementById('ft-lead-on').hidden = true; document.getElementById('ft-lead-list').textContent = ''; document.getElementById('ft-rp-list').textContent = ''; document.getElementById('ft-rp-q').value = ''; ftMsg('ft-rp-msg', '');
});
document.getElementById('ft-lead-q').addEventListener('input', ftDrawLead);

/* leadership: reset a player's password (type a name, pick the player, Reset) */
let ftRpPick = '';
function ftRpDraw(list) {
  const box = document.getElementById('ft-rp-list'); box.textContent = ''; ftRpPick = ''; document.getElementById('ft-rp-do').disabled = true;
  if (!list.length) { box.appendChild(el('p', 'fl-hint', t('ftRpNone'))); return; }
  list.forEach(function (p) {
    const lb = el('label', 'ft-rp-item'), r = document.createElement('input'); r.type = 'radio'; r.name = 'ft-rp'; r.value = p.name;
    r.addEventListener('change', function () { ftRpPick = p.name; document.getElementById('ft-rp-do').disabled = false; });
    lb.appendChild(r);
    const tx = el('span', '', p.name); lb.appendChild(tx);
    lb.appendChild(el('span', 'm', t('ftRpTests', { n: p.tests }) + (p.reset ? ' · ' + t('ftRpWaiting') : '')));
    box.appendChild(lb);
  });
}
function ftRpFind() {
  const q = document.getElementById('ft-rp-q').value.trim();
  ftMsg('ft-rp-msg', t('checking'), '');
  ftCall({ action: 'players', code: ftLeadCode, q: q }).then(function (res) {
    if (res && res.ok) { ftMsg('ft-rp-msg', ''); ftRpDraw(res.players || []); }
    else ftMsg('ft-rp-msg', ftErr(res && res.error), 'err');
  }).catch(function () { ftMsg('ft-rp-msg', errText('server'), 'err'); });
}
document.getElementById('ft-rp-find').addEventListener('click', ftRpFind);
document.getElementById('ft-rp-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ftRpFind(); } });
document.getElementById('ft-rp-do').addEventListener('click', function () {
  if (!ftRpPick || !window.confirm(t('ftRpAsk', { name: ftRpPick }))) return;
  const name = ftRpPick;
  ftCall({ action: 'resetpw', code: ftLeadCode, name: name }).then(function (res) {
    if (res && res.ok) { ftMsg('ft-rp-msg', t('ftRpDone', { name: res.name || name }), 'ok'); ftRpFind2(); }
    else ftMsg('ft-rp-msg', ftErr(res && res.error), 'err');
  }).catch(function () { ftMsg('ft-rp-msg', errText('server'), 'err'); });
});
function ftRpFind2() {   // refresh the list after a reset but keep the "done" message
  ftCall({ action: 'players', code: ftLeadCode, q: document.getElementById('ft-rp-q').value.trim() }).then(function (res) { if (res && res.ok) ftRpDraw(res.players || []); });
}

/* ---------- tabs, login, start ---------- */
function ftSetTab(tab) {
  ftTab = tab;
  Array.prototype.forEach.call(document.querySelectorAll('#ft-tabs button'), function (b) { b.setAttribute('aria-selected', String(b.dataset.t === tab)); });
  ['new', 'mine', 'an', 'rules'].forEach(function (x) { document.getElementById('ft-' + x).hidden = x !== tab; });
  if (tab === 'mine') { ftShowMine(); if (ftUser) ftLoadMine(); }
  if (tab === 'an') ftShowAn();
}
document.getElementById('ft-tabs').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) ftSetTab(b.dataset.t); });
document.getElementById('ft-save').addEventListener('click', ftSave);
document.getElementById('ft-login').addEventListener('submit', function (e) {
  e.preventDefault();
  const name = document.getElementById('ft-user2').value.trim(), pass = document.getElementById('ft-pass2').value;
  if (!FTEST_URL) { ftMsg('ft-login-msg', t('ftNotSet'), 'err'); return; }
  if (name.length < 2 || pass.length < 4) { ftMsg('ft-login-msg', t('ftNeedName'), 'err'); return; }
  const btn = document.getElementById('ft-login-btn'); btn.disabled = true; ftMsg('ft-login-msg', t('checking'), '');
  ftUser = { name: name, pass: pass };
  ftLoadMine().then(function () { if (ftUser) { ftMsg('ft-login-msg', ''); try { localStorage.setItem('ftName', ftUser.name); } catch (er) { /* ignore */ } } btn.disabled = false; });
});
document.getElementById('ft-logout').addEventListener('click', function () {
  ftUser = null; ftHist = []; document.getElementById('ft-pass2').value = ''; document.getElementById('ft-pass').value = ''; ftShowMine();
});
/* ---------- analysis: worked out in the page from the player's own saved tests ---------- */
function ftSplitHeroes(s) { return String(s || '').split(/[,;/+]/).map(function (x) { return x.trim(); }).filter(Boolean); }
/* per test: average EI, enemy killed and own losses of the runs that count (highest and lowest run left out), and how much the EI moves */
function ftStats(x) {
  const pairs = ftPairsFromString(x.runs); if (pairs.length < 5) return null;
  const c = ftCalc(pairs); if (c.avg === null) return null;
  const use = []; pairs.forEach(function (p, i) { if (i !== c.hi && i !== c.lo) use.push(i); });
  const mean = function (f) { return use.reduce(function (s, i) { return s + f(i); }, 0) / use.length; };
  const avg = c.avg, sd = Math.sqrt(mean(function (i) { return Math.pow(c.eis[i] - avg, 2); }));
  return { ei: avg, kill: mean(function (i) { return Number(pairs[i][0]); }), loss: mean(function (i) { return Number(pairs[i][1]); }), cv: sd / avg, runs: pairs.length };
}
/* tests with the same formation and heroes are one setup: their numbers are averaged */
function ftGroups(list) {
  const g = {}, order = [];
  list.forEach(function (x) {
    const st = ftStats(x); if (!st) return;
    const k = norm(x.formation) + '|' + ftSplitHeroes(x.heroes).map(norm).sort().join(',');
    if (!g[k]) { g[k] = { f: x.formation, h: x.heroes, items: [] }; order.push(k); }
    g[k].items.push(st);
  });
  return order.map(function (k) {
    const a = g[k], m = function (f) { return a.items.reduce(function (s, i) { return s + f(i); }, 0) / a.items.length; };
    return { f: a.f, h: a.h, n: a.items.length, ei: m(function (i) { return i.ei; }), kill: m(function (i) { return i.kill; }), loss: m(function (i) { return i.loss; }), cv: m(function (i) { return i.cv; }) };
  });
}
function ftBestOf(G, f, hi) { return G.slice().sort(function (a, b) { return hi ? f(b) - f(a) : f(a) - f(b); })[0]; }
function ftNum(n) { return Math.round(n).toLocaleString(LANG === 'zh' ? 'zh-CN' : LANG); }
function ftShowAn() {
  const lg = document.getElementById('ft-an-login'), on = document.getElementById('ft-an-on');
  lg.hidden = !!ftUser; on.hidden = !ftUser;
  if (!ftUser) return;
  ftLoadMine().then(ftDrawAn);
  ftDrawAn();
}
function ftDrawAn() {
  const box = document.getElementById('ft-an-on'); box.textContent = '';
  if (!ftUser) return;
  const G = ftGroups(ftHist), tests = ftHist.filter(function (x) { return ftStats(x); });
  if (!G.length) { box.appendChild(el('p', 'muted', t('ftAnEmpty'))); return; }
  const nRuns = tests.reduce(function (s, x) { return s + ftPairsFromString(x.runs).length; }, 0);
  box.appendChild(el('p', 'muted', t('ftAnBasis', { t: tests.length, r: nRuns })));
  box.appendChild(el('p', 'ft-hintbox', t('ftAnHint')));
  const all = tests.reduce(function (s, x) { return s + ftStats(x).ei; }, 0) / tests.length;
  const bE = ftBestOf(G, function (g) { return g.ei; }, true), bK = ftBestOf(G, function (g) { return g.kill; }, true);
  const bL = ftBestOf(G, function (g) { return g.loss; }, false), bC = ftBestOf(G, function (g) { return g.cv; }, false);
  // best choices
  box.appendChild(el('h3', '', t('ftAnBest')));
  const aw = el('div', 'ft-awards');
  [['a1', 'ftAwBest', bE, ftFmt(bE.ei)], ['a2', 'ftAwHit', bK, t('ftAwKilled', { n: ftNum(bK.kill) })], ['a3', 'ftAwLoss', bL, t('ftAwLost', { n: ftNum(bL.loss) })], ['a4', 'ftAwCons', bC, '±' + (bC.cv * 100).toFixed(1) + '%']].forEach(function (a) {
    const c = el('div', 'ft-aw ' + a[0]); c.appendChild(el('span', 't', t(a[1]))); c.appendChild(el('span', 'v', a[3])); c.appendChild(el('span', 'f', a[2].f)); if (a[2].h) c.appendChild(el('span', 'hs', a[2].h)); aw.appendChild(c);
  });
  box.appendChild(aw);
  // formations compared
  box.appendChild(el('h3', '', t('ftAnForms'))); box.appendChild(el('p', 'fl-hint', t('ftAnFormsNote')));
  const mk = Math.max.apply(null, G.map(function (g) { return g.kill; })), ml = Math.max.apply(null, G.map(function (g) { return g.loss; }));
  G.slice().sort(function (a, b) { return b.ei - a.ei; }).forEach(function (g) {
    const c = el('div', 'ft-fm' + (g === bE ? ' best' : '')), h = el('div', 'h'), l = el('div');
    l.appendChild(el('div', 'nm', g.f)); if (g.h) l.appendChild(el('div', 'hs', g.h)); if (g.n > 1) l.appendChild(el('div', 'hs', t('ftAnTimes', { n: g.n })));
    h.appendChild(l); h.appendChild(el('div', 'ei ' + (g.ei >= 1 ? 'good' : 'bad'), ftFmt(g.ei))); c.appendChild(h);
    [['d', g.kill / mk, g.kill], ['l', g.loss / ml, g.loss]].forEach(function (b) {
      const r = el('div', 'bar'), tr = el('div', 'tr'), i = el('i', b[0]); i.style.width = Math.max(2, b[1] * 100) + '%'; tr.appendChild(i); r.appendChild(tr); r.appendChild(el('span', '', ftNum(b[2]))); c.appendChild(r);
    });
    box.appendChild(c);
  });
  const lgd = el('div', 'ft-legend'); lgd.appendChild(el('span', 'k d')); lgd.appendChild(document.createTextNode(t('ftLegD') + ' ')); lgd.appendChild(el('span', 'k l')); lgd.appendChild(document.createTextNode(t('ftLegL') + ' ')); lgd.appendChild(el('span', 'muted', t('ftLegAvg')));
  box.appendChild(lgd);
  // heroes (tests where each hero was used; each test counts once)
  const H = {}, names = {};
  tests.forEach(function (x) {
    const st = ftStats(x), seen = {};
    ftSplitHeroes(x.heroes).forEach(function (n) { const k = norm(n); if (!k || seen[k]) return; seen[k] = 1; names[k] = names[k] || n; (H[k] = H[k] || []).push(st); });
  });
  const rows = Object.keys(H).map(function (k) {
    const a = H[k], e = a.reduce(function (s, i) { return s + i.ei; }, 0) / a.length, kl = a.reduce(function (s, i) { return s + i.kill; }, 0) / a.length;
    return { n: names[k], c: a.length, e: e, k: kl, d: e - all };
  }).sort(function (a, b) { return b.e - a.e; });
  if (rows.length) {
    box.appendChild(el('h3', '', t('ftAnHeroes'))); box.appendChild(el('p', 'fl-hint', t('ftAnHeroesNote', { a: ftFmt(all) })));
    rows.forEach(function (r) {
      const c = el('div', 'ft-hr');
      c.appendChild(el('span', 'nm', r.n)); c.appendChild(el('span', 'e ' + (r.e >= 1 ? 'good' : 'bad'), ftFmt(r.e)));
      c.appendChild(el('span', 'm', t('ftAnHeroLine', { n: r.c, k: ftNum(r.k) })));
      const few = r.c < 3, near = Math.abs(r.d) < 0.03;
      c.appendChild(el('span', 'chip ' + (few ? 'few' : near ? '' : r.d > 0 ? 'up' : 'dn'), few ? t('ftAnFew') : near ? t('ftAnAvg') : t(r.d > 0 ? 'ftAnAbove' : 'ftAnBelow', { d: ftFmt(Math.abs(r.d)) })));
      box.appendChild(c);
    });
  }
  // what the numbers say
  box.appendChild(el('h3', '', t('ftAnSays')));
  const ul = el('ul', 'ft-says'), say = function (x) { ul.appendChild(el('li', '', x)); };
  say(t('ftSayBest', { ei: ftFmt(bE.ei), f: bE.f, h: bE.h ? ' (' + bE.h + ')' : '' }));
  if (bK === bE) { if (G.length > 1) say(t('ftSaySame')); }
  else {
    const a = Math.round((bK.kill / bE.kill - 1) * 100), b = Math.round((bK.loss / bE.loss - 1) * 100);
    if (a > 0) say(t(b >= 0 ? 'ftSayMore' : 'ftSayLess', { f: bK.f, a: a, b: Math.abs(b) }));
  }
  const up = rows.filter(function (r) { return r.c >= 3 && r.d >= 0.03; }).map(function (r) { return r.n; }), dn = rows.filter(function (r) { return r.c >= 3 && r.d <= -0.03; }).map(function (r) { return r.n; });
  if (up.length) say(t(up.length > 1 ? 'ftSayUp' : 'ftSayUp1', { names: up.join(', ') }));
  if (dn.length) say(t(dn.length > 1 ? 'ftSayDown' : 'ftSayDown1', { names: dn.join(', ') }));
  if (bK !== bE && bK.h) say(t('ftSayNext', { f: bE.f, h: bK.h }));
  if (tests.length < 3) say(t('ftSayFew', { n: tests.length }));
  box.appendChild(ul);
}
document.getElementById('ft-an-go').addEventListener('click', function () { ftSetTab('mine'); });

/* Clear button: empties the formation, heroes, note and all the run numbers for the next test. The player name, password and the 7 conditions stay. */
function ftClear() {
  const typed = ftVals.some(function (p) { return p && (p[0] || p[1]); });
  if (typed && ftUnsaved && !window.confirm(t('ftClearAsk'))) return;
  ['ft-form', 'ft-heroes', 'ft-opp'].forEach(function (id) { document.getElementById(id).value = ''; });
  ftVals = []; ftUnsaved = false;
  ftDrawRows(); ftMsg('ft-save-msg', '');
}
document.getElementById('ft-clear').addEventListener('click', ftClear);
document.getElementById('ft-form').addEventListener('input', function () { ftUnsaved = true; });
document.getElementById('ft-heroes').addEventListener('input', function () { ftUnsaved = true; });

function startFtest() {
  if (!ftReady) {
    ftReady = true; ftDrawChecklist(); ftDrawRuns(); ftDrawRows();
    let n = ''; try { n = localStorage.getItem('ftName') || ''; } catch (e) { /* ignore */ }
    document.getElementById('ft-user').value = n; document.getElementById('ft-user2').value = n;
  }
  ftSetTab(ftTab);
}
LANG_HOOKS.push(function () { if (ftReady) { ftDrawChecklist(); ftDrawRows(); ftCalcDraw(); if (ftUser && ftTab === 'mine') ftDrawHist(); if (ftTab === 'an') ftDrawAn(); if (ftLeadCode) ftDrawLead(); } });
