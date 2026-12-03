/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {execa} from 'execa';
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

const CacheFilePath = path.join(
  process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'),
  'docusaurus',
  'update-notifier.json',
);

/**
 * Notifies the user when a newer Docusaurus version is available.
 *
 * To never delay the CLI, the registry is checked in the background, at most
 * once a day, and the result is only displayed by the next runs.
 */
export async function notifyUpdate(sitePkg: SitePackageJson): Promise<void> {
  if (isUpdateNotifierDisabled()) {
    return;
  }

  const cache = await readCache();
  if (!cache || Date.now() - cache.lastCheck > CheckIntervalMs) {
    checkLatestVersionInBackground();
  }

  if (cache && semver.gt(cache.latestVersion, DOCUSAURUS_VERSION)) {
    const upgradeCommand = await getUpgradeCommand(sitePkg);
    logger.info`Docusaurus update available: ${logger.dim(
      DOCUSAURUS_VERSION,
    )} → ${logger.green(cache.latestVersion)}
To upgrade Docusaurus packages to the latest version, run the following command:
code=${upgradeCommand}`;
    logger.newLine();
  }
}

function isUpdateNotifierDisabled(): boolean {
  // See https://github.com/meta/docusaurus/issues/5378
  const isCanary = DOCUSAURUS_VERSION.includes('-canary-');
  return (
    'NO_UPDATE_NOTIFIER' in process.env ||
    process.env.NODE_ENV === 'test' ||
    !process.stdout.isTTY ||
    isInCI() ||
    isCanary
  );
}

// Same rules as https://github.com/sindresorhus/is-in-ci
function isInCI(): boolean {
  const {env} = process;
  if (env.CI === '0' || env.CI === 'false') {
    return false;
  }
  return (
    'CI' in env ||
    'CONTINUOUS_INTEGRATION' in env ||
    Object.keys(env).some((key) => key.startsWith('CI_'))
  );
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

  const yarnVersionResult = await execa`yarn --version`;
  const majorVersion = parseInt(
    yarnVersionResult.stdout?.trim().split('.')[0] ?? '',
    10,
  );
  if (!Number.isNaN(majorVersion)) {
    return majorVersion;
  }

  return undefined;
}
