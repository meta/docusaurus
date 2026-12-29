/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// See https://github.com/meta/docusaurus/pull/13394

import {parseArgs} from 'node:util';
import {x} from 'tinyexec';

const CategoryTitles: {[label: string]: string | null} = {
  'pr: breaking change': ':boom: Breaking Change',
  'pr: new feature': ':rocket: New Feature',
  'pr: bug fix': ':bug: Bug Fix',
  'pr: performance': ':zap: Performance',
  'pr: polish': ':nail_care: Polish',
  'pr: documentation': ':memo: Documentation',
  'pr: dependencies': ':robot: Dependencies',
  'pr: maintenance': ':wrench: Maintenance',
  'pr: translations': ':globe_with_meridians: Translations',
  // Left out of the changelog
  'pr: ignore': null,
  'pr: showcase': null,
};

const PullRequestsPerQuery = 100;

type Commit = {subject: string; files: string[]};

type Author = {
  __typename: string;
  login: string;
  url: string;
  name?: string | null;
};

export type PullRequest = {
  number: number;
  title: string;
  url: string;
  author: Author | null;
  labels: {nodes: {name: string}[]};
};

type GraphQLResponse = {
  data?: {repository: {[alias: string]: PullRequest | null} | null} | null;
  errors?: {type?: string; message: string}[];
};

type Change = {pullRequest: PullRequest; packages: string[]};

if (import.meta.main) {
  await main();
}

async function main() {
  const commits = parseGitLog(await readGitLogSince(readFromOption()));
  const pullRequests = await fetchPullRequests(commits);

  const skippedCommits = commits.filter(
    (commit) => !findPullRequest(commit, pullRequests),
  );
  skippedCommits.forEach((commit) => {
    console.warn(`Skipped, no PR found on GitHub: ${commit.subject}`);
  });

  console.log(renderChangelog({commits, pullRequests, date: new Date()}));
}

function readFromOption(): string {
  const {values} = parseArgs({options: {from: {type: 'string'}}});
  if (!values.from) {
    throw new Error('Usage: pnpm changelog --from <tag>');
  }
  return values.from;
}

async function readGitLogSince(from: string): Promise<string> {
  return run('git', [
    'log',
    '--name-only',
    '--format=commit: %s',
    `${from}..HEAD`,
  ]);
}

export function parseGitLog(log: string): Commit[] {
  return log
    .split(/^commit: /m)
    .slice(1)
    .map((commit) => {
      const [subject = '', ...files] = commit.trim().split(/\n+/);
      return {subject, files};
    });
}

async function fetchPullRequests(commits: Commit[]): Promise<PullRequest[]> {
  const token = (await run('gh', ['auth', 'token'])).trim();
  const numbers = commits
    .map(getPullRequestNumber)
    .filter((number) => number !== undefined);

  const pullRequests: PullRequest[] = [];
  for (let i = 0; i < numbers.length; i += PullRequestsPerQuery) {
    const batch = numbers.slice(i, i + PullRequestsPerQuery);
    pullRequests.push(...(await fetchPullRequestsBatch(batch, token)));
  }
  return pullRequests;
}

async function fetchPullRequestsBatch(
  numbers: number[],
  token: string,
): Promise<PullRequest[]> {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {Authorization: `Bearer ${token}`},
    body: JSON.stringify({query: createPullRequestsQuery(numbers)}),
  });
  return parsePullRequests(response);
}

export async function parsePullRequests(
  response: Response,
): Promise<PullRequest[]> {
  if (!response.ok) {
    // GitHub can respond with a long HTML page
    const body = (await response.text()).slice(0, 500);
    throw new Error(
      `GitHub API responded with HTTP ${response.status}:\n${body}`,
    );
  }

  const {data, errors = []} = (await response.json()) as GraphQLResponse;
  // GitHub hides the PRs of suspended accounts, even merged ones
  const unexpectedErrors = errors.filter(({type}) => type !== 'NOT_FOUND');
  if (!data?.repository || unexpectedErrors.length > 0) {
    throw new Error(
      `GitHub API responded with errors:\n${JSON.stringify(errors, null, 2)}`,
    );
  }
  return Object.values(data.repository).filter((pr) => pr !== null);
}

function createPullRequestsQuery(numbers: number[]): string {
  const fields = numbers.map(
    (number) => `
      pr${number}: pullRequest(number: ${number}) {
        number
        title
        url
        author { __typename login url ... on User { name } }
        labels(first: 20) { nodes { name } }
      }`,
  );
  return `{ repository(owner: "meta", name: "docusaurus") { ${fields.join('')} } }`;
}

function checkLabels(pullRequests: PullRequest[]) {
  const invalidPullRequests = pullRequests.filter((pullRequest) => {
    const labels = getChangelogLabels(pullRequest);
    return (
      labels.length === 0 || labels.some((label) => !(label in CategoryTitles))
    );
  });
  if (invalidPullRequests.length > 0) {
    throw new Error(renderInvalidLabelsMessage(invalidPullRequests));
  }
}

function getChangelogLabels({labels}: PullRequest): string[] {
  return labels.nodes
    .map(({name}) => name)
    .filter((name) => name.startsWith('pr: '));
}

function renderInvalidLabelsMessage(pullRequests: PullRequest[]): string {
  const items = pullRequests.map((pullRequest) => {
    const labels = getChangelogLabels(pullRequest).join(', ') || 'no label';
    return `- ${pullRequest.url} ${pullRequest.title} (${labels})`;
  });
  return `These merged PRs have no "pr: " label, or one that the changelog doesn't know:

${items.join('\n')}

To fix it:
1. Read each PR, and suggest a label for it to the maintainer, following the "Labels" section of .agents/skills/pull-requests/SKILL.md
2. Once the maintainer agrees, run: gh pr edit <url> --add-label "<label>" (and --remove-label "<label>" for an unknown one)
3. Generate the changelog again

Known labels:
${Object.keys(CategoryTitles)
  .map((label) => `- ${label}`)
  .join('\n')}

To support a new label, add it to CategoryTitles in admin/scripts/generateChangelog.ts`;
}

function getChanges(commits: Commit[], pullRequests: PullRequest[]): Change[] {
  return commits.flatMap((commit) => {
    const pullRequest = findPullRequest(commit, pullRequests);
    return pullRequest
      ? [{pullRequest, packages: getPackages(commit.files)}]
      : [];
  });
}

function findPullRequest(commit: Commit, pullRequests: PullRequest[]) {
  const number = getPullRequestNumber(commit);
  return pullRequests.find((pullRequest) => pullRequest.number === number);
}

function getPullRequestNumber({subject}: Commit): number | undefined {
  const number = subject.match(/\(#(?<number>\d+)\)$/)?.groups?.number;
  return number ? Number(number) : undefined;
}

function getPackages(files: string[]): string[] {
  const packages = files
    .map((file) => file.match(/^packages\/(?<name>[^/]+)\//)?.groups?.name)
    .filter((name) => name !== undefined);
  return [...new Set(packages)];
}

export function renderChangelog({
  commits,
  pullRequests,
  date,
}: {
  commits: Commit[];
  pullRequests: PullRequest[];
  date: Date;
}): string {
  checkLabels(pullRequests);
  const changes = getChanges(commits, pullRequests);
  const categories = Object.entries(CategoryTitles).map(([label, title]) =>
    title ? renderCategory(title, filterByLabel(changes, label)) : '',
  );
  const heading = `## Unreleased (${date.toISOString().slice(0, 10)})`;
  return [heading, ...categories, renderCommitters(changes)]
    .filter((section) => section !== '')
    .join('\n\n');
}

function filterByLabel(changes: Change[], label: string): Change[] {
  return changes.filter(({pullRequest}) =>
    pullRequest.labels.nodes.some(({name}) => name === label),
  );
}

function renderCategory(title: string, changes: Change[]): string {
  if (changes.length === 0) {
    return '';
  }
  const hasPackages = changes.some(({packages}) => packages.length > 0);
  const items = hasPackages
    ? renderChangesByPackages(changes)
    : changes.map((change) => `- ${renderPullRequest(change)}`);
  return `#### ${title}\n\n${items.join('\n')}`;
}

function renderChangesByPackages(changes: Change[]): string[] {
  const changesByPackages = Map.groupBy(changes, renderPackages);
  return [...changesByPackages].flatMap(([packages, packageChanges]) => [
    `- ${packages}`,
    ...packageChanges.map((change) => `  - ${renderPullRequest(change)}`),
  ]);
}

function renderPackages({packages}: Change): string {
  return packages.map((name) => `\`${name}\``).join(', ') || 'Other';
}

function renderPullRequest({pullRequest}: Change): string {
  const {number, title, url, author} = pullRequest;
  const credit = author ? ` (${renderAuthorLink(author)})` : '';
  return `[#${number}](${url}) ${title}${credit}`;
}

// The website changelog plugin parses this section
function renderCommitters(changes: Change[]): string {
  const committers = changes
    .map(({pullRequest}) => pullRequest.author)
    .filter((author) => author !== null)
    .filter((author) => author.__typename === 'User')
    .map((author) => `- ${renderCommitter(author)}`);
  const items = [...new Set(committers)].sort();
  return items.length > 0
    ? `#### Committers: ${items.length}\n\n${items.join('\n')}`
    : '';
}

function renderCommitter(author: Author): string {
  const link = renderAuthorLink(author);
  return author.name ? `${author.name} (${link})` : link;
}

function renderAuthorLink({__typename, login, url}: Author): string {
  const suffix = __typename === 'Bot' ? '[bot]' : '';
  return `[@${login}${suffix}](${url})`;
}

async function run(command: string, args: string[]): Promise<string> {
  const {stdout} = await x(command, args, {
    nodeOptions: {stdio: ['pipe', 'pipe', 'inherit']},
    throwOnError: true,
  });
  return stdout;
}
