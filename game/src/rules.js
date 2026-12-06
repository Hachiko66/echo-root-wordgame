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
  const expected = requiredStart || (prev !== null ? lastLetter(prev) : null);
  if (expected && word.charAt(0) !== expected) return { ok: false, reason: 'echo' };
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
    if (used.has(w) || !WORDS.has(w) || !coversRoot(w, root)) return false;
    const expected = requiredStart || (prevWord ? lastLetter(prevWord) : null);
    return !expected || w.charAt(0) === expected;
  });
  if (candidates.length > 0) {
    candidates.sort((a, b) => a.length - b.length || a.localeCompare(b));
    return candidates[0];
  }

  // Fallback: ≤5 letters, has a vowel, no single-letter repeat /^(.)\1+$/
  const all = [...WORDS];
  const fallback = all.filter(w => {
    if (used.has(w) || w.length > 5 || !coversRoot(w, root)) return false;
    const expected = requiredStart || (prevWord ? lastLetter(prevWord) : null);
    if (expected && w.charAt(0) !== expected) return false;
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
  // Best letter other than the echo letter that still has continuations; soften the Root
  // (drop its oldest letter) until one exists. Ties are broken by rng so seeds vary.
  let r = [...root];
  for (;;) {
    let best = [], bestN = 0;
    for (const letter of 'abcdefghijklmnopqrstuvwyz') {
      if (letter === currentStart) continue;
      const n = continuationCount(letter, used, r);
      if (n > bestN) { best = [letter]; bestN = n; } else if (n === bestN && n > 0) best.push(letter);
    }
    if (bestN > 0) {
      const letter = best[Math.floor(rng() * best.length)];
      return { letter, softenedRoot: r.length === root.length ? null : r };
    }
    if (r.length === 0) return { letter: currentStart, softenedRoot: null };
    r = r.slice(1);
  }
}

// scoreFor — word.length*10 + root.length*5 (+N value)
export function scoreFor(word, root) {
  return word.length * 10 + root.length * 5;
}