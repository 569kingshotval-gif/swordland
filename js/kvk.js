/* kvk.js - KvK: form buttons, who has answered, and the rallies once leadership publishes them.
   Data comes from the KvK web app (KVK_URL in config.js). */

const KVK_FORMS = [
  { key: 'troops', picture: 'kvk-troops', nameKey: 'troopsName', noteKey: 'troopsNote', goKey: 'openForm' },
  { key: 'availability', picture: 'kvk-availability', nameKey: 'availName', noteKey: 'availNote', goKey: 'openForm' }
];
renderList('kvk', KVK_FORMS);

/* ---------------- KvK: who has answered while players register, the rallies once published ---------------- */
let kvk = null, kvkTimer = null, kvkChecked = null, kvkMsgKey = '';
let kvkTab = 'mine', kvkHour = 0, kvkAlliance = 'All', kvkMissing = false;
const KVK_TABS = [['mine', 'tabMine'], ['hour', 'tabHour'], ['matrix', 'tabMatrix']];

function kvkData() { return kvk && kvk.published && kvk.data ? kvk.data : null; }
/* Where is this player in this hour? {r: rally, lead} | {reserve} | {off: text} */
function kvkWhere(name, h) {
  const d = kvkData(), k = norm(name);
  const lead = d.rallies.filter(function (r) { return norm(r.name) === k; })[0];
  if (lead) return lead.run[h] ? { r: lead, lead: true } : { off: 'kvkOff1' };
  const slots = d.plan[h].slots;
  for (let i = 0; i < d.rallies.length; i++) {
    const r = d.rallies[i];
    if ((slots[r.name] || []).some(function (n) { return norm(n) === k; })) return { r: r };
  }
  if (d.plan[h].reserve.some(function (n) { return norm(n) === k; })) return { reserve: true };
  return { off: 'kvkNotAvail' };
}
function kvkCell(w) {
  if (w.r) return el('span', 'cell c' + ((w.r.k - 1) % 4 + 1), w.r.name.charAt(0).toUpperCase());
  if (w.reserve) return el('span', 'cell res', 'R');
  return el('span', 'cell off', '–');
}
function kvkAllianceOf(d, name) {
  const p = d.players.filter(function (x) { return norm(x.n) === norm(name); })[0];
  return p ? p.a : '';
}

function drawKvkStatus() {
  const all = kvk.status.players;
  const answeredT = all.filter(function (p) { return p.t; }).length;
  const answeredA = all.filter(function (p) { return p.h !== null || p.np; }).length;
  const tiles = document.getElementById('kvk-tiles'); tiles.textContent = '';
  [[t('tilesTroops'), answeredT], [t('tilesAvail'), answeredA]].forEach(function (x) {
    const tl = el('div', 'tile'); tl.appendChild(el('span', 'muted', x[0]));
    tl.appendChild(el('b', '', x[1] + ' / ' + all.length));
    const bar = el('div', 'bar'); const i = el('i'); i.style.width = (all.length ? Math.round(100 * x[1] / all.length) : 0) + '%'; bar.appendChild(i); tl.appendChild(bar); tiles.appendChild(tl);
  });
  const q = norm(document.getElementById('kvk-q').value);
  const list = all.filter(function (p) {
    if (kvkAlliance !== 'All' && p.a !== kvkAlliance) return false;
    if (q && norm(p.n).indexOf(q) === -1) return false;
    if (kvkMissing && p.t && (p.h !== null || p.np)) return false;
    return true;
  }).sort(function (a, b) {
    const ma = (!a.t || (a.h === null && !a.np)) ? 0 : 1, mb = (!b.t || (b.h === null && !b.np)) ? 0 : 1;
    return (ma - mb) || a.n.localeCompare(b.n);
  });
  const body = document.getElementById('kvk-table'); body.textContent = '';
  if (!list.length) { const tr = el('tr'); const td = el('td', 'muted', t('kvkNobody')); td.colSpan = 3; tr.appendChild(td); body.appendChild(tr); return; }
  list.forEach(function (p) {
    const tr = el('tr'); const nm = el('td'); nm.appendChild(el('div', '', p.n)); nm.appendChild(el('span', 'muted', p.a)); tr.appendChild(nm);
    const c = el('td'); c.appendChild(el('span', 'chip ' + (p.t ? 'ok' : 'bad'), p.t ? t('done') : t('missing'))); tr.appendChild(c);
    const d = el('td');
    if (p.np) d.appendChild(el('span', 'chip gold', t('notPresent')));
    else if (p.h === null) d.appendChild(el('span', 'chip bad', t('missing')));
    else { const n = p.h.reduce(function (s, x) { return s + x; }, 0); d.appendChild(el('span', 'chip ' + (n ? 'ok' : 'gold'), n ? t('nHours', { n: n }) : t('noHours'))); }
    tr.appendChild(d); body.appendChild(tr);
  });
}

function drawKvkMine() {
  const out = document.getElementById('kvk-mine-out'); out.textContent = '';
  const d = kvkData(), name = document.getElementById('kvk-mine').value;
  const k = norm(name); if (!k) return;
  const known = d.players.filter(function (x) { return norm(x.n) === k; })[0];
  if (!known) { out.appendChild(el('p', 'muted', t('kvkNoPlayer'))); return; }
  const box = el('div', 'me'); box.appendChild(el('div', 'head', known.n + (known.a ? ' · ' + known.a : '')));
  for (let h = 0; h < d.hours; h++) {
    const w = kvkWhere(known.n, h); const row = el('div', 'row'); row.appendChild(el('b', '', t('hourN', { n: h + 1 })));
    const c = el('div', 'wrap'); c.style.alignItems = 'center'; c.appendChild(kvkCell(w));
    if (w.r) { c.appendChild(el('span', '', t(w.lead ? 'kvkYouLead' : 'kvkJoin', { name: w.r.name }))); c.appendChild(el('span', 'chip ' + (w.r.type === 'Castle' ? 'gold' : ''), w.r.type)); }
    else if (w.reserve) c.appendChild(el('span', '', t('kvkReserveMe')));
    else c.appendChild(el('span', 'muted', t(w.off)));
    row.appendChild(c); box.appendChild(row);
  }
  out.appendChild(box);
}

function drawKvkHour() {
  const d = kvkData();
  if (kvkHour >= d.hours) kvkHour = 0;
  const seg = document.getElementById('kvk-hours'); seg.textContent = '';
  for (let h = 0; h < d.hours; h++) {
    const b = el('button', '', 'H' + (h + 1)); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(h === kvkHour));
    b.addEventListener('click', function () { kvkHour = h; drawKvkHour(); }); seg.appendChild(b);
  }
  const cards = document.getElementById('kvk-cards'); cards.textContent = '';
  d.rallies.forEach(function (r) {
    const c = el('div', 'rc'); const h = el('h3', '', r.name + ' · ' + r.type);
    if (!r.run[kvkHour]) { h.appendChild(el('span', 'chip bad', t('notRunning'))); c.appendChild(h); cards.appendChild(c); return; }
    const m = d.plan[kvkHour].slots[r.name] || []; h.appendChild(el('span', 'chip ok', t('nJoiners', { n: m.length }))); c.appendChild(h);
    const ul = el('ul'); const l = el('li'); l.appendChild(el('span', '', r.name)); l.appendChild(el('span', 'chip gold', t('leaderStar'))); ul.appendChild(l);
    m.forEach(function (n) { const li = el('li'); li.appendChild(el('span', '', n)); li.appendChild(el('span', 'muted', kvkAllianceOf(d, n))); ul.appendChild(li); });
    c.appendChild(ul); cards.appendChild(c);
  });
  const rs = d.plan[kvkHour].reserve;
  document.getElementById('kvk-res-t').textContent = t('reserveN', { n: rs.length });
  const w = document.getElementById('kvk-res'); w.textContent = '';
  if (!rs.length) w.appendChild(el('span', 'muted', t('reserveNobody')));
  rs.forEach(function (n) { w.appendChild(el('span', 'pill', n)); });
}

function drawKvkMatrix() {
  const d = kvkData();
  const leg = document.getElementById('kvk-legend'); leg.textContent = '';
  d.rallies.forEach(function (r) { const s = el('span', 'chip'); s.appendChild(el('span', 'cell c' + ((r.k - 1) % 4 + 1), r.name.charAt(0).toUpperCase())); s.appendChild(document.createTextNode(r.name + ' · ' + r.type)); leg.appendChild(s); });
  leg.appendChild(el('span', 'chip', t('rReserve')));
  const tbl = document.getElementById('kvk-matrix'); tbl.textContent = '';
  const hd = el('tr'); hd.appendChild(el('th', '', t('thPlayer')));
  for (let h = 1; h <= d.hours; h++) hd.appendChild(el('th', '', 'H' + h)); tbl.appendChild(hd);
  const leads = d.rallies.map(function (r) { return norm(r.name); });
  d.players.slice().sort(function (a, b) {
    return ((leads.indexOf(norm(b.n)) !== -1 ? 1 : 0) - (leads.indexOf(norm(a.n)) !== -1 ? 1 : 0)) || a.n.localeCompare(b.n);
  }).forEach(function (p) {
    const tr = el('tr'); tr.appendChild(el('td', '', p.n + (leads.indexOf(norm(p.n)) !== -1 ? ' ★' : '')));
    for (let h = 0; h < d.hours; h++) { const td = el('td'); td.appendChild(kvkCell(kvkWhere(p.n, h))); tr.appendChild(td); }
    tbl.appendChild(tr);
  });
}

function renderKvk() {
  const d = kvkData();
  const msg = document.getElementById('kvk-msg');
  msg.hidden = !kvkMsgKey; msg.textContent = kvkMsgKey ? t(kvkMsgKey) : '';
  document.getElementById('kvk-note').hidden = !d;
  document.getElementById('kvk-status').hidden = !!d || !kvk;
  document.getElementById('kvk-plan').hidden = !d;
  const st = document.getElementById('kvk-stamp');
  st.textContent = !kvk ? '' : (d ? t('kvkPublished', { t: d.published }) : t('kvkNotPublished')) + ' · ' + t('checkingEvery') + (kvkChecked ? ' · ' + t('lastChecked', { t: kvkChecked.toUTCString().slice(17, 22) }) : '');
  if (!kvk) return;
  if (!d) { drawKvkStatus(); return; }
  const seg = document.getElementById('kvk-tabs'); seg.textContent = '';
  KVK_TABS.forEach(function (tb) {
    const b = el('button', '', t(tb[1])); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(tb[0] === kvkTab));
    b.addEventListener('click', function () { kvkTab = tb[0]; renderKvk(); }); seg.appendChild(b);
  });
  document.getElementById('kvk-mine-box').hidden = kvkTab !== 'mine';
  document.getElementById('kvk-hour-box').hidden = kvkTab !== 'hour';
  document.getElementById('kvk-mx-box').hidden = kvkTab !== 'matrix';
  if (kvkTab === 'mine') drawKvkMine(); else if (kvkTab === 'hour') drawKvkHour(); else drawKvkMatrix();
}

/* Forms are open until leadership publishes the rallies, then they close. */
function applyKvkForms() {
  const closed = !!kvkData();
  Array.prototype.forEach.call(document.querySelectorAll('#list-kvk a.btn'), function (a) {
    const url = LINKS.kvk[a.getAttribute('data-key')];
    const go = a.querySelector('.go');
    if (closed || !url) { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); go.textContent = closed ? t('closedWord') : '…'; }
    else { a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.removeAttribute('aria-disabled'); go.textContent = t('openForm'); }
  });
}

function loadKvk() {
  if (!KVK_URL) { kvkMsgKey = 'kvkNotSet'; renderKvk(); return Promise.resolve(); }
  return fetch(KVK_URL + (KVK_URL.indexOf('?') === -1 ? '?' : '&') + 'action=kvk&t=' + Date.now())
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (!res || !res.ok || !res.status || !Array.isArray(res.status.players)) { kvkMsgKey = 'kvkFail1'; renderKvk(); return; }
      kvkMsgKey = ''; kvkChecked = new Date();
      kvk = res;
      applyKvkForms();
      renderKvk();
    }).catch(function () { if (!kvk) { kvkMsgKey = 'kvkFail2'; renderKvk(); } });
}
function startKvk() { loadKvk(); if (!kvkTimer) kvkTimer = setInterval(function () { if (!document.hidden) loadKvk(); }, 60000); }
function stopKvk() { if (kvkTimer) { clearInterval(kvkTimer); kvkTimer = null; } }
LANG_HOOKS.push(function () { applyKvkForms(); renderKvk(); });
document.getElementById('kvk-q').addEventListener('input', function () { if (kvk) drawKvkStatus(); });
document.getElementById('kvk-mine').addEventListener('input', function () { if (kvkData()) drawKvkMine(); });
Array.prototype.forEach.call(document.querySelectorAll('#kvk-al button'), function (b) {
  b.addEventListener('click', function () {
    kvkAlliance = b.getAttribute('data-al');
    Array.prototype.forEach.call(document.querySelectorAll('#kvk-al button'), function (x) { x.setAttribute('aria-selected', String(x === b)); });
    if (kvk) drawKvkStatus();
  });
});
Array.prototype.forEach.call(document.querySelectorAll('#kvk-miss button'), function (b) {
  b.addEventListener('click', function () {
    kvkMissing = b.getAttribute('data-m') === '1';
    Array.prototype.forEach.call(document.querySelectorAll('#kvk-miss button'), function (x) { x.setAttribute('aria-selected', String(x === b)); });
    if (kvk) drawKvkStatus();
  });
});

