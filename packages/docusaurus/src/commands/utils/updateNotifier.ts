/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from 'node:path';
import {spawn} from 'node:child_process';
import {x} from 'tinyexec';
import semver from 'semver';
import {logger} from '@docusaurus/logger';
import {pathExists, readJSON} from '@docusaurus/fs';
import {DOCUSAURUS_VERSION} from '@docusaurus/utils';

type SitePackageJson = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

export type UpdateCheckCache = {lastCheck: number; latestVersion: string};

const CheckIntervalMs = 24 * 60 * 60 * 1000;

// Next to the bundler cache, so that `docusaurus clear` removes it
const CacheFilePath = path.resolve(
  process.versions.pnp ? '.yarn/.cache' : 'node_modules/.cache',
  'docusaurus/update-notifier.json',
);

/**
 * Notify user if `@docusaurus` packages are outdated
 */
export async function notifyUpdate(sitePkg: SitePackageJson): Promise<void> {
  if (isUpdateNotifierDisabled()) {
    return;
  }

  const latestVersion = await getLatestVersion();
  if (latestVersion && semver.gt(latestVersion, DOCUSAURUS_VERSION)) {
    const upgradeCommand = await getUpgradeCommand(sitePkg);
    logger.info`Update available ${logger.dim(
      DOCUSAURUS_VERSION,
    )} → ${logger.green(latestVersion)}

To upgrade Docusaurus packages with the latest version, run the following command:
code=${upgradeCommand}`;
    logger.newLine();
  }
}

function isUpdateNotifierDisabled(): boolean {
  // We don't want to display update message for canary releases.
  // See https://github.com/meta/docusaurus/issues/5378
  const isCanary = DOCUSAURUS_VERSION.includes('-canary-');
  return (
    isCanary ||
    'NO_UPDATE_NOTIFIER' in process.env ||
    process.env.NODE_ENV === 'test' ||
    Boolean(process.env.CI) ||
    !process.stdout.isTTY
  );
}

/**
 * Note: this is a 2-step process to avoid delaying cli usage by awaiting a
 * response:
 * - 1st run: trigger background job to check releases + store result
 * - 2nd run: display potential update to users
 *
 * cache data is stored in `node_modules/.cache/docusaurus/update-notifier.json`
 */
async function getLatestVersion(): Promise<string | undefined> {
  const cache = await readCache();
  if (!cache || Date.now() - cache.lastCheck > CheckIntervalMs) {
    checkLatestVersionInBackground();
  }
  return cache?.latestVersion;
}

async function readCache(): Promise<UpdateCheckCache | undefined> {
  try {
    const cache = (await readJSON(CacheFilePath)) as UpdateCheckCache;
    return semver.valid(cache.latestVersion) ? cache : undefined;
  } catch {
    return undefined;
  }
}

// Not in-process: a fetch() blocked by a firewall keeps the CLI process alive
// until the 10s connect timeout, even once aborted
function checkLatestVersionInBackground(): void {
  spawn(
    process.execPath,
    [path.join(__dirname, 'updateNotifierCheck.js'), CacheFilePath],
    {detached: true, stdio: 'ignore'},
  ).unref();
}

async function getUpgradeCommand(sitePkg: SitePackageJson): Promise<string> {
  const siteDocusaurusPackagesForUpdate = Object.keys({
    ...sitePkg.dependencies,
    ...sitePkg.devDependencies,
  })
    .filter((p) => p.startsWith('@docusaurus'))
    .map((p) => p.concat('@latest'))
    .join(' ');

  const yarnVersion = await getYarnVersion();
  if (!yarnVersion) {
    return `npm i ${siteDocusaurusPackagesForUpdate}`;
  }
  return yarnVersion >= 2
    ? `yarn up ${siteDocusaurusPackagesForUpdate}`
    : `yarn upgrade ${siteDocusaurusPackagesForUpdate}`;
}

async function getYarnVersion(): Promise<number | undefined> {
  if (!(await pathExists(path.resolve('yarn.lock')))) {
    return undefined;
  }

  const yarnVersionOutput = await getYarnVersionOutput();
  const majorVersion = parseInt(
    yarnVersionOutput?.trim().split('.')[0] ?? '',
    10,
  );
  if (!Number.isNaN(majorVersion)) {
    return majorVersion;
  }

  return undefined;
}

async function getYarnVersionOutput(): Promise<string | undefined> {
  try {
    const yarnVersionResult = await x('yarn', ['--version']);
    return yarnVersionResult.stdout;
  } catch {
    // Yarn can be missing, even with a yarn.lock file
    return undefined;
  }
}
