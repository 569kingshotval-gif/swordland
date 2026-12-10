/* main.js - which page is shown. Loaded last: it connects the parts (core, Swordland, KvK, Buffs). */

/* Routes (kept in the address after #): ""=alliance, ice / val = events of that alliance,
   ice-swordland, val-swordland, val-buffs, val-schedule = the forms, the poll and the schedule. flame, flame-reg, flame-plan = Flamedragon Tyrant (both alliances). ICE has Swordland. VAL has Swordland, Buffs Poll and Schedule. KvK is shared. */
const ALLIANCES = { ice: { name: 'ICE', events: ['swordland'] }, val: { name: 'VAL', events: ['swordland', 'buffs', 'schedule', 'tri', 'guide'] } };

function setHash(h) { try { location.hash = h; } catch (err) { /* ignore */ } }

function route() {
  const h = (location.hash || '').replace('#', '').toLowerCase();
  const parts = h.split('-');
  const al = ALLIANCES[parts[0]];
  let view = 'home';
  if (parts[0] === 'tools') view = parts[1] === 'rally' ? 'rallycd' : parts[1] === 'test' ? 'ftest' : 'tools';
  else if (parts[0] === 'flame') view = parts[1] === 'reg' ? 'flamereg' : parts[1] === 'plan' ? 'flameplan' : 'flame';
  else if (parts[0] === 'kvk' || parts[1] === 'kvk') view = 'kvk';   // KvK is shared by both alliances (old links ice-kvk / val-kvk still work)
  else if (al && al.events.length) {
    view = 'events';
    if (parts[1] && al.events.indexOf(parts[1]) !== -1 && parts[1] !== 'tri') view = parts[1];
    if (view === 'swordland' && parts[2] === 'plan') view = 'plan';
  }
  document.body.setAttribute('data-view', view);
  applyImages(view);
  ['home', 'events', 'kvk', 'swordland', 'plan', 'buffs', 'schedule', 'guide', 'flame', 'flamereg', 'flameplan', 'tools', 'rallycd', 'ftest'].forEach(function (v) {
    document.getElementById('view-' + v).hidden = (v !== view);
  });
  if (al && al.events.length) {
    document.getElementById('events-title').textContent = al.name;
    document.getElementById('li-swordland').hidden = al.events.indexOf('swordland') === -1;
    document.getElementById('li-buffs').hidden = al.events.indexOf('buffs') === -1;
    document.getElementById('li-schedule').hidden = al.events.indexOf('schedule') === -1;
    document.getElementById('li-tri').hidden = al.events.indexOf('tri') === -1;
    document.getElementById('li-guide').hidden = al.events.indexOf('guide') === -1;
    document.getElementById('btn-guide').setAttribute('data-go', parts[0] + '-guide');
    document.getElementById('btn-schedule').setAttribute('data-go', parts[0] + '-schedule');
    document.getElementById('back-schedule').setAttribute('data-go', parts[0]);
    document.getElementById('btn-swordland').setAttribute('data-go', parts[0] + '-swordland');
    document.getElementById('btn-buffs').setAttribute('data-go', parts[0] + '-buffs');
    document.getElementById('back-buffs').setAttribute('data-go', parts[0]);
    document.getElementById('back-swordland').setAttribute('data-go', parts[0]);
    document.getElementById('btn-plan').setAttribute('data-go', parts[0] + '-swordland-plan');
    document.getElementById('back-plan').setAttribute('data-go', parts[0] + '-swordland');
  }
  if (view === 'buffs') startPoll(); else { stopPoll(); }
  if (view === 'guide') startGuide();
  if (view === 'schedule') startSchedule(); else stopSchedule();
  if (view === 'swordland' || view === 'plan') { setSwordlandAlliance(parts[0]); syncSwAdmin(parts[0]); startTeams(); } else stopTeams();
  if (view === 'kvk') startKvk(); else stopKvk();
  if (view.indexOf('flame') === 0) startFlame(); else stopFlame();
  if (view === 'ftest') startFtest();
  if (view !== 'rallycd' && typeof rcStop === 'function') rcStop(false);
}
document.addEventListener('click', function (e) {
  const b = e.target.closest('[data-go]');
  if (!b || b.getAttribute('aria-disabled') === 'true') return;
  setHash(b.getAttribute('data-go'));
  route();
});
window.addEventListener('hashchange', route);
initGuide();
setLang(LANG, false);   // texts in the chosen language (remembered from the last visit)
route();
applyButtonPictures();
LANG_HOOKS.push(function () { refreshButtonAlts(); });
if (window.CONFIG_MISSING) document.getElementById('cfg-warn').hidden = false;
