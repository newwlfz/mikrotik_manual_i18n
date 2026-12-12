# Repository README

This file is **not** the hub's own README and it is **not** the source of a
locale repository's README.

- The hub's README is [`README.md`](../README.md) at the repository root.
- Each locale repository localises **its own** root `README.md`, which the
  scaffold renders from `templates/locale-repo/README.md` (locale identity, what
  the repository owns, how translation runs). `tools/translate/readme.mjs`
  translates that file in place; it does not read anything from `hub-docs/`.

This file is kept only so the published `hub-docs/` tree is self-explanatory;
it is not linked from the site and carries no content of its own.
