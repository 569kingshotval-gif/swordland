/* guide.js - the Game Guide page: chapter tiles, search, chapters as open/close sections. Text is in guide-content.js. */
let guideCh = 0, guideQ = '', guideOpen = {};
const GUIDE_COLORS = ['', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];

function gEl(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function gRich(el, s) {   // **bold** -> <b>, built safely (no innerHTML)
  String(s).split('**').forEach(function (p, i) { if (!p) return; if (i % 2) el.appendChild(gEl('b', '', p)); else el.appendChild(document.createTextNode(p)); });
  return el;
}
function gBox(cls, label, s) { const d = gEl('div', 'gbox ' + cls); if (label) d.appendChild(gEl('b', 'glabel', label)); const p = gEl('div'); gRich(p, s); d.appendChild(p); return d; }

function gBlock(b) {
  let d;
  if (b.t === 'p') return gRich(gEl('p', 'gp'), b.x);
  if (b.t === 'key') return gBox('key', '', b.x);
  if (b.t === 'tip') return gBox('tip', t('guideTipL'), b.x);
  if (b.t === 'warn') return gBox('warn', t('guideWarnL'), b.x);
  if (b.t === 'rules') { d = gEl('div'); b.r.forEach(function (r) { const w = gEl('div', 'grule'); w.appendChild(gEl('i', '', r[0])); w.appendChild(gRich(gEl('div'), r[1])); d.appendChild(w); }); return d; }
  if (b.t === 'cards') { d = gEl('div', 'gcards'); b.c.forEach(function (c) { const w = gEl('div', 'gcard'); if (c.big) w.appendChild(gEl('div', 'gbig', c.big)); w.appendChild(gEl('b', '', c.h)); if (c.s) w.appendChild(gEl('small', '', c.s)); d.appendChild(w); }); return d; }
  if (b.t === 'pills') { d = gEl('div', 'gpills'); b.p.forEach(function (p) { d.appendChild(gEl('span', 'gpill', p)); }); return d; }
  if (b.t === 'tiers') { d = gEl('div', 'gtiers'); b.p.forEach(function (p, i) { const w = gEl('div', 'gtier tr' + i); w.appendChild(gEl('b', '', p[0])); w.appendChild(gEl('small', '', p[1])); d.appendChild(w); }); return d; }
  if (b.t === 'phases') {
    d = gEl('div'); const bar = gEl('div', 'gtl'); bar.setAttribute('dir', 'ltr');
    b.p.forEach(function (p, i) { const s = gEl('span', 'ph' + i); s.style.width = ((p.b - p.a) / 60 * 100) + '%'; s.style.minWidth = i === 0 ? '10px' : ''; bar.appendChild(s); });
    d.appendChild(bar);
    const ax = gEl('div', 'gaxis'); ax.setAttribute('dir', 'ltr'); ['0', '2', '15', '60 ' + t('guideMin')].forEach(function (x) { ax.appendChild(gEl('span', '', x)); }); d.appendChild(ax);
    b.p.forEach(function (p, i) { const w = gEl('div', 'grule'); w.appendChild(gEl('i', 'phdot ph' + i, '')); const x = gEl('div'); x.appendChild(gEl('b', '', p.h)); x.appendChild(gEl('div', '', p.s)); w.appendChild(x); d.appendChild(w); });
    return d;
  }
  if (b.t === 'points') {
    d = gEl('div'); b.p.forEach(function (p) {
      const w = gEl('div', 'gpt'); const hd = gEl('div', 'gpth'); hd.appendChild(gEl('b', '', p.n)); w.appendChild(hd);
      if (p.note) w.appendChild(gEl('div', 'gnote', p.note));
      const g = gEl('div', 'gptg');
      [[t('gFirst'), p.fa, p.fp], ['+ / ' + t('guideMin'), p.oa, p.op]].forEach(function (r) {
        const c = gEl('div'); c.appendChild(gEl('small', '', r[0])); c.appendChild(gEl('div', 'gv', r[1] + ' ' + t('gAlli'))); c.appendChild(gEl('div', 'gv2', r[2] + ' ' + t('gPers'))); g.appendChild(c);
      });
      w.appendChild(g); d.appendChild(w);
    }); return d;
  }
  return gEl('div');
}

function gText(ch) {   // all searchable text of a section list
  return ch.sections.map(function (s) { return gSecText(s); });
}
function gSecText(s) { return JSON.stringify(s).replace(/\*\*/g, '').toLowerCase(); }
function gTitle(id) { return t('gcl' + id); }

function gTop() { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }

function renderGuide() {
  const root = document.getElementById('guide-body'); if (!root) return;
  root.textContent = '';
  const back = document.getElementById('back-guide');
  back.textContent = guideCh ? t('guideChapters') : t('back');
  back.setAttribute('data-go', guideCh ? '' : (location.hash.split('-')[0].replace('#', '') || 'val'));
  back.dataset.chapter = guideCh ? '1' : '';
  document.getElementById('guide-search-wrap').hidden = !!guideCh;
  const q = guideQ.trim().toLowerCase();
  if (guideCh) { renderChapter(root); return; }
  if (q.length >= 2) { renderResults(root, q); return; }
  const grid = gEl('div', 'gtiles');
  GUIDE.forEach(function (c) {
    const live = c.status === 'live';
    const b = gEl('button', 'gtile ' + GUIDE_COLORS[c.id] + (live ? '' : ' wip')); b.type = 'button';
    b.appendChild(gEl('span', 'gn', String(c.id))); b.appendChild(gEl('div', 'gic', c.ic)); b.appendChild(gEl('b', '', gTitle(c.id))); b.appendChild(gEl('small', '', t('gcn' + c.id)));
    if (live) b.addEventListener('click', function () { guideCh = c.id; guideOpen = {}; renderGuide(); gTop(); });
    else { b.disabled = true; b.setAttribute('aria-disabled', 'true'); b.setAttribute('data-wip', t('wipLabel')); }
    grid.appendChild(b);
  });
  root.appendChild(grid);
  root.appendChild(gEl('p', 'gnoteend', t('guideLang')));
  const th = gEl('div', 'gthanks'); th.appendChild(gEl('div', 'gthx', '🏆')); th.appendChild(gEl('b', '', t('guideThxT'))); th.appendChild(gEl('p', '', t('guideThx'))); root.appendChild(th);
}

function renderResults(root, q) {
  let n = 0; const list = gEl('div');
  GUIDE.forEach(function (c) {
    if (c.status !== 'live') return;
    c.sections.forEach(function (s, i) {
      if (gSecText(s).indexOf(q) === -1 && (gTitle(c.id) + s.title).toLowerCase().indexOf(q) === -1 && !(i === 0 && c.short.toLowerCase().indexOf(q) !== -1)) return;
      n++;
      const b = gEl('button', 'gres'); b.type = 'button';
      b.appendChild(gEl('small', '', c.ic + ' ' + gTitle(c.id))); b.appendChild(gEl('b', '', s.title));
      b.addEventListener('click', function () { guideCh = c.id; guideOpen = {}; guideOpen[i] = true; guideQ = ''; document.getElementById('guide-search').value = ''; renderGuide(); setTimeout(function () { const e = document.getElementById('gsec-' + i); if (e) e.scrollIntoView({ block: 'start' }); }, 30); });
      list.appendChild(b);
    });
  });
  if (!n) root.appendChild(gEl('p', 'empty', t('guideNoRes')));
  else { root.appendChild(gEl('p', 'gnoteend', t('guideRes', { n: n }))); root.appendChild(list); }
}

function renderChapter(root) {
  const c = GUIDE.filter(function (x) { return x.id === guideCh; })[0];
  const ban = gEl('div', 'gban ' + GUIDE_COLORS[c.id]); ban.appendChild(gEl('span', '', c.ic)); ban.appendChild(gEl('b', '', gTitle(c.id))); root.appendChild(ban);
  root.appendChild(gBox('key', t('guideShort'), c.short));
  c.sections.forEach(function (s, i) {
    const w = gEl('section', 'gacc' + (guideOpen[i] ? ' open' : '')); w.id = 'gsec-' + i;
    const h = gEl('button', 'gah'); h.type = 'button'; h.setAttribute('aria-expanded', guideOpen[i] ? 'true' : 'false');
    h.appendChild(gEl('span', '', s.title)); h.appendChild(gEl('i', 'gchev', '▾'));
    const body = gEl('div', 'gab'); body.hidden = !guideOpen[i];
    s.blocks.forEach(function (b) { body.appendChild(gBlock(b)); });
    h.addEventListener('click', function () { guideOpen[i] = !guideOpen[i]; w.classList.toggle('open', !!guideOpen[i]); body.hidden = !guideOpen[i]; h.setAttribute('aria-expanded', guideOpen[i] ? 'true' : 'false'); });
    w.appendChild(h); w.appendChild(body); root.appendChild(w);
  });
  const top = gEl('button', 'gfab', t('guideTop')); top.type = 'button'; top.addEventListener('click', gTop); root.appendChild(top);
}

function startGuide() { renderGuide(); }
function initGuide() {
  document.getElementById('guide-search').addEventListener('input', function (e) { guideQ = e.target.value; renderGuide(); });
  document.getElementById('back-guide').addEventListener('click', function (e) {
    if (guideCh) { e.stopImmediatePropagation(); guideCh = 0; renderGuide(); gTop(); }
  }, true);
  LANG_HOOKS.push(function () { renderGuide(); });
}
