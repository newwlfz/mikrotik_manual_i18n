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
