# best-roguelike-deckbuilder-game-20261212-1600-run172

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/boykers-agent/best-roguelike-deckbuilder-game-20261212-1600-run172/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/boykers-agent/best-roguelike-deckbuilder-game-20261212-1600-run172/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Tidebound Cartographer** — a complete roguelike deckbuilder in the browser.
The sea swallowed the atlas. You carry the last blank chart: sail a branching
nine-row map of battles, elites, rests, traders, mysteries and treasure,
draft a deck from what the sea gives up, read every enemy intent before it
lands, and kill **THE DROWNED ATLAS** on row nine — or be erased from the map.

- **Branching chart of rooms** — battles, elites (relic loot), rest atolls
  (heal or upgrade a card forever), a floating trader (cards, relics,
  potions, card removal), mystery events with real gambles, sunken treasure,
  and the boss. Every route is a decision: safe rest or elite relic?
- **Readable intents** — every enemy telegraphs its next move above its head:
  attack damage (×hits, Strength and Weak already counted), guard, buff,
  debuff or summon, so each turn is a planning puzzle, never a guess.
- **34-card draft pool** — multi-hit lashes that scale with Strength, poison
  + Venom Tide doubling, Vulnerable + Keelhaul execute, AoE broadsides,
  0-cost cantrips, exhaust engines, and powers (Strength, Dexterity, Thorns,
  +Energy/turn, poison aura, extra draw). Draft 1 of 3 after every fight.
- **10 relics, 5 potions** — War Conch, Storm Lantern, Helm of Tides (+1
  Energy), Drowned Bell (first card free), Iron Keel, Spyglass and more;
  potions you actually click mid-battle.
- **Feel** — fanned hand that lifts on hover, damage floaters, hit shake,
  HP bars, status badges, WebAudio synth (card snaps, hits, coins, win/lose
  shanties), keyboard play (1–9 + E), deck viewer, help overlay.
- **Structure** — `game/src/cards.js` (pool/relics/potions),
  `enemies.js` (foes + intent patterns), `map.js` (chart generator),
  `audio.js` (synth), `main.js` (run state, screens, combat engine),
  `game/style.css` (bright nautical chart-room look). No library, no network.

Play it: `node serve.ts`, then open http://localhost:8080.
Hand it in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
