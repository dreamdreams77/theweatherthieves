import * as THREE from 'three';
import { Settings } from '../core/Settings.js';
import './story.css';

/**
 * Shared machinery for the short in-engine story scenes (chapter-end beats, the chapter 4 reveal, the epilogue): letterbox
 * bars, timed captions (optionally with a speaker tag), a Skip pill (also tap anywhere, Enter / Space / Esc), input lock,
 * a camera driven through game.rig.shot, a watchdog so nothing can ever soft-lock, and clean restore of the game state.
 * Mirrors src/story/Opening.js. Subclasses implement build(), step(t, dt) and camera(t, dt) and set this.dur.
 */
export const WHO = { juno: ['Juno', '#ffd08a'], fen: ['Fen', '#b8c8e0'], ophelia: ['Ophelia', '#f0b898'], note: ['A note', '#f4e8c8'] };

/** should story scenes play? Headless QA (?norender=1) auto-skips them unless the URL asks with &story=1; &story=0 always skips */
export function storyWanted(game) { const qs = new URLSearchParams(location.search); if (qs.get('story') === '0') return false; return !game?.noRender || qs.get('story') === '1'; }

export class StoryScene {
  /** start a scene (or call onDone straight away when scenes are not wanted / another one is running / it throws) */
  static play(game, Cls, opts = {}) {
    const done = opts.onDone; let called = false; const once = () => { if (called) return; called = true; try { done?.(); } catch (e) { console.error(e); } };
    if (!storyWanted(game) || game.storyScene || game.opening || game.ui?.dlg?.active) { once(); return null; }
    try { return new Cls(game, { ...opts, onDone: once }); } catch (e) { console.error('[story]', e); try { game.storyScene?.abort?.(); } catch {} game.storyScene = null; once(); return null; }
  }

  constructor(game, opts = {}) {
    this.game = game; this.opts = opts; this.onDone = opts.onDone; this.t = 0; this.cap = -1; this.ending = false; this.cleaned = false; this.acc = {};
    this.rm = !!Settings.data.reduceMotion; this.mobile = !!game.quality?.mobile; this.rate = this.mobile ? 0.5 : 1; this.objs = []; this.disp = [];
    this.dur = this.dur || opts.dur || 15; this.caps = this.caps || opts.caps || []; this.label = this.label || opts.label || 'Story scene';
    const g = game; game.storyScene = this;
    this.prev = { cinematic: g.cinematic, locked: g.player.locked, fov: g.rig.fov, hold: g.companion.holdPos };
    g.tools?.drop?.(); g.state = 'story'; g.cinematic = true; g.player.locked = true; g.player.vel.set(0, 0, 0);
    const p = g.player.pos; this.c = p.clone(); this.ground = (x, z, ref) => { const r = g.terrain.groundAt(x, z, (ref ?? this.c.y) + 4); if (r) return r.y; const t = g.terrain.topAt(x, z); return t > -Infinity ? t : this.c.y; };
    this.buildDom(); this.build(); // build after the DOM so a throwing build still leaves a skippable scene that cleans up
    this.watchdog = setTimeout(() => this.finish(true), (this.dur + 45) * 1000);
  }
  // ------------------------------------------------------------------ helpers
  tone(...a) { try { this.game.audio.tone(...a); } catch {} }
  noise(...a) { try { this.game.audio.noise(...a); } catch {} }
  add(o) { this.game.scene.add(o); this.objs.push(o); return o; }
  geo(g) { this.disp.push(g); return g; }
  mat(m) { this.disp.push(m); return m; }
  once(key, time, fn) { if (this.t >= time && !this.acc['o_' + key]) { this.acc['o_' + key] = 1; try { fn(); } catch (e) { console.error(e); } } }
  emit(key, rate, dt, fn) { this.acc[key] = (this.acc[key] || 0) + rate * this.rate * dt; let n = 0; while (this.acc[key] >= 1 && n++ < 40) { this.acc[key] -= 1; fn(); } }
  /** camera distance that fits a half-extent W x H around the look point (42 degree lens; portrait crops a little) */
  fit(W, H) { const th = Math.tan(THREE.MathUtils.degToRad(21)), a = this.game.camera.aspect || 1; return Math.max(H / th, (W * (a < 1 ? 0.78 : 1)) / (th * a)); }
  /** aim the camera: look at `look` from direction (dx,dy,dz) far enough to fit W x H; push > 0 moves in */
  frame(look, dx, dy, dz, W, H, push = 0) { const d = new THREE.Vector3(dx, dy, dz).normalize(); const pos = look.clone().addScaledVector(d, this.fit(W, H) * (1 - push)); pos.y = Math.max(pos.y, this.ground(pos.x, pos.z, pos.y) + 0.5); return { pos, look }; }
  setShot(s) { const g = this.game; if (!s) return; g.rig.shot = s; g.rig.lastShot = s; g.rig.shotW = 1; g.shotT = 999; }
  /** direction from Juno away from the camera, flattened (a natural "look over there" direction for a scene) */
  awayDir() { const g = this.game, d = new THREE.Vector3().subVectors(g.player.pos, g.camera.position); d.y = 0; if (d.lengthSq() < 1e-4) d.set(0, 0, -1); return d.normalize(); }
  /** place Fen beside Juno for a two-shot and keep him there for the rest of the scene */
  placeFen(off) { const g = this.game, c = g.companion, x = g.player.pos.x + off.x, z = g.player.pos.z + off.z, gy = g.terrain.groundAt(x, z, g.player.pos.y + 3)?.y; if (gy !== undefined && Math.abs(gy - g.player.pos.y) < 3) { c.pos.set(x, gy, z); c.vel.set(0, 0, 0); } c.holdPos = true; }
  faceFen(yaw) { const c = this.game.companion; c.yaw = yaw; if (c.fen?.root) c.fen.root.rotation.y = yaw; }

  buildDom() {
    const el = this.el = document.createElement('div'); el.id = 'storyScene'; el.className = 'story-' + (this.opts.kind || 'scene'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', this.label);
    el.innerHTML = `<div class="st-bar top"></div><div class="st-bar bot"></div><div class="st-cap" aria-live="polite"><b class="st-who"></b><span class="st-text"></span></div>
      <div class="st-title"></div><button class="st-skip pill" type="button" aria-label="Skip this scene">Skip <b aria-hidden="true">▸▸</b></button><div class="st-curtain on"></div>`;
    document.body.appendChild(el); document.body.classList.add('story-scene');
    this.capEl = el.querySelector('.st-cap'); this.whoEl = el.querySelector('.st-who'); this.textEl = el.querySelector('.st-text'); this.curtainEl = el.querySelector('.st-curtain'); this.titleEl = el.querySelector('.st-title');
    if (this.opts.title) this.titleEl.textContent = this.opts.title;
    requestAnimationFrame(() => requestAnimationFrame(() => this.curtainEl?.classList.remove('on')));
    const grace = () => this.t > 0.35, skip = el.querySelector('.st-skip');
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.finish(true); });
    skip.addEventListener('click', (e) => { e.stopPropagation(); this.finish(true); });
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (grace()) this.finish(true); });
    this.onKey = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (['Enter', 'Space', 'Escape', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); if (grace() && !e.repeat) this.finish(true); } };
    addEventListener('keydown', this.onKey, true);
  }
  // ------------------------------------------------------------------ per frame
  update(dt) {
    if (this.cleaned) return; if (this.ending) return;
    try {
      dt = Math.min(dt, 0.1); this.t += dt; const t = this.t;
      if (t >= this.dur) { this.finish(false); return; }
      if (t > this.dur - 0.5) this.curtainEl.classList.add('on');
      let ci = -1; for (let i = 0; i < this.caps.length; i++) if (t >= this.caps[i][0] && t < this.caps[i][1]) ci = i;
      if (ci !== this.cap) { this.cap = ci; this.el.dataset.cap = ci; if (ci >= 0) { const [, , text, who] = this.caps[ci]; const w = WHO[who]; this.whoEl.textContent = w ? w[0] : ''; this.whoEl.style.color = w ? w[1] : ''; this.whoEl.style.display = w ? '' : 'none'; this.textEl.textContent = text; this.capEl.classList.toggle('note', who === 'note'); this.capEl.classList.toggle('said', !!w && who !== 'note'); this.capEl.classList.add('show'); } else this.capEl.classList.remove('show'); }
      if (this.opts.title) this.titleEl.classList.toggle('show', t > 0.2 && t < Math.min(3.2, this.dur - 1));
      this.step(t, dt); const s = this.camera(t, dt); if (s) this.setShot(s);
    } catch (e) { console.error('[story]', e); this.finish(true); }
  }
  build() {} step() {} camera() { return null; }
  // ------------------------------------------------------------------ end
  finish(skipped) {
    if (this.ending) return; this.ending = true; this.skipped = !!skipped; clearTimeout(this.watchdog);
    this.curtainEl?.classList.add('on'); this.el?.classList.add('ending'); if (skipped) this.noise(0.4, 0.06, 1200, 'bandpass');
    setTimeout(() => this.cleanup(), 340);
  }
  /** immediate teardown without running onDone (used when a chapter is torn down under the scene) */
  abort() { this.onDone = null; this.ending = true; clearTimeout(this.watchdog); this.cleanup(); }
  teardown() {}
  cleanup() {
    if (this.cleaned) return; this.cleaned = true; const g = this.game;
    removeEventListener('keydown', this.onKey, true);
    try { this.teardown(); } catch (e) { console.error(e); }
    try { for (const o of this.objs) o.parent?.remove(o); for (const d of this.disp) d.dispose?.(); } catch (e) { console.error(e); }
    const P = this.prev; g.cinematic = false; g.state = 'play'; g.player.locked = false; g.player.facing = null; g.companion.holdPos = P.hold;
    g.rig.setShot(null); g.shotT = 0; g.rig.fov = P.fov; if (g.storyScene === this) g.storyScene = null; g.storyResult = (this.opts.kind || 'scene') + ':' + (this.skipped ? 'skipped' : 'played');
    document.body.classList.remove('story-scene'); const el = this.el; if (el?.contains(document.activeElement) || document.activeElement?.tagName === 'BUTTON') document.activeElement.blur?.(); requestAnimationFrame(() => el?.querySelector('.st-curtain')?.classList.remove('on')); setTimeout(() => el?.remove(), 700);
    const cb = this.onDone; this.onDone = null; try { cb?.(); } catch (e) { console.error(e); }
  }
}
