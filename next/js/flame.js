/* flame.js - Flamedragon Tyrant (VAL and ICE together): the registration form on the site and the rally plan.
   Data comes from the Flamedragon web app (FLAME_URL in config.js). */
if (typeof FLAME_URL === 'undefined') window.FLAME_URL = '';

let fl = null, flTimer = null, flMsgKey = '', flChecked = null;
let fpTab = 'mine', fpHour = 0;
const FP_TABS = [['mine', 'tabMine'], ['hour', 'tabHour'], ['matrix', 'tabMatrix'], ['points', 'fTabPoints']];
const FL_TYPES = [['fInf', 0], ['fCav', 1], ['fArc', 2]];     // name key, icon number (troop-0.png shield, troop-1.png horse, troop-2.png archer)
const FL_TG = ['TC30', 'TG1', 'TG2', 'TG3', 'TG4', 'TG5', 'TG6', 'TG7', 'TG8'];
const FL_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const FL_HOURS = 6;

function flData() { return fl && fl.published && fl.data ? fl.data : null; }
function flRegOpen() { return !!fl && fl.status === 'open'; }
function flUtc(iso) {
  const d = new Date(iso); if (isNaN(d)) return '';
  const p = function (n) { return (n < 10 ? '0' : '') + n; };
  return p(d.getUTCDate()) + '-' + p(d.getUTCMonth() + 1) + '-' + d.getUTCFullYear() + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ' UTC';
}

/* ---------------- the Flamedragon page: Registration and Plan buttons ---------------- */
function setFlBtn(id, goId, enabled, label) {
  const b = document.getElementById(id);
  if (enabled) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
  document.getElementById(goId).textContent = label;
}
function renderFlame() {
  const open = flRegOpen(), pub = !!flData();
  setFlBtn('btn-flame-reg', 'go-flame-reg', open, open ? t('openArrow') : (fl && fl.status === 'closed' ? t('closedWord') : t('locked')));
  setFlBtn('btn-flame-plan', 'go-flame-plan', pub, pub ? t('openArrow') : t('locked'));
  const st = document.getElementById('flame-status'), msg = document.getElementById('flame-msg');
  let text = '';
  if (fl) {
    if (fl.status === 'open') text = t('fStOpen', { t: flUtc(fl.closes) });
    else if (fl.status === 'closed') text = t('fStClosed');
    else if (fl.opens) text = t('fStBefore', { t: flUtc(fl.opens) });
    if (!pub) text += (text ? ' · ' : '') + t('fPlanLocked');
  }
  st.hidden = !text; st.textContent = text;
  msg.hidden = !flMsgKey; msg.textContent = flMsgKey ? t(flMsgKey) : '';
  // registration page: dates and a disabled send button while it is not open
  const until = document.getElementById('flame-until');
  if (until) until.textContent = !fl ? '' : fl.status === 'open' ? t('fStOpen', { t: flUtc(fl.closes) }) : fl.status === 'closed' ? t('fStClosed') : (fl.opens ? t('fStBefore', { t: flUtc(fl.opens) }) : t('fErrNotOpen'));
  const send = document.getElementById('fl-send'); if (send) send.disabled = !open;
}

/* ---------------- the registration form ---------------- */
let flAvail = [];     // 'all' | 'points' | 1..6
function flAvailOptions() {
  const o = [['all', t('fAll')]];
  for (let h = 1; h <= FL_HOURS; h++) o.push([h, t('hourN', { n: h })]);
  o.push(['points', t('fPoints')]);
  return o;
}
function drawAvail() {
  const box = document.getElementById('fl-avail'); box.textContent = '';
  flAvailOptions().forEach(function (o) {
    const b = el('button', 'fl-chip', o[1]); b.type = 'button'; b.setAttribute('role', 'checkbox');
    b.setAttribute('aria-checked', String(flAvail.indexOf(o[0]) !== -1));
    b.addEventListener('click', function () {
      const i = flAvail.indexOf(o[0]);
      if (i !== -1) flAvail.splice(i, 1);
      else {
        if (o[0] === 'all' || o[0] === 'points') flAvail = [o[0]];
        else flAvail = flAvail.filter(function (x) { return typeof x === 'number'; }).concat([o[0]]);
      }
      drawAvail();
    });
    box.appendChild(b);
  });
}
function drawTroops() {
  const box = document.getElementById('fl-troops');
  const keep = {};
  Array.prototype.forEach.call(box.querySelectorAll('select'), function (s) { keep[s.id] = s.value; });
  box.textContent = '';
  FL_TYPES.forEach(function (ty, k) {
    const row = el('div', 'fl-trow');
    const img = document.createElement('img'); img.src = 'images/troop-' + ty[1] + '.png'; img.alt = ''; img.draggable = false;
    img.onerror = function () { img.style.visibility = 'hidden'; };
    row.appendChild(img);
    const right = el('div'); right.appendChild(el('div', 'fl-tname', t(ty[0])));
    const pair = el('div', 'fl-pair');
    [['tg', FL_TG.map(function (x, i) { return [i, x]; }), 'fTG'], ['tier', FL_ROMAN.map(function (x, i) { return [i + 1, 'T ' + x]; }), 'fTier']].forEach(function (c) {
      const s = document.createElement('select'); s.id = 'fl-' + c[0] + k;
      s.setAttribute('aria-label', t(ty[0]) + ' · ' + t(c[2]));
      const first = document.createElement('option'); first.value = ''; first.textContent = t('fChoose') + ' · ' + t(c[2]); s.appendChild(first);
      c[1].forEach(function (o) { const op = document.createElement('option'); op.value = String(o[0]); op.textContent = o[1]; s.appendChild(op); });
      s.value = keep[s.id] || '';
      pair.appendChild(s);
    });
    right.appendChild(pair); row.appendChild(right); box.appendChild(row);
  });
}
let flAlly = '';
function drawAlly() {
  Array.prototype.forEach.call(document.querySelectorAll('#fl-ally .fl-chip'), function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-v') === flAlly)); });
}
function flResult(key, kind) {
  const m = document.getElementById('fl-result');
  m.hidden = !key; m.className = 'fl-msg' + (kind ? ' ' + kind : ''); m.textContent = key ? t(key) : '';
}
const FL_ERR = { closed: 'fErrClosed', not_open: 'fErrNotOpen', no_name: 'fErrName', no_alliance: 'fErrAlliance', no_avail: 'fErrAvail', no_troops: 'fErrTroops' };
function submitFlame(ev) {
  ev.preventDefault();
  if (!FLAME_URL) { flResult('fNotSet', 'err'); return; }
  const name = document.getElementById('fl-name').value.replace(/\s+/g, ' ').trim();
  if (!name) { flResult('fErrName', 'err'); return; }
  if (!flAlly) { flResult('fErrAlliance', 'err'); return; }
  if (!flAvail.length) { flResult('fErrAvail', 'err'); return; }
  const troops = [];
  for (let k = 0; k < 3; k++) {
    const tg = document.getElementById('fl-tg' + k).value, tier = document.getElementById('fl-tier' + k).value;
    if (tg === '' || tier === '') { flResult('fErrTroops', 'err'); return; }
    troops.push([Number(tg), Number(tier)]);
  }
  const url = FLAME_URL + (FLAME_URL.indexOf('?') === -1 ? '?' : '&') + 'action=register&name=' + encodeURIComponent(name) + '&alliance=' + flAlly +
    '&avail=' + encodeURIComponent(JSON.stringify(flAvail)) + '&troops=' + encodeURIComponent(JSON.stringify(troops)) + '&t=' + Date.now();
  const btn = document.getElementById('fl-send'); btn.disabled = true; btn.textContent = t('fSending'); flResult('');
  fetch(url).then(function (r) { return r.json(); }).then(function (res) {
    if (res && res.ok) { flResult('fOk', 'ok'); try { localStorage.setItem('flame-name', name); localStorage.setItem('flame-ally', flAlly); } catch (e) { /* ignore */ } }
    else flResult(FL_ERR[res && res.error] || 'fErrOther', 'err');
  }).catch(function () { flResult('fErrNet', 'err'); }).then(function () { btn.textContent = t('fSend'); btn.disabled = !flRegOpen(); loadFlame(); });
}
function initFlameForm() {
  try { document.getElementById('fl-name').value = localStorage.getItem('flame-name') || ''; flAlly = localStorage.getItem('flame-ally') || ''; } catch (e) { /* ignore */ }
  if (flAlly !== 'VAL' && flAlly !== 'ICE') flAlly = '';
  Array.prototype.forEach.call(document.querySelectorAll('#fl-ally .fl-chip'), function (b) { b.addEventListener('click', function () { flAlly = b.getAttribute('data-v'); drawAlly(); }); });
  document.getElementById('flame-form').addEventListener('submit', submitFlame);
  drawAlly(); drawAvail(); drawTroops();
}

/* ---------------- the plan ---------------- */
function fpWhere(name, h) {
  const d = flData(), k = norm(name);
  const lead = d.rallies.filter(function (r) { return norm(r.name) === k; })[0];
  if (lead) return lead.run[h] ? { r: lead, lead: true } : { off: 'kvkOff1' };
  const slots = d.plan[h].slots;
  for (let i = 0; i < d.rallies.length; i++) {
    const r = d.rallies[i];
    if ((slots[r.name] || []).some(function (n) { return norm(n) === k; })) return { r: r };
  }
  if (d.plan[h].reserve.some(function (n) { return norm(n) === k; })) return { reserve: true };
  if ((d.points || []).some(function (x) { return norm(x.n) === k; })) return { points: true };
  return { off: 'kvkNotAvail' };
}
function fpCell(w) {
  if (w.r) return el('span', 'cell c' + ((w.r.k - 1) % 4 + 1), w.r.name.charAt(0).toUpperCase());
  if (w.reserve) return el('span', 'cell res', 'R');
  if (w.points) return el('span', 'cell res', 'P');
  return el('span', 'cell off', '–');
}
function fpPlayer(d, name) { return d.players.filter(function (x) { return norm(x.n) === norm(name); })[0] || null; }
function fpTypeChip(d, name) { const p = fpPlayer(d, name); return p && p.ty === 'P' ? el('span', 'chip', t('fPtsPartial')) : null; }
function fpRallyType(r) { return r.type === 'TG8T11' ? 'TG8 T11' : t('fAnyChip'); }

function drawFpMine() {
  const out = document.getElementById('fp-mine-out'); out.textContent = '';
  const d = flData(), k = norm(document.getElementById('fp-mine').value); if (!k) return;
  const known = fpPlayer(d, document.getElementById('fp-mine').value);
  if (!known) { out.appendChild(el('p', 'muted', t('kvkNoPlayer'))); return; }
  const box = el('div', 'me'); box.appendChild(el('div', 'head', known.n + (known.a ? ' · ' + known.a : '')));
  if ((d.points || []).some(function (x) { return norm(x.n) === k; }) && !d.rallies.some(function (r) { return norm(r.name) === k; })) {
    const row = el('div', 'row'); row.style.gridTemplateColumns = '1fr'; row.appendChild(el('span', '', t('fMinePts'))); box.appendChild(row); out.appendChild(box); return;
  }
  for (let h = 0; h < d.hours; h++) {
    const w = fpWhere(known.n, h); const row = el('div', 'row'); row.appendChild(el('b', '', t('hourN', { n: h + 1 })));
    const c = el('div', 'wrap'); c.style.alignItems = 'center'; c.appendChild(fpCell(w));
    if (w.r) { c.appendChild(el('span', '', t(w.lead ? 'kvkYouLead' : 'kvkJoin', { name: w.r.name }))); c.appendChild(el('span', 'chip ' + (w.r.type === 'TG8T11' ? 'gold' : ''), fpRallyType(w.r))); }
    else if (w.reserve) c.appendChild(el('span', '', t('kvkReserveMe')));
    else c.appendChild(el('span', 'muted', t(w.off || 'kvkNotAvail')));
    row.appendChild(c); box.appendChild(row);
  }
  out.appendChild(box);
}
function drawFpHour() {
  const d = flData();
  if (fpHour >= d.hours) fpHour = 0;
  const seg = document.getElementById('fp-hours'); seg.textContent = '';
  for (let h = 0; h < d.hours; h++) {
    const b = el('button', '', 'H' + (h + 1)); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(h === fpHour));
    b.addEventListener('click', function () { fpHour = h; drawFpHour(); }); seg.appendChild(b);
  }
  const cards = document.getElementById('fp-cards'); cards.textContent = '';
  d.rallies.forEach(function (r) {
    const c = el('div', 'rc'); const hd = el('h3', '', r.name + ' · ' + fpRallyType(r));
    if (!r.run[fpHour]) { hd.appendChild(el('span', 'chip bad', t('notRunning'))); c.appendChild(hd); cards.appendChild(c); return; }
    const m = d.plan[fpHour].slots[r.name] || []; hd.appendChild(el('span', 'chip ok', t('nJoiners', { n: m.length }))); c.appendChild(hd);
    const ul = el('ul'); const l = el('li'); l.appendChild(el('span', '', r.name)); l.appendChild(el('span', 'chip gold', t('leaderStar'))); ul.appendChild(l);
    m.forEach(function (n) {
      const li = el('li'); li.appendChild(el('span', '', n));
      const right = el('span', 'wrap'); const tc = fpTypeChip(d, n); if (tc) right.appendChild(tc);
      right.appendChild(el('span', 'muted', (fpPlayer(d, n) || {}).a || '')); li.appendChild(right); ul.appendChild(li);
    });
    c.appendChild(ul); cards.appendChild(c);
  });
  const rs = d.plan[fpHour].reserve;
  document.getElementById('fp-res-t').textContent = t('reserveN', { n: rs.length });
  const w = document.getElementById('fp-res'); w.textContent = '';
  if (!rs.length) w.appendChild(el('span', 'muted', t('reserveNobody')));
  rs.forEach(function (n) { w.appendChild(el('span', 'pill', n)); });
}
function drawFpMatrix() {
  const d = flData();
  const leg = document.getElementById('fp-legend'); leg.textContent = '';
  d.rallies.forEach(function (r) { const s = el('span', 'chip'); s.appendChild(el('span', 'cell c' + ((r.k - 1) % 4 + 1), r.name.charAt(0).toUpperCase())); s.appendChild(document.createTextNode(r.name + ' · ' + fpRallyType(r))); leg.appendChild(s); });
  leg.appendChild(el('span', 'chip', 'R · ' + t('rReserve')));
  leg.appendChild(el('span', 'chip', 'P · ' + t('fTabPoints')));
  const tbl = document.getElementById('fp-matrix'); tbl.textContent = '';
  const hd = el('tr'); hd.appendChild(el('th', '', t('thPlayer')));
  for (let h = 1; h <= d.hours; h++) hd.appendChild(el('th', '', 'H' + h)); tbl.appendChild(hd);
  const leads = d.rallies.map(function (r) { return norm(r.name); });
  d.players.slice().sort(function (a, b) {
    return ((leads.indexOf(norm(b.n)) !== -1 ? 1 : 0) - (leads.indexOf(norm(a.n)) !== -1 ? 1 : 0)) || a.n.localeCompare(b.n);
  }).forEach(function (p) {
    const tr = el('tr'); tr.appendChild(el('td', '', p.n + (leads.indexOf(norm(p.n)) !== -1 ? ' ★' : '')));
    for (let h = 0; h < d.hours; h++) { const td = el('td'); td.appendChild(fpCell(fpWhere(p.n, h))); tr.appendChild(td); }
    tbl.appendChild(tr);
  });
}
function drawFpPoints() {
  const d = flData(), w = document.getElementById('fp-pts'); w.textContent = '';
  const list = (d.points || []).slice().sort(function (a, b) { return a.n.localeCompare(b.n); });
  if (!list.length) w.appendChild(el('span', 'muted', t('reserveNobody')));
  list.forEach(function (x) {
    const s = el('span', 'pill', x.n + (x.a ? ' · ' + x.a : '') + (x.w === 't' ? ' · ' + t('fPtsPartial') : ''));
    w.appendChild(s);
  });
}
function renderFlamePlan() {
  const d = flData();
  const msg = document.getElementById('fp-msg');
  const m = !fl ? flMsgKey : (!d ? 'fNoPlan' : '');
  msg.hidden = !m; msg.textContent = m ? t(m) : '';
  document.getElementById('fp-plan').hidden = !d;
  document.getElementById('fp-stamp').textContent = d ? t('kvkPublished', { t: d.published }) + ' · ' + t('checkingEvery') + (flChecked ? ' · ' + t('lastChecked', { t: flChecked.toUTCString().slice(17, 22) }) : '') : '';
  if (!d) return;
  const seg = document.getElementById('fp-tabs'); seg.textContent = '';
  FP_TABS.forEach(function (tb) {
    const b = el('button', '', t(tb[1])); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(tb[0] === fpTab));
    b.addEventListener('click', function () { fpTab = tb[0]; renderFlamePlan(); }); seg.appendChild(b);
  });
  ['mine', 'hour', 'mx', 'pts'].forEach(function (k) {
    document.getElementById('fp-' + k + '-box').hidden = (k === 'mx' ? 'matrix' : k === 'pts' ? 'points' : k) !== fpTab;
  });
  if (fpTab === 'mine') drawFpMine(); else if (fpTab === 'hour') drawFpHour(); else if (fpTab === 'matrix') drawFpMatrix(); else drawFpPoints();
}

/* ---------------- loading ---------------- */
function renderFlameAll() { renderFlame(); renderFlamePlan(); }
function loadFlame() {
  if (!FLAME_URL) { flMsgKey = 'fNotSet'; renderFlameAll(); return Promise.resolve(); }
  return fetch(FLAME_URL + (FLAME_URL.indexOf('?') === -1 ? '?' : '&') + 'action=state&t=' + Date.now())
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (!res || !res.ok) { flMsgKey = 'kvkFail1'; renderFlameAll(); return; }
      flMsgKey = ''; flChecked = new Date(); fl = res; renderFlameAll();
    }).catch(function () { if (!fl) { flMsgKey = 'kvkFail2'; renderFlameAll(); } });
}
function startFlame() { loadFlame(); if (!flTimer) flTimer = setInterval(function () { if (!document.hidden) loadFlame(); }, 60000); }
function stopFlame() { if (flTimer) { clearInterval(flTimer); flTimer = null; } }
LANG_HOOKS.push(function () { drawAvail(); drawTroops(); renderFlameAll(); const b = document.getElementById('fl-send'); if (b) b.textContent = t('fSend'); });
document.getElementById('fp-mine').addEventListener('input', function () { if (flData()) drawFpMine(); });
initFlameForm();
