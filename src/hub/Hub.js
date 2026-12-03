import { Progress } from '../core/Progress.js';
import { Haptics } from '../core/Haptics.js';
import { TOOLS } from '../core/Tools.js';
import { Upgrades, UPGRADES, COST, TOOL_IDS } from './Upgrades.js';
import { ITEMS, gardenStages } from './Garden.js';
import './hub.css';

/** Home hub glue: applies the Tinker Bench upgrades to the live mechanics every frame, records which weather has been used
 *  (for the Weather Garden), and owns the bench overlay (opened at the bench with F / Talk, or from the pause menu). */
export class Hub {
  constructor(game) {
    this.game = game; this.open = false; this.fx = Upgrades.effects(); this.nearBench = false;
    Progress.data.upgrades ??= {}; Progress.data.toolsUsed ??= [];
    const el = document.createElement('div'); el.id = 'bench'; el.className = 'hidden'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Tinker Bench');
    el.innerHTML = `<div class="bnCard"><div class="bnHead"><div><h2>Tinker Bench</h2><p class="bnSub">Spend Sparks — earned from weather memories, saved chapters and trial medals — to tune your weather tools.</p></div><div class="bnSide"><div class="bnSparks" title="Sparks"><i class="bnSpark"></i><b id="bnN">0</b><span>Sparks</span></div><button id="bnClose" class="pill" aria-label="Close Tinker Bench">Close <kbd>Esc</kbd></button></div></div>
      <div id="bnIncome"></div><div id="bnMsg" role="status" aria-live="polite"></div><div id="bnList"></div><div id="bnGarden"></div></div>`;
    document.body.appendChild(el); this.el = el;
    el.querySelector('#bnClose').onclick = () => this.close(); el.addEventListener('pointerdown', (e) => { if (e.target === el) this.close(); });
    addEventListener('keydown', (e) => this.key(e), true);
    // pause-menu entry (works in every chapter, so phone players needn't walk home)
    const pa = document.getElementById('pArcade'); if (pa && !document.getElementById('pBench')) { const b = document.createElement('button'); b.id = 'pBench'; b.className = 'pill'; b.textContent = 'Tinker Bench'; b.onclick = () => { this.fromPause = !!game.paused; game.pause(false); this.show(); }; pa.parentNode.appendChild(b); }
    // level pips on the toolbar buttons
    this.pips = [...document.querySelectorAll('#toolbar .tool')].map((btn) => { const s = document.createElement('span'); s.className = 'pips'; s.innerHTML = '<i></i><i></i>'; btn.appendChild(s); return s; });
    this.refreshPips();
  }
  refreshPips() { this.pips.forEach((s, i) => { const lv = Upgrades.level(TOOLS[i].id); s.dataset.lv = lv; s.querySelectorAll('i').forEach((p, k) => p.classList.toggle('on', k < lv)); s.parentNode.title = `${TOOLS[i].name} tool · upgrade level ${lv}/2`; }); }
  get garden() { return this.game.world?.garden || null; }
  near() { const g = this.garden, p = this.game.player.pos; return !!g && Math.hypot(p.x - g.benchPos.x, p.z - g.benchPos.z) < 3.3; }
  interact() { if (!this.near()) return false; this.fromPause = false; this.show(); return true; }
  /** per frame (after the world updated): push upgrade numbers into the mechanics, note tools used */
  update() {
    const g = this.game, w = g.weather, fx = this.fx = Upgrades.effects();
    w.frost.range = fx.frostRange; w.frost.tan = fx.frostTan; w.gust.range = 15 * fx.gustRange;
    for (const c of w.clouds) { const h = c.held && c === g.tools?.held; c.fpMul = h ? fx.foot : 1; c.wetMul = h ? fx.wet : 1; c.drainMul = h ? fx.drain : 1; }
    for (const m of g.world?.mirrors || []) { if (!m.beamDef) continue; m.beamDef.r = 0.9 * fx.beam; if (fx.beam !== 1) for (const b of [m.beam, m.core]) if (b) { b.scale.x = fx.beam; b.scale.z = fx.beam; } }
    const used = (Progress.data.toolsUsed ??= []); let add = false; for (const k in g.tools?.firstUse || {}) if (TOOL_IDS.includes(k) && !used.includes(k)) { used.push(k); add = true; } if (add) Progress.save();
    const gd = this.garden; if (gd) { gd.canBuy = this.cheapest() <= Upgrades.sparks(); const n = this.near() && g.state === 'play'; if (n && !this.nearBench) g.ui.toast(g.input.touchMode ? 'Tinker Bench — tap Talk to upgrade your tools.' : 'Tinker Bench — press F to upgrade your tools.', 3500); this.nearBench = n; }
  }
  cheapest() { let c = Infinity; for (const t of TOOL_IDS) { const lv = Upgrades.level(t); if (lv < 2) c = Math.min(c, COST[lv]); } return c; }
  show() {
    const g = this.game; if (this.open) return; if (g.arcadeOpen || g.state === 'title' || g.state === 'loading') return;
    this.open = true; g.benchOpen = true; this.msg(''); this.render(); this.el.classList.remove('hidden'); g.audio?.sfx?.('tool'); g.player.locked = g.player.locked;
    const first = this.el.querySelector('.bnBuy:not([disabled])') || this.el.querySelector('#bnClose'); first?.focus?.({ preventScroll: true });
  }
  close() { if (!this.open) return; this.open = false; this.game.benchOpen = false; this.el.classList.add('hidden'); document.activeElement?.blur?.(); if (this.fromPause) { this.fromPause = false; this.game.pause(true); } }
  key(e) {
    if (!this.open || this.game.stickers?.isOpen) return; const c = e.code;
    if (c === 'Escape' || c === 'KeyP' || (c === 'KeyF' && !e.repeat)) { e.preventDefault(); e.stopImmediatePropagation(); this.close(); return; }
    if (c.startsWith('Arrow')) { e.preventDefault(); e.stopImmediatePropagation(); const bs = [...this.el.querySelectorAll('.bnBuy:not([disabled])'), this.el.querySelector('#bnClose')], i = bs.indexOf(document.activeElement); const step = c === 'ArrowDown' || c === 'ArrowRight' ? 1 : -1; const n = bs[(i < 0 ? 0 : i + step + bs.length) % bs.length]; n?.focus(); return; }
    if (c === 'Enter' || c === 'Space') { const a = document.activeElement; e.stopImmediatePropagation(); if (a && this.el.contains(a) && a.tagName === 'BUTTON') { e.preventDefault(); a.click(); } return; }
    e.stopImmediatePropagation(); // nothing else (movement, tools, pause) while the bench is open
  }
  buy(tool) {
    const r = Upgrades.buy(tool), g = this.game; this.msg(r.msg, r.ok ? 'ok' : 'bad');
    if (r.ok) { g.audio?.tone?.(784, 0.1, 0.07, 'triangle'); g.audio?.tone?.(1175, 0.2, 0.07, 'triangle', 0, 0.09); Haptics.sfx('gold'); this.fx = Upgrades.effects(); this.refreshPips(); }
    else { g.audio?.tone?.(180, 0.22, 0.07, 'square', -60); Haptics.sfx('bad'); const card = this.el.querySelector(`.bnRow[data-tool="${tool}"]`); card?.classList.remove('shake'); void card?.offsetWidth; card?.classList.add('shake'); }
    this.render(); this.el.querySelector(`.bnRow[data-tool="${tool}"] .bnBuy:not([disabled])`)?.focus?.({ preventScroll: true }) || (r.ok && this.el.querySelector('.bnBuy:not([disabled])')?.focus?.({ preventScroll: true }));
    return r;
  }
  msg(t, cls = '') { const m = this.el.querySelector('#bnMsg'); m.textContent = t; m.className = cls; }
  render() {
    const sp = Upgrades.sparks(), inc = Upgrades.income(); this.el.querySelector('#bnN').textContent = sp;
    this.el.querySelector('#bnIncome').textContent = `Earned ${inc.total}: ${inc.mem} from weather memories · ${inc.ch} from saved chapters · ${inc.medals} from trial medals. Spent ${Upgrades.spent()}.`;
    const L = this.el.querySelector('#bnList'); L.innerHTML = '';
    TOOL_IDS.forEach((id, ti) => {
      const T = TOOLS[ti], lv = Upgrades.level(id), row = document.createElement('div'); row.className = 'bnRow'; row.dataset.tool = id; row.style.setProperty('--c', T.color);
      row.innerHTML = `<div class="bnTool"><b>${T.name}</b><span class="pips" data-lv="${lv}"><i class="${lv > 0 ? 'on' : ''}"></i><i class="${lv > 1 ? 'on' : ''}"></i></span></div>`;
      UPGRADES[id].forEach((u, k) => {
        const own = lv > k, next = lv === k, poor = next && sp < COST[k], d = document.createElement('div'); d.className = 'bnLv' + (own ? ' own' : next ? '' : ' lock') + (poor ? ' poor' : '');
        d.innerHTML = `<b>${k + 1}. ${u.name}</b><span>${u.desc}</span>`; const b = document.createElement('button'); b.className = 'bnBuy pill'; b.dataset.tool = id; b.dataset.lv = k + 1;
        if (own) { b.textContent = 'Fitted ✓'; b.disabled = true; } else if (!next) { b.textContent = `Needs level ${k}`; b.disabled = true; } else { b.innerHTML = `Buy <i class="bnSpark"></i>${COST[k]}`; b.setAttribute('aria-label', `Buy ${u.name} for ${COST[k]} Sparks`); b.onclick = () => this.buy(id); }
        d.appendChild(b); row.appendChild(d);
      });
      L.appendChild(row);
    });
    const st = gardenStages(); this.el.querySelector('#bnGarden').innerHTML = `<h3>Weather Garden</h3><div class="bnG">${ITEMS.map((it) => `<span class="s${st[it.id]}">${it.name}<small>${st[it.id] === 2 ? 'shining' : st[it.id] === 1 ? 'glowing' : 'waiting'}</small></span>`).join('')}</div>`;
  }
}
