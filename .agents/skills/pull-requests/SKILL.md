---
name: pull-requests
description: Create, update, check the CI of, or merge a meta/docusaurus pull request. Use before running `gh pr create`, extracting a preliminary PR from a larger one, pushing commits to an existing PR, applying its review suggestions, reading its CI checks or bot comments, or merging it. Docusaurus maintainers only.
---

# Pull requests

Only Docusaurus maintainers (`DOCUSAURUS_MAINTAINER=true`) can create pull requests. For everyone else, the non-maintainer rules of `AGENTS.md` apply: never create a PR.

## Creating a PR

Write the description from the GitHub pull request template in `.github/PULL_REQUEST_TEMPLATE.md`, adapted for maintainers:

- Remove the `## Pre-flight checklist` section. It is only relevant for external contributors: we assume maintainers did their best, so it only adds noise.
- Remove all the HTML comments of the template.
- Remove the `## Related issues/PRs` section if there is nothing relevant to link.
- If the PR fixes an issue, write `Fixes #<ISSUE-NUMBER>` in the `## Related issues/PRs` section: GitHub links the issue and closes it when the PR is merged.
- In descriptions and commit messages, only put a closing keyword (`close`, `fix`, `resolve` and their `-s`/`-d` forms) right before a reference (`#N`, `owner/repo#N` or a GitHub URL, with or without a colon) when merging should close it. Keywords also close pull requests, in other repositories too. Otherwise, separate them, like `fix in <URL>` or `upstream PR: <URL>`.
- If a benchmark is useful to review the change (performance, bundle size…), add a `## Benchmark` section right after `## Motivation`.
- If there are breaking changes, start with a `## Breaking Changes` section explaining:
  - The breaking change.
  - How to upgrade. Link to the release notes or blog posts if they exist.
  - How to restore the behavior of the previous major version, only if there is a straightforward way. Don't write convoluted guides.

Be concise in every section. If something important is verbose (long logs, detailed benchmark results…), hide it in a `<details><summary>…</summary>…</details>` block.

Write the description to a uniquely named file in your session scratchpad (like `pr-<topic>-body.md`, without the slashes of branch names), never to a shared path like `$TMPDIR/pr-body.md`: parallel sessions overwrite it.

After creating the PR, update the deploy preview link in its description with the assigned PR number: `https://deploy-preview-<PR-NUMBER>--docusaurus-2.netlify.app/`. Include links to relevant preview pages in the template's Test links section so that reviewers can easily find them.

## Pushing to a PR

Before pushing new commits to a PR, bring the branch up to date: pull the commits others pushed to it (like the lint autofix commit), merge a freshly fetched `origin/main`, and resolve the conflicts if any. For a stacked PR, merge its lower PR branch instead.

```bash
git pull --rebase
git fetch origin main
git merge origin/main
git push
```

Merge instead of rebasing a pushed branch: PRs are squash-merged, so merge commits don't reach `main`, and the push needs no force. A force push breaks the other checkouts of the branch and the "changes since your last review" view.

- When asked to update a PR, bring it up to date without a force push.
- Before anything that needs a force push (rebasing, amending or dropping pushed commits…), ask for a confirmation and suggest an alternative without one. A request to rebase a pushed branch most likely means "update the PR": suggest a merge instead.

## Review suggestions

When a reviewer's GitHub suggestion (a `suggestion` code block in a review comment) shaped your change, applied as is or adapted, credit its author with the trailer GitHub's "Commit suggestion" button adds, getting the id with `gh api users/<login> --jq .id`:

```text
Co-authored-by: <name or login> <<id>+<login>@users.noreply.github.com>
```

Don't credit a suggestion that barely influenced the final change.

## Scope and stacked PRs

- Keep each PR strictly minimal: every hunk must be required by the PR. Put unrelated refactors and cleanups in another PR, stacked on top.
- Put the cleanups that make the later PRs of a stack smaller in a preliminary PR below them, even cleanups of code that was on `main` before the stack, instead of deferring them to the PR that would change that code.
- For a bug fix, start the stack with a PR that only reproduces the bug, once you have a [real reproduction](../verification/SKILL.md#bug-fixes). For a bug visible on the site, add a dogfood page (see [Dogfooding](../../../AGENTS.md#dogfooding)): its deploy preview and Argos show the bug, and the fix PR shows the fix as a visual diff. Otherwise, add tests capturing the current behavior.
- To stack a PR, create it with the lower PR branch as its base, then run `gh stack link <bottom-PR> <top-PR>` ([`gh-stack`](https://github.com/github/gh-stack) extension) from the checkout. Otherwise, GitHub doesn't show the stack, and the CI doesn't run on the upper PR.
- Linking doesn't trigger `argos.yml`: if the upper PR has the `Argos` label, remove and re-add it.
- After the bottom PR is merged, GitHub retargets the upper PR to `main`, and may also rebase and force-push it: `git fetch` it before working on it.
- When GitHub only retargeted it, the upper PR conflicts if the lower PR had commits it lacks. Don't rebase it: merge `origin/main`, keep `main`'s side of the conflict hunks that are the lower PR's code, then check that `git diff origin/main` only shows the upper PR's own change.

## Preliminary PRs

A preliminary PR lands part of a larger PR early. The goal is to land changes in layers of different risk levels: each preliminary PR must be entirely safe to merge alone, and reduce the review of the larger PR.

- Only extract hunks that are safe to merge alone and already in the form the larger PR ends with. Take them as verbatim as possible, so that they disappear from the larger PR's diff once merged.
- Never add an intermediate design, a compatibility layer or a different normalization that the larger PR will replace: refactoring in one direction now and in another later doubles the review instead of reducing it.
- Extract the safest parts first, one risk level per PR: type-only changes and pure refactors with a proof (like an identical compiled output), then tests capturing the current behavior, and behavior changes last.
- When a part only works alone by diverging from the larger PR (it depends on its breaking change, a dependency upgrade…), don't redesign it to fit. Before writing code, report what can be extracted, what can't, and why. Never mention a divergence only afterwards, as a decision to confirm.
- The code organization of the larger PR is not final: suggest changes to it when they make a layer easier to extract (like separating a refactor from the behavior change it is mixed with). The extracted hunks must still end up identical in both PRs.
- When a constraint of the request (like "no breaking change") conflicts with staying identical to the larger PR, ask the maintainer before choosing.
- When the safe remainder is only a few lines, say so, and let the maintainer choose between a tiny PR and none.
- In the description, compare each part to the larger PR: same, adapted (and why), or new. Reviewers must not have to diff the two PRs.

## Dependabot PRs

When a Dependabot PR needs more than the version bump to pass CI, don't push to its branch: open a dedicated PR with the bump and the fixes, then close the Dependabot PR with a comment linking it.

## Labels

- Give each PR exactly one `pr: <type>` label, picked from the existing labels (`gh label list --search "pr:"`). It categorizes the PR in the changelog. Use `pr: ignore` for changes too insignificant to appear in a user-facing changelog.
- Before calling a change breaking (`pr: breaking change` label, `## Breaking Changes` section), check what it breaks against the public API rules of [`AGENTS.md`](../../../AGENTS.md#linting--formatting): changes that only affect unsafe theme components or the behavior of `/internal` entry points are not breaking.
- If the PR can affect visual rendering (HTML markup, CSS, theme components…), also add the `Argos` label. It runs the visual regression tests (see `.github/workflows/argos.yml`).

## CI checks

After creating a PR or pushing new commits to it, check its CI status. Wait for the result with a single blocking command instead of polling in a loop:

```bash
gh pr checks <PR-NUMBER> --watch --fail-fast
```

It exits with `0` once all checks pass, or non-zero on the first failure. CI takes around 10 minutes, so run it in the background if your agent supports it. If it exits immediately with "no checks reported", the checks haven't registered yet: run it again. On failure, report the failing check and read its logs with `gh run view <RUN-ID> --log-failed`.

When the last commit of a PR branch is a `refactor: apply lint autofix` commit, the `lint-autofix.yml` workflow pushed it, and most CI jobs don't run on it properly (they wait for a manual approval). Pushing new commits on top runs them. If you have none to push, pull it, then push an empty commit so that all the CI jobs run:

```bash
git pull --ff-only
git commit --allow-empty -m "chore: trigger CI"
git push
```

Known flaky failure: the `Supply Chain - Site Template @canary` job often fails because canary releases are not published atomically. npm scans each package for malware, so they become available at different times. A failure with `ERR_PNPM_NO_MATCHING_VERSION` on a `@docusaurus/*` canary version is this known issue: ignore it. If the job fails for any other reason, in particular a third-party dependency blocked for a vulnerability or malware by one of the workflow's tools (sfw, pnpm…), report it and block the PR merge.

## Bot comments

Bots post comments on every PR: Lighthouse scores, Netlify deploy preview, Socket Security, and two build size reports (faster/slower). Don't report these comments in the conversation unless they show a clear problem or something suspicious (score drop, unexpected size increase, security alert…).

## Merging

- Never use auto-merge, including `gh pr merge --auto`. The repository doesn't use auto-merge, and `--auto` merges immediately when the PR is already mergeable.
- If CI checks are still running, wait for all of them to finish before merging (see [CI checks](#ci-checks)).
- If any CI check fails, report the failure and do not merge. The only exception is the known canary supply chain failure above.
- If the PR adds a package to `packages/`, it must exist on npm with Trusted Publishing configured before or right when the PR merges, or the next canary publishes no package at all. Ask the maintainer to follow [Add a new package](../../../admin/publish.md#add-a-new-package).
- `gh pr merge` refuses a PR that is part of a GitHub stack, even when all its lower PRs are merged: use the [asynchronous merge API](https://docs.github.com/rest/pulls/pulls#merge-a-pull-request-asynchronously). It is not auto-merge, and the rules above apply before calling it.
- That API also merges every open PR below it in the stack. List them first: the rules above apply to each of them, and the maintainer must have asked to merge them too.

```bash
gh api repos/meta/docusaurus/pulls/<PR-NUMBER> --jq .stack.number
gh api repos/meta/docusaurus/stacks/<STACK-NUMBER> --jq '.pull_requests[] | {number, state}'
gh api -X PUT repos/meta/docusaurus/pulls/<PR-NUMBER>/merge-async -f sha=<FULL-HEAD-SHA> -f merge_method=squash -f merge_action=direct_merge
# Answers `pending` with a `uuid`: read the result until its status is `merged`
gh api repos/meta/docusaurus/pulls/<PR-NUMBER>/merge-async/<UUID>
```
