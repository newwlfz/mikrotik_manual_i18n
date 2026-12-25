/**
 * Overlay rebuild and idempotency tests.
 *
 * The matrix-synapse overlay of zh-Hans accumulated 75 copies of a model meta
 * reply and grew one block per batch. The planner now discards such an overlay
 * and reads the English source instead; the batch writes the rebuilt document
 * with an atomic replace. These tests pin the two properties that make that
 * safe: the pollution is detected, and a second pass over the rebuilt page
 * changes nothing.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/overlay-health.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {overlayHealth, planOverlay} from './overlay-health.mjs';
import {pendingSegments} from './units.mjs';

const SOURCE = [
  '# Bridge',
  '',
  'The bridge forwards packets between interfaces.',
  '',
  '```ros',
  '/interface/bridge/add name=bridge1',
  '```',
  '',
  'Open `/interface/bridge` and add the port.',
].join('\n');

const META = '请粘贴要翻译的英文段落，我会把它翻译成中文。';

test('an overlay with copied meta replies is rebuilt from the English source', () => {
  const overlay = [SOURCE, META, META, META].join('\n\n');
  const planned = planOverlay({
    sourceFm: {title: 'Bridge'},
    sourceBody: SOURCE,
    overlayFm: {title: '网桥'},
    overlayBody: overlay,
  });
  assert.equal(planned.rebuilt, true);
  assert.equal(planned.health.reason, 'meta_reply');
  assert.equal(planned.body, SOURCE);
  assert.deepEqual(planned.frontMatter, {title: 'Bridge'});
  assert.ok(!planned.body.includes(META), 'rebuild must remove every meta reply');

  // Second pass over the rebuilt page: nothing to rebuild and the bytes are
  // unchanged, so a repeated batch is idempotent (replace, never append).
  const again = planOverlay({
    sourceFm: {title: 'Bridge'},
    sourceBody: SOURCE,
    overlayFm: planned.frontMatter,
    overlayBody: planned.body,
  });
  assert.equal(again.rebuilt, false);
  assert.equal(again.body, planned.body);
});

test('a page that grew far past its source is rebuilt even without meta text', () => {
  const extra = Array.from({length: 12}, (_, index) => `额外的中文段落 ${index}，用来把 overlay 撑大。`);
  const overlay = [SOURCE, ...extra].join('\n\n');
  const health = overlayHealth({sourceBody: SOURCE, overlayBody: overlay});
  assert.equal(health.rebuild, true);
  assert.equal(health.reason, 'block_inflation');
  assert.ok(health.metrics.overlay_blocks > health.metrics.source_blocks);
});

test('a healthy translated overlay is kept', () => {
  const overlay = SOURCE.replace(
    'The bridge forwards packets between interfaces.',
    '网桥在接口之间转发数据包。',
  ).replace('Open `/interface/bridge` and add the port.', '打开 `/interface/bridge` 并添加端口。');
  const health = overlayHealth({sourceBody: SOURCE, overlayBody: overlay});
  assert.equal(health.rebuild, false);
  assert.equal(health.reason, null);
});


test('a refusal in a CLI page is rebuilt and becomes pending for retranslation', () => {
  const source = [
    '-----------',
    '',
    '## interface/lte/esim/delete ',
    '**Conditions:** !smips',
    '**Type:** Command',
    '',
    '<ArgTable c1="Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="force-delete" typ="bool">disables profile before deleting it, default: no</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  const refusal =
    '我还没有收到需要翻译的内容。请把 RouterOS 文档的英文原文（或文件路径）发给我，我会按简体中文（中国大陆）的文档风格翻译，并原样保留代码块、命令、参数名、锚点和 HTML/MDX 标签。';
  const overlay = source.replace(
    '## interface/lte/esim/delete \n**Conditions:** !smips\n**Type:** Command',
    refusal,
  );
  const planned = planOverlay({
    sourceFm: {title: 'delete'},
    sourceBody: source,
    overlayFm: {title: 'delete'},
    overlayBody: overlay,
  });
  assert.equal(planned.rebuilt, true);
  assert.equal(planned.health.reason, 'meta_reply');
  assert.equal(planned.body, source);
  assert.ok(pendingSegments(planned.body).blocks.length > 0);
});
