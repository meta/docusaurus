/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from 'node:path';
import {execa} from 'execa';
import semver from 'semver';
import updateNotifier from 'update-notifier';
import boxen, {type Options as BoxenOptions} from 'boxen';
import {logger} from '@docusaurus/logger';
import {pathExists} from '@docusaurus/fs';
import {DOCUSAURUS_VERSION} from '@docusaurus/utils';

type SitePackageJson = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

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

    const boxenOptions: BoxenOptions = {
      padding: 1,
      margin: 1,
      align: 'center',
      borderColor: 'yellow',
      borderStyle: {
        topLeft: ' ',
        topRight: ' ',
        bottomLeft: ' ',
        bottomRight: ' ',
        top: '-',
        bottom: '-',
        left: ' ',
        right: ' ',
      },
    };

    const docusaurusUpdateMessage = boxen(
      `Update available ${logger.dim(DOCUSAURUS_VERSION)} → ${logger.green(
        latestVersion,
      )}

  To upgrade Docusaurus packages with the latest version, run the following command:
  ${logger.code(upgradeCommand)}`,
      boxenOptions,
    );

    console.log(docusaurusUpdateMessage);
  }
}

function isUpdateNotifierDisabled(): boolean {
  // We don't want to display update message for canary releases.
  // See https://github.com/meta/docusaurus/issues/5378
  const isCanary = DOCUSAURUS_VERSION.startsWith('0.0.0');
  return (
    isCanary ||
    'NO_UPDATE_NOTIFIER' in process.env ||
    process.env.NODE_ENV === 'test'
  );
}

/**
 * Note: this is a 2-step process to avoid delaying cli usage by awaiting a
 * response:
 * - 1st run: trigger background job to check releases + store result
 * - 2nd run: display potential update to users
 *
 * cache data is stored in `~/.config/configstore/update-notifier-@docusaurus`
 */
async function getLatestVersion(): Promise<string | undefined> {
  const notifier = updateNotifier({
    pkg: {
      name: '@docusaurus/core',
      version: DOCUSAURUS_VERSION,
    },
    // Check is in background so it's fine to use a small value like 1h
    // Use 0 for debugging
    updateCheckInterval: 1000 * 60 * 60,
  });

  // Hacky way to ensure we check for updates on first run
  // Note: the notification will only happen in the 2nd run
  // See https://github.com/yeoman/update-notifier/issues/209
  try {
    // Note: notifier.config is undefined when the notifier is disabled
    const lastUpdateCheck = notifier.config?.get('lastUpdateCheck');
    if (
      notifier.config &&
      typeof lastUpdateCheck === 'number' &&
      Date.now() - lastUpdateCheck < 50
    ) {
      notifier.config.set('lastUpdateCheck', 0);
      notifier.check();
    }
  } catch (err) {
    // Do not stop cli if this fails, see https://github.com/meta/docusaurus/issues/5400
    logger.error(err);
  }

  if (
    notifier.config &&
    notifier.update &&
    semver.lt(notifier.update.current, notifier.update.latest)
  ) {
    // Because notifier clears cached data after reading it, leading to notifier
    // not consistently displaying the update.
    // See https://github.com/yeoman/update-notifier/issues/209
    notifier.config.set('update', notifier.update);
    return notifier.update.latest;
  }

  return undefined;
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
