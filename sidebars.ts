// BASE-SKELETON: written by tools/content/export-base.mjs.
//
// A fresh repository has no content yet, and a generated sidebar would point at
// doc ids that do not exist, which fails the build. This empty config builds;
// the first `npm run sync` brings the docs and `npm run sidebar:crawl`
// regenerates the real sidebar from the live navigation.
import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {};

export default sidebars;
