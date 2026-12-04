/**
 * 组件剥离登记表。
 *
 * 抓取官方 md 时，某些标签是**官方站点私有组件**，本仓没有实现；直接保留会让
 * MDX 构建失败（`Expected component X to be defined`），直接删掉又会静默丢失视觉
 * （`/hardware/` 的分类卡片就这样丢过一轮）。
 *
 * 所以剥离必须**显式登记**，并且写清"替代实现"或"已知无视觉影响"：
 *   {name: 'SectionCardList', replacement: 'SectionCardList', note: '…'}
 *   - replacement：本仓 `src/components/<name>` 里有等价实现（渲染不受影响）
 *   - noVisualImpact: true：确认该组件不承载可见内容（纯埋点/统计包装）
 *
 * `tools/verify/component-parity.mjs` 会读取这张表：登记了 `replacement: null`
 * 的组件会被判为 WARN（需要人工确认），未登记的剥离会被判为 FAIL。
 * `stripForeignComponents()` 只剥离登记过的名字 —— 未登记即报错。
 */
export const STRIPPED_COMPONENTS = [
  // 目前没有需要剥离的组件：`SectionCardList` 已经有本地实现，走替换而不是剥离。
  // 新增条目示例：
  // {name: 'ExampleWidget', replacement: 'ExampleWidget', note: '本仓有等价组件'},
  // {name: 'TrackerWrap', noVisualImpact: true, note: '官方页面的埋点包装，无可见输出'},
];

/** 已登记的名字集合。 */
export function strippedNames() {
  return new Set(STRIPPED_COMPONENTS.map((entry) => entry.name));
}

/**
 * 剥掉登记过的组件标签；未登记的名字一律不动（由 component-parity 报 FAIL），
 * 这样"悄悄剥掉一个组件"在代码层面就不可能发生。
 */
export function stripRegisteredComponents(body) {
  let out = String(body ?? '');
  for (const entry of STRIPPED_COMPONENTS) {
    const name = entry.name;
    out = out
      .replace(new RegExp(`^[ \\t]*<${name}\\b[^>]*?/>[ \\t]*\\r?\\n`, 'gm'), '')
      .replace(new RegExp(`<${name}\\b[^>]*?/>`, 'g'), '');
  }
  return out;
}
