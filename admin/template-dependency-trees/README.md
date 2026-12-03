# Template dependency trees

The dependency trees of a newly initialized site, committed so that a PR diff shows the dependencies it adds, removes or updates:

- `dependencies.txt`
- `devDependencies.txt`

These files are generated: don't edit them. See the [original PR](https://github.com/meta/docusaurus/pull/13202) for the motivation.

## How it works

Init templates are workspace packages, so `pnpm-lock.yaml` already resolves their dependencies. [`updateTemplateDependencyTrees.ts`](../scripts/updateTemplateDependencyTrees.ts) writes the output of `pnpm list --lockfile-only --depth Infinity` for the TypeScript template, once with `--prod` and once with `--dev`.

The trees stay in sync with the lockfile in 3 places:

- The pre-commit hook updates them when `pnpm-lock.yaml` is staged.
- `pnpm lint:dependency-trees` fails in the `Lint` workflow when they are outdated.
- The `Lint AutoFix` workflow updates them on PRs, except the ones from forks.

To update them manually, or to resolve a merge conflict on them once the lockfile is resolved:

```bash
pnpm lint:dependency-trees:fix
```

## Reading a diff

A line is a dependency relation, not a package:

- A package is printed under each package that depends on it. `[deduped]` means that its own dependencies are printed elsewhere in the tree.
- A removed line doesn't mean that sites stop installing the package: another package can still depend on it.
- The last line (`N packages`) counts the lines of the tree, not the packages.
- `peer` marks a peer dependency.
- The `Legend:` line describes colors that the files don't have.

To list the packages that a branch adds to or removes from a new site:

```bash
packages() { git show "${1}:admin/template-dependency-trees/dependencies.txt" | grep -oE '[^ ]+@[^ ]+' | sort -u; }
diff <(packages origin/main) <(packages HEAD)
```

## Tradeoffs

The trees are approximate, in exchange for no code to maintain and a check that runs in a second:

- They are the monorepo's view of the template, not a real site install. pnpm also resolves the optional peer dependencies that other workspace projects provide, like `sharp`, `@swc/core` or `typescript`: a new site doesn't install them.
- They show the versions our lockfile pins. A new site can resolve newer versions within the same ranges.
- They only cover the TypeScript template. The dependencies of the JavaScript template are a subset of them.
- In `devDependencies.txt`, our linked `@docusaurus/*` packages are printed without their own dependencies, which are all in `dependencies.txt`.
- Dependency PRs can conflict on these files, like on `pnpm-lock.yaml`.
