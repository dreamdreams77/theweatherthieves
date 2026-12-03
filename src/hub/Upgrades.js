import { Progress } from '../core/Progress.js';

/** Tinker Bench upgrades: two levels per weather tool, paid for with Sparks.
 *  Sparks are never stored: they are earned from what the save already holds (weather memories, finished chapters,
 *  trial medals) minus what the bought levels cost, so they can't drift out of sync with the save. */
export const TOOL_IDS = ['cloud', 'rain', 'wind', 'sun', 'frost'];
export const COST = [2, 4]; // level 1, level 2 (same for every tool: 30 Sparks buys everything)
export const UPGRADES = {
  cloud: [{ name: 'Long Arms', desc: 'Carry a cloud up to 30 m away (was 26 m).' }, { name: 'Deep Pockets', desc: 'Carried clouds hold their water 30% longer, reach 32 m.' }],
  rain: [{ name: 'Wide Shower', desc: 'Rain from a carried cloud covers 12% more ground.' }, { name: 'Soaker', desc: 'Rain covers 22% more ground and soaks things 20% faster.' }],
  wind: [{ name: 'Puff Lungs', desc: 'Gusts blow 12% harder.' }, { name: 'Gale Bellows', desc: 'Gusts blow 20% harder and reach 17 m (was 15 m).' }],
  sun: [{ name: 'Oiled Swivel', desc: 'Mirrors turn 50% faster and snap onto targets from further.' }, { name: 'Polished Mirror', desc: 'The reflected sunbeam is 30% wider.' }],
  frost: [{ name: 'Cold Snap', desc: 'Frost breath reaches 11.5 m (was 10 m).' }, { name: 'Deep Freeze', desc: 'Frost reaches 13 m in a wider cone.' }],
};
const MEDAL_SPARKS = { bronze: 1, silver: 2, gold: 3 };

/** sanitise a saved upgrades object: {tool: 1|2}, unknown keys and bad values dropped */
export function cleanUpgrades(u) { const r = {}; if (u && typeof u === 'object' && !Array.isArray(u)) for (const k of TOOL_IDS) { const v = Math.floor(+u[k] || 0); if (v > 0) r[k] = Math.min(2, v); } return r; }

export const Upgrades = {
  level(tool) { return (Progress.data.upgrades || {})[tool] || 0; },
  /** where the Sparks come from (shown on the bench) */
  income() {
    const d = Progress.data, mem = (d.memories || []).length, ch = new Set((d.done || []).filter((n) => n >= 1 && n <= 4)).size;
    let medals = 0; for (const k in d.trials || {}) medals += MEDAL_SPARKS[d.trials[k]?.medal] || 0;
    return { mem, ch: ch * 3, medals, total: mem + ch * 3 + medals };
  },
  spent() { let s = 0; for (const t of TOOL_IDS) for (let l = 0; l < this.level(t); l++) s += COST[l]; return s; },
  sparks() { return Math.max(0, this.income().total - this.spent()); },
  /** try to buy the next level of a tool → {ok, msg} */
  buy(tool) {
    const lv = this.level(tool); if (!UPGRADES[tool]) return { ok: false, msg: 'Unknown tool.' };
    if (lv >= 2) return { ok: false, msg: 'Already fully upgraded.' };
    const cost = COST[lv]; if (this.sparks() < cost) return { ok: false, msg: `Not enough Sparks — ${UPGRADES[tool][lv].name} costs ${cost}.` };
    (Progress.data.upgrades ??= {})[tool] = lv + 1; Progress.save(); return { ok: true, msg: `${UPGRADES[tool][lv].name} fitted!` };
  },
  /** the numbers the game mechanics read (all exactly 1 / 0 with no upgrades) */
  effects() {
    const L = (t) => this.level(t), c = L('cloud'), r = L('rain'), w = L('wind'), s = L('sun'), f = L('frost');
    return {
      reach: [0, 4, 6][c], drain: c >= 2 ? 0.7 : 1,
      foot: [1, 1.12, 1.22][r], wet: r >= 2 ? 1.2 : 1,
      gust: [1, 1.12, 1.2][w], gustRange: w >= 2 ? 17 / 15 : 1,
      turn: s >= 1 ? 1.5 : 1, assist: s >= 1 ? 4.6 / 3.8 : 1, beam: s >= 2 ? 1.3 : 1,
      frostRange: [10, 11.5, 13][f], frostTan: f >= 2 ? 0.48 : 0.4,
    };
  },
};
