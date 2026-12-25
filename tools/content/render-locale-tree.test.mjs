import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeTranslationExclusions} from './render-locale-tree.mjs';

const TEMPLATE = `# shared policy comment
schema: 1
exclusions:
  - id: guides
    section: hardware
    source_prefixes:
      - 'hardware/quick-guides/quick-guide-'
      - 'hardware/quick-guides/safety-'
    overlay_segment_prefixes:
      - 'quick-guide-'
    preserved_labels:
      - key: 'Quick Guides'
        expected: ''
    reason: shared reason
`;

test('the template policy wins while the locale label translation survives', () => {
  const local = TEMPLATE.replace("      - 'hardware/quick-guides/safety-'\\n", '')
    .replace("expected: ''", "expected: '快速指南'")
    .replace('shared reason', 'old reason');
  const merged = mergeTranslationExclusions(local, TEMPLATE);
  assert.match(merged, /hardware\/quick-guides\/safety-/);
  assert.match(merged, /shared reason/);
  assert.doesNotMatch(merged, /old reason/);
  assert.match(merged, /expected: '快速指南'/);
  assert.match(merged, /# shared policy comment/);
});

test('an empty locale value stays empty so the gate can reject it', () => {
  const merged = mergeTranslationExclusions(TEMPLATE, TEMPLATE);
  assert.match(merged, /expected: ''/);
});
