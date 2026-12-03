# Template dependency trees

The dependency trees of a newly initialized site, printed by `pnpm list` from our lockfile. A PR diff of these files shows the dependencies it adds, removes or updates.

Don't edit them: run `pnpm lint:dependency-trees:fix`.

When reading a diff, a line is a dependency relation, not a package. A package is printed once per dependent, and the `N packages` footer counts lines.

Details and tradeoffs: https://github.com/meta/docusaurus/pull/13202
