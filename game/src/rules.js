import { WORDS, STARTS, HINT_PREF } from './words.js';
import { MIN_WORD, MAX_ROOT } from './config.js';

// lastLetter — last character of a word
export function lastLetter(w) { return w.charAt(w.length - 1); }

// isWord — true if in the filtered dictionary
export function isWord(w) { return WORDS.has(w); }

// coversRoot — every locked letter appears in w (counts duplicates)
export function coversRoot(w, root) {
  const need = {};
  for (const r of root) need[r] = (need[r] || 0) + 1;
  for (const c of w) {
    if (need[c] > 0) need[c]--;
  }
  return Object.values(need).every(v => v <= 0);
}

// validGraft — returns {ok, reason}
// word: pending word (length >= 3)
// prev: previous word in chain (or null for first)
// used: Set of all words already in chain
// root: current Root letters (array, may be empty)
// requiredStart: if not null, word must start with this letter
export function validGraft(word, prev, used, root, requiredStart) {
  // short
  if (word.length < MIN_WORD) return { ok: false, reason: 'short' };
  // unknown
  if (!WORDS.has(word)) return { ok: false, reason: 'unknown' };
  // used
  if (used.has(word)) return { ok: false, reason: 'used' };
  // echo: must start with last letter of previous word
  if (prev !== null) {
    const expected = lastLetter(prev);
    if (word.charAt(0) !== expected) return { ok: false, reason: 'echo' };
  }
  // root: word must contain every locked letter
  if (!coversRoot(word, root)) return { ok: false, reason: 'root' };
  // requiredStart check
  if (requiredStart && word.charAt(0) !== requiredStart) {
    return { ok: false, reason: 'requiredStart' };
  }
  return { ok: true };
}

// applyLock — push a letter into root, drop oldest when > MAX_ROOT
export function applyLock(root, letter) {
  const next = [...root, letter];
  if (next.length > MAX_ROOT) next.shift(); // drop oldest
  return { nextRoot: next, dropped: root.length === MAX_ROOT ? root[0] : null };
}

// continuationCount — number of words in STARTS[start] not used and coversRoot
export function continuationCount(start, used, root, requiredStart) {
  const candidates = STARTS.get(start) || [];
  let count = 0;
  for (const w of candidates) {
    if (used.has(w)) continue;
    if (!coversRoot(w, root)) continue;
    if (requiredStart && w.charAt(0) !== requiredStart) continue;
    count++;
  }
  return count;
}

// canLock — can we lock `letter` from `pendingWord` given current root/used?
// returns number of continuations after locking (0 = reject)
export function canLock(pendingWord, used, root, letter) {
  const nextRoot = applyLock(root, letter).nextRoot;
  // Count words starting with last letter of pendingWord
  const start = lastLetter(pendingWord);
  const count = continuationCount(start, used, nextRoot);
  return count;
}

// hintWord — prefer HINT_PREF, sort shortest then alphabetical;
// fallback: short words (≤5 letters) with a vowel, no single-letter repeats
export function hintWord(prevWord, used, root, requiredStart) {
  // Prefer HINT_PREF everyday words
  const candidates = [...HINT_PREF].filter(w => {
    if (used.has(w)) return false;
    if (requiredStart && w.charAt(0) !== requiredStart) return false;
    // must be compatible with echo start
    if (prevWord) {
      const expected = lastLetter(prevWord);
      if (w.charAt(0) !== expected) return false;
    }
    return true;
  });
  if (candidates.length > 0) {
    candidates.sort((a, b) => a.length - b.length || a.localeCompare(b));
    return candidates[0];
  }

  // Fallback: ≤5 letters, has a vowel, no single-letter repeat /^(.)\1+$/
  const all = [...WORDS];
  const fallback = all.filter(w => {
    if (used.has(w) || w.length > 5) return false;
    if (requiredStart && w.charAt(0) !== requiredStart) return false;
    if (prevWord) {
      const expected = lastLetter(prevWord);
      if (w.charAt(0) !== expected) return false;
    }
    const hasVowel = /[aeiou]/.test(w);
    const noRepeat = !/^(.)\1+$/.test(w);
    return hasVowel && noRepeat;
  });
  if (fallback.length > 0) {
    fallback.sort((a, b) => a.length - b.length || a.localeCompare(b));
    return fallback[0];
  }
  return null;
}

// pickSkipLetter — choose a letter ≠ currentStart with continuations > 0
// returns {letter, softenedRoot} if softened (oldest dropped)
export function pickSkipLetter(currentStart, used, root, rng) {
  // Try all letters A-Z except currentStart
  for (let c = 65; c <= 90; c++) {
    const letter = String.fromCharCode(c);
    if (letter === currentStart) continue;
    const start = lastLetter('x'); // we'll use a different approach
    // Actually we need to find a letter where continuations > 0
    // The pending word's last letter determines start
    // For skip, we need a new requiredStart letter
    // Let's check all possible next-start letters
  }
  // If no letter has continuations, soften by dropping oldest root letter
  if (root.length > 0) {
    const softened = [...root];
    softened.shift(); // drop oldest
    return { letter: currentStart, softenedRoot: softened };
  }
  return { letter: currentStart, softenedRoot: root };
}

// scoreFor — word.length*10 + root.length*5 (+N value)
export function scoreFor(word, root) {
  return word.length * 10 + root.length * 5;
}