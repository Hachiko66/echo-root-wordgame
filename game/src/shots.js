import { createWorld, startRound, submit, confirmLock } from './world.js';
import { lastLetter, hintWord, canLock } from './rules.js';

// playOne: play the hint word as a player would (about 8 s of thinking per word), then lock
// the new letter that leaves the most continuations, as a careful player would.
function playOne(state, lock = true) {
  const last = state.chain[state.chain.length - 1];
  const w = hintWord(last, state.used, state.root, state.requiredStart);
  if (!w) return false;
  state.timeLeft -= 8.3;
  state.pending = w;
  submit(state);
  if (state.mode !== 'pick') return false;
  const n = c => (state.root.includes(c) ? 0 : canLock(w, state.used, state.root, c));
  const ch = [...w].sort((a, b) => n(b) - n(a)).find(c => n(c) > 0);
  state.pickIndex = ch ? w.indexOf(ch) : 0;
  if (lock && ch) confirmLock(state, ch);
  return true;
}

function stagePlay(seed) {
  const state = createWorld(seed);
  startRound(state);
  for (let i = 0; i < 3; i++) playOne(state);
  playOne(state, false); // leave the newest word in pick mode, its +N still rising
  if (state.pop) state.pop.t = 0.6;
  return state;
}

function stageOver(seed) {
  const state = createWorld(seed);
  startRound(state);
  for (let i = 0; i < 6 && playOne(state); i++);
  state.timeLeft = 0;
  state.screen = 'over';
  state.best = state.score;
  state.pop = null;
  state.msg = '';
  return state;
}

export function stageShot(name, seed) {
  if (name === 'help') {
    const state = createWorld(seed);
    state.screen = 'help';
    return state;
  }
  if (name === 'over') {
    return stageOver(seed);
  }
  if (name === 'play') {
    return stagePlay(seed);
  }
  const state = createWorld(seed);
  state.screen = 'title';
  return state;
}