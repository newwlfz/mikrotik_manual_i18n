/**
 * Unit tests for JSX attribute text.
 *
 * The hardware landing page is one `<SectionCardList items={[...]} />` line:
 * every card title and description is a string value of a JSON attribute, and
 * the block classifier used to call the whole line structure. These tests pin
 * the four answers the pipeline needs: what is language, what stays untouched,
 * what a good translation looks like, and how a model answer is mapped back onto
 * the source skeleton.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  hasTranslatableJsxProps,
  isNaturalText,
  jsxAttributeEntries,
  jsxPropsVerdict,
  jsxVisibleText,
  naturalWords,
  reconcileJsxProps,
} from './jsx-props.mjs';

const CARDS =
  '<SectionCardList items={[' +
  '{"title":"Quick Guides","href":"./quick-guides","icon":"🗃","description":"One-page quick guides for MikroTik products."},' +
  '{"title":"Antennas","href":"./antennas","icon":"🗃","description":"Antennas for wireless systems."}' +
  ']} />';

const CARDS_ZH =
  '<SectionCardList items={[' +
  '{"title":"快速指南","href":"./quick-guides","icon":"🗃","description":"面向 MikroTik 产品的一页式快速指南。"},' +
  '{"title":"天线","href":"./antennas","icon":"🗃","description":"无线系统天线。"}' +
  ']} />';

test('a component attribute with rendered text is language', () => {
  assert.equal(hasTranslatableJsxProps(CARDS), true);
  const visible = jsxVisibleText(CARDS).split('\n');
  assert.ok(visible.includes('Quick Guides'));
  assert.ok(visible.includes('Antennas'));
  assert.ok(visible.some((line) => line.startsWith('One-page quick guides')));
});

test('code-only attributes stay structure', () => {
  for (const block of [
    '<Tabs values={["Overview","Configuration"]} />',
    '<Img src="/img/panel.png" alt="" />',
    '<ArgTable c1="Read-only Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="check-certificate" typ="bool"></ArgTableRow>',
    '<Foo items={someVariable} />',
    '</SectionCardList>',
  ]) {
    assert.equal(hasTranslatableJsxProps(block), false, block);
  }
});

test('a plain string attribute is language only when it is a phrase or a sentence', () => {
  assert.equal(isNaturalText('One-page quick guides for MikroTik products.', {json: false}), true);
  assert.equal(isNaturalText('Front panel', {json: false}), true);
  assert.equal(isNaturalText('Flag', {json: false}), false);
  assert.equal(isNaturalText('bool', {json: false}), false);
  assert.equal(isNaturalText('multi { ip: ipAddr }', {json: false}), false);
  assert.equal(isNaturalText('check-certificate', {json: false}), false);
});

test('a translated block passes and an untranslated leaf is named', () => {
  const good = jsxPropsVerdict(CARDS, CARDS_ZH);
  assert.equal(good.ok, true, JSON.stringify(good));
  const partial = jsxPropsVerdict(CARDS, CARDS_ZH.replace('"天线"', '"Antennas"'));
  assert.equal(partial.ok, false);
  assert.equal(partial.reason, 'jsx-untranslated');
  assert.deepEqual(
    partial.untranslated.map((item) => item.source),
    ['Antennas'],
  );
});

test('a changed href is structure, not a translation', () => {
  const bad = jsxPropsVerdict(CARDS, CARDS_ZH.replace('"./antennas"', '"./wireless"'));
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, 'jsx-structure');
  assert.deepEqual(
    bad.structural.map((item) => item.source),
    ['./antennas'],
  );
});

test('reconcile keeps the source skeleton and takes the translated values', () => {
  // The answer reformatted the JSON and translated the text: every key, href
  // and icon still comes from the source.
  const answer =
    '<SectionCardList items={[\n  { "title": "快速指南", "href": "./quick-guides", "icon": "🗃", ' +
    '"description": "面向 MikroTik 产品的一页式快速指南。" },\n' +
    '  { "title": "天线", "href": "./antennas", "icon": "🗃", "description": "无线系统天线。" }\n]} />';
  const result = reconcileJsxProps(CARDS, answer);
  assert.ok(result);
  assert.equal(result.changed, true);
  assert.ok(result.text.includes('"title":"快速指南"'));
  assert.ok(result.text.includes('"title":"天线"'));
  assert.ok(result.text.includes('"href":"./antennas"'));
  const entries = jsxAttributeEntries(result.text);
  assert.equal(entries[0].kind, 'json');
  assert.equal(entries[0].leaves.length, 8);
});

test('reconcile refuses an answer with a different leaf count', () => {
  const answer = CARDS_ZH.replace(',"description":"无线系统天线。"', '');
  assert.equal(reconcileJsxProps(CARDS, answer), null);
});

test('reconcile keeps the delimiters of a plain string attribute', () => {
  // The leaf offsets of a quoted attribute point inside its quotes; adding
  // another pair produced `typ=""…""` and turned a good answer into a
  // structure failure.
  const source = '<ArgTableRow arg="W" typ="Will message enabled"></ArgTableRow>';
  const answer = '<ArgTableRow arg="W" typ="遗嘱消息已启用"></ArgTableRow>';
  const result = reconcileJsxProps(source, answer);
  assert.equal(result.text, '<ArgTableRow arg="W" typ="遗嘱消息已启用"></ArgTableRow>');
  assert.equal(result.changed, true);
});

test('a leaf that already carries target text is not untranslated', () => {
  // The planner assesses a partly translated overlay as its own source: the
  // attribute is already Chinese and comes back unchanged.
  const source =
    '<ArgTableRow arg="W" typ="遗嘱消息已启用">The broker entry has a last will.</ArgTableRow>';
  const target =
    '<ArgTableRow arg="W" typ="遗嘱消息已启用">代理条目设置了遗嘱消息。</ArgTableRow>';
  const verdict = jsxPropsVerdict(source, target, {locale: 'zh-Hans'});
  assert.equal(verdict.ok, true, JSON.stringify(verdict));
  // Without a locale the historical equality rule still applies.
  assert.equal(jsxPropsVerdict(source, target).ok, false);
});

test('notation inside a JSON value is not natural language', () => {
  assert.deepEqual(naturalWords('60 GHz'), []);
  assert.deepEqual(naturalWords('RouterBOARD'), []);
  assert.deepEqual(naturalWords('60 GHz products'), ['products']);
});

test('a structural HTML attribute is not prose', () => {
  assert.equal(isNaturalText('noopener noreferrer', {json: false, key: 'rel'}), false);
  assert.equal(isNaturalText('_blank', {json: false, key: 'target'}), false);
  const block =
    '<a href="https://example.test" target="_blank" rel="noopener noreferrer">链接</a>';
  const entries = jsxAttributeEntries(block);
  assert.deepEqual(
    entries.map((entry) => [entry.name, entry.leaves.map((leaf) => leaf.natural)]),
    [
      ['href', [false]],
      ['target', [false]],
      ['rel', [false]],
    ],
  );
});

test('a translated table with an HTML link is not rejected for its rel attribute', () => {
  const source =
    '| Property | Description |\n| :-- | :-- |\n| **flag** | <a href="https://example.test" target="_blank" rel="noopener noreferrer">See the table</a> |';
  const target =
    '| 属性 | 说明 |\n| :-- | :-- |\n| **flag** | <a href="https://example.test" target="_blank" rel="noopener noreferrer">查看表格</a> |';
  const verdict = jsxPropsVerdict(source, target, {locale: 'zh-Hans'});
  assert.equal(verdict.ok, true, JSON.stringify(verdict));
});

test('reconcile keeps translated prose around an unchanged structural attribute', () => {
  // The bluetooth parameter table: an English source and a translated target
  // differ only in prose, while `<a rel="noopener noreferrer">` is unchanged.
  // Returning the source skeleton here erased the whole translated table and
  // made refresh report cjk-regression on 22 pages.
  const source =
    '| Property | Description |\n| :-- | :-- |\n| **ad-structures** | Choose a <a href="https://example.test" rel="noopener noreferrer">structure</a>. |';
  const target =
    '| 属性 | 说明 |\n| :-- | :-- |\n| **ad-structures** | 选择<a href="https://example.test" rel="noopener noreferrer">结构</a>。 |';
  const result = reconcileJsxProps(source, target);
  assert.ok(result);
  assert.equal(result.text, target);
  assert.equal(result.changed, false);
});

test('reconcile keeps translated element prose when an attribute leaf changes', () => {
  // An ArgTableRow body is rendered prose; a translated `typ` attribute must
  // not make reconcile return the English body.
  const source = '<ArgTableRow arg="W" typ="Will message enabled">The broker sends it.</ArgTableRow>';
  const target = '<ArgTableRow arg="W" typ="遗嘱消息已启用">代理会发送它。</ArgTableRow>';
  const result = reconcileJsxProps(source, target);
  assert.ok(result);
  assert.equal(result.text, target);
  assert.equal(result.changed, true);
});

test('reconcile still enforces source structural attribute values on translated prose', () => {
  const source = '<a href="https://ok.test" rel="noopener">Old sentence</a>';
  const target = '<a href="https://evil.test" rel="noopener">新句子</a>';
  const result = reconcileJsxProps(source, target);
  assert.ok(result);
  assert.ok(result.text.includes('href="https://ok.test"'));
  assert.ok(result.text.includes('新句子'));
});
