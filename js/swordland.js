/* swordland.js - Swordland: form buttons in four languages, registered players, and the Swordland Plan
   (teams published by leadership). Data comes from the Swordland web app (TEAMS_URL in config.js). */

const SWORDLAND_FORMS = [
  { key: 'en', code: 'EN', name: 'English', go: 'Open form →' },
  { key: 'es', code: 'ES', name: 'Español', go: 'Abrir formulario →' },
  { key: 'it', code: 'IT', name: 'Italiano', go: 'Apri il modulo →' },
  { key: 'ar', code: 'ع', name: 'العربية (العراق)', go: '← افتح الاستمارة', cls: 'ar' }
];
renderList('swordland', SWORDLAND_FORMS);
/* ICE alliance: forms in English, Chinese and Thai (links in LINKS.swordlandIce, web app in TEAMS_URL_ICE). */
const SWORDLAND_FORMS_ICE = [
  { key: 'en', code: 'EN', name: 'English', go: 'Open form →' },
  { key: 'zh', code: '中', name: '中文', go: '打开表单 →' },
  { key: 'th', code: 'ไทย', name: 'ภาษาไทย', go: 'เปิดแบบฟอร์ม →' }
];
renderList('swordlandIce', SWORDLAND_FORMS_ICE);

/* Which alliance's Swordland is on screen: 'val' or 'ice'. The same pages (forms, registered, plan) are used for both. */
let swAl = 'val', swLabel = 'VAL';
function setSwTitles() {
  document.getElementById('sw-title').textContent = 'Swordland · ' + swLabel;
  document.getElementById('plan-title').textContent = t('planTitle') + ' · ' + swLabel;
}
function swUrl() { return swAl === 'ice' ? TEAMS_URL_ICE : TEAMS_URL; }
function setSwordlandAlliance(al) {
  al = al === 'ice' ? 'ice' : 'val';
  const label = al === 'ice' ? 'ICE' : 'VAL';
  document.getElementById('list-swordland').hidden = al !== 'val';
  document.getElementById('list-swordlandIce').hidden = al !== 'ice';
  swLabel = label; setSwTitles();
  if (al === swAl) return;
  swAl = al;
  // other alliance: forget the data of the first one until the new answer arrives
  teams = null; teamsJson = ''; teamsChecked = null; registered = null; regMsgKey = ''; legionIdx = 0; planView = null; regIdx = 0;
  applyForms(); renderMe(); renderPlan(); renderReg(); renderStamp();
}

/* ---------------- Swordland Plan (teams published by leadership) ---------------- */

let teams = null;          // published data, or null when leadership has not published
let teamsJson = '';        // last answer, to redraw only when something changed
let teamsChecked = null;
let teamsTimer = null;
let legionIdx = 0, planView = null, query = '';
let registered = null, regIdx = 0, regMsgKey = '', regMsgVars = null;
const TOP = ['Swordshrine', 'Hall of Reformation', 'Mercenary Camp'];

/* Legion names come from the sheet ("Legion 1"); show them in the chosen language. */
function lgName(n) { const m = /^Legion\s+(\d+)$/i.exec(String(n || '')); return m ? t('legion', { n: m[1] }) : n; }
function legions() { return teams && teams.legions ? teams.legions : []; }
function buildings(lg, plan, key) { return ((lg.plans || {})[plan] || {})[key] || []; }
function openAt(plan, b) {
  const tm = teams.times || {};
  if (plan === 'B' && b === 'Swordshrine') return t('openLast', { n: tm.b });
  return t('openMin', { n: TOP.indexOf(b) !== -1 ? tm.top : tm.reg });
}
function buildingChips(lg, plan, key) {
  const box = el('div', 'bld');
  const list = buildings(lg, plan, key);
  if (!list.length) { box.appendChild(el('span', 'muted', t(key === 'strike' && plan === 'B' ? 'supportsTeams' : 'noBuilding'))); return box; }
  list.forEach(function (b) {
    const c = el('span', 'chip'); c.appendChild(document.createTextNode(b + ' '));
    c.appendChild(el('small', '', openAt(plan, b))); box.appendChild(c);
  });
  return box;
}
function planNote(lg, view, g) {
  const n = ((teams.notes || {})[lg.name] || {})[view] || {};
  return n[g] || '';
}
function noteBox(text, cls) {
  const b = el('div', 'nt' + (cls ? ' ' + cls : ''));
  if (cls !== 'gen') b.appendChild(el('b', '', t('ssNoteLabel')));
  b.appendChild(el('p', '', text)); return b;
}
function isCart(lg, name) { return lg.carts.some(function (n) { return norm(n) === norm(name); }); }

function renderStamp() {
  const s = document.getElementById('plan-stamp');
  if (!teams) { s.textContent = ''; return; }
  let txt = t('stampPub', { t: teams.published });
  if (teamsChecked) txt += ' · ' + t('lastChecked', { t: teamsChecked.toUTCString().slice(17, 22) });
  s.textContent = txt;
}

function renderMe() {
  const box = document.getElementById('plan-me'); box.textContent = '';
  const k = norm(query); if (!k || !teams) return;
  const found = [];
  legions().forEach(function (lg) {
    let hit = null;
    lg.groups.forEach(function (g) { g.members.forEach(function (m) { if (!hit && norm(m.n) === k) hit = { lg: lg, g: g, m: m }; }); });
    if (!hit) { const s = lg.subs.filter(function (n) { return norm(n) === k; })[0]; if (s) hit = { lg: lg, sub: true, m: { n: s } }; }
    if (hit) found.push(hit);
  });
  if (!found.length) { box.appendChild(el('div', 'empty', t('noPlayerPlan'))); return; }
  found.forEach(function (f) {
    const card = el('div', 'me');
    const head = el('div', 'me-head');
    head.appendChild(el('div', 'n', f.m.n));
    head.appendChild(el('div', 'w', lgName(f.lg.name) + (f.lg.type ? ' · ' + t('swordlandType', { type: f.lg.type }) : '') + (f.lg.hour ? ' · ' + f.lg.hour : '')));
    card.appendChild(head);
    const body = el('div', 'me-body');
    if (f.sub) {
      body.appendChild(el('p', '', t('subNote')));
    } else {
      const roles = el('div', 'roles');
      roles.appendChild(el('span', 'chip solid', f.g.title));
      if (f.m.lead) roles.appendChild(el('span', 'chip rl', t('rallyLead')));
      if (isCart(f.lg, f.m.n)) roles.appendChild(el('span', 'chip cart', t('cartTeam')));
      body.appendChild(roles);
      body.appendChild(el('p', 'label', t('yourTeamCaptures', { p: f.lg.plan })));
      body.appendChild(buildingChips(f.lg, f.lg.plan, f.g.key));
      const fr = f.lg.finalRally || [];
      if (f.lg.plan === 'B' && fr.some(function (n) { return norm(n) === norm(f.m.n); })) {
        body.appendChild(el('p', 'label', t('finalRallyLabel')));
        body.appendChild(el('p', '', t('finalRallyMe', { names: fr.join(', '), n: teams.times.b, lead: fr[0] })));
      }
      if (f.g.key === 'strike') body.appendChild(el('p', 'muted', t('waitAt', { w: teams.wait })));
      body.appendChild(el('p', 'muted', t('changesAuto')));
    }
    card.appendChild(body); box.appendChild(card);
  });
}

function renderPlan() {
  const has = !!teams && legions().length > 0;
  document.getElementById('plan-empty').hidden = has;
  document.getElementById('plan-content').hidden = !has;
  if (!has) return;
  const all = legions();
  if (legionIdx >= all.length) { legionIdx = 0; planView = null; }
  const seg = document.getElementById('plan-legions'); seg.textContent = '';
  all.forEach(function (lg, i) {
    const b = el('button', '', lgName(lg.name) + (lg.type ? ' · ' + lg.type : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === legionIdx));
    b.addEventListener('click', function () { legionIdx = i; planView = null; renderPlan(); }); seg.appendChild(b);
  });
  const lg = all[legionIdx];
  const view = planView || lg.plan;
  const head = document.getElementById('plan-legion-head'); head.textContent = '';
  const row = el('div', 'row');
  if (lg.type) row.appendChild(el('span', 'chip solid', t('swordlandType', { type: lg.type })));
  if (lg.hour) row.appendChild(el('span', 'chip', lg.hour));
  row.appendChild(el('span', 'chip', t('planInUse', { p: lg.plan })));
  head.appendChild(row);

  const ps = document.getElementById('plan-plans'); ps.textContent = '';
  ['A', 'B'].forEach(function (p) {
    const b = el('button', '', t(p === lg.plan ? 'planBtnUse' : 'planBtn', { p: p })); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(p === view));
    b.addEventListener('click', function () { planView = p; renderPlan(); }); ps.appendChild(b);
  });
  const strike = buildings(lg, view, 'strike').join(', ') || t('itsBuildings');
  document.getElementById('plan-note').textContent = view === 'A'
    ? (lg.groups.some(function (g) { return g.key === 'strike'; }) ? t('planNoteAStrike', { w: teams.wait, n: teams.times.top, b: strike }) : t('planNoteA', { n: teams.times.top }))
    : t('planNoteB', { n: teams.times.b });

  const grid = document.getElementById('plan-groups'); grid.textContent = '';
  const gen = planNote(lg, view, '(General)'); if (gen) grid.appendChild(noteBox(gen, 'gen'));
  if (view === 'B' && (lg.finalRally || []).length) {
    const fc = el('div', 'card strike'); const fh = el('h3', '', t('finalRallyTitle')); fh.appendChild(el('span', '', t('openLast', { n: teams.times.b }))); fc.appendChild(fh);
    fc.appendChild(el('p', 'muted wait', t('finalRallyText')));
    const fu = el('ul'); lg.finalRally.forEach(function (n, i) { const li = el('li'); li.appendChild(el('span', '', n)); if (i === 0) li.appendChild(el('span', 'chip rl', t('rallyLead'))); fu.appendChild(li); });
    fc.appendChild(fu); grid.appendChild(fc);
  }
  lg.groups.forEach(function (g) {
    const card = el('div', 'card' + (g.key === 'strike' ? ' strike' : ''));
    const h = el('h3', '', g.title); h.appendChild(el('span', '', t('nPlayers', { n: g.members.length }))); card.appendChild(h);
    if (g.key !== 'strike' || buildings(lg, view, g.key).length) card.appendChild(el('p', 'muted wait', t('firstCaptureOf')));
    card.appendChild(buildingChips(lg, view, g.key));
    if (g.key === 'strike') card.appendChild(el('p', 'muted wait', t(buildings(lg, view, g.key).length ? 'waitsAt' : 'holds', { w: teams.wait })));
    const gn = planNote(lg, view, g.key === 'strike' ? 'Strike' : 'Team ' + g.key.slice(1)); if (gn) card.appendChild(noteBox(gn));
    const ul = el('ul');
    g.members.forEach(function (m) {
      const li = el('li'); li.appendChild(el('span', '', m.n));
      const tags = el('span', 'roles');
      if (m.lead) tags.appendChild(el('span', 'chip rl', t('rallyLead')));
      if (isCart(lg, m.n)) tags.appendChild(el('span', 'chip cart', t('cart')));
      li.appendChild(tags); ul.appendChild(li);
    });
    card.appendChild(ul); grid.appendChild(card);
  });

  // keep open/closed state of the lists while redrawing
  const wasOpen = {};
  Array.prototype.forEach.call(document.querySelectorAll('#plan-extra details'), function (d) { wasOpen[d.getAttribute('data-k')] = d.open; });
  const extra = document.getElementById('plan-extra'); extra.textContent = '';
  const mk = function (k, title, names) {
    if (!names.length) return;
    const d = el('details'); d.setAttribute('data-k', k); d.open = !!wasOpen[k];
    d.appendChild(el('summary', '', title));
    const n = el('div', 'names'); names.forEach(function (x) { n.appendChild(el('span', 'pill', x)); }); d.appendChild(n); extra.appendChild(d);
  };
  mk('carts', t('cartTitle', { n: lg.carts.length }), lg.carts);
  mk('subs', t('subsTitle', { n: lg.subs.length }), lg.subs);
}

/* Registered players (shown while the forms are open): one tab per legion, numbered in order of registration. */
function renderReg() {
  const box = document.getElementById('reg');
  const list = registered && registered.legions ? registered.legions : [];
  const msg = document.getElementById('reg-msg');
  const show = !teams && (regMsgKey || list.length);
  box.hidden = !show;
  msg.hidden = !regMsgKey;
  msg.textContent = regMsgKey ? t(regMsgKey, regMsgVars) : '';
  document.getElementById('reg-tabs').hidden = !!regMsgKey || !list.length;
  document.querySelector('#reg .votes').hidden = !!regMsgKey || !list.length;
  if (!show || regMsgKey || !list.length) return;
  if (regIdx >= list.length) regIdx = 0;
  const tabs = document.getElementById('reg-tabs'); tabs.textContent = '';
  list.forEach(function (lg, i) {
    const b = el('button', '', lgName(lg.name) + (lg.type ? ' · ' + lg.type : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === regIdx));
    b.addEventListener('click', function () { regIdx = i; renderReg(); }); tabs.appendChild(b);
  });
  const lg = list[regIdx];
  document.getElementById('reg-title').textContent = lg.hour || lgName(lg.name);
  document.getElementById('reg-count').textContent = t('nRegistered', { n: lg.names.length });
  const body = document.getElementById('reg-body'); body.textContent = '';
  if (!lg.names.length) {
    const tr = el('tr'); const td = el('td', 'empty', t('regNobody')); td.colSpan = 2; tr.appendChild(td); body.appendChild(tr); return;
  }
  lg.names.forEach(function (n, i) {
    const tr = el('tr'); tr.appendChild(el('td', 'n', String(i + 1))); tr.appendChild(el('td', '', n)); body.appendChild(tr);
  });
}

/* Swordland screen: forms open until leadership publishes the teams, then the plan opens and the forms close. */
function applyForms() {
  const published = !!teams;
  const plan = document.getElementById('btn-plan');
  plan.setAttribute('aria-disabled', String(!published));
  plan.querySelector('.go').textContent = published ? t('openArrow') : t('locked');
  plan.querySelector('small').textContent = published ? t('planReadyNote') : t('planLockedNote');
  plan.querySelector('.nm').textContent = t('planName');
  plan.classList.toggle('on', published);
  document.getElementById('forms-note').hidden = !published;
  if (typeof suSync === 'function') suSync();
  Array.prototype.forEach.call(document.querySelectorAll('#list-swordland a, #list-swordlandIce a'), function (a) {
    const url = LINKS[a.closest('ul').id === 'list-swordlandIce' ? 'swordlandIce' : 'swordland'][a.getAttribute('data-key')];
    const go = a.querySelector('.go');
    if (published || !url) { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); go.textContent = published ? t('closedWord') : '…'; }
    else { a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.removeAttribute('aria-disabled'); go.textContent = a.getAttribute('data-go-text'); }
  });
}

function loadTeams() {
  const al = swAl, url = swUrl();
  if (!url) { regMsgKey = 'regNotSet'; regMsgVars = { key: al === 'ice' ? 'TEAMS_URL_ICE' : 'TEAMS_URL' }; renderReg(); return Promise.resolve(); }
  return fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + 'action=teams&t=' + Date.now())
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (al !== swAl) return;   // the person switched alliance while waiting
      if (!res || !res.ok) { regMsgKey = 'regFail1'; regMsgVars = null; renderReg(); return; }
      regMsgKey = '';
      teamsChecked = new Date();
      const j = JSON.stringify(res);
      const changed = j !== teamsJson;
      teamsJson = j;
      teams = res.published ? res.data : null;
      registered = res.registered || null;
      applyForms();
      if (changed) { renderMe(); renderPlan(); renderReg(); }
      renderStamp();
    }).catch(function () { if (al === swAl && !registered) { regMsgKey = 'regFail2'; regMsgVars = null; renderReg(); } });
}
function startTeams() { loadTeams(); if (!teamsTimer) teamsTimer = setInterval(function () { if (!document.hidden) loadTeams(); }, 60000); }
function stopTeams() { if (teamsTimer) { clearInterval(teamsTimer); teamsTimer = null; } }
LANG_HOOKS.push(function () { setSwTitles(); applyForms(); renderMe(); renderPlan(); renderReg(); renderStamp(); });
document.getElementById('plan-q').addEventListener('input', function (e) { query = e.target.value; renderMe(); });
applyForms(); renderPlan(); renderReg();

