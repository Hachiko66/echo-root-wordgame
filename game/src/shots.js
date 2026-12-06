import { createWorld, startRound, submit, confirmLock } from './world.js';
import { lastLetter, hintWord, canLock } from './rules.js';
import { SCORE_X, SCORE_Y } from './config.js';

// playOne: repeatedly hint-word until we get one, then submit and find a lockable letter
function playOne(state) {
  let w = hintWord(state.chain.length > 0 ? state.chain[state.chain.length - 1] : null,
                    state.used, state.root, state.requiredStart);
  if (!w) return false;
  state.pending = w;
  submit(state);
  // after submit, mode is 'type'; pickWord is null. Find a lockable letter in the last word of chain
  const lastWord = state.chain[state.chain.length - 1];
  for (const ch of lastWord) {
    if (canLock(lastWord, state.used, state.root, ch) > 0) {
      state.pickWord = lastWord;
      state.pickIndex = lastWord.indexOf(ch);
      break;
    }
  }
  // ensure root has at least 2 letters
  while (state.root.length < 2) {
    for (const ch of lastWord) {
      if (canLock(lastWord, state.used, state.root, ch) > 0) {
        confirmLock(state, ch);
        state.pickWord = lastWord;
        state.pickIndex = lastWord.indexOf(ch);
        break;
      }
    }
  }
  return true;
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
  // set up pick mode
  const lastWord = state.chain[state.chain.length - 1];
  for (const ch of lastWord) {
    if (canLock(lastWord, state.used, state.root, ch) > 0) {
      state.pickWord = lastWord;
      state.pickIndex = lastWord.indexOf(ch);
      break;
    }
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