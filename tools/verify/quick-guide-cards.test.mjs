import test from 'node:test';
import assert from 'node:assert/strict';
import {
  localizeQuickGuideCardDescription,
  localizeQuickGuideCardLabel,
} from '../../src/components/QuickGuideCardList/localize.mjs';

test('the four English label prefixes are localized, model names kept', () => {
  assert.equal(localizeQuickGuideCardLabel('Quick Guide - cAP ax', 'zh-Hans'), '快速指南 - cAP ax');
  assert.equal(localizeQuickGuideCardLabel('Quick Guide CCR2216', 'zh-Hans'), '快速指南 CCR2216');
  assert.equal(
    localizeQuickGuideCardLabel('Safety and regulatory information - wAP ax', 'zh-Hans'),
    '安全与法规信息 - wAP ax',
  );
  assert.equal(
    localizeQuickGuideCardLabel('Safety and Regulatory information - CCR2216', 'zh-Hans'),
    '安全与法规信息 - CCR2216',
  );
});

test('labels without a known prefix, and unknown locales, are untouched', () => {
  assert.equal(localizeQuickGuideCardLabel('cAP ax', 'zh-Hans'), 'cAP ax');
  assert.equal(localizeQuickGuideCardLabel('Quick Guide - cAP ax', 'fr-FR'), 'Quick Guide - cAP ax');
  assert.equal(localizeQuickGuideCardLabel('Quick Guide - cAP ax', 'en'), 'Quick Guide - cAP ax');
});

test('the fixed PDF description is localized and other descriptions fall through', () => {
  assert.equal(
    localizeQuickGuideCardDescription('This guide can be downloaded as a PDF file.', 'zh-Hans'),
    '本指南可下载为 PDF 文件。',
  );
  assert.equal(localizeQuickGuideCardDescription('A different summary.', 'zh-Hans'), 'A different summary.');
  assert.equal(localizeQuickGuideCardDescription(undefined, 'zh-Hans'), undefined);
  assert.equal(
    localizeQuickGuideCardDescription('This guide can be downloaded as a PDF file.', 'en'),
    'This guide can be downloaded as a PDF file.',
  );
});
