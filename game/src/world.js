import { WORDS, STARTS, HINT_PREF } from './words.js';
import { createRandom } from './random.js';
import {
  START_SECONDS, SKIP_PENALTY, MAX_ROOT, MIN_WORD,
  SCORE_X, SCORE_Y,
} from './config.js';
import {
  lastLetter, isWord, coversRoot, validGraft, applyLock,
  continuationCount, canLock, hintWord, pickSkipLetter, scoreFor,
} from './rules.js';

export function createWorld(seed) {
  const rng = createRandom(seed);
  return {
    seed,
    rng,
    screen: 'title',
    chain: [],
    used: new Set(),
    root: [],
    requiredStart: null,
    pending: '',
    mode: 'type',
    pickWord: null,
    pickIndex: 0,
    timeLeft: START_SECONDS,
    score: 0,
    best: 0,
    pop: null,
    msg: '',
    undo: null,
  };
}

// startRound: pick a deterministic starter word from WORDS (common 4-5 letters)
export function startRound(state) {
  // gather candidate words of length 4 or 5
  const candidates = [];
  for (const w of WORDS) {
    if (w.length === 4 || w.length === 5) candidates.push(w);
  }
  // pick using rng
  const idx = Math.floor(state.rng() * candidates.length);
  const starter = candidates[idx] ?? [...WORDS][0];
  state.chain = [starter];
  state.used = new Set([starter]);
  state.requiredStart = null;
  state.pending = '';
  state.mode = 'type';
  state.screen = 'play';
  state.score = 0;
  state.timeLeft = START_SECONDS;
  state.pop = null;
  state.msg = '';
  return state;
}

// typeLetter: append a letter to pending (a-z only, max 8); in pick mode a letter selects that letter of pickWord if present
export function typeLetter(state, ch) {
  if (state.mode === 'pick') {
    // select letter of pickWord if present
    if (ch.length === 1 && pickWord_has(state, ch)) {
      return state;
    }
  }
  if (!/[a-z]/.test(ch)) return state;
  if (state.pending.length >= 8) return state;
  state.pending = state.pending + ch;
  return state;
}

function pickWord_has(state, ch) {
  if (!state.pickWord) return false;
  return state.pickWord.includes(ch);
}

// backspace: remove last pending letter
export function backspace(state) {
  if (state.pending.length > 0) state.pending = state.pending.slice(0, -1);
  return state;
}

// submit: validate pending; if ok, snapshot undo, push word, go to pick mode
export function submit(state) {
  const word = state.pending;
  if (word.length < MIN_WORD) { state.msg = 'word too short'; return state; }
  const prev = state.chain.length > 0 ? lastLetter(state.chain[state.chain.length - 1]) : null;
  const res = validGraft(word, state.chain.length > 0 ? state.chain[state.chain.length - 1] : null, state.used, state.root, state.requiredStart);
  if (!res.ok) { state.msg = 'invalid: ' + res.reason; return state; }
  // snapshot undo
  state.undo = {
    chain: [...state.chain],
    used: new Set(state.used),
    root: [...state.root],
    requiredStart: state.requiredStart,
    score: state.score,
    timeLeft: state.timeLeft,
  };
  // push word
  state.chain.push(word);
  state.used.add(word);
  state.requiredStart = null;
  const gain = scoreFor(word, state.root);
  state.score += gain;
  state.pop = { text: '+' + gain, x: SCORE_X, y: SCORE_Y, t: 1 };
  state.pending = '';
  state.mode = 'pick';
  state.pickWord = word;
  state.pickIndex = 0;
  state.msg = '';
  return state;
}

// cyclePick: Tab cycles highlight only
export function cyclePick(state) {
  if (state.mode === 'pick') {
    state.pickIndex = (state.pickIndex + 1) % (state.pickWord ? state.pickWord.length : 1);
  }
  return state;
}

// confirmLock: confirm a letter lock from pick mode
export function confirmLock(state, letter) {
  if (state.mode !== 'pick' || !state.pickWord) return state;
  const word = state.pickWord;
  // if a specific letter given, use it
  const letterToLock = letter !== undefined ? letter : lastLetter(word);
  // check letter is in word
  if (!word.includes(letterToLock)) {
    state.msg = 'letter not in word';
    return state;
  }
  // the just-played word is already in used (submit added it), so it can never be replayed
  const cnt = canLock(word, state.used, state.root, letterToLock);
  if (cnt === 0) {
    state.msg = 'dead end: no word could follow';
    return state;
  }
  // apply lock
  const res = applyLock(state.root, letterToLock);
  state.root = res.nextRoot;
  state.mode = 'type';
  state.pickWord = null;
  state.pickIndex = 0;
  state.msg = '';
  return state;
}

// skip: costs 8 seconds, does NOT push to chain, sets new requiredStart
export function skip(state) {
  if (state.screen !== 'play') return state;
  if (state.mode === 'pick') { state.msg = 'lock a Root letter first'; return state; }
  const last = state.chain[state.chain.length - 1];
  const currentStart = state.requiredStart || (last ? lastLetter(last) : null);
  const res = pickSkipLetter(currentStart, state.used, state.root, state.rng);
  if (res.letter === currentStart) { state.msg = 'no other start letter'; return state; }
  // Skip is its own undoable event; the snapshot holds the post-penalty time, so undo never refunds it.
  state.timeLeft = Math.max(0, state.timeLeft - SKIP_PENALTY);
  state.undo = { chain: [...state.chain], used: new Set(state.used), root: [...state.root],
    requiredStart: state.requiredStart, score: state.score, timeLeft: state.timeLeft };
  const dropped = res.softenedRoot ? state.root.slice(0, state.root.length - res.softenedRoot.length) : [];
  if (res.softenedRoot) state.root = res.softenedRoot;
  state.requiredStart = res.letter;
  state.pending = '';
  state.msg = 'skip -' + SKIP_PENALTY + 's: start with ' + res.letter.toUpperCase() +
    (dropped.length ? ' (dropped ' + dropped.join('').toUpperCase() + ')' : '');
  return state;
}

// hint: fill pending with a hint word
export function hint(state) {
  const prev = state.chain.length > 0 ? state.chain[state.chain.length - 1] : null;
  const w = hintWord(prev, state.used, state.root, state.requiredStart);
  state.pending = w || '';
  state.msg = w ? 'hint: ' + w : 'no hint';
  return state;
}

// undo: restore snapshot, but keep timeLeft = min(current, snapshot timeLeft)
export function undo(state) {
  if (!state.undo) return state;
  const snap = state.undo;
  state.chain = snap.chain;
  state.used = snap.used;
  state.root = snap.root;
  state.requiredStart = snap.requiredStart;
  state.score = snap.score;
  // timeLeft: keep current but no refund (min of current and snapshot)
  state.timeLeft = Math.min(state.timeLeft, snap.timeLeft);
  state.undo = null;
  state.pending = '';
  state.mode = 'type';
  state.pop = null;
  state.msg = 'undo';
  return state;
}

// tick: decrement timeLeft by dt seconds; at 0 -> screen 'over'
export function tick(state, dt) {
  if (state.screen !== 'play') return state;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.screen = 'over';
    if (state.score > state.best) state.best = state.score;
  }
  return state;
}

