# Argos visual regression tests

We use [Argos CI](https://argos-ci.com) to detect visual regressions on Docusaurus.

This workspace can be run manually, but is generally run through the [Argos GitHub Action](../.github/workflows/argos.yml).

## Workflow overview

This workflow runs for `main` and PR branches, and add a commit status to each PR with a visual diff that we can easily inspect.

The workflow execute the 3 main steps below:

### Screenshots

- Build the website locally with `pnpm argos:build` (a variant of `pnpm build:website:fast`)
- Start the website server with `pnpm serve:website` on [http://localhost:3000](http://localhost:3000)
- Take screenshots of all pages found in `sitemap.xml` with Playwright
- Upload all screenshots to [Argos CI](https://argos-ci.com) using the [Playwright reporter](https://argos-ci.com/docs/reference/playwright)

### Text snapshots

- Rebuild - this time with HTML unminified/formatted.
- Upload [HTML/CSS/JS files, blog feeds (RSS/Atom/JSON) and the sitemap to also diff them on Argos](https://argos-ci.com/docs/learn/how-to-guides/visual-coverage/compare-non-image-files) using `pnpm argos:upload:text-snapshots`

### Infima CSS

- Upload the CSS files compiled by [`@docusaurus/infima`](../packages/docusaurus-infima) to diff them on Argos, in a separate `infima` build, using `pnpm argos:upload:infima`

## Init site dependencies

A separate [GitHub Action](../.github/workflows/argos-dependencies.yml) uploads the dependencies that a newly initialized site installs, in a `dependencies` build, to review the ones a PR adds, removes or updates.

Init templates are workspace packages: `pnpm argos:build:dependencies` reads their dependencies from `pnpm-lock.yaml`, without installing a site. It creates 2 files:

- `dependency-tree.txt`: each package with its direct dependencies, without versions. It only changes when dependencies are added or removed
- `dependency-versions.txt`: all the installed package versions

## Run manually

Install the Playwright browser once:

```bash
pnpm --filter argos exec playwright install chromium
```

To run the screenshot step manually:

```bash
pnpm argos:build
pnpm argos:screenshot
```

To run the text-snapshots step manually:

```bash
pnpm argos:build:text-snapshots
pnpm argos:format:text-snapshots
pnpm argos:upload:text-snapshots
```

To run the Infima CSS step manually (`pnpm install` already builds the files):

```bash
pnpm argos:upload:infima
```

To run the init site dependencies step manually:

```bash
pnpm argos:build:dependencies
pnpm argos:upload:dependencies
```

## How to modify

- Use [./tests/screenshot.spec.ts](./tests/screenshot.spec.ts) to customize the screenshots we take, eventually filter out some useless sitemap pages like versioned docs
- Use [./tests/screenshot.css](./tests/screenshot.css) to hide flaky CSS elements: iframe, video, gif...
