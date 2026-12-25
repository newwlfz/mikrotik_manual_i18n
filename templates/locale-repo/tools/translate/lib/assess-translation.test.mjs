/**
 * Unit tests for the write-back acceptance test.
 *
 * Every case is one shape the zh-Hans batch actually wrote (or could write):
 * an empty answer, an echoed input, a meta reply, a paragraph that lost its
 * `<ArgTableRow>` skeleton, an answer that stayed in English, and a good
 * translation that must be accepted.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/assess-translation.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {assessTranslation, scriptClassForLocale} from './assess-translation.mjs';
import {retargetLinks} from './blocks.mjs';
import {assessmentRetryPrompt} from './prompts.mjs';

const zh = (source, output) => assessTranslation({source, output, locale: 'zh-Hans', kind: 'block'});

test('empty answer is rejected', () => {
  const verdict = zh('The bridge forwards packets.', '   \n\t ');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'empty');
});

test('echoed input is rejected, even when only the code markers changed', () => {
  const source = 'Use `ether1` for the WAN uplink.';
  assert.equal(zh(source, source).reason, 'echo');
  // Fences and inline code are structure: stripping them must not hide an echo.
  assert.equal(zh(source, 'Use ether1 for the WAN uplink.').reason, 'echo');
});

test('meta reply is rejected', () => {
  const verdict = zh(
    'Open `/interface/bridge` and add the port.\n\n<ArgTableRow arg="pvid">The port VLAN id.</ArgTableRow>',
    '请粘贴要翻译的英文段落，我会把它翻译成中文。',
  );
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'meta_reply');
  assert.equal(verdict.metrics.meta_phrase, '请粘贴');
});

test('an answer that dropped every source identifier is a meta reply', () => {
  const source = '<ArgTableRow arg="pvid">The port VLAN id.</ArgTableRow>';
  const verdict = zh(source, '端口 VLAN 标识。');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'meta_reply');
  assert.ok(verdict.metrics.missing_identifiers.includes('ArgTableRow'));
});

test('structure is rejected when one code span survives and another is lost', () => {
  const source = 'Use `ether1` and `ether2` now.';
  const verdict = zh(source, '现在使用 `ether1`。');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'structure');
  assert.deepEqual(verdict.metrics.inline_code.missing, ['ether2']);
});

test('link targets are structure, not prose', () => {
  const source = 'See [the manual](/docs/interface/bridge).';
  const verdict = zh(source, '参见[手册](/docs/interface/other)。');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'structure');
  assert.deepEqual(verdict.metrics.link_targets.missing, ['/docs/interface/bridge']);
});

test('a zh answer that stayed English is not translated', () => {
  const source = 'The bridge forwards packets between interfaces.';
  const verdict = zh(source, 'This bridge sends packets between network ports.');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'not_translated');
  assert.equal(verdict.metrics.script, 'CJK');
  assert.equal(verdict.metrics.output_script_chars, 0);
});

test('a Latin-locale answer that repeats the source sentence is not translated', () => {
  const source = 'The bridge forwards packets between interfaces. It also handles VLAN tagging.';
  const verdict = assessTranslation({
    source,
    output:
      'The bridge forwards packets between interfaces. Es verarbeitet außerdem VLAN-Tagging.',
    locale: 'de-DE',
  });
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'not_translated');
  assert.ok(verdict.metrics.shared_source_text.startsWith('The bridge forwards'));
});

test('a good zh translation is accepted', () => {
  const verdict = zh(
    'The bridge forwards packets between interfaces.',
    '网桥在接口之间转发数据包。',
  );
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
  assert.equal(verdict.reason, null);
});

test('a translated bold-label heading is accepted', () => {
  // Regression: `**…**` made the whole token identifier-like, so the Chinese
  // inside it was discarded and a genuine translation was rejected.
  const verdict = zh(
    '### **Parameters asked during the setup process**',
    '### **设置过程中询问的参数**',
  );
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
  assert.equal(verdict.reason, null);
  assert.ok(verdict.metrics.output_script_chars > 0);
});

test('a translated bold sentence is accepted', () => {
  const verdict = zh(
    '**Here are the necessary configuration options on your MikroTik router.**',
    '**以下是您的 MikroTik 路由器上所需的配置选项。**',
  );
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
});

test('zh text inside a technical token is still counted as translated', () => {
  // The target text is glued to an identifier by full-width punctuation:
  // dropping the whole token would hide that the answer was translated.
  const verdict = zh(
    '- **128k** - rx-rate=128000, tx-rate=128000(no bursts).',
    '- **128k** - rx-rate=128000, tx-rate=128000（无突发）。',
  );
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
  assert.ok(verdict.metrics.output_script_chars > 0);
});

test('an echoed bold label is still rejected', () => {
  const source = '**Common server variables:**';
  const verdict = zh(source, source);
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'echo');
});

test('an English reflow of a bold heading is still rejected', () => {
  const verdict = zh(
    '### **Parameters asked during the setup process**',
    '### **Parameters asked during setup**',
  );
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'not_translated');
  assert.equal(verdict.metrics.output_script_chars, 0);
});

test('a good German translation is accepted', () => {
  const verdict = assessTranslation({
    source: 'The bridge forwards packets between interfaces.',
    output: 'Die Bridge leitet Pakete zwischen den Schnittstellen weiter.',
    locale: 'de-DE',
    kind: 'block',
  });
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
});

test('a far too short answer fails the length ratio', () => {
  const source =
    'The bridge forwards packets between interfaces and keeps a host table for every MAC address it learns.';
  const verdict = zh(source, '好。');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'length_ratio');
  assert.ok(verdict.metrics.length_ratio < 0.2);
});

test('a short source may compress into a few target-script characters', () => {
  // 21 characters -> 4 (ratio 0.19): Chinese is denser, and the language rule
  // above has already required Han the source did not have. The old 0.2 floor
  // rejected this correct translation.
  const verdict = zh('Negative temperature:', '负温度：');
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
  assert.equal(verdict.metrics.length_ratio, 0.19);
  assert.equal(verdict.metrics.length_ratio_min, 0.1);
  // Too short is still too short: one Han character (plus punctuation) does
  // not reach the lower floor, and an empty/echoed answer never gets here.
  assert.equal(zh('Negative temperature:', '好。').reason, 'length_ratio');
  assert.equal(zh('Negative temperature:', '温度').reason, 'length_ratio');
  // A long source keeps the ordinary floor: a five-character answer is not a
  // translation of a paragraph.
  const long =
    'The bridge forwards packets between interfaces and keeps a host table for every MAC address it learns.';
  assert.equal(zh(long, '网桥。').reason, 'length_ratio');
});

test('short technical descriptions may compress into dense Chinese', () => {
  // Observed failing CLI/table descriptions (49, 64, 107, 113 characters) whose
  // faithful Chinese answers are 9-21 characters (ratios 0.17-0.196). The old
  // 40-character window rejected them as length_ratio on every batch.
  const cases = [
    ['command that should be executed in the background', '应在后台执行的命令'],
    [
      'Whether data is transmitted in both directions at the same time.',
      '数据是否同时双向传输。',
    ],
    [
      'Total count of transmitted frames that made more than one collision and were then transmitted successfully.',
      '传输帧中发生多次冲突但随后成功传输的总数。',
    ],
    [
      'Total count of transmitted frames that were deferred for an excessive period of time because the medium was busy.',
      '因介质繁忙而被过度延迟的传输帧总数。',
    ],
  ];
  for (const [source, output] of cases) {
    const verdict = zh(source, output);
    assert.equal(verdict.ok, true, `${source} -> ${output}: ${JSON.stringify(verdict.metrics)}`);
    assert.equal(verdict.metrics.length_ratio_min, 0.1);
    assert.ok(verdict.metrics.length_ratio < 0.2);
  }
  // One- or two-character answers are still rejected on these sources.
  assert.equal(zh(cases[0][0], '好。').reason, 'length_ratio');
  // A source past the short window keeps the ordinary 0.2 floor.
  const long = `${'The interface forwards frames between ports and records counters. '.repeat(3)}`.trim();
  assert.ok([...long].length >= 120);
  const verdict = zh(long, '网桥。');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'length_ratio');
  assert.equal(verdict.metrics.length_ratio_min, 0.2);
});

test('the lower short-source floor is only for non-Latin targets', () => {
  // Latin-to-Latin measures comparable text, so the ordinary floor stays.
  const verdict = assessTranslation({
    source: 'Negative temperature:',
    output: 'Neg.',
    locale: 'de-DE',
  });
  assert.equal(verdict.ok, false);
  assert.equal(verdict.reason, 'length_ratio');
  assert.equal(verdict.metrics.length_ratio_min, 0.2);
});

test('the locale script map is generic over language subtags', () => {
  assert.equal(scriptClassForLocale('zh-Hans'), 'CJK');
  assert.equal(scriptClassForLocale('zh-Hant'), 'CJK');
  assert.equal(scriptClassForLocale('ja-JP'), 'CJK');
  assert.equal(scriptClassForLocale('ko-KR'), 'Hangul');
  assert.equal(scriptClassForLocale('ru-RU'), 'Cyrillic');
  assert.equal(scriptClassForLocale('uk-UA'), 'Cyrillic');
  assert.equal(scriptClassForLocale('ar-SA'), 'Arabic');
  assert.equal(scriptClassForLocale('th-TH'), 'Thai');
  assert.equal(scriptClassForLocale('hi-IN'), 'Devanagari');
  assert.equal(scriptClassForLocale('de-DE'), 'Latin');
});

test('a product name with an English plural is kept by its singular stem', () => {
  // Regression: the memory's own correct translation of `RouterBOARDs` keeps
  // `RouterBOARD` (Chinese has no plural), so the identifier was reported
  // missing and the answer rejected as a meta reply on every batch.
  const source = 'The image below shows the location of the Reset Jumper on older RouterBOARDs like RB133C:';
  const output = '下图显示了旧款 RouterBOARD（例如 RB133C）上复位跳线的位置：';
  const verdict = zh(source, output);
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
  assert.deepEqual(verdict.metrics.missing_identifiers, []);
  // Dropping the name entirely is still a meta reply.
  const dropped = zh(source, '下图显示了旧型号上复位跳线的位置：');
  assert.equal(dropped.ok, false);
  assert.equal(dropped.reason, 'meta_reply');
  assert.deepEqual(dropped.metrics.missing_identifiers, ['RouterBOARDs']);
});

test('a meta reply that asks for the text is still rejected', () => {
  const source = 'The image below shows the location of the Reset Jumper on older RouterBOARDs like RB133C:';
  for (const output of ['请提供需要翻译的英文段落。', 'Please provide the text to translate.']) {
    const verdict = zh(source, output);
    assert.equal(verdict.ok, false, output);
    assert.equal(verdict.reason, 'meta_reply', output);
  }
});

// The exact value the zh-Hans TM stored for
// cli-reference/interface/lte/esim/delete.md (the 7.24/7.25/current overlays
// carried it verbatim). The block is three lines of CLI metadata with no code
// identifiers, so the old acceptance test passed it on length and Han count.
const CLI_SOURCE = '## interface/lte/esim/delete \n**Conditions:** !smips\n**Type:** Command';
const CLI_REFUSAL =
  '我还没有收到需要翻译的内容。请把 RouterOS 文档的英文原文（或文件路径）发给我，我会按简体中文（中国大陆）的文档风格翻译，并原样保留代码块、命令、参数名、锚点和 HTML/MDX 标签。';
const CLI_TRANSLATION = '## interface/lte/esim/delete\n**条件：** !smips\n**类型：** 命令';

test('the stored CLI refusal is a meta reply, not a translation (block or TM)', () => {
  for (const kind of ['block', 'tm']) {
    const verdict = assessTranslation({
      source: CLI_SOURCE,
      output: CLI_REFUSAL,
      locale: 'zh-Hans',
      kind,
    });
    assert.equal(verdict.ok, false, kind);
    assert.equal(verdict.reason, 'meta_reply', kind);
    assert.ok(verdict.metrics.meta_phrase, kind);
  }
});

test('refusal variants that ask for the source are rejected as meta replies', () => {
  const variants = [
    '我这边没有收到需要翻译的英文文档正文。你发来的内容只有一串字段名：dst-mac-address、mac-protocol。',
    '请把需要翻译的文档内容发给我，我会按简体中文的技术文档风格翻译。',
    '请提供需要翻译的 RouterOS 文档内容。',
    '请发送需要翻译的英文原文，我会按简体中文（中国大陆）技术文档风格输出译文。',
    '未提供需要翻译的内容，请提供英文原文。',
    '本次消息中没有包含需要翻译的文档内容，因此没有可输出的译文。',
    "Please send the documentation text you'd like translated into 简体中文（中国大陆）. I'll preserve its structure, tags, code blocks and anchors exactly, and translate only the prose.",
  ];
  for (const output of variants) {
    const verdict = zh('Condition: !smips\nType: Command', output);
    assert.equal(verdict.ok, false, output);
    assert.equal(verdict.reason, 'meta_reply', output);
  }
});

test('a rejection produces the meta-reply retry; a real retry passes', () => {
  const first = zh(CLI_SOURCE, CLI_REFUSAL);
  assert.equal(first.reason, 'meta_reply');
  const prompt = assessmentRetryPrompt('zh-Hans', CLI_SOURCE, 'meta_reply', first.metrics);
  assert.match(prompt, /meta reply/i);
  assert.match(prompt, /do not ask for it again/i);
  const retry = zh(CLI_SOURCE, CLI_TRANSLATION);
  assert.equal(retry.ok, true, JSON.stringify(retry.metrics));
});

test('ordinary Chinese that asks for information is not a meta reply', () => {
  const cases = [
    ['If the password is lost, provide the serial number of the device.', '如果密码丢失，请提供设备的序列号。'],
    ['Send the log file to the support team.', '请把日志文件发送给支持团队。'],
    ['If you did not receive the message, check the logs.', '如果没有收到消息，请检查日志。'],
    ['Keep the code blocks unchanged when copying.', '复制时请原样保留代码块。'],
    ['The English original is in the repository.', '英文原文位于仓库中。'],
  ];
  for (const [source, output] of cases) {
    const verdict = zh(source, output);
    assert.equal(verdict.ok, true, `${output}: ${JSON.stringify(verdict.metrics)}`);
  }
});

test('a memory value is retargeted to the source links before assessment', () => {
  // The memory keeps the capture's version prefix; the block being rebuilt has
  // the canonical route. Judging the raw value rejected it as `structure` and
  // the block was re-sent to the model on every batch.
  const source =
    'All [**API**](/docs/developer-guides/api) features are available via `POST`.';
  const memory =
    '所有 [**API**](/docs/7.24/developer-guides/api) 功能均可通过 `POST` 使用。';
  assert.equal(
    assessTranslation({source, output: memory, locale: 'zh-Hans', kind: 'tm'}).reason,
    'structure',
  );
  const retargeted = retargetLinks(memory, source);
  assert.equal(retargeted, '所有 [**API**](/docs/developer-guides/api) 功能均可通过 `POST` 使用。');
  assert.equal(
    assessTranslation({source, output: retargeted, locale: 'zh-Hans', kind: 'tm'}).ok,
    true,
  );
});

test('repeated inline code is allowed, a lost span is not', () => {
  // Chinese repeats a variable when it splits one English clause in two:
  // "the first or last `n` lines" -> "前 `n` 行或后 `n` 行". The extra span is
  // not a broken promise; a missing one still is.
  const source = 'Use `n` lines and print `n` values.';
  const verdict = zh(source, '使用 `n` 行并打印 `n` 个值，重复 `n`。');
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
  assert.deepEqual(verdict.metrics.inline_code.missing, []);
  assert.deepEqual(verdict.metrics.inline_code.extra, ['n']);
  const lost = zh(source, '使用 `n` 行并打印值。');
  assert.equal(lost.ok, false);
  assert.equal(lost.reason, 'structure');
  assert.deepEqual(lost.metrics.inline_code.missing, ['n']);
});

test('a code span that wraps across lines is code, not prose or a fake link', () => {
  // vrf.md / rip.md / CI.md all carry a multi-line inline code span. Parsing
  // line by line paired the closing backtick with the next opener, so the
  // "span" it compared was really the English prose between them: every
  // faithful translation failed the structure check.
  const source =
    'A rule with `in-interface-list=LAN` matches the traffic of a VRF port that\n' +
    'is a member of `LAN`. Add it to the list (`/interface/list/member/add list=LAN\n' +
    'interface=ether3`), or the default rule drops traffic not from `LAN`.';
  const output =
    '带 `in-interface-list=LAN` 的规则匹配 `LAN` 中 VRF 端口的流量。\n' +
    '把它加入列表（`/interface/list/member/add list=LAN interface=ether3`），否则默认规则会丢弃不是来自 `LAN` 的流量。';
  const verdict = zh(source, output);
  assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
  assert.equal(verdict.metrics.inline_code.preserved, true);

  // The span is still protected: dropping it is a structure failure.
  const lost = zh(source, output.replace('`/interface/list/member/add list=LAN interface=ether3`', '把接口加入列表'));
  assert.equal(lost.ok, false);
  assert.equal(lost.reason, 'structure');
});
