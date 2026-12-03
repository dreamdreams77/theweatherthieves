import { StoryScene, storyWanted } from './Scene.js';
import { END_SCENES } from './ChapterEnds.js';
import { Epilogue } from './Epilogue.js';
import { FEN_SEEDS, RUMOURS } from './lines.js';
import { FEN_TALK } from '../ui/story.js';
import { Progress } from '../core/Progress.js';

/**
 * Story director: wires the deeper story into the game with as few touches to shared files as possible.
 *  - wraps ui.showEnd so chapters 1-3 play their end-of-chapter beat first (then the end card, exactly as before);
 *  - turns the chapter 4 end card's hidden "Next" button into "Epilogue";
 *  - adds an "Epilogue" button to the pause menu once chapter 4 is done;
 *  - seeds Fen's backstory into each chapter's idle lines and appends villagers' rumours on a second chat;
 *  - ticks the active story scene / epilogue every frame (game.story.update(dt) from Game.update).
 */
export class StoryDirector {
  static install(game) { if (game.storyDir) return game.storyDir; try { return (game.storyDir = new StoryDirector(game)); } catch (e) { console.error('[story]', e); return null; } }
  constructor(game) {
    this.game = game; this.seen = null;
    for (const l of FEN_SEEDS[1]) if (!FEN_TALK.includes(l)) FEN_TALK.push(l);
    const ui = game.ui, show = ui.showEnd.bind(ui);
    ui.showEnd = (stats, chapterDone) => {
      const Cls = END_SCENES[chapterDone]; const after = () => { show(stats, chapterDone); this.decorateEnd(chapterDone); };
      if (Cls && storyWanted(game) && !game.storyScene) { const no = game.chapterNo; StoryScene.play(game, Cls, { onDone: () => { if (game.chapterNo === no) after(); } }); return; }
      after();
    };
    // the end card's Next button doubles as "Epilogue" after chapter 4 (capture phase so UI.js's own handler never runs)
    const end = document.getElementById('end');
    end?.addEventListener('click', (e) => {
      const b = e.target.closest?.('#endNext'); if (!b || b.dataset.epi !== '1') return; e.stopImmediatePropagation(); e.preventDefault();
      if (performance.now() - (ui.endAt || 0) < 1500) return; end.classList.add('hidden'); Epilogue.start(game);
    }, true);
    this.installPause();
  }
  decorateEnd(chapterDone) {
    const b = document.getElementById('endNext'); if (!b) return;
    if (chapterDone === 4 || (this.game.chapterNo === 4 && Progress.data.done?.includes(4) && b.style.display === 'none')) { b.dataset.epi = '1'; b.style.display = ''; b.textContent = 'Epilogue ▸'; }
    else delete b.dataset.epi;
  }
  installPause() {
    const g = this.game, row = document.querySelector('#pause .prow'); if (!row || document.getElementById('pEpilogue')) return;
    const b = document.createElement('button'); b.id = 'pEpilogue'; b.className = 'btn alt'; b.textContent = 'Epilogue'; b.type = 'button';
    const ref = document.getElementById('pOpening') || document.getElementById('pHelp'); ref ? row.insertBefore(b, ref.nextSibling) : row.appendChild(b);
    const vis = () => { b.style.display = Progress.data.done?.includes(4) ? '' : 'none'; }; vis();
    const sp = g.ui.showPause.bind(g.ui); g.ui.showPause = (on) => { sp(on); if (on) vis(); };
    b.addEventListener('click', () => {
      if (g.state !== 'play' || g.ui.dlg.active || g.cinematic || g.opening || g.storyScene || g.trials?.active || g.epilogue?.busy) { g.ui.toast('Finish what you are doing first, then play the epilogue.'); return; }
      g.pause(false); Epilogue.start(g);
    });
  }
  /** chapter-specific seasoning: Fen's idle hints and the villagers' rumours */
  onNarr(n) {
    const no = this.game.chapterNo;
    if (Array.isArray(n.fenIdle) && FEN_SEEDS[no]) n.fenIdle = [...n.fenIdle, ...FEN_SEEDS[no].filter((l) => !n.fenIdle.includes(l))];
    const R = RUMOURS[no]; if (R && typeof n.npcLines === 'function' && !n.__rumours) { n.__rumours = true; const orig = n.npcLines.bind(n);
      n.npcLines = (npc) => { const out = orig(npc); try { if (Array.isArray(out) && R[npc.id] && npc.talkCount === 2 && !n.flags?.freed) out.push({ who: npc.id, text: R[npc.id], ex: 'worried' }); } catch {} return out; }; }
  }
  update(dt) {
    const g = this.game; if (g.narr && g.narr !== this.seen) { this.seen = g.narr; try { this.onNarr(g.narr); } catch (e) { console.warn(e); } }
    g.storyScene?.update(dt);
    if (g.epilogue && !g.epilogue.dead) { try { g.epilogue.tick(dt); } catch (e) { console.error('[epilogue]', e); } }
  }
}
