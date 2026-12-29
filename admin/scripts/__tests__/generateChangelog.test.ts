/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  parseGitLog,
  parsePullRequests,
  renderChangelog,
  type PullRequest,
} from '../generateChangelog';

const FixturesDir = path.join(
  import.meta.dirname,
  '__fixtures__/generateChangelog',
);

const date = new Date('2026-12-29T12:00:00Z');

async function readFixture(fileName: string) {
  return fs.readFile(path.join(FixturesDir, fileName), 'utf8');
}

function createPullRequest({
  number,
  author = null,
  labels = ['pr: new feature'],
}: Pick<PullRequest, 'number'> & {
  author?: PullRequest['author'];
  labels?: string[];
}): PullRequest {
  return {
    number,
    title: `Feature ${number}`,
    url: `https://github.com/meta/docusaurus/pull/${number}`,
    author,
    labels: {nodes: labels.map((name) => ({name}))},
  };
}

describe('generateChangelog', () => {
  // Real Git log and GitHub response, where PR 12038 is hidden by GitHub
  it('renders the changelog of real commits', async () => {
    const commits = parseGitLog(await readFixture('git-log.txt'));
    const pullRequests = parsePullRequests(
      JSON.parse(await readFixture('pull-requests.json')),
    );

    expect(renderChangelog({commits, pullRequests, date}))
      .toMatchInlineSnapshot(`
      "## Unreleased (2026-12-29)

      #### :boom: Breaking Change

      - \`docusaurus-plugin-content-docs\`, \`docusaurus-remark-plugin-npm2yarn\`, \`docusaurus-utils\`, \`docusaurus\`
        - [#12045](https://github.com/meta/docusaurus/pull/12045) feat(core): upgrade Jiti to v2 ([@slorber](https://github.com/slorber))

      #### :bug: Bug Fix

      - \`docusaurus-faster\`
        - [#12055](https://github.com/meta/docusaurus/pull/12055) fix(bundler): do not import \`@swc/html\`, fix StackBlitz playground ([@slorber](https://github.com/slorber))
      - \`docusaurus-utils\`
        - [#12028](https://github.com/meta/docusaurus/pull/12028) fix(utils): Make execa usage consistent in git utils ([@zpao](https://github.com/zpao))

      #### :robot: Dependencies

      - Other
        - [#12040](https://github.com/meta/docusaurus/pull/12040) chore(deps): bump webpack-dev-server from 5.2.3 to 5.2.4 ([@dependabot[bot]](https://github.com/apps/dependabot))
        - [#12041](https://github.com/meta/docusaurus/pull/12041) chore(deps): bump ws from 7.5.10 to 8.20.1 ([@dependabot[bot]](https://github.com/apps/dependabot))
      - \`docusaurus-utils\`
        - [#11987](https://github.com/meta/docusaurus/pull/11987) chore(deps): bump github-slugger, remove useless \`@types/github-slugger\` ([@dependabot[bot]](https://github.com/apps/dependabot))

      #### :wrench: Maintenance

      - \`docusaurus-plugin-content-docs\`, \`docusaurus-remark-plugin-npm2yarn\`, \`docusaurus-utils\`, \`docusaurus\`
        - [#12045](https://github.com/meta/docusaurus/pull/12045) feat(core): upgrade Jiti to v2 ([@slorber](https://github.com/slorber))

      #### Committers: 3

      - Atharv Mohite ([@atharv96k](https://github.com/atharv96k))
      - Paul O’Shannessy ([@zpao](https://github.com/zpao))
      - Sébastien Lorber ([@slorber](https://github.com/slorber))"
    `);
  });

  it('ignores commits without a PR number at the end of their subject', () => {
    const commits = [
      {subject: 'v3.10.0', files: []},
      {subject: 'revert (#1) for now', files: []},
    ];
    const pullRequests = [createPullRequest({number: 1})];

    expect(renderChangelog({commits, pullRequests, date})).toBe(
      '## Unreleased (2026-12-29)',
    );
  });

  it('renders PRs whose author has no name or a deleted account', () => {
    const commits = [
      {subject: 'feature 1 (#1)', files: []},
      {subject: 'feature 2 (#2)', files: []},
    ];
    const pullRequests = [
      createPullRequest({
        number: 1,
        author: {
          __typename: 'User',
          login: 'someone',
          url: 'https://github.com/someone',
          name: null,
        },
      }),
      createPullRequest({number: 2, author: null}),
    ];

    expect(renderChangelog({commits, pullRequests, date}))
      .toMatchInlineSnapshot(`
        "## Unreleased (2026-12-29)

        #### :rocket: New Feature

        - [#1](https://github.com/meta/docusaurus/pull/1) Feature 1 ([@someone](https://github.com/someone))
        - [#2](https://github.com/meta/docusaurus/pull/2) Feature 2

        #### Committers: 1

        - [@someone](https://github.com/someone)"
      `);
  });

  it('groups PRs by package, ignoring the files outside packages', () => {
    const commits = [
      {
        subject: 'feature 1 (#1)',
        files: ['website/docs/cli.mdx', 'packages/docusaurus/src/index.ts'],
      },
      {subject: 'feature 2 (#2)', files: ['packages/README.md']},
    ];
    const pullRequests = [
      createPullRequest({number: 1}),
      createPullRequest({number: 2}),
    ];

    expect(renderChangelog({commits, pullRequests, date}))
      .toMatchInlineSnapshot(`
      "## Unreleased (2026-12-29)

      #### :rocket: New Feature

      - \`docusaurus\`
        - [#1](https://github.com/meta/docusaurus/pull/1) Feature 1
      - Other
        - [#2](https://github.com/meta/docusaurus/pull/2) Feature 2"
    `);
  });

  it('throws for unknown "pr: " labels', () => {
    const pullRequests = [
      createPullRequest({number: 1, labels: ['CLA Signed', 'pr: ignore']}),
      createPullRequest({number: 2, labels: ['pr: bug fix', 'pr: unknown']}),
      createPullRequest({number: 3, labels: ['pr: internal']}),
    ];

    expect(() => renderChangelog({commits: [], pullRequests, date}))
      .toThrowErrorMatchingInlineSnapshot(`
      [Error: Unknown PR labels, add them to CategoryTitles:
      - "pr: unknown" on https://github.com/meta/docusaurus/pull/2
      - "pr: internal" on https://github.com/meta/docusaurus/pull/3]
    `);
  });

  it('throws GitHub API errors other than missing PRs', () => {
    expect(() =>
      parsePullRequests({message: 'Bad credentials'}),
    ).toThrowErrorMatchingInlineSnapshot(
      `[Error: GitHub API error: {"message":"Bad credentials"}]`,
    );

    expect(() =>
      parsePullRequests({
        data: {repository: {pr1: null, pr2: null}},
        errors: [
          {type: 'NOT_FOUND', message: 'Could not resolve to a PullRequest'},
          {type: 'RATE_LIMITED', message: 'API rate limit exceeded'},
        ],
      }),
    ).toThrowErrorMatchingInlineSnapshot(
      `[Error: GitHub API error: {"errors":[{"type":"NOT_FOUND","message":"Could not resolve to a PullRequest"},{"type":"RATE_LIMITED","message":"API rate limit exceeded"}]}]`,
    );
  });
});
