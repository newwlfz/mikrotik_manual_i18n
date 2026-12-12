/**
 * The one MDX validation, shared by the release gate (`verify`) and every
 * writer that assembles a translated page.
 *
 * Docusaurus never hands raw markdown to MDX. Its loader preprocesses the file
 * first (`@docusaurus/mdx-loader/lib/preprocessor.js`): `unwrapMdxCodeBlocks`,
 * then `escapeMarkdownHeadingIds` whenever `mdx1Compat.headingIds` is on, which
 * is the v3 default. That second step rewrites the classic `### Title {#id}`
 * extension to `### Title \{#id}`, and the `remark/headings` plugin turns the
 * escaped text back into a heading id. Compiling without it makes every explicit
 * heading id look like JSX, which is exactly the "Could not parse expression
 * with acorn" flood.
 *
 * Mirroring the preprocessor keeps this check faithful to the real build while
 * still failing on genuine MDX syntax errors: only `{#` in heading lines moves,
 * and the text is only used for the compile, never for any other check.
 */

/** Same expression as @docusaurus/utils: one to six line-leading `#` markers
 * open a heading, and no seventh `#` may follow them. */
function escapeHeadingIds(text) {
  return text.replace(/(?:^|\n)#{1,6}(?!#).*/g, (line) =>
    line
      .replace('{#', '\\{#')
      // An id that is already escaped must not be escaped twice.
      .replace('\\\\{#', '\\{#'),
  );
}

let mdxPreprocessPromise;
function mdxPreprocess() {
  mdxPreprocessPromise ??= import('@docusaurus/utils')
    .then((utils) =>
      typeof utils.escapeMarkdownHeadingIds === 'function' && typeof utils.unwrapMdxCodeBlocks === 'function'
        ? (text) => utils.escapeMarkdownHeadingIds(utils.unwrapMdxCodeBlocks(text))
        : escapeHeadingIds,
    )
    // The fallback keeps the check working if the internal package is ever
    // reshuffled; the rewrite above is the part that matters for parsing.
    .catch(() => escapeHeadingIds);
  return mdxPreprocessPromise;
}

/**
 * Compile one document the way the Docusaurus build parses it: preprocess, then
 * MDX. Throws on real MDX errors.
 */
export async function compileMdxDocument(text) {
  const {compileSync} = await import('@mdx-js/mdx');
  const preprocess = await mdxPreprocess();
  compileSync(preprocess(text), {format: 'mdx'});
}

/**
 * Non-throwing form of `compileMdxDocument` for writers that must decide.
 *
 * Only the compile itself is caught: a missing dependency is an environment
 * failure, not an invalid document, and must never make a writer "revert" good
 * pages because it could not check them.
 */
export async function validateMdxDocument(text) {
  const {compileSync} = await import('@mdx-js/mdx');
  const preprocess = await mdxPreprocess();
  try {
    compileSync(preprocess(text), {format: 'mdx'});
    return {ok: true, reason: null};
  } catch (error) {
    return {ok: false, reason: String(error?.message ?? error).split('\n')[0]};
  }
}
