/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import pluginPWA from '../index';
import type {LoadContext} from '@docusaurus/types';
import type {PluginOptions} from '@docusaurus/plugin-pwa';

function createContext(router: 'browser' | 'hash'): LoadContext {
  return {
    outDir: '/build',
    baseUrl: '/',
    i18n: {currentLocale: 'en'},
    // eslint-disable-next-line camelcase
    siteConfig: {future: {experimental_router: router}},
  } as LoadContext;
}

const options = {swRegister: './registerSw.js'} as PluginOptions;

function getLifecycles(router: 'browser' | 'hash') {
  return Object.keys(pluginPWA(createContext(router), options));
}

const themeLifecycles = [
  'name',
  'getThemePath',
  'getTypeScriptThemePath',
  'getDefaultCodeTranslationMessages',
];

describe('pluginPWA', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('only provides the theme in dev', () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(getLifecycles('browser')).toEqual(themeLifecycles);
  });

  it('only provides the theme with the hash router', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(getLifecycles('hash')).toEqual(themeLifecycles);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('provides the theme and the service worker in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(getLifecycles('browser')).toEqual([
      ...themeLifecycles,
      'getClientModules',
      'configureWebpack',
      'injectHtmlTags',
      'postBuild',
    ]);
  });
});
