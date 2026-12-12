/**
 * Small, locale-neutral text measurements shared by the block assessment and
 * the policy gate.
 *
 * They are deliberately dependency-free and deterministic: a verdict has to be
 * reproducible from the same two strings, and a policy check must not depend on
 * a tokenizer or a language model.
 */

/** Number of Unicode code points, the unit of the length ratio. */
export function charLength(text) {
  return [...String(text ?? '')].length;
}

/** Lower-cased letter/number words (CJK characters are not split apart). */
export function wordsOf(text) {
  return String(text ?? '')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];
}

/** Does `haystack` contain `needle` as a consecutive token run? */
export function containsRun(haystack, needle) {
  if (needle.length === 0) return false;
  for (let index = 0; index + needle.length <= haystack.length; index++) {
    let match = true;
    for (let offset = 0; offset < needle.length; offset++) {
      if (haystack[index + offset] !== needle[offset]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

/** Length of the longest common consecutive run of two token arrays. */
export function longestCommonRun(left, right) {
  let best = 0;
  let previous = new Array(right.length + 1).fill(0);
  for (let i = 1; i <= left.length; i++) {
    const current = new Array(right.length + 1).fill(0);
    for (let j = 1; j <= right.length; j++) {
      if (left[i - 1] === right[j - 1]) {
        current[j] = previous[j - 1] + 1;
        if (current[j] > best) best = current[j];
      }
    }
    previous = current;
  }
  return best;
}

/** Sentences a text is made of (Latin and CJK terminators, plus line breaks). */
export function sentencesOf(text) {
  return String(text ?? '')
    .split(/(?<=[.!?。！？])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}
