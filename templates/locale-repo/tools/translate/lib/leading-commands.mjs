/**
 * Wrap a bare RouterOS command word at the start of a translated line in inline
 * code. MDX hands a line-leading `import`/`export` to acorn as an ESM statement
 * and the build dies before rendering ("Could not parse import/exports with
 * acorn"); the other command names are the same class of translator slip.
 *
 * Shared by every overlay writer and the deterministic post-pass, so a line
 * translated once (or left over from an older writer) cannot make the overlay
 * unparseable.
 *
 * Guards, in order:
 *   - `fenceMask` (the pipeline's canonical fence rule) keeps code samples
 *     byte-identical;
 *   - the word must be followed by a space/tab, so `#### import`, links and
 *     sentences that merely contain the word are untouched;
 *   - the line must carry CJK, so genuine MDX ESM (`export const Anchor = ...`)
 *     and raw CLI examples (`add action=...`) stay verbatim;
 *   - an already-backticked word starts with a backtick and cannot match;
 *   - the rewrite is idempotent (a second pass sees a backtick, not a word).
 */

import {fenceMask} from './blocks.mjs';
import {CJK} from './legacy.mjs';

const LEADING_COMMAND_WORDS = new Set([
  'import', 'export', 'print', 'set', 'add', 'remove', 'delay',
  'ping', 'tool', 'log', 'find', 'get', 'move', 'enable', 'disable',
  'comment', 'reset', 'run', 'monitor', 'test', 'resolve',
]);
const LEADING_COMMAND_RE = /^(\s*)([a-z]+)([ \t]+)/;

export function escapeLeadingCommandWords(body) {
  const source = String(body ?? '');
  const mask = fenceMask(source);
  return source
    .split('\n')
    .map((line, i) => {
      if (mask[i]) return line;
      const match = LEADING_COMMAND_RE.exec(line);
      if (!match || !LEADING_COMMAND_WORDS.has(match[2]) || !CJK.test(line)) return line;
      return `${match[1]}\`${match[2]}\`${match[3]}${line.slice(match[0].length)}`;
    })
    .join('\n');
}
