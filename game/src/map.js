// map.js — the branching chart: 9 rows of rooms ending at the boss.
// Node types: battle, elite, rest, shop, event, treasure, boss.
export const NODE_META = {
  battle:  {art:'⚔️', label:'Battle'},
  elite:   {art:'👹', label:'Elite'},
  rest:    {art:'🏝️', label:'Rest'},
  shop:    {art:'🛒', label:'Trader'},
  event:   {art:'❓', label:'Mystery'},
  treasure:{art:'💎', label:'Treasure'},
  boss:    {art:'🐳', label:'BOSS'},
};
export function buildChart(rng){
  const rows = [];
  const width = [2,3,3,3,3,3,3,2];
  for (let r = 0; r < width.length; r++){
    const row = [];
    for (let i = 0; i < width[r]; i++){
      let type = 'battle';
      const roll = rng();
      if (r === 3 && i === 1) type = 'treasure';
      else if (r >= 2 && roll < 0.16) type = 'elite';
      else if (r >= 1 && roll < 0.30) type = 'event';
      else if (r >= 2 && roll < 0.42) type = 'shop';
      else if (r >= 3 && roll < 0.56) type = 'rest';
      if (r === width.length - 1) type = i === 0 ? 'rest' : 'shop';
      row.push({row:r, col:i, type, next:[], done:false,
        x: width[r] === 1 ? 50 : 18 + (64 * i) / (width[r] - 1) + (rng() * 6 - 3),
        y: 94 - r * 10.8});
    }
    rows.push(row);
  }
  rows.push([{row:8, col:0, type:'boss', next:[], done:false, x:50, y:8.5}]);
  // wire each node to 1-2 nodes in the next row (nearest columns first)
  for (let r = 0; r < rows.length - 1; r++){
    for (const n of rows[r]){
      const sorted = [...rows[r + 1]].sort((a, b) =>
        Math.abs(a.x - n.x) - Math.abs(b.x - n.x));
      n.next.push(sorted[0]);
      if (sorted[1] && rng() < 0.55) n.next.push(sorted[1]);
    }
    // guarantee every next-row node is reachable
    for (const m of rows[r + 1]){
      if (!rows[r].some(n => n.next.includes(m))){
        const near = [...rows[r]].sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
        near.next.push(m);
      }
    }
  }
  return rows;
}
