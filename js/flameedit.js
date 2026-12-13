/* flameedit.js - Flamedragon leadership: move players between rallies on the site (tap based, no drag and drop).
   Works on a local draft; "Save plan" writes the Join columns of the Sheet through the script (same leadership code as the rest). */
let feData = null, feJoin = {}, feHour = 0, feLoading = false;

function feDirtyNames() { return feData ? feData.players.filter(function (p) { return feJoin[p.n].join('|') !== p.join.join('|'); }).map(function (p) { return p.n; }) : []; }
function feDirty() { return feDirtyNames().length > 0; }
function feSync() {
  const card = document.getElementById('fe-card');
  const on = !!(flAdmin && flAdmin.players);
  card.hidden = !on;
  if (!on) return;
  if (!feData && !feLoading) feLoad(); else feDraw();
}
function feLoad() {
  feLoading = true;
  return flCall({ action: 'planedit' }).then(function (res) { if (res && res.ok && res.rallies) feSet(res); else { feData = null; feDraw(res && res.error); } })
    .catch(function () { feData = null; flAMsg(errText('server'), 'err'); }).then(function () { feLoading = false; });
}
function feSet(res) {
  feData = res; feJoin = {}; res.players.forEach(function (p) { feJoin[p.n] = p.join.slice(); });
  feDraw();
}
function feReset() { feData = null; }
function fePlayer(n) { return feData.players.filter(function (p) { return p.n === n; })[0]; }
function feMembers(rally, h) { return feData.players.filter(function (p) { return feJoin[p.n][h] === rally; }); }
function feReserve(h) { return feData.players.filter(function (p) { return !feJoin[p.n][h] && p.el[h] === ''; }); }
function feRally(n) { return feData.rallies.filter(function (r) { return r.n === n; })[0]; }
function feTag(p, r) {
  if (r.tg8 && !p.t8) return [t('feNotTg8'), 'warn'];
  return [p.t8 ? t('feTg8Tag') : '', ''];
}
function fePlayerMeta(p, r, h) {
  const bits = [p.a];
  if (r && r.tg8 && !p.t8) bits.push(t('feNotTg8')); else if (p.t8) bits.push(t('feTg8Tag'));
  if (p.el[h] === 'f') bits.push(t('fePartialNo'));
  return bits.filter(Boolean).join(' · ');
}

function feDraw() {
  const body = document.getElementById('fe-body'), hours = document.getElementById('fe-hours'), bar = document.getElementById('fe-bar'), checks = document.getElementById('fe-checks');
  body.textContent = ''; hours.textContent = ''; checks.textContent = '';
  if (!feData || !feData.rallies.length) { body.appendChild(el('p', 'fl-hint', feData ? t('feNoRallies') : t('loading'))); bar.hidden = true; hours.hidden = true; return; }
  bar.hidden = false; hours.hidden = false;
  for (let h = 0; h < 6; h++) {
    const b = el('button', '', t('feHourShort', { n: h + 1 })); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(h === feHour));
    b.addEventListener('click', function () { feHour = h; flAMsg(''); feDraw(); }); hours.appendChild(b);
  }
  const h = feHour;
  feData.rallies.forEach(function (r) {
    if (!r.run[h]) { body.appendChild(el('p', 'fl-hint', t('feNotRunning', { r: r.n }))); return; }
    const list = feMembers(r.n, h), free = Math.max(feData.size - list.length, 0);
    const card = el('div', 'fe-rc');
    const head = el('div', 'fe-rh'); const nm = el('b', '', r.n); if (r.tg8) nm.appendChild(el('span', 'fe-tag', t('feTg8Tag'))); head.appendChild(nm);
    head.appendChild(el('span', 'fe-cnt' + (free ? ' w' : ''), list.length + ' / ' + feData.size)); card.appendChild(head);
    list.forEach(function (p) {
      const row = el('div', 'fe-pl'); const l = el('div'); l.appendChild(el('div', '', p.n));
      l.appendChild(el('div', 'fe-m' + (r.tg8 && !p.t8 ? ' warn' : ''), fePlayerMeta(p, r, h))); row.appendChild(l);
      const mv = el('button', 'fe-mv', '⇄'); mv.type = 'button'; mv.setAttribute('aria-label', t('feMoveT', { n: p.n, h: h + 1 }));
      mv.addEventListener('click', function () { feMoveSheet(p); }); row.appendChild(mv); card.appendChild(row);
    });
    if (free) { const a = el('button', 'fe-free', t('feAddBtn', { n: free })); a.type = 'button'; a.addEventListener('click', function () { feAddSheet(r); }); card.appendChild(a); }
    body.appendChild(card);
  });
  const rs = feReserve(h), rc = el('div', 'fe-rc');
  const rh = el('div', 'fe-rh'); rh.appendChild(el('b', '', t('feReserveHour', { h: h + 1 }))); rh.appendChild(el('span', 'fe-cnt w', String(rs.length))); rc.appendChild(rh);
  if (!rs.length) rc.appendChild(el('p', 'fl-hint', t('feReserveNobody')));
  const pills = el('div', 'fe-pills');
  rs.forEach(function (p) { const b = el('button', 'fe-pill', p.n); b.type = 'button'; b.addEventListener('click', function () { feMoveSheet(p); }); pills.appendChild(b); });
  rc.appendChild(pills); body.appendChild(rc);

  const n = feDirtyNames().length;
  document.getElementById('fe-n').textContent = n ? t('feUnsaved', { n: n }) : t('feNoChanges');
  document.getElementById('fe-undo').disabled = !n; document.getElementById('fe-save').disabled = !n;
  feChecks(checks);
}
function feChecks(box) {
  const lines = [];
  feData.rallies.forEach(function (r) {
    const few = [];
    for (let h = 0; h < 6; h++) { if (r.run[h] && feMembers(r.n, h).length < feData.size) few.push(h + 1); }
    if (few.length) lines.push(t('feChkFew', { r: r.n, s: feData.size, hs: few.join(', ') }));
    if (r.tg8) {
      const weak = {};
      for (let h = 0; h < 6; h++) feMembers(r.n, h).forEach(function (p) { if (!p.t8) weak[p.n] = true; });
      const names = Object.keys(weak); if (names.length) lines.push(t('feChkWeak', { r: r.n, names: names.join(', ') }));
    }
  });
  if (!lines.length) { box.appendChild(el('p', 'fe-ok', '✓ ' + t('feChkOk'))); return; }
  const ul = el('ul', 'fe-chk'); lines.slice(0, 12).forEach(function (x) { ul.appendChild(el('li', '', x)); });
  if (lines.length > 12) ul.appendChild(el('li', '', '…'));
  box.appendChild(ul);
}

/* ---- the sheet that opens over the page ---- */
function feClose() { const o = document.getElementById('fe-modal'); if (o) o.remove(); }
function feModal(title, sub) {
  feClose();
  const wrap = el('div', 'fe-modal'); wrap.id = 'fe-modal'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true');
  const veil = el('div', 'fe-veil'); veil.addEventListener('click', feClose); wrap.appendChild(veil);
  const sh = el('div', 'fe-sheet'); sh.appendChild(el('h4', '', title)); if (sub) sh.appendChild(el('p', 'fl-hint', sub));
  wrap.appendChild(sh); document.body.appendChild(wrap);
  return sh;
}
function feCancelBtn(sh) { const c = el('button', 'fl-sec', t('feCancel')); c.type = 'button'; c.addEventListener('click', feClose); sh.appendChild(c); }
function feOpt(sh, label, small, cls, fn) {
  const b = el('button', 'fe-opt' + (cls ? ' ' + cls : ''), label); b.type = 'button';
  if (small) b.appendChild(el('small', '', small));
  b.addEventListener('click', fn); sh.appendChild(b); return b;
}
function feApplyBox(sh) {
  const l = el('label', 'fe-all'); const c = document.createElement('input'); c.type = 'checkbox'; l.appendChild(c); l.appendChild(el('span', '', t('feAllHours'))); sh.appendChild(l); return c;
}
/* set a player's rally in hour h (and optionally in the other hours when it is possible) */
function feAssign(p, rally, h, all) {
  feJoin[p.n][h] = rally;
  if (!all) return;
  for (let k = 0; k < 6; k++) {
    if (k === h) continue;
    if (!rally) { feJoin[p.n][k] = ''; continue; }
    const r = feRally(rally);
    if (r && r.run[k] && (p.el[k] === '' || p.el[k] === 'f') && feMembers(rally, k).length < feData.size && feJoin[p.n][k] !== rally) feJoin[p.n][k] = rally;
  }
}
function feMoveSheet(p) {
  const h = feHour, cur = feJoin[p.n][h];
  const sh = feModal(t('feMoveT', { n: p.n, h: h + 1 }), p.a + (p.t8 ? ' · ' + t('feTg8Tag') : ''));
  const all = feApplyBox(sh);
  feData.rallies.forEach(function (r) {
    if (!r.run[h] || r.n === cur) return;
    const n = feMembers(r.n, h).length, free = feData.size - n;
    const weak = r.tg8 && !p.t8;
    const small = free > 0 ? t('feFreeN', { n: free }) + (weak ? ' · ' + t('feWeakOk') : '') : t('feFullSwap');
    feOpt(sh, r.n, small, (free > 0 ? '' : 'full') + (weak ? ' weak' : ''), function () {
      if (free > 0) { feAssign(p, r.n, h, all.checked); feClose(); feDraw(); } else feSwapSheet(p, r, all.checked);
    });
  });
  if (cur) feOpt(sh, t('feReserve'), '', '', function () { feAssign(p, '', h, all.checked); feClose(); feDraw(); });
  feCancelBtn(sh);
}
function feSwapSheet(p, r, all) {
  const h = feHour, from = feJoin[p.n][h];
  const sh = feModal(t('feSwapT', { r: r.n }), t('feMoveT', { n: p.n, h: h + 1 }));
  feMembers(r.n, h).forEach(function (q) {
    feOpt(sh, q.n, fePlayerMeta(q, from ? feRally(from) : null, h), '', function () {
      feJoin[q.n][h] = from || '';      // the one who leaves goes to the place of the moving player (or to the reserve)
      feAssign(p, r.n, h, all); feClose(); feDraw();
    });
  });
  feCancelBtn(sh);
}
function feAddSheet(r) {
  const h = feHour;
  const sh = feModal(t('feAddT', { r: r.n, h: h + 1 }));
  const list = feReserve(h).sort(function (a, b) { return (r.tg8 ? b.t8 - a.t8 : 0) || a.n.localeCompare(b.n); });
  if (!list.length) sh.appendChild(el('p', 'fl-hint', t('feReserveNobody')));
  const all = list.length ? feApplyBox(sh) : { checked: false };
  list.forEach(function (p) {
    feOpt(sh, p.n, (r.tg8 && !p.t8 ? t('feWeakOk') : p.t8 ? t('feTg8Tag') : p.a), r.tg8 && !p.t8 ? 'weak' : '', function () { feAssign(p, r.n, h, all.checked); feClose(); feDraw(); });
  });
  feCancelBtn(sh);
}

/* ---- buttons ---- */
const FE_ERR = { not_allowed: 'feErrNotAllowed', full: 'feErrFull', bad_plan: 'feErrPlan' };
document.getElementById('fe-undo').addEventListener('click', function () { feData.players.forEach(function (p) { feJoin[p.n] = p.join.slice(); }); flAMsg(''); feDraw(); });
document.getElementById('fe-clear').addEventListener('click', function () {
  if (!feData || !window.confirm(t('feClearAsk', { h: feHour + 1 }))) return;
  feData.players.forEach(function (p) { feJoin[p.n][feHour] = ''; }); feDraw();
});
document.getElementById('fe-save').addEventListener('click', function () {
  const ch = {}; feDirtyNames().forEach(function (n) { ch[n] = feJoin[n]; });
  if (!Object.keys(ch).length) return;
  flBusy(true); flAMsg('');
  flCall({ action: 'saveplan', joins: JSON.stringify(ch) }).then(function (res) {
    if (res && res.ok && res.rallies) { feSet(res); flAMsg(t('feSaved'), 'ok'); }
    else flAMsg(FE_ERR[res && res.error] ? t(FE_ERR[res.error]) : flErrText(res && res.error), 'err');
  }).catch(function () { flAMsg(errText('server'), 'err'); }).then(function () { flBusy(false); feDraw(); });
});
/* leaders or generated rallies changed on the server: the editor must read them again */
['fl-save-leaders'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { feReset(); }); });
document.getElementById('fl-lead-lock').addEventListener('click', function () { feData = null; feJoin = {}; feClose(); document.getElementById('fe-card').hidden = true; });
LANG_HOOKS.push(function () { if (feData) feDraw(); });
