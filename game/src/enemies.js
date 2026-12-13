// enemies.js — every foe of the drowned atlas, with readable intent patterns.
// Intent kinds: attack (dmg x hits), guard, buff, debuff, summon, charge.
export const ENEMIES = {
  gull:      {name:'Cutlass Gull', art:'🦅', hp:[26,32], tier:1,
    moves:[{k:'attack',d:6},{k:'attack',d:4,h:2},{k:'buff',str:1,label:'Screeches +1 Str'}]},
  crab:      {name:'Armored Crab', art:'🦀', hp:[34,42], tier:1,
    moves:[{k:'guard',b:10},{k:'attack',d:9},{k:'attack',d:12}]},
  jelly:     {name:'Lantern Jelly', art:'🪼', hp:[24,30], tier:1,
    moves:[{k:'debuff',weak:1,label:'Stings: Weak'},{k:'attack',d:8},{k:'attack',d:6,h:2}]},
  eel:       {name:'Moray Eel', art:'🐍', hp:[30,38], tier:1,
    moves:[{k:'attack',d:6,h:2},{k:'attack',d:11},{k:'debuff',vuln:1,label:'Coils: Vulnerable'}]},
  pirate:    {name:'Drowned Pirate', art:'🏴‍☠️', hp:[44,54], tier:2,
    moves:[{k:'attack',d:10},{k:'buff',str:2,label:'Drinks +2 Str'},{k:'attack',d:6,h:2}]},
  shark:     {name:'Reef Shark', art:'🦈', hp:[48,58], tier:2,
    moves:[{k:'attack',d:13},{k:'attack',d:8,h:2},{k:'guard',b:12}]},
  octo:      {name:'Eightfold Octopus', art:'🐙', hp:[52,62], tier:2,
    moves:[{k:'attack',d:4,h:4},{k:'debuff',weak:2,label:'Ink: 2 Weak'},{k:'attack',d:15}]},
  siren:     {name:'Siren of the Shallows', art:'🧜‍♀️', hp:[46,56], tier:2,
    moves:[{k:'debuff',vuln:2,label:'Song: 2 Vulnerable'},{k:'attack',d:12},{k:'guard',b:14}]},
  turtle:    {name:'Ancient Turtle', art:'🐢', hp:[70,84], tier:3, elite:true,
    moves:[{k:'guard',b:18},{k:'attack',d:16},{k:'buff',str:2,label:'Wakes +2 Str'},{k:'attack',d:9,h:2}]},
  ghostship: {name:'Ghost Galleon', art:'🚢', hp:[78,92], tier:3, elite:true,
    moves:[{k:'attack',d:7,h:3},{k:'summon',label:'Summons a Gull'},{k:'attack',d:19}]},
  krakenling:{name:'Kraken Matriarch', art:'🦑', hp:[86,100], tier:3, elite:true,
    moves:[{k:'attack',d:5,h:4},{k:'debuff',weak:1,vuln:1,label:'Grips: Weak+Vuln'},{k:'attack',d:21}]},
  leviathan: {name:'THE DROWNED ATLAS', art:'🐳', hp:[168,168], tier:4, boss:true,
    moves:[{k:'attack',d:9,h:3},{k:'guard',b:22},{k:'debuff',weak:2,label:'Floods: 2 Weak'},
           {k:'attack',d:26},{k:'buff',str:3,label:'Rises +3 Str'},{k:'attack',d:6,h:5}]},
};
export function intentLabel(m){
  if (m.k === 'attack') return `⚔️ ${m.d}${m.h && m.h > 1 ? '×' + m.h : ''}`;
  if (m.k === 'guard') return `🛡️ Guard ${m.b}`;
  if (m.k === 'summon') return `👥 ${m.label}`;
  if (m.k === 'buff') return `⬆️ ${m.label}`;
  return `☠️ ${m.label}`;
}
export function intentClass(m){
  return m.k === 'attack' ? '' : m.k === 'guard' ? 'calm' : 'buff';
}
