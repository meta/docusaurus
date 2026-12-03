# Template dependency trees

The dependency trees of a newly initialized site, printed by `pnpm list` from our lockfile.

Their diff in a PR warns us when a change grows or shrinks what our users install. It's an approximation, good enough for that: a package is printed once per dependent, and the `N packages` footer counts lines.

Don't edit them: run `pnpm lint:dependency-trees:fix`. The pre-commit hook does it when the lockfile changes.

Details: https://github.com/meta/docusaurus/pull/13202
