/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {importWebpackOnlyPackage} from '../webpackOnlyPackages';

const WebpackOnlyPackage = {
  name: 'some-webpack-plugin',
  purpose: 'do something',
};

// Not inlined in import(): TypeScript would report the missing module
const NotInstalledPackage = 'package-that-is-not-installed';

describe('importWebpackOnlyPackage', () => {
  it('returns the imported package', async () => {
    await expect(
      importWebpackOnlyPackage({
        ...WebpackOnlyPackage,
        importPackage: async () => 'package',
      }),
    ).resolves.toBe('package');
  });

  it('throws an actionable error when the package is not installed', async () => {
    const error = await importWebpackOnlyPackage({
      ...WebpackOnlyPackage,
      importPackage: () => import(NotInstalledPackage),
    }).catch((e: unknown) => e as Error);

    expect(error.message).toMatchInlineSnapshot(`
      "Docusaurus needs the some-webpack-plugin package to do something with Webpack, but it is not installed.
      Your site uses the deprecated Webpack bundler because of the \`webpack\` site config. You can either:
      - add some-webpack-plugin to your site dependencies, for example with \`npm install some-webpack-plugin\`
      - remove the \`webpack\` site config, to use the default Rspack bundler that doesn't need it"
    `);
    expect((error.cause as NodeJS.ErrnoException).code).toBe(
      'ERR_MODULE_NOT_FOUND',
    );
  });

  it('rethrows the other import errors', async () => {
    const importError = new Error('The package fails to load');
    await expect(
      importWebpackOnlyPackage({
        ...WebpackOnlyPackage,
        importPackage: () => Promise.reject(importError),
      }),
    ).rejects.toBe(importError);
  });
});
