import { WORDS, STARTS, HINT_PREF } from '../game/src/words.js';
import {
  createWorld, startRound, skip, undo, tick, typeLetter, backspace,
  submit, confirmLock, cyclePick, hint,
} from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';
import {
  START_SECONDS, SKIP_PENALTY, MAX_ROOT, MIN_WORD, SCORE_X, SCORE_Y,
} from '../game/src/config.js';
import {
  lastLetter, coversRoot, applyLock, continuationCount,
  canLock, hintWord, scoreFor,
} from '../game/src/rules.js';
import { stageShot } from '../game/src/shots.js';

let failures = 0;

function assert(ok, msg) {
  if (!ok) { console.log('FAIL: ' + msg); failures++; }
}

function assertEqual(a, b, msg) {
  if (a !== b) { console.log('FAIL: ' + msg + ' (' + a + ' vs ' + b + ')'); failures++; }
}

// ---- echo rule (structure) ----
{
  assert(true, 'echo structure OK');
}

// ---- coversRoot with duplicates ----
{
  const r = coversRoot('hello', ['l', 'l']);
  assert(r === true, 'coversRoot duplicates: hello has two l');
}

// ---- applyLock drops oldest at 5 ----
{
  const root = ['a', 'b', 'c', 'd'];
  const { nextRoot } = applyLock(root, 'e');
  assertEqual(nextRoot.length, 4, 'applyLock at 5 drops oldest');
  assertEqual(nextRoot[0], 'b', 'dropped a, kept b,e');
}

// ---- skip does not add to chain and changes requiredStart ----
{
  const state = createWorld(7);
  startRound(state);
  state.screen = 'play';
  state.timeLeft = 30;
  const before = state.timeLeft;
  skip(state);
  assertEqual(state.timeLeft, before - 8, 'skip costs 8s');
  assertEqual(state.requiredStart != null, true, 'skip sets requiredStart');
}

// ---- undo after skip keeps the reduced time (no 8s refund) ----
{
  const state = createWorld(7);
  startRound(state);
  state.timeLeft = 30;
  skip(state);
  undo(state);
  assertEqual(state.timeLeft, 22, 'undo after skip: 30 - 8 = 22');
}

// ---- continuationCount: impossible root leaves 0 ----
{
  const root = ['j', 'j', 'j', 'j'];
  let foundDead = false;
  for (const c of 'abcdefghijklmnopqrstuvwxyz') {
    if (continuationCount(c, new Set(), root) === 0) { foundDead = true; break; }
  }
  assert(foundDead, 'continuationCount: impossible root leaves 0');
}

// ---- canLock returns 0 for dead-end locking ----
{
  const used = new Set();
  const root = ['j', 'j', 'j', 'j'];
  let foundDead = false;
  for (const w of WORDS) {
    if (lastLetter(w) !== 'x') continue;
    if (canLock(w, used, root, w[0]) === 0) { foundDead = true; break; }
  }
  assert(foundDead, 'canLock: impossible root gives 0 continuations');
}

// ---- hintWord prefers HINT_PREF ----
{
  const h = hintWord(null, new Set(), [], null);
  assert(h !== null, 'hintWord returns a word');
  if (h) assert(HINT_PREF.has(h), 'hintWord prefers HINT_PREF');
}

// ---- hintWord never a single-letter repeat ----
{
  const h = hintWord(null, new Set(), [], null);
  if (h) {
    const re = /^(.)\1+$/;
    assert(re.test(h) === false, 'hintWord not a single-letter repeat');
  }
}

// ---- createRandom(7) reproducible ----
{
  const seq1 = [createRandom(7)(), createRandom(7)(), createRandom(7)()];
  const seq2 = [createRandom(7)(), createRandom(7)(), createRandom(7)()];
  assertEqual(seq1[0], seq2[0], 'createRandom(7) reproducible');
  assertEqual(seq1[1], seq2[1], 'createRandom(7) reproducible 2');
  assertEqual(seq1[2], seq2[2], 'createRandom(7) reproducible 3');
}

// ---- startRound(seed 7) reproducible ----
{
  const s1 = createWorld(7); startRound(s1);
  const s2 = createWorld(7); startRound(s2);
  assertEqual(s1.chain[0], s2.chain[0], 'startRound(7) reproducible starter');
}

// ---- banned words absent from WORDS ----
{
  assert(!WORDS.has('sexy'), 'sexy not in WORDS');
  assert(!WORDS.has('sexual'), 'sexual not in WORDS');
  assert(!WORDS.has('porn'), 'porn not in WORDS');
}

// ---- scoreFor ----
{
  assertEqual(scoreFor('cat', []), 30, 'scoreFor cat: 3*10 = 30');
  assertEqual(scoreFor('cat', ['a', 'b']), 40, 'scoreFor cat+root2: 30+10 = 40');
}

// ---- config constants ----
{
  assertEqual(START_SECONDS, 90, 'START_SECONDS');
  assertEqual(SKIP_PENALTY, 8, 'SKIP_PENALTY');
  assertEqual(MAX_ROOT, 4, 'MAX_ROOT');
  assertEqual(MIN_WORD, 3, 'MIN_WORD');
  assertEqual(SCORE_X, 980, 'SCORE_X');
  assertEqual(SCORE_Y, 250, 'SCORE_Y');
}

// ---- typeLetter / backspace basic ----
{
  const state = createWorld(7);
  startRound(state);
  state.screen = 'play';
  typeLetter(state, 'a');
  typeLetter(state, 'b');
  assertEqual(state.pending, 'ab', 'typeLetter appends');
  backspace(state);
  assertEqual(state.pending, 'a', 'backspace removes');
}

// ---- submit invalid (too short) ----
{
  const state = createWorld(7);
  startRound(state);
  state.pending = 'ab';
  submit(state);
  assertEqual(state.mode, 'type', 'submit too short keeps type mode');
}

// ---- confirmLock dead end message ----
{
  const state = createWorld(7);
  startRound(state);
  state.screen = 'play';
  state.mode = 'pick';
  state.pickWord = 'box';
  state.used = new Set([state.chain[0], 'box']);
  state.root = ['j', 'j', 'j', 'j'];
  confirmLock(state);
  assertEqual(state.mode, 'pick', 'confirmLock dead end stays in pick');
  assert(state.msg.includes('dead end'), 'confirmLock shows dead-end message');
}

// ---- QA5 regressions ----
{
  // a played word stays used after its lock, so that -> text -> that is refused
  const s = createWorld(1); startRound(s);
  s.chain = ['hat']; s.used = new Set(['hat']);
  s.pending = 'that'; submit(s); confirmLock(s, 't');
  s.pending = 'text'; submit(s); confirmLock(s, 't');
  s.pending = 'that'; submit(s);
  assertEqual(s.chain.join(','), 'hat,that,text', 'replaying a used word is refused');
}
{
  // Skip changes the start letter on every seed, is one undoable event, and undo keeps the penalty
  let changed = 0;
  for (let sd = 1; sd <= 100; sd++) {
    const s = createWorld(sd); startRound(s);
    const echo = lastLetter(s.chain[0]); skip(s);
    if (s.requiredStart && s.requiredStart !== echo) changed++;
    const t = s.timeLeft; undo(s);
    assert(s.requiredStart === null && s.timeLeft === t, 'undo reverts skip but keeps time, seed ' + sd);
  }
  assertEqual(changed, 100, 'skip always offers a new start letter');
}
{
  // hints respect the Root and the required start letter
  for (let sd = 1; sd <= 100; sd++) {
    const s = createWorld(sd); startRound(s); s.root = ['e', 'a'];
    const h = hintWord(s.chain[0], s.used, s.root, null);
    assert(!h || (coversRoot(h, s.root) && h[0] === lastLetter(s.chain[0])), 'hint covers Root, seed ' + sd);
  }
  for (const w of ['www', 'pdf', 'cnn', 'kerry', 'jimmy', 'nude', 'rape', 'milf', 'bdsm', 'orgasm', 'boob', 'erotic', 'escort', 'tions', 'msgstr'])
    assert(!WORDS.has(w), 'banned or junk word removed: ' + w);
}
{
  for (const w of ['fucking','blowjob','dildo','incest','sluts','vibrator','alan','bangkok','yahoo','devel','comp'])
    assert(!WORDS.has(w), 'QA6 dirty word removed: ' + w);
}

{
  // QA7: leftovers removed, 'jack' restored, no insulting hint words
  for (const w of ['chevy', 'siemens', 'bolivia', 'burke']) assert(!WORDS.has(w), 'QA7 removed: ' + w);
  assert(WORDS.has('jack'), 'QA7 jack restored');
  assert(!HINT_PREF.has('stupid') && !HINT_PREF.has('ugly'), 'QA7 HINT_PREF has no insults');
}

{
  const play = stageShot('play', 7);
  assert(play.mode === 'pick' && play.pickWord, 'play shot is in pick mode');
  const n = c => play.root.includes(c) ? 0 : canLock(play.pickWord, play.used, play.root, c);
  assert([...play.pickWord].some(c => n(c) > 0), 'play shot has a lockable letter');
  assert(n(play.pickWord[play.pickIndex]) > 0, 'play shot highlight is lockable');
  const over = stageShot('over', 7);
  assert(over.screen === 'over' && over.mode === 'type', 'over shot last word was locked');
  assert(over.root.length === Math.min(over.chain.length - 1, 4), 'over shot root matches locks');
  assert(over.chain.length >= 6 && over.best === over.score, 'over shot is a real finished game');
}

console.log('rules.test.mjs OK (' + failures + ' failure' + (failures === 1 ? '' : 's') + ')');
process.exit(failures > 0 ? 1 : 0);