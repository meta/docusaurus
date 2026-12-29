/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// @ts-check

import path from 'node:path';
import {createRequire} from 'node:module';
import {logger} from '@docusaurus/logger';
import semver from 'semver';
import {notifyUpdate} from '../lib/commands/utils/updateNotifier.js';

const packageJson = /** @type {typeof import("../package.json")} */ (
  createRequire(import.meta.url)('../package.json')
);
/** @type {Record<string, any>} */
let sitePkg;
try {
  sitePkg = createRequire(path.resolve('package.json'))('./package.json');
} catch {
  logger.warn`path=${'package.json'} file not found at CWD: path=${process.cwd()}.`;
  logger.info`This is non-critical, but could lead to undesired behavior downstream. Docusaurus assumes that path=${'package.json'} exists at CWD, because it's where the package manager looks up the script at. A common reason is because you have changed directory in the script. Instead of writing code=${'"start": "cd website && docusaurus start"'}, consider using the code=${'[siteDir]'} argument: code=${'"start": "docusaurus start website"'}.`;
  sitePkg = {};
}

const {
  engines: {node: requiredNodeVersion, bun: requiredBunVersion},
} = packageJson;

export default async function beforeCli() {
  await notifyUpdate(sitePkg);

  // Bun reports an older Node.js version than our requirement, like v26.12.1
  // See https://github.com/meta/docusaurus/pull/13024
  const bunVersion = process.versions.bun;
  const isBun = bunVersion !== undefined;
  const runtime = isBun
    ? {
        name: 'Bun',
        version: bunVersion,
        requiredVersion: requiredBunVersion,
      }
    : {
        name: 'Node.js',
        version: process.version,
        requiredVersion: requiredNodeVersion,
      };

  // Notify user if the runtime version needs to be updated
  if (!semver.satisfies(runtime.version, runtime.requiredVersion)) {
    logger.error(`Minimum ${runtime.name} version not met :(`);
    logger.info`You are using ${runtime.name} number=${runtime.version}, Requirement: ${runtime.name} number=${runtime.requiredVersion}.`;
    process.exit(1);
  }
}
