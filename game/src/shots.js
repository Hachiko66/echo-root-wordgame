import { createWorld, startRound, submit, confirmLock, undo } from './world.js';
import { lastLetter, hintWord, canLock, coversRoot } from './rules.js';
import { STARTS } from './words.js';

function legalLocks(state, w) {
  const n = c => (state.root.includes(c) ? 0 : canLock(w, state.used, state.root, c));
  return [...new Set(w)].filter(c => n(c) > 0).sort((a, b) => n(b) - n(a));
}

// Submit w and, if lock is set, lock the letter with the most continuations.
// Leaves the state unchanged and returns false when that would not be legal.
function graft(state, w, lock = true) {
  if (!w || state.mode !== 'type') return false;
  const t0 = state.timeLeft, before = state.chain.length;
  state.timeLeft -= 8.3;
  state.pending = w;
  submit(state);
  if (state.mode !== 'pick' || state.chain.length !== before + 1) {
    if (state.chain.length === before + 1) undo(state);
    state.timeLeft = t0;
    return false;
  }
  const locks = legalLocks(state, w);
  if (!locks.length) { undo(state); state.timeLeft = t0; return false; }
  state.pickIndex = state.pickWord.indexOf(locks[0]);
  if (lock) {
    confirmLock(state, locks[0]);
    if (state.mode !== 'type') { undo(state); state.timeLeft = t0; return false; }
  }
  return true;
}

function playOne(state, lock = true) {
  const w = hintWord(state.chain[state.chain.length - 1], state.used, state.root, state.requiredStart);
  return graft(state, w, lock);
}

function assertPick(state) {
  if (state.mode !== 'pick' || !state.pickWord) throw new Error('play shot: not in pick mode');
  const locks = legalLocks(state, state.pickWord);
  if (!locks.length) throw new Error('play shot: no legal lock on ' + state.pickWord);
  if (!locks.includes(state.pickWord[state.pickIndex])) throw new Error('play shot: highlight is not lockable');
}

function assertOver(state) {
  const grafts = state.chain.length - 1;
  if (grafts < 5) throw new Error('over shot: short chain');
  if (state.mode !== 'type') throw new Error('over shot: last word was not locked');
  if (state.root.length !== Math.min(grafts, 4)) throw new Error('over shot: root does not match locks');
}

function stagePlay(seed) {
  for (let s = seed; s < seed + 400; s++) {
    const state = createWorld(s);
    startRound(state);
    if (![0, 1, 2].every(() => playOne(state))) continue;
    if (state.root.length < 2 || !playOne(state, false)) continue;
    assertPick(state);
    if (state.pop) state.pop.t = 0.6;
    return state;
  }
  throw new Error('no legal play shot');
}

function wordsFrom(state) {
  const start = state.requiredStart || lastLetter(state.chain[state.chain.length - 1]);
  const h = hintWord(state.chain[state.chain.length - 1], state.used, state.root, state.requiredStart);
  const list = (STARTS.get(start) || []).filter(w => !state.used.has(w) && coversRoot(w, state.root));
  list.sort((a, b) => (a === h ? -1 : 0) - (b === h ? -1 : 0) || b.length - a.length);
  return list.slice(0, 8);
}

function grow(state, need) {
  if (state.chain.length - 1 >= need && state.mode === 'type') return true;
  if (state.mode !== 'type') return false;
  for (const w of wordsFrom(state)) {
    if (!graft(state, w, true)) continue;
    if (grow(state, need)) return true;
    const t = state.timeLeft + 8.3;
    undo(state);
    state.timeLeft = t;
  }
  return false;
}

function stageOver(seed) {
  for (let s = seed; s < seed + 400; s++) {
    const state = createWorld(s);
    startRound(state);
    if (!grow(state, 6)) continue;
    assertOver(state);
    state.timeLeft = 0;
    state.screen = 'over';
    state.best = state.score;
    state.pop = null;
    state.msg = '';
    return state;
  }
  throw new Error('no legal over shot');
}

export function stageShot(name, seed) {
  if (name === 'help') {
    const state = createWorld(seed);
    state.screen = 'help';
    return state;
  }
  if (name === 'over') return stageOver(seed);
  if (name === 'play') return stagePlay(seed);
  const state = createWorld(seed);
  state.screen = 'title';
  return state;
}
