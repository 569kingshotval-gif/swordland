/* schedule.js - the Schedule page (VAL): the events of this week and next week, one day at a time.
   Everyone reads the events from the Schedule web app (SCHEDULE_URL). Leadership unlocks with the code and adds,
   changes or deletes events; the code is checked by the script, never by this page, and is kept in memory only. */
let sch = null;            // last answer of the web app: { today, weeks: [{ start, events: [...] }, ...] }
let schWeek = 0, schDay = 0, schDayChosen = false;
let schTimer = null, schLead = '', schEdit = null, schMsgKey = '';

Object.assign(ERRORS, { bad_day: 'err_bad_day', bad_time: 'err_bad_time', empty_title: 'err_empty_title', bad_week: 'err_bad_week', not_found: 'err_not_found', full: 'err_sfull' });

function schCall(params) {
  if (!SCHEDULE_URL) return Promise.reject(new Error('not configured'));
  const q = new URLSearchParams(params);
  q.set('_', String(Date.now()));
  return fetch(SCHEDULE_URL + (SCHEDULE_URL.indexOf('?') === -1 ? '?' : '&') + q.toString()).then(function (r) { return r.json(); });
}

/* Dates are UTC and shown in the chosen language (Latin digits for Arabic so they match the times). */
function schLocale() { return LANG === 'ar' ? 'ar-u-nu-latn' : (LANG === 'th' ? 'th-u-ca-gregory' : LANG); }
function schDate(ymd, add, opts) {
  const p = ymd.split('-');
  const d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + add));
  opts.timeZone = 'UTC';
  try { return d.toLocaleDateString(schLocale(), opts); } catch (e) { return d.toISOString().slice(0, 10); }
}
function schDayName(i, style) { return schDate('2024-01-01', i, { weekday: style }); }   // 2024-01-01 is a Monday
function schTodayIndex() { return sch && sch.today ? (new Date(sch.today + 'T00:00:00Z').getUTCDay() + 6) % 7 : 0; }

function schSetMsg(id, text, kind) {
  const m = document.getElementById(id);
  m.textContent = text || ''; m.className = 'msg' + (kind ? ' ' + kind : '');
}

function renderSchedule() {
  const msg = document.getElementById('sch-msg');
  msg.hidden = !schMsgKey; msg.textContent = schMsgKey ? t(schMsgKey) : '';
  const weeksBox = document.getElementById('sch-weeks'), daysBox = document.getElementById('sch-days'), list = document.getElementById('sch-list');
  weeksBox.textContent = ''; daysBox.textContent = ''; list.textContent = '';
  if (!sch) { document.getElementById('sch-dayhead').textContent = ''; if (!schMsgKey) list.appendChild(el('p', 'empty', t('loading'))); return; }
  const wk = sch.weeks[schWeek];
  ['thisWeek', 'nextWeek'].forEach(function (k, i) {
    const w = sch.weeks[i];
    const b = el('button', '', t(k)); b.type = 'button'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(i === schWeek));
    b.appendChild(el('small', '', schDate(w.start, 0, { day: 'numeric', month: 'short' }) + ' – ' + schDate(w.start, 6, { day: 'numeric', month: 'short' })));
    b.addEventListener('click', function () { schWeek = i; schDay = i === 0 ? schTodayIndex() : 0; schDayChosen = false; renderSchedule(); });
    weeksBox.appendChild(b);
  });
  for (let i = 0; i < 7; i++) {
    const b = el('button', '', schDayName(i, 'short')); b.type = 'button'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(i === schDay));
    b.setAttribute('aria-label', schDayName(i, 'long'));
    if (wk.events.some(function (e) { return e.day === i; })) b.className = 'has';
    if (schWeek === 0 && i === schTodayIndex()) b.className += ' today';
    b.addEventListener('click', function () { schDay = i; schDayChosen = true; renderSchedule(); });
    daysBox.appendChild(b);
  }
  const head = document.getElementById('sch-dayhead');
  head.textContent = schDate(wk.start, schDay, { weekday: 'long', day: 'numeric', month: 'short' });
  if (schWeek === 0 && schDay === schTodayIndex()) head.appendChild(el('small', '', ' · ' + t('schedToday')));
  const evs = wk.events.filter(function (e) { return e.day === schDay; });
  if (!evs.length) list.appendChild(el('p', 'empty', t('schedNothing')));
  evs.forEach(function (e) {
    const c = el('div', 'evcard'), top = el('div', 'top');
    top.appendChild(el('span', 'nm', e.title)); top.appendChild(el('span', 'tm', e.time));
    c.appendChild(top);
    if (e.desc) c.appendChild(el('p', 'ds', e.desc));
    if (e.repeat) c.appendChild(el('span', 'tag', t('weeklyTag')));
    if (schLead) {
      const a = el('div', 'acts');
      const eb = el('button', '', t('editBtn')); eb.type = 'button'; eb.addEventListener('click', function () { schStartEdit(e); });
      const db = el('button', 'del', t('deleteBtn')); db.type = 'button'; db.addEventListener('click', function () { schDelete(e); });
      a.appendChild(eb); a.appendChild(db); c.appendChild(a);
    }
    list.appendChild(c);
  });
}

function loadSchedule() {
  if (!SCHEDULE_URL) { sch = null; schMsgKey = 'schedNotSet'; renderSchedule(); return; }
  schCall({ action: 'list' }).then(function (res) {
    if (!res || !res.ok || !res.weeks) { if (!sch) { schMsgKey = 'schedFail'; renderSchedule(); } return; }
    schAccept(res);
  }).catch(function () { if (!sch) { schMsgKey = 'schedFail'; renderSchedule(); } });
}
function schAccept(res) {
  const first = !sch;
  sch = res; schMsgKey = '';
  if (first || !schDayChosen) { schDay = schWeek === 0 ? schTodayIndex() : 0; }
  renderSchedule();
}
function startSchedule() { loadSchedule(); stopSchedule(); schTimer = setInterval(loadSchedule, 60000); }
function stopSchedule() { if (schTimer) { clearInterval(schTimer); schTimer = null; } }

/* Leadership */
function schFillDays() {
  const sel = document.getElementById('sch-f-day'), keep = sel.value;
  sel.textContent = '';
  for (let i = 0; i < 7; i++) { const o = el('option', '', schDayName(i, 'long')); o.value = String(i); sel.appendChild(o); }
  sel.value = keep || String(schDay);
}
function schResetForm() {
  schEdit = null;
  document.getElementById('sch-f-title').value = ''; document.getElementById('sch-f-desc').value = '';
  document.getElementById('sch-f-time').value = '12:00'; document.getElementById('sch-f-repeat').checked = false;
  document.getElementById('sch-f-day').value = String(schDay);
  document.getElementById('sch-cancel').hidden = true;
  schSetMsg('sch-form-msg', '');
}
function schStartEdit(e) {
  schEdit = e;
  document.getElementById('sch-f-day').value = String(e.day);
  document.getElementById('sch-f-time').value = e.time;
  document.getElementById('sch-f-title').value = e.title;
  document.getElementById('sch-f-desc').value = e.desc || '';
  document.getElementById('sch-f-repeat').checked = !!e.repeat;
  document.getElementById('sch-cancel').hidden = false;
  schSetMsg('sch-form-msg', '');
  document.getElementById('sch-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function schLeadUi(on) {
  document.getElementById('sch-lead-on').hidden = !on;
  document.getElementById('sch-lead-toggle').hidden = on;
  if (on) document.getElementById('sch-lead-form').hidden = true;
  if (on) { schFillDays(); schResetForm(); }
}
function schLeadLost(res) {   // the script no longer accepts the code
  if (res && (res.error === 'bad_code' || res.error === 'locked' || res.error === 'no_code')) { schLead = ''; schLeadUi(false); renderSchedule(); return true; }
  return false;
}

document.getElementById('sch-lead-toggle').addEventListener('click', function () {
  const f = document.getElementById('sch-lead-form'); f.hidden = !f.hidden;
  if (!f.hidden) document.getElementById('sch-lead-code').focus();
});
document.getElementById('sch-lead-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const code = document.getElementById('sch-lead-code').value, btn = document.getElementById('sch-lead-btn');
  if (!code) return;
  btn.disabled = true; schSetMsg('sch-lead-msg', t('checking'));
  schCall({ action: 'check', code: code }).then(function (res) {
    if (res && res.ok) { schLead = code; document.getElementById('sch-lead-code').value = ''; schSetMsg('sch-lead-msg', ''); schLeadUi(true); renderSchedule(); }
    else schSetMsg('sch-lead-msg', errText(res && res.error), 'err');
  }).catch(function () { schSetMsg('sch-lead-msg', errText('server'), 'err'); }).then(function () { btn.disabled = !SCHEDULE_URL; });
});
document.getElementById('sch-lead-lock').addEventListener('click', function () { schLead = ''; schLeadUi(false); schSetMsg('sch-lead-msg', ''); renderSchedule(); });
document.getElementById('sch-cancel').addEventListener('click', schResetForm);
document.getElementById('sch-form').addEventListener('submit', function (ev) {
  ev.preventDefault();
  const btn = document.getElementById('sch-save');
  const repeat = document.getElementById('sch-f-repeat').checked;
  const viewed = sch && sch.weeks[schWeek] ? sch.weeks[schWeek].start : '';
  const week = repeat ? (schEdit ? (schEdit.week || '') : '') : (schEdit && !schEdit.repeat && schEdit.week ? schEdit.week : viewed);
  const body = {
    id: schEdit ? schEdit.id : '', day: parseInt(document.getElementById('sch-f-day').value, 10),
    time: document.getElementById('sch-f-time').value.trim().replace(/^(\d)([:.]\d\d)$/, '0$1$2'), title: document.getElementById('sch-f-title').value,
    desc: document.getElementById('sch-f-desc').value, repeat: repeat, week: week
  };
  btn.disabled = true; schSetMsg('sch-form-msg', t('saving'));
  schCall({ action: 'save', code: schLead, event: JSON.stringify(body) }).then(function (res) {
    if (res && res.ok && res.weeks) {
      schAccept(res); schDay = body.day; schDayChosen = true;
      schResetForm(); schSetMsg('sch-form-msg', t('schedSaved'), 'ok'); renderSchedule();
    } else if (!schLeadLost(res)) {
      schSetMsg('sch-form-msg', errText(res && res.error), 'err');
      if (res && res.error === 'not_found') { schResetForm(); loadSchedule(); }
    }
  }).catch(function () { schSetMsg('sch-form-msg', errText('server'), 'err'); }).then(function () { btn.disabled = !SCHEDULE_URL; });
});
function schDelete(e) {
  if (!window.confirm(t('confirmDelete') + '\n' + e.time + ' ' + e.title)) return;
  schCall({ action: 'delete', code: schLead, id: e.id }).then(function (res) {
    if (res && res.ok && res.weeks) { if (schEdit && schEdit.id === e.id) schResetForm(); schAccept(res); schSetMsg('sch-form-msg', t('schedDeleted'), 'ok'); }
    else if (!schLeadLost(res)) { schSetMsg('sch-form-msg', errText(res && res.error), 'err'); if (res && res.error === 'not_found') loadSchedule(); }
  }).catch(function () { schSetMsg('sch-form-msg', errText('server'), 'err'); });
}

LANG_HOOKS.push(function () { schFillDays(); renderSchedule(); });
