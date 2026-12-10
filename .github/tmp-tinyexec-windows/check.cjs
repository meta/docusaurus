/* eslint-disable */
// TEMPORARY, DO NOT MERGE: see .github/workflows/tmp-tinyexec-windows.yml
const {execFile, execSync, spawnSync} = require('node:child_process');
const {promisify} = require('node:util');
const {pathToFileURL} = require('node:url');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repoDir = path.resolve(__dirname, '../..');
const isWindows = process.platform === 'win32';
const failures = [];

const {x, xSync} = require(
  require.resolve('tinyexec', {
    paths: [path.join(repoDir, 'packages/docusaurus')],
  }),
);
const git = require(
  path.join(repoDir, 'packages/docusaurus-utils/lib/vcs/gitUtils.js'),
);
const readme = path.join(repoDir, 'README.md');

async function main() {
  console.log(`platform=${process.platform} node=${process.version}`);
  printWhere('yarn');
  printWhere('git');

  console.log('\n# tinyexec, as the packages call it');
  await show('x("yarn", ["--version"])            ', () =>
    // Not from the monorepo, where Corepack refuses to run Yarn
    x('yarn', ['--version'], {
      nodeOptions: {cwd: os.tmpdir()},
      nodePath: false,
      throwOnError: true,
    }),
  );
  await show('x("git", ["--version"])             ', () =>
    x('git', ['--version'], {nodePath: false}),
  );

  console.log('\n# Built @docusaurus/utils gitUtils');
  const commitDate = await show('getFileCommitDate(README.md)        ', () =>
    git.getFileCommitDate(readme, {age: 'newest', includeAuthor: true}),
  );
  expect('getFileCommitDate returns an author', Boolean(commitDate?.author));
  expect(
    'isGitInsideWorktree(repo) is true',
    (await show('isGitInsideWorktree(repo)           ', () =>
      git.isGitInsideWorktree(repoDir),
    )) === true,
  );
  expect(
    'isGitInsideWorktree(tmpdir) is false',
    (await show('isGitInsideWorktree(tmpdir)         ', () =>
      git.isGitInsideWorktree(os.tmpdir()),
    )) === false,
  );
  await show('getGitRepoRoot(repo)                ', () =>
    git.getGitRepoRoot(repoDir),
  );
  await show('getGitRepoRoot(tmpdir)              ', () =>
    git.getGitRepoRoot(os.tmpdir()),
  );

  if (isWindows) {
    console.log('\n# Git only available as a git.cmd shim');
    await checkGitCmdShim(commitDate);
  }

  console.log('\n# Real "docusaurus deploy" of 20000 files, twice');
  checkDeploy();

  console.log('\n# Built @docusaurus/core update notifier, in a Yarn site');
  await runUpdateNotifierInYarnSite();

  console.log(
    failures.length
      ? `\nFAILED EXPECTATIONS:\n- ${failures.join('\n- ')}`
      : '\nAll expectations pass',
  );
  process.exitCode = failures.length ? 1 : 0;
}

async function checkGitCmdShim(expectedCommitDate) {
  const realGit = execSync('where git', {encoding: 'utf8'})
    .split(/\r?\n/)[0]
    .trim();
  const shimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-shim-'));
  fs.writeFileSync(
    path.join(shimDir, 'git.cmd'),
    `@echo off\r\n"${realGit}" %*\r\n`,
  );
  const originalPath = process.env.PATH;
  const pathWithoutGit = originalPath
    .split(path.delimiter)
    .filter((dir) => !fs.existsSync(path.join(dir, 'git.exe')));
  process.env.PATH = [shimDir, ...pathWithoutGit].join(path.delimiter);
  try {
    printWhere('git');
    await show('node execFile("git", ["--version"]) ', () =>
      promisify(execFile)('git', ['--version']),
    );
    await show('xSync("git", ["--version"])         ', () =>
      Promise.resolve(xSync('git', ['--version'], {nodePath: false})),
    );
    const commitDate = await show('getFileCommitDate(README.md)        ', () =>
      git.getFileCommitDate(readme, {age: 'newest', includeAuthor: true}),
    );
    expect(
      'getFileCommitDate is the same through git.cmd',
      JSON.stringify(commitDate) === JSON.stringify(expectedCommitDate),
    );
    const repoRoot = await show('getGitRepoRoot(repo)                ', () =>
      git.getGitRepoRoot(repoDir),
    );
    expect('getGitRepoRoot works through git.cmd', Boolean(repoRoot));
    const filesInfo = await show('getGitRepositoryFilesInfo(repo) size', () =>
      git.getGitRepositoryFilesInfo(repoDir).then((map) => map.size),
    );
    expect('getGitRepositoryFilesInfo works through git.cmd', filesInfo > 0);
  } finally {
    process.env.PATH = originalPath;
  }
}

function checkDeploy() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-'));
  const bareRepo = path.join(root, 'remotes/test-org/test-project.git');
  const siteDir = path.join(root, 'site');
  fs.mkdirSync(bareRepo, {recursive: true});
  fs.mkdirSync(siteDir);

  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
    GIT_USER: 'test',
    GIT_USER_NAME: 'Test',
    GIT_USER_EMAIL: 'test@example.com',
    // Deploys to the local bare repository instead of GitHub
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: `url.${pathToFileURL(path.join(root, 'remotes')).href}/.insteadOf`,
    GIT_CONFIG_VALUE_0: 'https://test@github.com/',
  };
  const run = (command, args, cwd) => {
    const result = spawnSync(command, args, {
      cwd,
      env,
      encoding: 'utf8',
      maxBuffer: Infinity,
    });
    if (result.status !== 0) {
      console.log(`${command} ${args.join(' ')} FAILED`, result.stderr);
    }
    return result;
  };

  run('git', ['init', '--bare', '-b', 'main', bareRepo], root);
  run('git', ['init', '-b', 'main'], siteDir);
  fs.writeFileSync(
    path.join(siteDir, 'docusaurus.config.js'),
    `module.exports = {
  title: 'Deploy test',
  url: 'https://example.com',
  baseUrl: '/',
  trailingSlash: false,
  organizationName: 'test-org',
  projectName: 'test-project',
};
`,
  );
  fs.writeFileSync(
    path.join(siteDir, 'package.json'),
    '{"name": "deploy-test", "version": "0.0.0", "private": true}',
  );
  fs.writeFileSync(path.join(siteDir, '.gitignore'), 'build\n');
  run('git', ['add', '--all'], siteDir);
  run('git', ['commit', '-m', 'Init site'], siteDir);
  run(
    'git',
    ['remote', 'add', 'origin', 'https://github.com/test-org/test-project.git'],
    siteDir,
  );
  run('git', ['push', pathToFileURL(bareRepo).href, 'main'], siteDir);

  for (let d = 0; d < 200; d++) {
    const dir = path.join(
      siteDir,
      `build/docs/category-${d}/some-long-doc-directory-name`,
    );
    fs.mkdirSync(dir, {recursive: true});
    for (let f = 0; f < 100; f++) {
      fs.writeFileSync(path.join(dir, `page-${f}-index.html`), 'v1');
    }
  }

  const deploy = (label) => {
    const result = run(
      process.execPath,
      [
        path.join(repoDir, 'packages/docusaurus/bin/docusaurus.mjs'),
        'deploy',
        '--skip-build',
        '--out-dir',
        'build',
      ],
      siteDir,
    );
    const output = `${result.stdout}${result.stderr}`;
    console.log(`${label}: exit=${result.status}`);
    console.log(
      output
        .split(/\r?\n/)
        .filter((line) => /code: |ERROR|Error|Website is live/.test(line))
        .map((line) => `  ${line.slice(0, 160)}`)
        .join('\n'),
    );
    expect(`${label} exits with 0`, result.status === 0);
  };

  deploy('1st deploy (no gh-pages branch yet)');
  fs.writeFileSync(
    path.join(
      siteDir,
      'build/docs/category-0/some-long-doc-directory-name/page-0-index.html',
    ),
    'changed',
  );
  deploy('2nd deploy (removes then re-adds the files)');

  const deployedFiles = run(
    'git',
    ['--git-dir', bareRepo, 'ls-tree', '-r', '--name-only', 'gh-pages'],
    root,
  ).stdout.trim();
  const deployedCount = deployedFiles ? deployedFiles.split('\n').length : 0;
  const changedFile = run(
    'git',
    [
      '--git-dir',
      bareRepo,
      'show',
      'gh-pages:docs/category-0/some-long-doc-directory-name/page-0-index.html',
    ],
    root,
  ).stdout;
  const commits = run(
    'git',
    ['--git-dir', bareRepo, 'rev-list', '--count', 'gh-pages'],
    root,
  ).stdout.trim();
  console.log(
    `gh-pages branch: ${deployedCount} files, ${commits} commits, changed file content=${JSON.stringify(changedFile)}`,
  );
  expect('20000 files are deployed', deployedCount === 20000);
  expect('the changed file is deployed', changedFile === 'changed');
}

// Calls the real notifyUpdate(), as bin/beforeCli.mjs does
async function runUpdateNotifierInYarnSite() {
  const siteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yarn-site-'));
  const cacheDir = path.join(siteDir, 'node_modules/.cache/docusaurus');
  fs.mkdirSync(cacheDir, {recursive: true});
  fs.writeFileSync(path.join(siteDir, 'yarn.lock'), '');
  fs.writeFileSync(
    path.join(cacheDir, 'update-notifier.json'),
    JSON.stringify({lastCheck: Date.now(), latestVersion: '99.0.0'}),
  );

  // The update notifier is disabled on CI and without a TTY
  delete process.env.CI;
  delete process.env.NODE_ENV;
  process.stdout.isTTY = true;
  process.chdir(siteDir);

  const logs = [];
  const originalWrite = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk, ...args) => {
    logs.push(String(chunk));
    return originalWrite(chunk, ...args);
  };
  const {notifyUpdate} = require(
    path.join(
      repoDir,
      'packages/docusaurus/lib/commands/utils/updateNotifier.js',
    ),
  );
  await show('notifyUpdate()                      ', () =>
    notifyUpdate({dependencies: {'@docusaurus/core': '4.0.0'}}),
  );
  process.stdout.write = originalWrite;
  expect(
    'the update notifier suggests a yarn command',
    /yarn (upgrade|up) @docusaurus\/core@latest/.test(logs.join('\n')),
  );
}

function printWhere(command) {
  const whereCommand = isWindows ? 'where' : 'which -a';
  try {
    const output = execSync(`${whereCommand} ${command}`, {encoding: 'utf8'});
    console.log(`${whereCommand} ${command}:\n${output.trim()}`);
  } catch (error) {
    console.log(`${whereCommand} ${command}: FAILED ${error.message}`);
  }
}

function expect(label, condition) {
  if (!condition) {
    failures.push(label);
  }
}

async function show(label, fn) {
  try {
    const result = await fn();
    console.log(label, 'RESOLVED', JSON.stringify(result?.stdout ?? result));
    return result;
  } catch (error) {
    console.log(
      label,
      'REJECTED',
      JSON.stringify({code: error.code, message: error.message}),
    );
    return undefined;
  }
}

main();
