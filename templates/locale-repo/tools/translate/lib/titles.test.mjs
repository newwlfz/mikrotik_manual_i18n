/**
 * Unit tests for the canonical Newsletter title.
 *
 * The six live posts disagreed with each other because the canonical string was
 * a literal in the normalization pass and nothing made it win over the title
 * memory. The wording is also locale-specific: zh-Hans 新闻简报, zh-Hant 新聞簡報.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {canonicalTitle, newsletterLabel} from './titles.mjs';

test('the canonical title is Simplified for zh-Hans and Traditional for zh-Hant', () => {
  assert.equal(canonicalTitle('Newsletter December 2025', 'zh-Hans'), '新闻简报 2025 年 12 月');
  assert.equal(canonicalTitle('Newsletter December 2025', 'zh-Hant'), '新聞簡報 2025 年 12 月');
  // A regional variant follows its base language.
  assert.equal(canonicalTitle('Newsletter May 2024', 'zh-Hant-TW'), '新聞簡報 2024 年 5 月');
  assert.equal(canonicalTitle('Newsletter May 2024', 'zh-Hans-CN'), '新闻简报 2024 年 5 月');
});

test('a title that is not a Newsletter post has no canonical form', () => {
  assert.equal(canonicalTitle('RouterOS 7.20 released', 'zh-Hans'), null);
  assert.equal(canonicalTitle('Newsletter Smarch 2025', 'zh-Hans'), null);
  assert.equal(canonicalTitle('', 'zh-Hans'), null);
});

test('a locale with no recorded wording keeps the ordinary translation path', () => {
  assert.equal(newsletterLabel('ru-RU'), null);
  assert.equal(canonicalTitle('Newsletter December 2025', 'ru-RU'), null);
});
