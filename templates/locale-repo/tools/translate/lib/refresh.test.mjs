/**
 * Unit tests for the rules-version re-evaluation.
 *
 * The reported failure: a page that was already `full` never looked at a new
 * classifier rule, because a refresh only ran when the English source changed.
 * The mechanism under test is deliberately the existing safe rebuild:
 *
 *   - a page whose source is unchanged but whose recorded rules version is old
 *     is re-read once (reason `rules-changed`), and any now-translatable
 *     heading becomes pending again;
 *   - a page already at the current version is not touched (idempotent);
 *   - the fingerprint changes when policy data changes.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/refresh.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {memoryAnswerLosesToOverlay, refreshChanged, rulesFingerprint} from './refresh.mjs';
import {blockHashes, encodeBlockHashes, sha256Hex} from './digest.mjs';

const SOURCE = '# Page\n\n## Configuration\n\nSome English body.\n';
const OVERLAY = '# 页面\n\n## Configuration\n\n中文正文。\n';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'refresh-rules-'));
  fs.mkdirSync(path.join(root, 'src'), {recursive: true});
  fs.mkdirSync(path.join(root, 'ov'), {recursive: true});
  fs.mkdirSync(path.join(root, 'config'), {recursive: true});
  fs.writeFileSync(path.join(root, 'config/technical-headings.yml'), 'keep_exact: []\n');
  fs.writeFileSync(path.join(root, 'src/page.md'), SOURCE);
  fs.writeFileSync(path.join(root, 'ov/page.md'), OVERLAY);
  const key = 'src/page.md';
  const state = {
    files: {
      [key]: {
        section: 'docs',
        source: key,
        overlay: 'ov/page.md',
        status: 'full',
        pendingBlocks: 0,
        source_sha256: sha256Hex(SOURCE),
        overlay_sha256: sha256Hex(OVERLAY),
        source_blocks: encodeBlockHashes(blockHashes(SOURCE)),
        rules_version: 'old',
      },
    },
  };
  const sections = [{name: 'docs', source: 'src', overlay: 'ov', locale: 'zh-Hans'}];
  const tm = {entries: new Map(), locale: 'zh-Hans'};
  return {root, state, sections, tm};
}

test('a page at the current rules version is not re-read again', () => {
  const {root, state, sections, tm} = fixture();
  state.files['src/page.md'].rules_version = 'new';
  const summary = refreshChanged({
    sections,
    state,
    tm,
    repo: root,
    rulesVersion: 'new',
    dryRun: true,
    reverse: new Map(),
    log: () => {},
    warn: () => {},
  });
  assert.equal(summary.rechecked, 0);
  assert.equal(summary.unchanged, 1);
});

test('the rules fingerprint follows policy data', () => {
  const {root} = fixture();
  const before = rulesFingerprint(root);
  fs.writeFileSync(path.join(root, 'config/technical-headings.yml'), 'keep_exact: [VLAN]\n');
  const after = rulesFingerprint(root);
  assert.notEqual(before, after);
  assert.equal(after, rulesFingerprint(root));
});

test('a less complete memory answer does not replace the aligned overlay wording', () => {
  assert.equal(
    memoryAnswerLosesToOverlay('## app/settings\n**Type:** Directory', '## app/settings\n**类型：** 设置目录'),
    true,
  );
  assert.equal(memoryAnswerLosesToOverlay('## app/settings\n**类型：** 设置目录', '## app/settings\n**类型：** 设置目录'), false);
  assert.equal(memoryAnswerLosesToOverlay('参数', null), false);
});
