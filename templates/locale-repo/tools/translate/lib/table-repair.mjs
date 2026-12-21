/**
 * Row-level convergence for wide tables.
 *
 * A wide table is one translation block, and the model cannot hold hundreds of
 * emphasis markers, links and HTML tags. `repairTableRows` puts every row the
 * model broke back to English so the table still renders, but the block as a
 * whole already carries Chinese: the page-level verdict accepts it and the
 * reverted rows are never sent to the model again.
 *
 * This module retries exactly those rows, one at a time and bounded:
 *
 *   1. the row is sent alone, with a prompt that says it is a documentation
 *      table row (not a parameter table) and that every tag, link and code span
 *      is structure;
 *   2. an answer whose MDX skeleton, link targets or inline code differ from
 *      the source row is repaired against the source row (the same
 *      `repairMdxTags` the block writer uses) and rejected when that fails;
 *   3. an answer that is still English prose is rejected;
 *   4. a row that stays English is reported, never silently written.
 *
 * The caller keeps the table pending while `rows` is not empty, so a failed
 * row is retried by a later batch instead of disappearing behind a translated
 * sibling.
 */

import {collapseWhitespace, inlineCodeEntries, linkTargets, mdxTagSequence, repairMdxTags, repairInlineCode, tableRowIsEnglish, tableRows, isParameterTable} from './blocks.mjs';
import {ANCHOR_RULE, productNameRule, targetLanguage} from './prompts.mjs';
import {scriptIssues} from './script-check.mjs';
import {cjkCount} from './cjk.mjs';

/**
 * Prose runs one HTML-heavy cell may retry before the row is reported.
 *
 * A cell the model answers with its input is retried run by run; three was too
 * few for the long parameter descriptions, where tags split one paragraph into
 * eight fragments and the row never converged. The request budget still bounds
 * the total, so this is a shape limit, not a cost limit.
 */
const MAX_CELL_RUNS = 8;

/** Same values in the same order (link targets and code spans). */
function sameSequence(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/** The comparable structure of one row: tags in order, links and code as sets. */
function rowShape(row) {
  const text = String(row);
  return {
    tags: mdxTagSequence(row),
    links: linkTargets(row),
    code: inlineCodeEntries(row).map((entry) => collapseWhitespace(entry.value)),
    // `linkTargets` deliberately excludes images and no helper reports HTML
    // `href`/`src`: a row answer that dropped the picture or rewrote an anchor
    // must not pass as structure.
    images: [...text.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((match) => match[1]),
    sources: [...text.matchAll(/\b(?:href|src)\s*=\s*"([^"]*)"/gi)].map((match) => match[1]),
  };
}

function sameRowShape(source, candidate) {
  const left = rowShape(source);
  const right = rowShape(candidate);
  return (
    sameSequence(left.tags, right.tags) &&
    sameSequence(left.links, right.links) &&
    sameSequence(left.code, right.code) &&
    sameSequence(left.images, right.images) &&
    sameSequence(left.sources, right.sources)
  );
}

/**
 * Did the answer add target-language text even though English remains?
 *
 * A row of a dense parameter table is translated in pieces: accepting only a
 * completely English-free row made every attempt a failure and the block never
 * moved. Progress is kept, the row still counts as untranslated by the
 * planner, and the next batch continues from the improved text.
 */
function madeProgress(source, candidate) {
  return cjkCount(candidate) > cjkCount(source);
}

/**
 * One row out of a model answer, or null.
 *
 * The answer must be one row: a table, a paragraph of commentary, a fence or a
 * second row is not a row translation. Continuation lines belong to the row
 * (a long cell may wrap), so they are joined with the first line.
 */
export function parseRowAnswer(answer) {
  let text = String(answer ?? '').trim();
  text = text.replace(/^```[^\n]*\n/, '').replace(/\n```$/, '').trim();
  if (!text) return null;
  const lines = text.split('\n').filter((line) => line.trim() !== '');
  const start = lines.findIndex((line) => /^\s*\|/.test(line));
  if (start === -1) return null;
  const row = [lines[start]];
  for (let index = start + 1; index < lines.length; index++) {
    // Another pipe line is a second row; the answer was a table.
    if (/^\s*\|/.test(lines[index])) return null;
    row.push(lines[index]);
  }
  return row.join('\n');
}

/** The prompt for one row. `strict` repeats the structure rule after a failure. */
function rowPrompt(locale, row, {strict = false} = {}) {
  return (
    `Translate the prose in this Markdown table row into ${targetLanguage(locale)}. ` +
    'It is one row of a documentation table, not a parameter table: every cell that carries ' +
    'an English sentence or phrase must be translated, while parameter names, enum values, ' +
    'model names, commands, paths and other identifiers stay English. ' +
    'Keep every `|` separator, HTML/MDX tag, attribute, link target and inline code span exactly ' +
    'as written, on the same row. Some cells may already be translated: keep that text and ' +
    'translate the English that remains. Never answer with the row unchanged. ' +
    'Output only the translated row, with no fence and no explanation:\n\n' +
    (strict
      ? 'The previous answer changed the row structure. Repeat it and reproduce every tag, attribute and pipe exactly.\n\n'
      : '') +
    row +
    `\n\n${productNameRule(locale)} ${ANCHOR_RULE}`
  );
}

/** The prompt for one cell when its row answer is still unusable. */
function cellPrompt(locale, cell) {
  return (
    `Translate the prose in this Markdown table cell into ${targetLanguage(locale)}. ` +
    'Keep every HTML/MDX tag, attribute, link target and inline code span exactly as written; ' +
    'translate only the English sentences, not identifiers or product names. ' +
    'Text that is already in the target language stays as it is, and an unchanged answer is wrong. ' +
    'Output only the cell content:\n\n' +
    cell +
    `\n\n${productNameRule(locale)} ${ANCHOR_RULE}`
  );
}

/**
 * Translate the prose runs of one HTML-heavy cell, keeping every tag byte.
 *
 * This is the last resort for a cell the model answers with its input (an image
 * plus a definition list is the observed shape). Only text between tags is
 * replaced, so the tag skeleton cannot change; a cell with many prose runs is
 * not touched, because one request per run would be unbounded.
 */
async function translateCellRuns(cell, {chat, locale, budget}) {
  const pieces = String(cell).split(/(<[^>]*>)/);
  const runs = [];
  for (let index = 0; index < pieces.length; index++) {
    if (pieces[index].startsWith('<')) continue;
    const words = pieces[index].trim().match(/[A-Za-z][A-Za-z'’-]*/g) || [];
    if (words.length < 3) continue;
    // A run that already carries Han characters is still retried when English
    // remains next to them (`Actions log + the 需重建 list from`): the answer
    // must keep the Chinese and the inline code, which is checked below.
    runs.push({index, mixed: /[\u3400-\u9fff]/.test(pieces[index])});
  }
  if (runs.length === 0 || runs.length > MAX_CELL_RUNS) return null;
  let changed = 0;
  for (const {index, mixed} of runs) {
    if (budget.left <= 0) break;
    budget.left -= 1;
    const original = pieces[index];
    const answer = await chat(
      mixed
        ? `Translate only the English in this documentation fragment into ${targetLanguage(locale)}. ` +
            'Keep the existing Chinese text and every inline code span exactly as written. ' +
            'Output only the fragment:\n\n' +
            original.trim()
        : `Translate this documentation sentence into ${targetLanguage(locale)}. ` +
            'Output only the translation, without the English original:\n\n' +
            original.trim(),
    );
    let value = String(answer ?? '').trim();
    if (!value || !/[\u3400-\u9fff]/.test(value) || /[<>]/.test(value)) continue;
    if (scriptIssues(value, locale).length) continue;
    if (inlineCodeEntries(original).length > 0) {
      // Restore code spans the answer left as plain text, then require the
      // same spans as the source: a fragment that dropped or translated a
      // command is not a translation of the fragment.
      value = repairInlineCode(original, value).text;
      // Order is not structure here: a translated sentence may move a code
      // span; losing or rewriting one is what must be rejected.
      const spans = (text) => inlineCodeEntries(text).map((entry) => entry.value).sort();
      if (!sameSequence(spans(original), spans(value))) continue;
    }
    // A model that answers with the prompt instead of the translation would
    // otherwise be accepted: the prompt names the target language, so it
    // contains Han characters. A translation neither repeats the English run
    // nor grows several times over it.
    if (value.includes(original.trim()) || value.length > original.length * 4) continue;
    pieces[index] = original.replace(original.trim(), value);
    changed += 1;
  }
  return changed > 0 ? {text: pieces.join(''), translated: changed} : null;
}

/** Cells of one row, outer pipes removed, with the separators kept. */
function rowCells(row) {
  const line = String(row).split('\n')[0];
  const inner = line.replace(/^\s*\|/, '').replace(/\|\s*$/, '');
  return inner.split(/(?<!\\)\|/);
}

function joinRow(cells) {
  return `|${cells.join('|')}|`;
}

/**
 * Retry the rows of `target` that are still English.
 *
 * `source` is the table the block was planned from (it may itself be a partly
 * translated overlay: only rows that are still English are retried), `target`
 * is the model answer after `repairTableRows`. `chat` is
 * `(prompt) => Promise<string>`.
 *
 * @returns {Promise<{text: string, translated: number, failed: number,
 *   requests: number, rows: number[]}>}
 */
export async function repairTableWithModel({
  source,
  target,
  chat,
  locale,
  maxRows = 12,
  maxAttempts = 2,
  maxRequests = 16,
  canContinue = () => true,
  onRow = () => {},
} = {}) {
  const src = tableRows(source);
  const tgt = tableRows(target);
  const unchanged = {text: String(target ?? ''), translated: 0, failed: 0, requests: 0, rows: []};
  if (!src || !tgt || src.rows.length < 3 || src.rows.length !== tgt.rows.length) return unchanged;
  const budget = {left: maxRequests};
  let translated = 0;
  let failed = 0;
  const rows = [];
  // The separator is punctuation, never language. The header is normally the
  // block pass's job (its cells are labels, not prose runs), but when it is
  // the *only* row left English nobody else will ever retry it: the block
  // verdict keeps failing on it and the table stays pending forever. In that
  // one case repair the header like any other row. Parameter tables are
  // deliberately English and keep their header.
  const englishRows = [];
  for (let index = 0; index < src.rows.length; index++) {
    if (index === 1) continue;
    if (tableRowIsEnglish(tgt.rows[index], {header: index === 0})) englishRows.push(index);
  }
  const headerOnly =
    englishRows.length === 1 && englishRows[0] === 0 && !isParameterTable(source);
  for (const index of englishRows) {
    if (index === 0 && !headerOnly) continue;
    const sourceRow = src.rows[index];
    let row = tgt.rows[index];
    if (rows.length >= maxRows || budget.left <= 0 || !canContinue()) break;
    let done = null;
    const rejected = [];
    let lastAnswer = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (budget.left <= 0 || !canContinue()) break;
      budget.left -= 1;
      const answer = parseRowAnswer(await chat(rowPrompt(locale, sourceRow, {strict: attempt > 1})));
      if (!answer) {
        rejected.push('no-row');
        continue;
      }
      lastAnswer = answer;
      // The model rewraps code spans as often as it drops tags; restore them
      // before judging the row, exactly like the block writer does.
      let candidate = repairInlineCode(sourceRow, answer).text;
      if (!sameRowShape(sourceRow, candidate)) {
        const repaired = repairMdxTags(sourceRow, candidate);
        if (repaired.unfixable || !sameRowShape(sourceRow, repaired.text)) {
          rejected.push('shape');
          continue;
        }
        candidate = repairInlineCode(sourceRow, repaired.text).text;
        if (!sameRowShape(sourceRow, candidate)) {
          rejected.push('shape');
          continue;
        }
      }
      if (tableRowIsEnglish(candidate) && !madeProgress(sourceRow, candidate)) {
        rejected.push('english');
        continue;
      }
      if (scriptIssues(candidate, locale).length) {
        rejected.push('script');
        continue;
      }
      done = candidate;
      break;
    }
    if (!done) {
      // The row answer is still unusable. Try the prose runs of one HTML cell
      // before giving up: an image + definition list is the block the model
      // keeps answering with its input.
      const cells = rowCells(row);
      for (let cellIndex = 0; cellIndex < cells.length; cellIndex++) {
        if (budget.left <= 0 || !canContinue()) break;
        // Same rule as the row test: the first cell of a multi-column row is
        // the key (a parameter name, a model, a label), not prose.
        if (cellIndex === 0 && cells.length > 1) continue;
        const cell = cells[cellIndex];
        if (!tableRowIsEnglish(`|${cell}|`)) continue;
        budget.left -= 1;
        const answer = await chat(cellPrompt(locale, cell));
        let candidate = String(answer ?? '').trim();
        if (candidate.includes('\n') && /^\s*\|/m.test(candidate)) candidate = '';
        if (candidate && !sameRowShape(cell, candidate)) {
          const repaired = repairMdxTags(cell, candidate);
          if (!repaired.unfixable && sameRowShape(cell, repaired.text)) {
            candidate = repairInlineCode(cell, repaired.text).text;
          }
          if (!sameRowShape(cell, candidate)) {
            // The answer changed the tag/link/code skeleton. Do not give up:
            // the run pass below edits text between tags only, so it cannot
            // change the skeleton and is the safe way to finish this cell.
            rejected.push('cell-shape');
            candidate = '';
          }
        }
        if (candidate) lastAnswer = candidate;
        if (!candidate || tableRowIsEnglish(`|${candidate}|`)) {
          // The runs of a long HTML cell are translated in rounds: one round
          // may leave a fragment English, and the next round only sees the
          // fragments that are still English. Stop as soon as a round changes
          // nothing (the model is repeating itself) or the row reads translated.
          let current = candidate || cell;
          for (let round = 0; round < 3 && budget.left > 0; round++) {
            const runs = await translateCellRuns(current, {chat, locale, budget});
            if (!runs || runs.translated === 0) break;
            current = runs.text;
            if (!tableRowIsEnglish(`|${current}|`)) break;
          }
          if (tableRowIsEnglish(`|${current}|`) && !madeProgress(cell, current)) {
            rejected.push('runs');
            continue;
          }
          candidate = current;
        }
        if (scriptIssues(candidate, locale).length) {
          rejected.push('cell-script');
          continue;
        }
        cells[cellIndex] = candidate;
        row = joinRow(cells);
        if (!tableRowIsEnglish(row)) {
          done = row;
          break;
        }
      }
    }
    if (done) {
      tgt.rows[index] = done;
      translated += 1;
      onRow({index, status: 'translated', requests: maxRequests - budget.left});
    } else {
      failed += 1;
      rows.push(index);
      // Bounded diagnostics: why the row was rejected and the last answer, so
      // the batch log says what to fix instead of only that it failed.
      onRow({
        index,
        status: 'failed',
        requests: maxRequests - budget.left,
        reasons: [...new Set(rejected)].slice(0, 6),
        last: lastAnswer ? lastAnswer.replace(/\s+/g, ' ').slice(0, 160) : null,
      });
    }
  }
  return {
    // With nothing translated the caller must get its input back byte for
    // byte: reassembling a table that was already in place can trim a
    // trailing newline and make an untouched block look repaired.
    text: translated > 0 ? [...tgt.prefix, ...tgt.rows].join('\n') : String(target ?? ''),
    translated,
    failed,
    requests: maxRequests - budget.left,
    rows,
  };
}
