/* tools.js - Tools > Rally Countdown. Nothing is saved: the players only live on this page.
   Each player: total = rally time + march time. The player with the longest total starts first; the others start after
   (longest total - their total) seconds, plus the chosen gap (0 to 3 s) for every place in the order, so the rallies arrive together or 1-3 s apart. */
let rcList = [], rcT0 = 0, rcTimer = null, rcAudio = null, rcWake = null, rcGap = 0, rcEnd = 0;

function rcMmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
function rcParse(v) {
  v = String(v || '').trim().replace(',', '.');
  if (!v) return NaN;
  if (v.indexOf(':') !== -1) { const p = v.split(':'); const m = Number(p[0]), s = Number(p[1]); return isNaN(m) || isNaN(s) || s < 0 || s >= 60 || m < 0 ? NaN : m * 60 + s; }
  const n = Number(v); return isNaN(n) || n < 0 ? NaN : n;
}
function rcBeep(freq, dur) {
  try {
    rcAudio = rcAudio || new (window.AudioContext || window.webkitAudioContext)();
    if (rcAudio.state === 'suspended') rcAudio.resume();
    const o = rcAudio.createOscillator(), g = rcAudio.createGain();
    o.frequency.value = freq; g.gain.value = 0.2; o.connect(g); g.connect(rcAudio.destination); o.start(); o.stop(rcAudio.currentTime + dur);
  } catch (e) { /* no sound */ }
}
function rcBuzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignore */ } }
function rcKeepAwake(on) {
  try {
    if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { rcWake = l; }).catch(function () {});
    else if (!on && rcWake) { rcWake.release(); rcWake = null; }
  } catch (e) { /* ignore */ }
}

function rcAddRow(name, march, rally) {
  const d = el('div', 'rc-row');
  const n = document.createElement('input'); n.type = 'text'; n.maxLength = 24; n.placeholder = t('rcPlayerPh'); n.value = name || ''; n.setAttribute('aria-label', t('rcPlayer')); n.autocomplete = 'off';
  const m = document.createElement('input'); m.type = 'text'; m.inputMode = 'decimal'; m.placeholder = '0:45'; m.value = march || ''; m.setAttribute('aria-label', t('rcMarch'));
  const r = document.createElement('select'); r.setAttribute('aria-label', t('rcRally'));
  [1, 3, 5].forEach(function (x) { const o = document.createElement('option'); o.value = String(x); o.textContent = t('rcMin', { n: x }); r.appendChild(o); });
  r.value = String(rally || 5);
  const x = el('button', 'rc-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', t('rcRemove'));
  x.addEventListener('click', function () { d.remove(); });
  [n, m, r, x].forEach(function (e) { d.appendChild(e); });
  document.getElementById('rc-rows').appendChild(d);
}
function rcDrawGap() {
  const s = document.getElementById('rc-gap'), cur = s.value || '0'; s.textContent = '';
  [['0', t('rcSame')], ['1', t('rcSec1')], ['2', t('rcSec2')], ['3', t('rcSec3')]].forEach(function (o) { const op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); });
  s.value = cur;
}
function rcErr(text) { const e = document.getElementById('rc-err'); e.hidden = !text; e.textContent = text || ''; }

function rcStart() {
  const rows = Array.prototype.slice.call(document.querySelectorAll('#rc-rows .rc-row'));
  const list = [];
  for (let i = 0; i < rows.length; i++) {
    const f = rows[i].querySelectorAll('input,select');
    const name = f[0].value.trim(), march = rcParse(f[1].value);
    if (!name && !f[1].value.trim()) continue;                 // empty row: ignore
    const label = name || ('#' + (i + 1));
    if (isNaN(march)) { rcErr(t('rcMarchBad', { name: label })); return; }
    list.push({ n: label, m: march, r: Number(f[2].value) * 60 });
  }
  if (!list.length) { rcErr(t('rcNeedPlayer')); return; }
  rcErr('');
  rcGap = Number(document.getElementById('rc-gap').value) || 0;
  list.forEach(function (p) { p.tot = p.r + p.m; });
  const max = Math.max.apply(null, list.map(function (p) { return p.tot; }));
  list.sort(function (a, b) { return (b.tot - a.tot) || a.n.localeCompare(b.n); });
  list.forEach(function (p, i) { p.gapAt = rcGap * i; p.at = (max - p.tot) + p.gapAt; p.done = false; p.fired = false; p.warn = -1; });
  rcList = list; rcT0 = Date.now(); rcEnd = 0;
  document.getElementById('rc-setup').hidden = true; document.getElementById('rc-live').hidden = false;
  rcBeep(880, 0.2); rcKeepAwake(true);
  rcDraw(); clearInterval(rcTimer); rcTimer = setInterval(rcDraw, 100);
}
function rcStop(showSetup) {
  clearInterval(rcTimer); rcTimer = null; rcList = []; rcKeepAwake(false);
  const live = document.getElementById('rc-live'); if (live) live.hidden = true;
  if (showSetup !== false) document.getElementById('rc-setup').hidden = false;
}
function rcDraw() {
  if (!rcList.length) return;
  const el0 = (Date.now() - rcT0) / 1000;
  const max = Math.max.apply(null, rcList.map(function (p) { return p.tot; }));
  document.getElementById('rc-land').textContent = rcMmss(Math.ceil(Math.max(0, max - el0)));
  document.getElementById('rc-gapnote').textContent = rcGap && rcList.length > 1 ? t('rcLandGap', { n: rcGap * (rcList.length - 1) }) : '';
  const box = document.getElementById('rc-run'); box.textContent = '';
  // when the landing timer reaches 0 (and every player has already started), wait 2 seconds and go back to the player list
  if (el0 >= max && rcList.every(function (p) { return p.at <= el0; })) {
    if (!rcEnd) rcEnd = Date.now() + 2000;
    if (Date.now() >= rcEnd) { rcStop(true); return; }
  }
  rcList.forEach(function (p, i) {
    const left = p.at - el0, due = left <= 0;
    if (due && !p.fired) { p.fired = true; rcBeep(1200, 0.45); rcBuzz([300, 100, 300]); }
    const sec = Math.ceil(left);
    if (!due && sec <= 3 && sec !== p.warn) { p.warn = sec; rcBeep(700, 0.08); }
    const d = el('div', 'rc-p' + (p.done ? ' done' : due ? ' now' : ''));
    d.appendChild(el('div', 'rc-n', String(i + 1)));
    const mid = el('div'); mid.appendChild(el('div', 'rc-nm', p.n));
    mid.appendChild(el('div', 'rc-m', t('rcDetail', { r: p.r / 60, m: rcMmss(p.m), t: rcMmss(p.tot) }) + (p.gapAt ? ' · ' + t('rcLandsAt', { n: p.gapAt }) : '')));
    d.appendChild(mid);
    const st = el('div', 'rc-st');
    if (p.done) st.textContent = t('rcStarted');
    else if (due) { const b = el('button', 'rc-tap', t(i === 0 ? 'rcStarted' : 'rcStartNow')); b.type = 'button'; b.addEventListener('click', function () { p.done = true; rcDraw(); }); st.appendChild(b); }
    else st.textContent = rcMmss(sec);
    d.appendChild(st); box.appendChild(d);
  });
}

[['', '0:42', 5], ['', '', 5]].forEach(function (a) { rcAddRow(a[0], a[1], a[2]); });
rcDrawGap();
document.getElementById('rc-add').addEventListener('click', function () { rcAddRow('', '', 5); });
document.getElementById('rc-start').addEventListener('click', rcStart);
document.getElementById('rc-stop').addEventListener('click', function () { rcStop(true); });
document.addEventListener('visibilitychange', function () { if (!document.hidden && rcList.length) rcKeepAwake(true); });
LANG_HOOKS.push(function () {
  rcDrawGap();
  // row placeholders / options follow the language
  Array.prototype.forEach.call(document.querySelectorAll('#rc-rows .rc-row'), function (r) {
    const f = r.querySelectorAll('input,select'); f[0].placeholder = t('rcPlayerPh');
    Array.prototype.forEach.call(f[2].options, function (o) { o.textContent = t('rcMin', { n: o.value }); });
  });
  if (rcList.length) rcDraw();
});
