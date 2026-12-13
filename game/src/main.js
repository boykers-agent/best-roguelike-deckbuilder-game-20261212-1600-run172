// main.js — Tidebound Cartographer: run state, screens, combat engine.
// You are the last cartographer of a drowned atlas. Sail a branching chart of
// nine rows, draft a deck from what the sea gives up, read every enemy intent,
// and kill the Drowned Atlas before it redraws the world without you.
import { CARDS, DRAFT_POOL, RELICS, POTIONS, RARITY_W, starterDeck } from './cards.js';
import { ENEMIES, intentLabel, intentClass } from './enemies.js';
import { NODE_META, buildChart } from './map.js';
import { sfx } from './audio.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
let seed = parseInt(params.get('seed') || '7', 10) || 7;
function rng(){ seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = arr => arr[Math.floor(rng() * arr.length)];
function shuffle(a){ for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let G = null;   // run state
let C = null;   // combat state
function newRun(){
  G = { hp: 88, maxhp: 88, gold: 99, deck: starterDeck(), relics: ['conch'],
        potions: ['fire'], chart: buildChart(rng), node: null, kills: 0, floor: 0 };
  C = null;
}
const hasRelic = id => G.relics.includes(id);
function say(html){ $('#ticker').innerHTML = html; }
function hud(){
  $('#hud').innerHTML =
    `<span class="pill hp">❤️ ${G.hp}<small> / ${G.maxhp} HP</small></span>` +
    `<span class="pill gold">🪙 ${G.gold}<small> GOLD</small></span>` +
    `<span class="pill">🗺️ Row <b>${Math.min(G.floor + 1, 9)}/9</b></span>` +
    `<span class="pill">🏆 Kills <b>${G.kills}</b></span>`;
  $('#deck-count').textContent = G.deck.length;
}
function cardHTML(c, extra = ''){
  const d = CARDS[c.id];
  return `<div class="card ${d.type} ${extra}" data-id="${c.id}">
    <div class="cost">${d.cost}</div><div class="art">${d.art}</div>
    <h3>${d.name}${c.up ? '+' : ''}</h3><div class="type">${d.rarity} ${d.type}</div>
    <p>${d.text(c.up)}</p></div>`;
}
function floater(el, text, cls = ''){
  if (!el) return;
  const r = el.getBoundingClientRect(), f = document.createElement('div');
  f.className = 'floater ' + cls; f.textContent = text;
  f.style.left = (r.left + r.width / 2 - 20 + ri(-24, 24)) + 'px';
  f.style.top = (r.top + 24) + 'px';
  $('#floaters').appendChild(f); setTimeout(() => f.remove(), 1100);
}
function draftChoices(n = 3){
  const out = [];
  while (out.length < n){
    const roll = rng() * 100;
    const rar = roll < RARITY_W.rare ? 'rare' : roll < RARITY_W.rare + RARITY_W.uncommon ? 'uncommon' : 'common';
    const pool = DRAFT_POOL.filter(id => CARDS[id].rarity === rar && !out.includes(id));
    if (pool.length) out.push(pick(pool));
  }
  return out.map(id => ({id, up: rng() < 0.12}));
}
function gainRelic(){
  const pool = Object.keys(RELICS).filter(id => !G.relics.includes(id));
  if (!pool.length){ G.gold += 60; return null; }
  const id = pick(pool); G.relics.push(id);
  if (id === 'mapfrag'){ G.maxhp += 12; G.hp = Math.min(G.maxhp, G.hp + 12); }
  return id;
}
function gainGold(base){
  const g = Math.round(base * (hasRelic('sextant') ? 1.25 : 1));
  G.gold += g; return g;
}

/* ---------------- title & chart ---------------- */
function showTitle(){
  hud();
  $('#stage').innerHTML = `<div class="panel">
    <div class="titleart">🧭🌊🐳</div>
    <h2>TIDEBOUND CARTOGRAPHER</h2>
    <p class="sub">The sea swallowed the atlas. You carry the last blank chart —<br>
    draft a deck, read every intent, and redraw the world before the Drowned Atlas does.</p>
    <div class="feat"><span>🗺️ 9-row branching chart</span><span>🂠 34-card draft pool</span>
    <span>⚔️ telegraphed intents</span><span>🐚 10 relics</span><span>🧪 potions</span>
    <span>👹 elites &amp; a boss</span></div>
    <p class="sub">Click a card to play it · click an enemy to target · keys <b>1–9</b> play cards, <b>E</b> ends turn.<br>
    Block fades each turn. Weak = −25% damage dealt. Vulnerable = +50% damage taken. Poison ticks every turn.</p>
    <button class="bigbtn" id="start">⛵ Set Sail</button></div>`;
  $('#start').onclick = () => { sfx.win(); showChart(); };
  say('A new chart, a fair wind. <b>Set sail, Cartographer.</b>');
}
function reachable(){
  if (!G.node) return G.chart[0];
  return G.node.next;
}
function showChart(){
  hud(); C = null;
  const open = reachable();
  let lines = '';
  for (const row of G.chart) for (const n of row) for (const m of n.next)
    lines += `<line x1="${n.x}%" y1="${n.y}%" x2="${m.x}%" y2="${m.y}%"
      stroke="${open.includes(m) && n === G.node ? '#ffc53d' : 'rgba(191,238,242,.4)'}"
      stroke-width="${open.includes(m) && n === G.node ? 5 : 3}" stroke-dasharray="7 6"/>`;
  const nodes = G.chart.flat().map(n => {
    const meta = NODE_META[n.type];
    const cls = n === G.node ? 'here' : n.done ? 'done' : open.includes(n) ? 'open' : '';
    return `<div class="node ${n.type} ${cls}" style="left:${n.x}%;top:${n.y}%"
      data-row="${n.row}" data-col="${n.col}" title="${meta.label}">
      ${meta.art}<small>${meta.label}</small></div>`;
  }).join('');
  $('#stage').innerHTML = `<div id="mapwrap"><svg>${lines}</svg>${nodes}
    <div class="maplegend">⚔️ Battle &nbsp; 👹 Elite = relic &nbsp; 🏝️ Rest: heal / upgrade<br>
    🛒 Trader &nbsp; ❓ Mystery &nbsp; 💎 Treasure &nbsp; 🐳 Boss ends the run</div></div>`;
  document.querySelectorAll('.node.open').forEach(el => el.onclick = () => {
    const n = G.chart[+el.dataset.row][+el.dataset.col];
    enterNode(n);
  });
  say(G.node ? 'The chart is yours to redraw. <b>Pick a glowing room.</b>'
             : 'Nine rows to the Drowned Atlas. <b>Pick your first room.</b>');
}
function enterNode(n){
  if (G.node) G.node.done = true;
  G.node = n; G.floor = n.row; sfx.draw();
  if (n.type === 'battle' || n.type === 'elite' || n.type === 'boss') startBattle(n.type);
  else if (n.type === 'rest') showRest();
  else if (n.type === 'shop') showShop();
  else if (n.type === 'event') showEvent();
  else if (n.type === 'treasure') showTreasure();
}

/* ---------------- combat setup ---------------- */
function spawnEnemy(id, scale = 1){
  const d = ENEMIES[id];
  const hp = Math.round(ri(d.hp[0], d.hp[1]) * scale);
  return { id, name: d.name, art: d.art, hp, maxhp: hp, block: 0, str: 0,
           weak: 0, vuln: hasRelic('spyglass') ? 1 : 0, poison: 0,
           moveIdx: ri(0, d.moves.length - 1), elite: !!d.elite, boss: !!d.boss };
}
function encounterFor(type){
  const row = G.floor;
  if (type === 'boss') return ['leviathan'];
  if (type === 'elite') return [pick(['turtle', 'ghostship', 'krakenling'])];
  const t1 = ['gull', 'crab', 'jelly', 'eel'], t2 = ['pirate', 'shark', 'octo', 'siren'];
  if (row <= 1) return shuffle([...t1]).slice(0, ri(1, 2));
  if (row <= 3) return rng() < 0.5 ? [pick(t2)] : shuffle([...t1]).slice(0, 2);
  if (row <= 5) return rng() < 0.5 ? [pick(t2), pick(t1)] : shuffle([...t2]).slice(0, 2);
  return [pick(t2), pick(t2)];
}
function startBattle(type){
  const scale = type === 'boss' ? 1 : 1 + G.floor * 0.03;
  C = { type, enemies: encounterFor(type).map(id => spawnEnemy(id, scale)),
        drawPile: shuffle(G.deck.map(c => ({...c}))), hand: [], discard: [], exhaust: [],
        energy: 0, maxEnergy: 3 + (hasRelic('wheel') ? 1 : 0), turn: 0, selected: -1,
        hero: { block: hasRelic('figurehead') ? 8 : 0, str: hasRelic('conch') ? 1 : 0,
                dex: 0, weak: 0, vuln: 0, thorns: 0 },
        powers: { energyPerTurn: 0, drawPerTurn: 0, poisonAll: 0 },
        firstFree: hasRelic('bell') };
  hud(); beginTurn(true);
  say(type === 'boss' ? '🐳 <b>THE DROWNED ATLAS</b> rises. End the run — or be erased.'
    : type === 'elite' ? '👹 An <b>elite</b> guards a relic. Intents are shown — plan around them.'
    : '⚔️ Battle! <b>Read the intents</b>, spend your energy, then End Turn (E).');
}
function drawCards(n){
  for (let i = 0; i < n; i++){
    if (!C.drawPile.length){
      if (!C.discard.length) return;
      C.drawPile = shuffle(C.discard); C.discard = [];
    }
    if (C.hand.length < 10) C.hand.push(C.drawPile.pop());
  }
}
function beginTurn(first = false){
  C.turn++;
  C.hero.block = first ? C.hero.block : 0;
  C.energy = C.maxEnergy + C.powers.energyPerTurn;
  if (C.powers.poisonAll) for (const e of C.enemies) if (e.hp > 0) e.poison += C.powers.poisonAll;
  drawCards(5 + C.powers.drawPerTurn + (first && hasRelic('lantern') ? 1 : 0));
  C.selected = -1;
  renderBattle();
}

/* ---------------- combat rendering ---------------- */
function badges(o, isHero){
  let b = '';
  if (o.block > 0) b += `<span class="badge block">🛡️ ${o.block} Block</span>`;
  if (o.str) b += `<span class="badge good">💪 ${o.str} Str</span>`;
  if (isHero && o.dex) b += `<span class="badge good">🪶 ${o.dex} Dex</span>`;
  if (isHero && o.thorns) b += `<span class="badge good">🌵 ${o.thorns} Thorns</span>`;
  if (o.weak) b += `<span class="badge bad">🥀 ${o.weak} Weak</span>`;
  if (o.vuln) b += `<span class="badge bad">🎯 ${o.vuln} Vuln</span>`;
  if (o.poison) b += `<span class="badge bad">☠️ ${o.poison} Poison</span>`;
  return b || '<span class="badge">—</span>';
}
function renderBattle(){
  hud();
  const h = C.hero;
  const enemies = C.enemies.map((e, i) => {
    const move = ENEMIES[e.id].moves[e.moveIdx % ENEMIES[e.id].moves.length];
    const shown = {...move};
    if (move.k === 'attack') shown.d = Math.max(0, Math.floor((move.d + e.str) * (e.weak ? 0.75 : 1)));
    return `<div class="fighter enemy ${e.hp <= 0 ? 'dead' : ''} ${C.selected >= 0 && e.hp > 0 ? 'targetable' : ''}"
        data-enemy="${i}">
      ${e.hp > 0 ? `<div class="intent ${intentClass(move)}">${intentLabel(shown)}</div>` : ''}
      <div class="art">${e.art}</div><div class="name">${e.name}</div>
      <div class="hpbar"><i style="width:${Math.max(0, e.hp / e.maxhp * 100)}%"></i>
        <span>❤️ ${Math.max(0, e.hp)} / ${e.maxhp}</span></div>
      <div class="badges">${badges(e, false)}</div></div>`;
  }).join('');
  const mid = (C.hand.length - 1) / 2;
  const hand = C.hand.map((c, i) => {
    const cost = C.firstFree && C.turn === 1 && i === C.selected ? 0 : CARDS[c.id].cost;
    const playable = CARDS[c.id].cost <= C.energy || (C.firstFree && C.turn === 1);
    const rot = (i - mid) * 3.1, lift = Math.abs(i - mid) * 5;
    return cardHTML(c, `${playable ? '' : 'unplayable'} ${i === C.selected ? 'selected' : ''}`)
      .replace('class="card', `style="transform:rotate(${rot}deg) translateY(${lift}px)" data-hand="${i}" class="card`)
      .replace(/<div class="cost">\d+<\/div>/, `<div class="cost">${cost}</div>`)
      .replace('</div>', `<div class="key">${i + 1}</div></div>`);
  }).join('');
  $('#stage').innerHTML = `<div id="battle">
    <div id="relics">${G.relics.map(id =>
      `<div class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].art}</div>`).join('')}</div>
    <div id="potions">${G.potions.map((id, i) =>
      `<button class="potion" data-potion="${i}" title="${POTIONS[id].name}: ${POTIONS[id].text}">${POTIONS[id].art}</button>`).join('')}</div>
    <div id="arena">
      <div class="fighter" id="hero"><div class="art">🧑‍✈️</div>
        <div class="name">THE CARTOGRAPHER</div>
        <div class="hpbar hero"><i style="width:${Math.max(0, G.hp / G.maxhp * 100)}%"></i>
          <span>❤️ ${G.hp} / ${G.maxhp}</span></div>
        <div class="badges">${badges(h, true)}</div></div>
      <div id="enemies">${enemies}</div>
    </div>
    <div id="handrow">
      <div class="pile"><div class="stack">🂠</div><label>DRAW ${C.drawPile.length}</label></div>
      <div id="energy"><div class="orb">${C.energy}/${C.maxEnergy + C.powers.energyPerTurn}</div><label>ENERGY</label></div>
      <div id="hand">${hand}</div>
      <div class="pile discard"><div class="stack">♻️</div><label>DISCARD ${C.discard.length}</label></div>
      <button id="endturn">END<br>TURN ⏭</button>
    </div></div>`;
  document.querySelectorAll('[data-hand]').forEach(el =>
    el.onclick = () => clickCard(+el.dataset.hand));
  document.querySelectorAll('[data-enemy]').forEach(el =>
    el.onclick = () => { if (C.selected >= 0) playCard(C.selected, +el.dataset.enemy); });
  document.querySelectorAll('[data-potion]').forEach(el =>
    el.onclick = () => usePotion(+el.dataset.potion));
  $('#endturn').onclick = endTurn;
}
function needsTarget(fx){ return !fx.aoe && (fx.dmg || fx.poison || fx.doublePoison || fx.weak || fx.vuln); }
function clickCard(i){
  const c = C.hand[i]; if (!c) return;
  const fx = CARDS[c.id].fx(c.up);
  const alive = C.enemies.map((e, j) => e.hp > 0 ? j : -1).filter(j => j >= 0);
  if (needsTarget(fx) && alive.length > 1){
    C.selected = C.selected === i ? -1 : i; sfx.draw(); renderBattle();
    if (C.selected >= 0) say(`🎯 <b>${CARDS[c.id].name}</b> ready — click an enemy.`);
  } else playCard(i, alive[0] ?? 0);
}
function damageEnemy(e, raw, el){
  let dmg = Math.max(0, Math.floor(raw * (e.vuln ? 1.5 : 1)));
  const blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  floater(el, blocked && !dmg ? `🛡️ ${blocked}` : `-${dmg}`, blocked && !dmg ? 'block' : '');
  if (el){ el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  if (e.hp <= 0 && !e.counted){ e.counted = true; G.kills++; }
  return dmg;
}
function enemyEl(i){ return document.querySelector(`[data-enemy="${i}"]`); }
function playCard(i, targetIdx){
  const c = C.hand[i]; if (!c) return;
  const d = CARDS[c.id], fx = d.fx(c.up);
  let cost = d.cost;
  if (C.firstFree && C.turn === 1){ cost = 0; C.firstFree = false; }
  if (cost > C.energy){ say('⚡ Not enough <b>energy</b> for that card.'); return; }
  C.energy -= cost;
  C.hand.splice(i, 1); C.selected = -1;
  sfx.play();
  const h = C.hero, target = C.enemies[targetIdx];
  const targets = fx.aoe ? C.enemies.map((e, j) => [e, j]).filter(([e]) => e.hp > 0)
                         : (target && target.hp > 0 ? [[target, targetIdx]] : []);
  if (fx.dmg){
    let per = fx.dmg + h.str;
    if (h.weak) per = Math.floor(per * 0.75);
    for (const [e, j] of targets){
      let p = per;
      if (fx.execute && e.vuln) p *= 2;
      for (let hit = 0; hit < (fx.hits || 1) && e.hp > 0; hit++)
        damageEnemy(e, p, enemyEl(j));
    }
    sfx.hit();
  }
  for (const [e] of targets){
    if (fx.weak) e.weak += fx.weak;
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.poison) e.poison += fx.poison;
    if (fx.doublePoison) e.poison *= 2;
  }
  if (fx.block){ h.block += fx.block + h.dex; sfx.block();
    floater($('#hero'), `🛡️ +${fx.block + h.dex}`, 'block'); }
  if (fx.str) h.str += fx.str;
  if (fx.dex) h.dex += fx.dex;
  if (fx.thorns) h.thorns += fx.thorns;
  if (fx.energy) C.energy += fx.energy;
  if (fx.heal){ G.hp = Math.min(G.maxhp, G.hp + fx.heal);
    floater($('#hero'), `❤️ +${fx.heal}`, 'heal'); }
  if (fx.energyPerTurn) C.powers.energyPerTurn += fx.energyPerTurn;
  if (fx.drawPerTurn) C.powers.drawPerTurn += fx.drawPerTurn;
  if (fx.poisonAll) C.powers.poisonAll += fx.poisonAll;
  if (fx.draw) drawCards(fx.draw);
  (fx.exhaust || fx.power ? C.exhaust : C.discard).push(c);
  say(`🂠 <b>${d.name}${c.up ? '+' : ''}</b> played.`);
  if (checkBattleEnd()) return;
  renderBattle();
}
function usePotion(i){
  const id = G.potions[i]; if (!id || !C) return;
  const alive = C.enemies.map((e, j) => e.hp > 0 ? j : -1).filter(j => j >= 0);
  const t = alive[0] ?? 0, e = C.enemies[t];
  if (id === 'fire' && e) damageEnemy(e, 12, enemyEl(t));
  if (id === 'venom' && e) e.poison += 8;
  if (id === 'block') C.hero.block += 12;
  if (id === 'swift'){ C.energy += 2; drawCards(2); }
  if (id === 'heart') G.hp = Math.min(G.maxhp, G.hp + 14);
  G.potions.splice(i, 1); sfx.coin();
  say(`🧪 <b>${POTIONS[id].name}</b> used.`);
  if (checkBattleEnd()) return;
  renderBattle();
}
function endTurn(){
  if (!C) return;
  C.discard.push(...C.hand); C.hand = []; C.selected = -1;
  if (C.hero.weak) C.hero.weak--;
  if (C.hero.vuln) C.hero.vuln--;
  // enemies act on their shown intent
  for (let i = 0; i < C.enemies.length; i++){
    const e = C.enemies[i];
    if (e.hp <= 0) continue;
    if (e.poison > 0){ e.hp -= e.poison; floater(enemyEl(i), `☠️ -${e.poison}`);
      if (e.hp <= 0){ if (!e.counted){ e.counted = true; G.kills++; } continue; } }
    e.block = 0;
    const move = ENEMIES[e.id].moves[e.moveIdx % ENEMIES[e.id].moves.length];
    e.moveIdx++;
    if (move.k === 'attack'){
      let per = Math.max(0, Math.floor((move.d + e.str) * (e.weak ? 0.75 : 1)));
      for (let hit = 0; hit < (move.h || 1); hit++){
        let dmg = Math.floor(per * (C.hero.vuln ? 1.5 : 1));
        if (hasRelic('keel')) dmg = Math.max(0, dmg - 1);
        const blocked = Math.min(C.hero.block, dmg);
        C.hero.block -= blocked; dmg -= blocked; G.hp -= dmg;
        floater($('#hero'), dmg ? `-${dmg}` : `🛡️ ${blocked}`, dmg ? '' : 'block');
        if (C.hero.thorns && e.hp > 0) damageEnemy(e, C.hero.thorns, enemyEl(i));
        if (G.hp <= 0) return gameOver(false);
      }
      sfx.hurt();
    } else if (move.k === 'guard'){ e.block += move.b; }
    else if (move.k === 'buff'){ e.str += move.str || 0; }
    else if (move.k === 'debuff'){
      if (move.weak) C.hero.weak += move.weak;
      if (move.vuln) C.hero.vuln += move.vuln;
    } else if (move.k === 'summon' && C.enemies.filter(x => x.hp > 0).length < 3){
      C.enemies.push(spawnEnemy('gull'));
    }
    if (e.weak) e.weak--;
    if (e.vuln) e.vuln--;
  }
  if (checkBattleEnd()) return;
  beginTurn();
  say(`⏭ Turn <b>${C.turn}</b>. Fresh hand, fresh intents — plan again.`);
}
function checkBattleEnd(){
  if (!C || C.enemies.some(e => e.hp > 0)) return false;
  const type = C.type; C = null;
  G.hp = Math.min(G.maxhp, G.hp + 4 + (hasRelic('pearls') ? 4 : 0)); // sea breeze mends you
  if (type === 'boss') return gameOver(true), true;
  sfx.win();
  showReward(type);
  return true;
}

/* ---------------- reward / rest / shop / event / treasure ---------------- */
function showReward(type){
  hud();
  const gold = gainGold(type === 'elite' ? ri(38, 55) : ri(14, 26));
  const relic = type === 'elite' ? gainRelic() : null;
  const potion = rng() < 0.35 && G.potions.length < 3 ? pick(Object.keys(POTIONS)) : null;
  if (potion) G.potions.push(potion);
  const choices = draftChoices(3);
  $('#stage').innerHTML = `<div class="panel">
    <h2>${type === 'elite' ? '👹 ELITE SLAIN!' : '🏆 VICTORY!'}</h2>
    <p class="sub">The sea gives up 🪙 <b>${gold} gold</b>${relic ? ` and the relic ${RELICS[relic].art} <b>${RELICS[relic].name}</b> (${RELICS[relic].text})` : ''}${potion ? ` plus ${POTIONS[potion].art} <b>${POTIONS[potion].name}</b>` : ''}.<br>
    <b>Draft 1 card</b> into your deck (${G.deck.length} cards) — or skip to stay lean.</p>
    <div class="choices">${choices.map((c, i) =>
      cardHTML(c).replace('class="card', `data-draft="${i}" class="card`)).join('')}</div>
    <button class="bigbtn" id="skip">Skip draft ⛵</button></div>`;
  document.querySelectorAll('[data-draft]').forEach(el => el.onclick = () => {
    const c = choices[+el.dataset.draft];
    G.deck.push(c); sfx.coin();
    say(`🂠 Drafted <b>${CARDS[c.id].name}${c.up ? '+' : ''}</b>. Deck: ${G.deck.length} cards.`);
    showChart();
  });
  $('#skip').onclick = () => showChart();
  say(`🏆 Spoils: 🪙 <b>${gold}</b>${relic ? ` · ${RELICS[relic].art} <b>${RELICS[relic].name}</b>` : ''}. Draft wisely.`);
}
function showRest(){
  hud();
  const heal = Math.floor(G.maxhp * 0.3);
  const upgradable = G.deck.map((c, i) => [c, i]).filter(([c]) => !c.up);
  $('#stage').innerHTML = `<div class="panel"><div class="titleart">🏝️</div>
    <h2>A QUIET ATOLL</h2>
    <p class="sub">Palm shade, fresh water, time to mend sails — or sharpen one card forever.</p>
    <button class="eventopt" id="heal">😴 <b>Rest</b> — heal <b>${heal} HP</b> (${G.hp} → ${Math.min(G.maxhp, G.hp + heal)})</button>
    <button class="eventopt" id="smith">🔨 <b>Smith</b> — upgrade a card in your deck (+)</button>
    <div class="choices" id="smithrow"></div></div>`;
  $('#heal').onclick = () => { G.hp = Math.min(G.maxhp, G.hp + heal); sfx.win(); showChart(); };
  $('#smith').onclick = () => {
    $('#smithrow').innerHTML = upgradable.slice(0, 8).map(([c, i]) =>
      cardHTML(c).replace('class="card', `data-up="${i}" class="card`)).join('')
      || '<p class="sub">Every card is already upgraded.</p>';
    document.querySelectorAll('[data-up]').forEach(el => el.onclick = () => {
      const c = G.deck[+el.dataset.up]; c.up = true; sfx.coin();
      say(`🔨 <b>${CARDS[c.id].name}+</b> forged. Stronger forever.`);
      showChart();
    });
  };
  say('🏝️ Rest stop. <b>Heal, or upgrade?</b>');
}
function showShop(){
  hud();
  const cards = draftChoices(3).map(c => ({...c, price: CARDS[c.id].rarity === 'rare' ? 150 : CARDS[c.id].rarity === 'uncommon' ? 95 : 55}));
  const relicPool = Object.keys(RELICS).filter(id => !G.relics.includes(id));
  const relic = relicPool.length ? pick(relicPool) : null;
  const potion = pick(Object.keys(POTIONS));
  let removePrice = 60;
  const render = () => {
    hud();
    $('#stage').innerHTML = `<div class="panel"><h2>🛒 THE FLOATING TRADER</h2>
      <p class="sub">“Charts, charms, bottled weather — 🪙 <b>${G.gold} gold</b> in your purse, Cartographer.”</p>
      <div class="shoprow">
        ${cards.map((c, i) => `<div class="${c.sold ? 'sold' : ''}">${cardHTML(c)
          .replace('class="card', `data-buy="${i}" class="card`)}
          <div class="price">🪙 ${c.price}</div></div>`).join('')}
        ${relic ? `<div class="${relicSold ? 'sold' : ''}"><div class="card power" data-relic="1">
          <div class="art">${RELICS[relic].art}</div><h3>${RELICS[relic].name}</h3>
          <div class="type">relic</div><p>${RELICS[relic].text}</p></div>
          <div class="price">🪙 160</div></div>` : ''}
        <div class="${potionSold ? 'sold' : ''}"><div class="card skill" data-potionbuy="1">
          <div class="art">${POTIONS[potion].art}</div><h3>${POTIONS[potion].name}</h3>
          <div class="type">potion</div><p>${POTIONS[potion].text}</p></div>
          <div class="price">🪙 45</div></div>
      </div>
      <button class="eventopt" id="remove">✂️ <b>Card removal</b> — burn a starter card from your deck (🪙 ${removePrice})</button>
      <button class="bigbtn" id="leave">⛵ Sail on</button></div>`;
    document.querySelectorAll('[data-buy]').forEach(el => el.onclick = () => {
      const c = cards[+el.dataset.buy];
      if (c.sold || G.gold < c.price) return say('🪙 Not enough gold.');
      G.gold -= c.price; c.sold = true; G.deck.push({id: c.id, up: c.up}); sfx.coin(); render();
    });
    const rb = document.querySelector('[data-relic]');
    if (rb) rb.onclick = () => {
      if (relicSold || G.gold < 160) return say('🪙 Not enough gold.');
      G.gold -= 160; relicSold = true; G.relics.push(relic);
      if (relic === 'mapfrag'){ G.maxhp += 12; G.hp = Math.min(G.maxhp, G.hp + 12); }
      sfx.coin(); render();
    };
    document.querySelector('[data-potionbuy]').onclick = () => {
      if (potionSold || G.gold < 45 || G.potions.length >= 3) return say('🧪 No room or no gold.');
      G.gold -= 45; potionSold = true; G.potions.push(potion); sfx.coin(); render();
    };
    $('#remove').onclick = () => {
      const i = G.deck.findIndex(c => CARDS[c.id].rarity === 'starter');
      if (i < 0) return say('✂️ No starter cards left to burn.');
      if (G.gold < removePrice) return say('🪙 Not enough gold.');
      G.gold -= removePrice; removePrice += 25;
      say(`✂️ Burned <b>${CARDS[G.deck[i].id].name}</b>. Deck: ${G.deck.length - 1} cards.`);
      G.deck.splice(i, 1); sfx.hit(); render();
    };
    $('#leave').onclick = () => showChart();
  };
  let relicSold = false, potionSold = false;
  render();
  say('🛒 The trader grins. <b>Spend, or save for the boss?</b>');
}
const EVENTS = [
  { art:'🧜', title:'A SIREN\u2019S BARGAIN', text:'She offers a song that makes every card sing — for a little of your blood.',
    opts:[['🩸 Pay 8 HP — gain a random relic', () => { G.hp = Math.max(1, G.hp - 8); const r = gainRelic();
        return r ? `${RELICS[r].art} <b>${RELICS[r].name}</b> is yours.` : 'She shrugs: 60 gold instead.'; }],
          ['⛵ Sail past — heal 6 HP', () => { G.hp = Math.min(G.maxhp, G.hp + 6); return 'Her song fades. You feel steadier.'; }]] },
  { art:'⚰️', title:'A FLOATING COFFIN', text:'Something glitters inside. Something also scratches.',
    opts:[['💎 Open it — gain 90 gold, take 6 damage', () => { gainGold(90); G.hp = Math.max(1, G.hp - 6);
        return 'Gold! And teeth marks. Worth it.'; }],
          ['🂠 Pry a card from the lid — draft a rare', () => {
        const c = {id: pick(DRAFT_POOL.filter(id => CARDS[id].rarity === 'rare')), up: false};
        G.deck.push(c); return `Drafted <b>${CARDS[c.id].name}</b>.`; }]] },
  { art:'🌋', title:'THE SMOKING REEF', text:'A forge of living coral. It can temper one card — or you.',
    opts:[['🔨 Upgrade 2 random cards', () => { let n = 0;
        for (const c of shuffle([...G.deck])) if (!c.up && n < 2){ c.up = true; n++; }
        return `${n} card(s) upgraded in coral fire.`; }],
          ['❤️ Bathe — +8 Max HP', () => { G.maxhp += 8; G.hp += 8; return 'The reef knits you stronger.'; }]] },
  { art:'🎲', title:'THE GAMBLING GULL', text:'“Double or nothing, Cartographer?” It shuffles three shells.',
    opts:[['🪙 Bet 40 gold — 60% to win 110', () => { if (G.gold < 40) return 'You cannot cover the bet.';
        G.gold -= 40; if (rng() < 0.6){ gainGold(110); return '🎉 The pearl was yours! +110 gold.'; }
        return 'Empty shell. The gull cackles.'; }],
          ['🧪 Trade a story — gain a potion', () => { if (G.potions.length < 3) G.potions.push(pick(Object.keys(POTIONS)));
        return 'It pays in bottled weather.'; }]] },
];
function showEvent(){
  hud();
  const ev = pick(EVENTS);
  $('#stage').innerHTML = `<div class="panel"><div class="titleart">${ev.art}</div>
    <h2>${ev.title}</h2><p class="sub">${ev.text}</p>
    ${ev.opts.map((o, i) => `<button class="eventopt" data-ev="${i}">${o[0]}</button>`).join('')}
    <p class="sub" id="evresult"></p></div>`;
  document.querySelectorAll('[data-ev]').forEach(el => el.onclick = () => {
    const msg = ev.opts[+el.dataset.ev][1](); sfx.coin(); hud();
    $('#evresult').innerHTML = msg;
    document.querySelectorAll('[data-ev]').forEach(b => b.disabled = true);
    const btn = document.createElement('button');
    btn.className = 'bigbtn'; btn.textContent = '⛵ Sail on';
    btn.onclick = () => showChart();
    $('#stage .panel').appendChild(btn);
  });
  say('❓ A mystery on the chart. <b>Choose.</b>');
}
function showTreasure(){
  hud();
  const relic = gainRelic(), gold = gainGold(ri(30, 50));
  $('#stage').innerHTML = `<div class="panel"><div class="titleart">💎</div>
    <h2>SUNKEN TREASURE</h2>
    <p class="sub">A chest of charts and coin: 🪙 <b>${gold} gold</b>${relic ?
      ` and ${RELICS[relic].art} <b>${RELICS[relic].name}</b> — ${RELICS[relic].text}` : ''}.</p>
    <button class="bigbtn" id="take">⛵ Take it and sail</button></div>`;
  $('#take').onclick = () => { sfx.coin(); showChart(); };
  say('💎 Treasure! <b>No fight required — this time.</b>');
}
function gameOver(won){
  C = null; hud();
  if (won) sfx.win(); else sfx.lose();
  $('#stage').innerHTML = `<div class="panel"><div class="titleart">${won ? '🏆🧭🌅' : '💀🌊🗺️'}</div>
    <h2>${won ? 'THE ATLAS IS REDRAWN!' : 'THE SEA KEEPS THE CHART'}</h2>
    <p class="sub">${won
      ? 'The Drowned Atlas sinks, and every coastline you charted holds. Sailors will navigate by your hand for a hundred years.'
      : 'Your chart dissolves in the swell. But every run teaches the sea a new shape — draft again.'}<br><br>
      Rows charted <b>${G.floor + 1}/9</b> · Kills <b>${G.kills}</b> · Deck <b>${G.deck.length} cards</b> ·
      Relics <b>${G.relics.length}</b> · Gold <b>${G.gold}</b></p>
    <button class="bigbtn coral" id="again">⛵ New Run</button></div>`;
  $('#again').onclick = () => { seed = (Date.now() % 100000) + 1; newRun(); showChart(); };
  say(won ? '🏆 <b>Run complete.</b> The atlas is yours.' : '💀 Run over. <b>Chart again.</b>');
}

/* ---------------- overlays, keys, shot presets, bot ---------------- */
function overlay(html){
  const o = $('#overlay'); o.innerHTML = html; o.hidden = false;
  o.onclick = e => { if (e.target === o) o.hidden = true; };
  const close = o.querySelector('[data-close]');
  if (close) close.onclick = () => o.hidden = true;
}
$('#btn-deck').onclick = () => overlay(`<div class="panel"><h2>🂠 YOUR DECK (${G.deck.length})</h2>
  <p class="sub">Drafted one room at a time. Lean decks draw their best cards more often.</p>
  <div class="deckgrid">${[...G.deck].sort((a, b) => CARDS[a.id].cost - CARDS[b.id].cost)
    .map(c => cardHTML(c)).join('')}</div>
  <button class="bigbtn" data-close>Close</button></div>`);
$('#btn-map').onclick = () => { if (!C) showChart(); else say('🗺️ Finish the battle first — the chart waits.'); };
$('#btn-sound').onclick = e => { e.target.textContent = sfx.toggle() ? '🔇' : '🔊'; };
$('#btn-help').onclick = () => overlay(`<div class="panel"><h2>🧭 HOW TO SAIL</h2>
  <p class="sub" style="text-align:left;line-height:1.65">
  ⚔️ Each turn: <b>3 Energy</b>, draw <b>5 cards</b>. Click a card (or press <b>1–9</b>), click an enemy to target, <b>E</b> ends turn.<br>
  👁️ Enemy <b>intents</b> show exactly what happens next — block the big hit, kill the buffer first.<br>
  🛡️ <b>Block</b> absorbs damage, then fades. 🥀 <b>Weak</b> −25% dealt · 🎯 <b>Vulnerable</b> +50% taken · ☠️ <b>Poison</b> ticks each turn.<br>
  🗺️ Pick rooms on the branching chart: elites drop <b>relics</b>, rests heal or <b>upgrade</b>, traders sell and remove cards.<br>
  🐳 Row 9 is <b>THE DROWNED ATLAS</b>. Arrive with a deck that has a plan.</p>
  <button class="bigbtn" data-close>Close</button></div>`);
document.addEventListener('keydown', e => {
  if (!C) return;
  if (e.key >= '1' && e.key <= '9') clickCard(+e.key - 1);
  if (e.key.toLowerCase() === 'e') endTurn();
});
function shotPreset(kind){
  newRun();
  G.hp = 58; G.gold = 187; G.floor = kind === 'boss' ? 8 : 4;
  G.relics = ['conch', 'lantern', 'figurehead', 'spyglass'];
  G.potions = ['fire', 'swift', 'heart'];
  G.deck = starterDeck().concat(
    ['broadside','twinhooks','kraken','chart','brine','gunnery','sailcloth','anchor']
      .map(id => ({id, up: id === 'kraken'})));
  if (kind === 'map'){
    G.node = G.chart[3][1]; G.chart[0][0].done = true; G.chart[1][1].done = true; G.chart[2][1].done = true;
    showChart(); return;
  }
  if (kind === 'reward'){ showReward('elite'); return; }
  startBattle(kind === 'boss' ? 'boss' : 'battle');
  // stage a rich mid-battle: wounded foes, statuses, a fanned hand of plays
  if (kind !== 'boss'){
    C.enemies = [spawnEnemy('pirate'), spawnEnemy('octo'), spawnEnemy('jelly')];
    C.enemies[0].hp = 31; C.enemies[0].vuln = 2; C.enemies[0].moveIdx = 0;
    C.enemies[1].hp = 44; C.enemies[1].poison = 6; C.enemies[1].moveIdx = 0;
    C.enemies[2].hp = 18; C.enemies[2].weak = 1; C.enemies[2].moveIdx = 1;
  } else {
    C.enemies[0].hp = 132; C.enemies[0].poison = 9; C.enemies[0].vuln = 1; C.enemies[0].moveIdx = 0;
  }
  C.hero.block = 11; C.hero.str = 3; C.hero.dex = 1; C.turn = 3;
  C.hand = [{id:'kraken',up:true},{id:'anchor',up:false},{id:'chart',up:false},
            {id:'sailcloth',up:false},{id:'brine',up:false}];
  C.drawPile = G.deck.slice(0, 8); C.discard = G.deck.slice(8, 12);
  C.energy = 3;
  renderBattle();
  say(kind === 'boss' ? '🐳 <b>THE DROWNED ATLAS</b> — 9×3 incoming. Block, poison, finish it.'
                      : '⚔️ Turn 3 — intents up: <b>block the pirate, poison ticks on the octopus.</b>');
}
function botRun(){
  newRun(); showChart();
  let steps = 0;
  const tick = () => {
    if (++steps > 4000){ document.title = 'BOT-TIMEOUT'; return; }
    const opens = [...document.querySelectorAll('.node.open')];
    if (opens.length && !C){
      const kind = el => G.chart[+el.dataset.row][+el.dataset.col].type;
      const prefer = G.hp < G.maxhp * 0.45 ? ['rest','treasure','shop','event','battle','elite','boss']
        : ['treasure','elite','battle','event','shop','rest','boss'];
      opens.sort((a, b) => prefer.indexOf(kind(a)) - prefer.indexOf(kind(b)));
      opens[0].click(); return setTimeout(tick, 0);
    }
    if (C){
      if (G.potions.length && (G.hp < 26 || C.enemies.some(e => e.boss && e.hp > 0 && e.hp < 40))){
        usePotion(0); return setTimeout(tick, 0);
      }
      const incoming = C.enemies.filter(e => e.hp > 0).reduce((sum, e) => {
        const m = ENEMIES[e.id].moves[e.moveIdx % ENEMIES[e.id].moves.length];
        return sum + (m.k === 'attack' ? m.d * (m.h || 1) : 0);
      }, 0);
      const score = c => {
        const fx = CARDS[c.id].fx(c.up);
        return (fx.dmg || 0) * (fx.hits || 1) * (fx.aoe ? 2 : 1) * 1.35
          + (incoming > C.hero.block ? (fx.block || 0) * 1.15 : (fx.block || 0) * 0.3)
          + (fx.poison || 0) * 1.4 + (fx.draw || 0) * 3 + (fx.str || 0) * 6
          + (fx.energy || 0) * 4 + (fx.heal || 0);
      };
      let playable = -1, best = -1;
      C.hand.forEach((c, i) => {
        if (CARDS[c.id].cost <= C.energy && score(c) > best){ best = score(c); playable = i; }
      });
      if (playable >= 0){
        const alive = C.enemies.map((e, j) => e.hp > 0 ? j : -1).filter(j => j >= 0);
        const weakest = alive.sort((a, b) => C.enemies[a].hp - C.enemies[b].hp)[0] ?? 0;
        playCard(playable, weakest);
      } else endTurn();
      return setTimeout(tick, 0);
    }
    const drafts = [...document.querySelectorAll('[data-draft]')];
    if (drafts.length){
      const val = el => { const fx = CARDS[el.dataset.id].fx(false);
        return (fx.dmg || 0) * (fx.hits || 1) + (fx.block || 0) + (fx.poison || 0) * 1.5
          + (fx.str || 0) * 7 + (fx.draw || 0) * 3 - CARDS[el.dataset.id].cost * 2; };
      drafts.sort((a, b) => val(b) - val(a));
      drafts[0].click(); return setTimeout(tick, 0);
    }
    const btn = document.querySelector('#heal,#leave,#take,[data-ev],#skip');
    if (btn){ btn.click();
      const sail = [...document.querySelectorAll('.bigbtn')].find(b => b.textContent.includes('Sail'));
      if (sail) sail.click();
      return setTimeout(tick, 0); }
    document.title = `BOT-DONE floor=${G.floor} hp=${G.hp} kills=${G.kills} deck=${G.deck.length}`;
  };
  tick();
}
newRun();
const shot = params.get('shot');
if (shot) shotPreset(shot);
else if (params.get('bot')) botRun();
else showTitle();
window.__tidebound = { get G(){ return G; }, get C(){ return C; } };
