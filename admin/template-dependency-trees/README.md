# Template dependency trees

The dependency trees of a newly initialized site, printed by `pnpm list` from our lockfile.

Their diff in a PR warns us when a change grows or shrinks what our users install. Read it as a signal, not an exact count: a package is printed once per dependent, and the `N packages` footer counts lines.

The trees are approximate: they are the monorepo's view of the TypeScript template, not a real site install. For example, they list optional peer dependencies that a new site doesn't install, like `sharp` or `typescript`.

Don't edit them: run `pnpm lint:dependency-trees:fix`. The pre-commit hook does it when the lockfile changes.

Details: https://github.com/meta/docusaurus/pull/13202
