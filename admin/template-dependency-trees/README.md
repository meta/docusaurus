# Template dependency trees

The dependency trees of a newly initialized site, printed by `pnpm list` from our lockfile. A PR diff of these files shows the dependencies it adds, removes or updates.

Don't edit them: run `pnpm lint:dependency-trees:fix`. The pre-commit hook does it when the lockfile changes, and the `Lint` workflow fails when they are outdated.

## Reading a diff

A line is a dependency relation, not a package:

- A package is printed once per dependent, so a removed line doesn't mean that sites stop installing it.
- The `N packages` footer counts lines.

To list the packages that a branch really adds or removes:

```bash
packages() { git show "${1}:admin/template-dependency-trees/dependencies.txt" | grep -oE '[^ ]+@[^ ]+' | sort -u; }
diff <(packages origin/main) <(packages HEAD)
```

The trees are approximate: they are the monorepo's view of the TypeScript template, not a real site install. For example, they list optional peer dependencies that a new site doesn't install, like `sharp` or `typescript`.

Details and tradeoffs: https://github.com/meta/docusaurus/pull/13202
