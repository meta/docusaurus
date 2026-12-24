---
name: dependencies
description: Add, remove, replace or upgrade npm dependencies in the Docusaurus monorepo. Use before editing any `package.json` dependency field, running `pnpm add`/`pnpm remove`/`pnpm update`, changing `pnpm-lock.yaml`, or assessing the alternatives to a dependency.
---

# Dependencies

## Lighter alternatives

Before concluding that a dependency has no lighter replacement, or that the only alternative is writing our own code, look for candidates:

- [replacements.fyi](https://replacements.fyi) has one page per package, like [`string-width`](https://replacements.fyi/string-width).
- The [e18e](https://e18e.dev) community maintains a [list of module replacements](https://e18e.dev/docs/replacements/) ([repository](https://github.com/e18e/module-replacements)), and [resources](https://e18e.dev/learn/resources) to measure the cost of a package.
- Search npm for other packages doing the same job.

Report the candidates you found with their measured cost (install size, added packages), and suggest one if it is worth adopting. A lighter candidate existing is not a reason to add it.

Never install a candidate without asking for approval first, in particular a recent or not widely used package.

## Lockfile

- Run `pnpm dedupe` after any lockfile change. CI fails if `pnpm-lock.yaml` is not deduplicated (`pnpm lint:deps`).
- Site template dependencies live in `packages/create-docusaurus/templates/`. Never edit `examples/`, it is CLI-generated.

## Catalogs

All the monorepo dependencies are declared in the [pnpm catalogs](https://pnpm.io/catalogs) of `pnpm-workspace.yaml`. Packages reference them with the catalog protocol instead of a version range:

- `"catalog:"`: the default catalog, for dependencies used at runtime by at least one package (`dependencies`, `optionalDependencies` or `peerDependencies`).
- `"catalog:dev"`: the dev catalog, for dependencies only used as `devDependencies`.

Use pnpm commands to add and remove dependencies:

- `pnpm add` only accepts catalog versions (`catalogMode: strict`), and adds new dependencies to the default catalog. Move dev-only dependencies to the dev catalog.
- `pnpm remove` removes the catalog entries that are no longer used (`catalogPrune: true`). Manual `package.json` edits don't.

Move a dev catalog entry to the default catalog as soon as a package uses it at runtime.

Exceptions, keeping explicit versions:

- The site templates, copied to user sites. Their versions must match the catalogs.
- pnpm `overrides`. Their versions must match the catalogs.
- Peer dependencies whose range intentionally differs from the catalog (see the ignored version groups of `.syncpackrc.ts`).

Two checks enforce it:

- `pnpm lint:syncpack`: dependencies must use a catalog.
- `pnpm lint:catalogs` (`admin/scripts/lintCatalogs.js`): catalog entries are used and in the right catalog, templates and overrides match the catalogs, and dependency group members use matching versions.

## Dependency groups

Some packages must always be upgraded together. They are declared as `groups` in `.github/dependabot.yml`:

- Dependabot upgrades them atomically in a single PR, instead of opening broken intermediate PRs.
- `pnpm lint:catalogs` fails if their catalog versions differ (only their major versions for the `babel` and `react-types` groups, see `admin/scripts/lintCatalogs.js`).

Packages belong to a group when, for example:

- One package pins an exact version of the other (`@svgr/core` and `@svgr/plugin-jsx` pin `@svgr/babel-preset`).
- One package has a peer dependency on a matching version of the other (`@types/react-dom` needs the same `@types/react` minor version).
- The packages check at runtime that their versions match (`react` and `react-dom`).
- Mixing versions duplicates a singleton package (`react-router` and `react-router-dom`).
- The packages are released in lockstep and mixing versions breaks typechecking (`typescript-eslint`).

When you add a dependency, check whether it belongs to a group:

- If an existing group already matches it (`@svgr/*` matches `@svgr/plugin-jsx`), there is nothing to do.
- Otherwise, add it to the matching group, or create a new group. Follow the existing groups: one group per package family, with a comment explaining why the packages must stay in sync.

Do the same when a Dependabot PR can't pass CI on its own because a related package wasn't upgraded with it.
