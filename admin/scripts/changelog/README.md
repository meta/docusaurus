# Changelog script

`pnpm changelog --from <tag>` prints the changelog of the PRs merged since a tag, grouped by their `pr: ` label. We use it to [publish a release](../../publish.md).

It's a partial reimplementation of [`lerna-changelog`](https://github.com/lerna/lerna-changelog), which is unmaintained and [crashes](https://github.com/lerna/lerna-changelog/issues/416) on the PRs that GitHub hides, like those of suspended accounts. It only supports what our release workflow needs, and outputs the same format, because our website parses `CHANGELOG.md`.

See the [PR](https://github.com/meta/docusaurus/pull/13394) that introduced it for the details.
