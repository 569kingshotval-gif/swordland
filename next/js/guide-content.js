/* guide-content.js - the TEXT of the Game Guide (English). To change a rule, edit it here.
   Chapter: id, status 'live' or 'wip', short (summary box), sections.
   Section: title, blocks. Block types: p, key, tip, warn (text), rules [[icon,text]], cards [{h,big,s}], pills [..],
   phases, points, tiers. Use **bold** inside any text. Chapter names and notes on the tiles come from lang/*.js (gcl1.., gcn1..). */
const GUIDE = [
 { id: 1, ic: '🧮', status: 'live', short: 'Total March Size = (Base + Master Valora + Pet flat + other flat) × City Buff.',
   sections: [
    { title: 'March size formula', blocks: [
      { t: 'key', x: '**Total March Size** = (Base March Capacity + Master Valora Bonus + Pet Flat Bonus + Other Flat Bonuses) × City Buff Multiplier' },
      { t: 'rules', r: [['🎚️', 'The in-game slider only accepts **whole numbers**. If the result has a decimal, round to the nearest whole number.']] } ] },
    { title: 'Buff multipliers', blocks: [
      { t: 'cards', c: [{ h: 'Standard Buff', big: '1.10x', s: 'Applies to the total sum of base + flat bonuses' }, { h: 'Advanced Buff', big: '1.20x', s: 'Applies to the total sum of base + flat bonuses' }] } ] } ] },
 { id: 2, ic: '🐻', status: 'live', short: 'The Bear Trap deals **0 counter-attack damage**, so the best DPS comes almost only from Marksmen / Archers.',
   sections: [
    { title: 'Rally structure', blocks: [
      { t: 'rules', r: [['👑', 'The **Rally Leader** provides the main hero stats, march speed and base alliance rally capacity.'], ['🤝', '**Joiners** bring troop volume and passive Expedition Skills.']] },
      { t: 'key', x: '**Top 4 joiner rule:** only the **1st hero** of each of the top 4 joiners gives its Expedition Skill to the whole rally. Slots 2 and 3 do not trigger skills.' } ] },
    { title: 'Master Valora', blocks: [
      { t: 'p', x: 'Essential for high scores. It gives:' },
      { t: 'cards', c: [{ h: 'Flat deployment', big: '+30,000' }, { h: 'Alliance rally capacity', big: '+300,000' }, { h: 'Global Squad ATK', big: '+15%' }, { h: 'Personal Bear Hunt points', big: '+30%' }] } ] },
    { title: 'Hero lineups (Gen 6 meta)', blocks: [
      { t: 'cards', c: [{ h: 'Rally Leader · Spenders', s: 'Amadeus + Petra + Yang' }, { h: 'Rally Leader · F2P / low spenders', s: 'Zoe + Petra + Rosa' }] },
      { t: 'p', x: '**Top joiner lead heroes:**' },
      { t: 'pills', p: ['Chenko', 'Yeonwoo', 'Amane', 'Amadeus', 'Hilde'] } ] } 
   { title: 'Hero lineups (Gen 7 meta)', blocks: [
      { t: 'cards', c: [{ h: 'Rally Leader · Spenders', s: 'Amadeus + Ava + Yang' }, { h: 'Rally Leader · F2P / low spenders', s: 'Zoe + Ava + Yang' }] },
      { t: 'p', x: '**Top joiner lead heroes:**' },
      { t: 'pills', p: ['Chenko', 'Yeonwoo', 'Amane', 'Amadeus', 'Hilde'] } ] } ] },
 { id: 3, ic: '⚔️', status: 'wip' }, { id: 4, ic: '🗡️', status: 'live', short: '**30 vs 30**, 1 hour. No permanent troop deaths: unlimited hospital with free speedups.',
   sections: [
    { title: 'Match phases (60 min)', blocks: [ { t: 'phases', p: [
      { a: 0, b: 2, h: 'Phase 0 · 0–2 min', s: 'Safe zone spawn and staging. Shields active.' },
      { a: 2, b: 15, h: 'Phase 1 · 2–15 min', s: 'Sanctums, Abbeys, Bell Tower and Stables unlock.' },
      { a: 15, b: 60, h: 'Phase 2 · 15–60 min', s: 'Swordshrine, Hall of Reformation and Mercenary Camp unlock.' }] } ] },
    { title: 'Points per building', blocks: [ { t: 'points', p: [
      { n: 'Swordshrine', note: 'Highest point generator', fa: '9,000', fp: '4,500', oa: '1,800', op: '900' },
      { n: 'Sanctums', fa: '6,000', fp: '3,000', oa: '1,200', op: '600' },
      { n: 'Abbeys', note: 'Abbeys 1 & 2 on the Left (Blue), 3 & 4 on the Right (Red)', fa: '3,000', fp: '1,500', oa: '600', op: '300' },
      { n: 'Bell Tower', note: 'Capture time −50%', fa: '1,200', fp: '600', oa: '240', op: '120' },
      { n: 'Royal Stables', note: 'Teleport cooldown 10 → 5 min', fa: '1,200', fp: '600', oa: '240', op: '120' },
      { n: 'Hall of Reformation', note: 'Combat stats boost', fa: '1,200', fp: '600', oa: '240', op: '120' },
      { n: 'Mercenary Camp', note: 'AI mercenaries attack enemy buildings', fa: '1,200', fp: '600', oa: '240', op: '120' }] },
      { t: 'p', x: '**Undercellars** spawn in 2 waves, to gather resource points.' } ] },
    { title: 'In-battle mechanics', blocks: [
      { t: 'rules', r: [['🏥', 'Leaving the battlefield **heals all troops for free**.'], ['📦', 'Controlled buildings store **50%** of the points they make. If the enemy captures the building, those points drop as **field packages** to collect.']] },
      { t: 'warn', x: '**Leaving the map = 12-minute cooldown.** You cannot come back until the timer ends.' } ] },
    { title: 'Substitute rules', blocks: [
      { t: 'rules', r: [['1️⃣', 'Substitutes enter only if registered players are **absent when the battle begins**.'], ['⏱️', 'Entry opens **3 minutes** after the start, first come, first served.'], ['🔒', 'A player who leaves to heal keeps the slot. A substitute **cannot** take it during the 12-minute cooldown.']] } ] },
    { title: 'Summit League', blocks: [
      { t: 'rules', r: [['📅', '6-week season. Each Legion has **30 Primary Combatants** and **20 Substitutes**.'], ['🔐', 'Rosters **lock permanently** when you register.'], ['⚡', 'Tier is set by the Legion Squad Power before the event.']] },
      { t: 'tiers', p: [['Royal', 'Ranks 1–64'], ['Master', 'Ranks 65–128'], ['Diamond', 'Ranks 129–192']] } ] } ] },
 { id: 5, ic: '🚚', status: 'wip' }, { id: 6, ic: '🔮', status: 'wip' }, { id: 7, ic: '🏰', status: 'wip' }
];
