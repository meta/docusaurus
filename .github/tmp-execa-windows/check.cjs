/* eslint-disable */
// TEMPORARY, DO NOT MERGE: see .github/workflows/tmp-execa-windows.yml
const {exec, execFile, execSync} = require('node:child_process');
const {promisify} = require('node:util');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repoDir = path.resolve(__dirname, '../..');

async function main() {
  console.log(`platform=${process.platform} node=${process.version}`);
  printWhere('yarn');
  printWhere('git');

  console.log('\n# Node.js APIs');
  await show('execFile("yarn", ["--version"])     ', () =>
    promisify(execFile)('yarn', ['--version']),
  );
  await show('execFile("yarn.cmd", ["--version"]) ', () =>
    promisify(execFile)('yarn.cmd', ['--version']),
  );
  await show('exec("yarn --version")              ', () =>
    promisify(exec)('yarn --version'),
  );
  await show('execFile("git", ["--version"])      ', () =>
    promisify(execFile)('git', ['--version']),
  );

  console.log('\n# Built @docusaurus/utils gitUtils');
  const git = require(
    path.join(repoDir, 'packages/docusaurus-utils/lib/vcs/gitUtils.js'),
  );
  const readme = path.join(repoDir, 'README.md');
  await show('getFileCommitDate(README.md)        ', () =>
    git.getFileCommitDate(readme, {age: 'newest', includeAuthor: true}),
  );
  await show('isGitInsideWorktree(repo)           ', () =>
    git.isGitInsideWorktree(repoDir),
  );
  await show('isGitInsideWorktree(tmpdir)         ', () =>
    git.isGitInsideWorktree(os.tmpdir()),
  );
  await show('getGitRepoRoot(repo)                ', () =>
    git.getGitRepoRoot(repoDir),
  );
  await show('getGitRepoRoot(tmpdir)              ', () =>
    git.getGitRepoRoot(os.tmpdir()),
  );

  console.log('\n# Built @docusaurus/core update notifier, in a Yarn site');
  await runUpdateNotifierInYarnSite();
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

  const {notifyUpdate} = require(
    path.join(
      repoDir,
      'packages/docusaurus/lib/commands/utils/updateNotifier.js',
    ),
  );
  await show('notifyUpdate()                      ', () =>
    notifyUpdate({dependencies: {'@docusaurus/core': '4.0.0'}}),
  );
}

function printWhere(command) {
  const whereCommand = process.platform === 'win32' ? 'where' : 'which -a';
  try {
    const output = execSync(`${whereCommand} ${command}`, {encoding: 'utf8'});
    console.log(`${whereCommand} ${command}:\n${output.trim()}`);
  } catch (error) {
    console.log(`${whereCommand} ${command}: FAILED ${error.message}`);
  }
}

async function show(label, fn) {
  try {
    const result = await fn();
    console.log(label, 'RESOLVED', JSON.stringify(result?.stdout ?? result));
  } catch (error) {
    console.log(
      label,
      'REJECTED',
      JSON.stringify({code: error.code, message: error.message}),
    );
  }
}

main();
