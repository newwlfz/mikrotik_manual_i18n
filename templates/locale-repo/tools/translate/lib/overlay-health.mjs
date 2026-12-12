/**
 * Write-path overlay health: is this overlay so polluted that it must be
 * rebuilt from the English source before another translation is written?
 *
 * The release gate already reports `inflated-overlay` (see
 * `lib/verify.mjs#overlayInflation`), but a gate only sees a page after it was
 * written: the zh-Hans matrix-synapse overlay accumulated 75 copies of a model
 * meta reply (`请粘贴要翻译的英文段落…`) while every batch kept translating
 * from that polluted page, growing it by one block per round. The same rule is
 * therefore applied *before* planning: a polluted overlay is discarded, the
 * page is planned from its English source, and the normal atomic write replaces
 * the file (never appends to it).
 *
 * Two signals, both fail-closed:
 *
 *   - block count / target score, with the gate's thresholds (block ratio 1.3
 *     and margin 2, or target score = Han characters + ASCII words over
 *     sourceWords * 3.0 + 20);
 *   - meta replies: the documented META_PHRASES occur more often in the overlay
 *     than in the English source. One copied meta reply is enough: it is never
 *     legitimate content.
 *
 * The rebuild is the source document itself, so it also removes every stale
 * meta reply, mixed half-translation and duplicated paragraph in one step.
 */

import {splitBlockSpans} from './blocks.mjs';
import {languageText} from './prose.mjs';
import {metaPhraseOccurrences} from './assess-translation.mjs';

/** Same numbers as the release gate's `overlay_inflation` defaults. */
export const OVERLAY_LIMITS = {
  blockRatio: 1.3,
  blockMargin: 2,
  scoreRatio: 3,
  scoreMargin: 20,
};

const HAN = /\p{Script=Han}/gu;
const ASCII_WORD = /[A-Za-z]+/g;

function hanCount(text) {
  HAN.lastIndex = 0;
  return (String(text ?? '').match(HAN) || []).length;
}

function asciiWordCount(text) {
  ASCII_WORD.lastIndex = 0;
  return (String(text ?? '').match(ASCII_WORD) || []).length;
}

/**
 * Judge one overlay body against its English source.
 *
 * @returns {{rebuild: boolean, reason: string|null, metrics: object}}
 */
export function overlayHealth({sourceBody, overlayBody, limits = OVERLAY_LIMITS} = {}) {
  const fencedTexts = new Set();
  const proseSpans = (body) =>
    splitBlockSpans(body).filter((span) => !span.code && !fencedTexts.has(span.text));
  const sourceSpans = proseSpans(sourceBody);
  const overlaySpans = proseSpans(overlayBody);
  const textOf = (spans) => spans.map((span) => languageText(span.text)).join('\n');
  const sourceText = textOf(sourceSpans);
  const overlayText = textOf(overlaySpans);

  const sourceBlocks = sourceSpans.length;
  const overlayBlocks = overlaySpans.length;
  const sourceWords = asciiWordCount(sourceText);
  const overlayWords = asciiWordCount(overlayText);
  const hanChars = hanCount(overlayText);
  const targetScore = hanChars + overlayWords;
  const sourceMeta = metaPhraseOccurrences(sourceText);
  const overlayMeta = metaPhraseOccurrences(overlayText);

  const blockInflated =
    overlayBlocks > sourceBlocks * limits.blockRatio && overlayBlocks >= sourceBlocks + limits.blockMargin;
  const scoreInflated =
    sourceWords > 0 && targetScore > sourceWords * limits.scoreRatio + limits.scoreMargin;
  const metaPolluted = overlayMeta > sourceMeta;

  const reason = metaPolluted
    ? 'meta_reply'
    : blockInflated
      ? 'block_inflation'
      : scoreInflated
        ? 'score_inflation'
        : null;

  return {
    rebuild: reason !== null,
    reason,
    metrics: {
      source_blocks: sourceBlocks,
      overlay_blocks: overlayBlocks,
      source_words: sourceWords,
      overlay_words: overlayWords,
      han_chars: hanChars,
      target_score: targetScore,
      source_meta_replies: sourceMeta,
      overlay_meta_replies: overlayMeta,
      block_inflated: blockInflated,
      score_inflated: scoreInflated,
      meta_polluted: metaPolluted,
      limits,
    },
  };
}

/**
 * What the planner should read for one page.
 *
 * A healthy overlay is returned unchanged (front matter included). A polluted
 * one is replaced by the English source: that is the rebuild, and it is
 * idempotent because the result of the first rebuild is healthy on the second
 * pass (the test asserts exactly that).
 */
export function planOverlay({sourceFm, sourceBody, overlayFm, overlayBody, limits = OVERLAY_LIMITS}) {
  const health = overlayHealth({sourceBody, overlayBody, limits});
  if (!health.rebuild) {
    return {frontMatter: overlayFm, body: overlayBody, rebuilt: false, health};
  }
  return {frontMatter: sourceFm, body: sourceBody, rebuilt: true, health};
}
