import test from 'node:test';
import assert from 'node:assert/strict';

import {sidebarLabelZh, shortLabel} from './labels.mjs';

test('a translated title becomes the pagination/sidebar label when none exists', () => {
  assert.equal(sidebarLabelZh({englishLabel: 'Certificates', zhTitle: '证书'}), '证书');
  assert.equal(
    sidebarLabelZh({englishLabel: 'Hotspot customisation', zhTitle: '热点定制'}),
    '热点定制',
  );
});

test('an existing Chinese label is never overwritten', () => {
  assert.equal(
    sidebarLabelZh({englishLabel: 'Certificates', zhTitle: '证书', zhLabel: '证书管理'}),
    '证书管理',
  );
});

test('a parenthesised qualifier yields the short form of the translated title', () => {
  assert.equal(shortLabel('WinBox v3', 'WinBox v3', 'WinBox v3（旧版）'), 'WinBox v3');
  assert.equal(sidebarLabelZh({englishLabel: 'WinBox v3', zhTitle: 'WinBox v3（旧版）'}), 'WinBox v3');
});
