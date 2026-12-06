import { createWorld, startRound, submit, confirmLock } from './world.js';
import { lastLetter, hintWord, canLock } from './rules.js';
import { SCORE_X, SCORE_Y } from './config.js';

// play one hint-word + submit + confirm a lockable letter
function playOne(state) {
  const prev = state.chain.length > 0 ? state.chain[state.chain.length - 1] : null;
  const w = hintWord(prev, state.used, state.root, state.requiredStart);
  if (!w) return false;
  state.pending = w;
  submit(state);
  // now mode 'pick', pickWord === w; find a letter with canLock > 0
  for (const ch of w) {
    if (canLock(w, state.used, state.root, ch) > 0) {
      confirmLock(state, ch);
      return true;
    }
  }
  return false;
}

function stagePlay(seed) {
  const state = createWorld(seed);
  startRound(state);
  // 2 full cycles
  for (let i = 0; i < 2; i++) playOne(state);
  // one more hint+submit, leave in pick mode with pop at t=0.6
  const prev = state.chain.length > 0 ? state.chain[state.chain.length - 1] : null;
  const w = hintWord(prev, state.used, state.root, state.requiredStart);
  if (w) {
    state.pending = w;
    submit(state);
  }
  state.mode = 'pick';
  state.pending = '';
  state.pop = { text: '+' + state.score, x: SCORE_X, y: SCORE_Y, t: 0.6 };
  state.msg = '';
  return state;
}

function stageOver(seed) {
  const state = createWorld(seed);
  startRound(state);
  for (let i = 0; i < 3; i++) playOne(state);
  state.screen = 'over';
  state.best = Math.max(state.best, state.score) + 40;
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
