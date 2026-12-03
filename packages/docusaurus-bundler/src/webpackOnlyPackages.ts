/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import logger from '@docusaurus/logger';

// Webpack-only packages are optional peer dependencies: sites using Rspack
// (the default) don't install them, sites using Webpack have to
// TODO Docusaurus v5: remove Webpack support

type WebpackOnlyPackage = {
  name: string;
  // Completes the sentence "Docusaurus needs the package to ... with Webpack"
  purpose: string;
};

export async function importWebpackOnlyPackage<Module>({
  importPackage,
  ...webpackOnlyPackage
}: WebpackOnlyPackage & {
  importPackage: () => Promise<Module>;
}): Promise<Module> {
  try {
    return await importPackage();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ERR_MODULE_NOT_FOUND') {
      throw error;
    }
    throw createMissingWebpackOnlyPackageError({
      ...webpackOnlyPackage,
      cause: error,
    });
  }
}

export function createMissingWebpackOnlyPackageError({
  name,
  purpose,
  cause,
}: WebpackOnlyPackage & {cause: unknown}): Error {
  return new Error(
    logger.interpolate`Docusaurus needs the name=${name} package to ${purpose} with Webpack, but it is not installed.
Your site uses the deprecated Webpack bundler because of the code=${'webpack'} site config. You can either:
- add name=${name} to your site dependencies, for example with code=${`npm install ${name}`}
- remove the code=${'webpack'} site config, to use the default Rspack bundler that doesn't need it`,
    {cause},
  );
}
