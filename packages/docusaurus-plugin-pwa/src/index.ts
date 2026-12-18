/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from 'node:path';
import {type Configuration} from 'webpack';
import {
  compile,
  createJsLoaderFactory,
  getProgressBarPlugin,
  getMinimizers,
} from '@docusaurus/bundler';
import {injectManifest} from 'workbox-build';
import {normalizeUrl} from '@docusaurus/utils';
import logger from '@docusaurus/logger';
import {readDefaultCodeTranslationMessages} from '@docusaurus/theme-translations';
import {getGlobPatterns} from './globPatterns';
import {injectManifestFIPS, isMD5Available} from './injectManifestFIPS';
import type {HtmlTags, LoadContext, Plugin} from '@docusaurus/types';
import type {PluginOptions} from '@docusaurus/plugin-pwa';

const PluginName = 'docusaurus-plugin-pwa';

export default function pluginPWA(
  context: LoadContext,
  options: PluginOptions,
): Plugin<void> {
  const themePlugin = createThemePlugin(context);

  // Sites can render the theme components even without a service worker
  if (process.env.NODE_ENV !== 'production') {
    return themePlugin;
  }
  if (context.siteConfig.future.experimental_router === 'hash') {
    logger.warn(
      `${PluginName} does not support the Hash Router and will not register a service worker.`,
    );
    return themePlugin;
  }

  const {outDir, baseUrl} = context;
  const {
    debug,
    offlineModeActivationStrategies,
    injectManifestConfig,
    pwaHead,
    swCustom,
    swRegister,
  } = options;

  return {
    ...themePlugin,

    getClientModules() {
      return swRegister ? [swRegister] : [];
    },

    configureWebpack(config, isServer, {currentBundler}) {
      return {
        plugins: [
          new currentBundler.instance.EnvironmentPlugin({
            PWA_DEBUG: debug,
            PWA_SERVICE_WORKER_URL: path.posix.resolve(
              `${(config.output?.publicPath as string) || '/'}`,
              'sw.js',
            ),
            PWA_OFFLINE_MODE_ACTIVATION_STRATEGIES:
              offlineModeActivationStrategies,
          }),
        ],
      };
    },

    injectHtmlTags() {
      const headTags: HtmlTags = [];
      pwaHead.forEach(({tagName, ...attributes}) => {
        (['href', 'content'] as const).forEach((attribute) => {
          const attributeValue = attributes[attribute];

          if (!attributeValue) {
            return;
          }

          const attributePath =
            !!path.extname(attributeValue) && attributeValue;

          if (attributePath && !attributePath.startsWith(baseUrl)) {
            attributes[attribute] = normalizeUrl([baseUrl, attributeValue]);
          }
        });

        return headTags.push({
          tagName,
          attributes,
        });
      });
      return {headTags};
    },

    async postBuild(props) {
      const swSourceFileTest = /\.m?js$/;

      const ProgressBarPlugin = await getProgressBarPlugin({
        currentBundler: props.currentBundler,
      });

      // Rspack: builtin:swc-loader, Webpack (deprecated): babel-loader
      const getJSLoader = await createJsLoaderFactory({
        siteDir: props.siteDir,
        siteConfig: props.siteConfig,
      });

      const swWebpackConfig: Configuration = {
        entry: require.resolve('./sw.js'),
        output: {
          path: outDir,
          filename: 'sw.js',
          publicPath: baseUrl,
        },
        target: 'webworker',
        mode: debug ? 'development' : 'production',
        devtool: debug ? 'source-map' : false,
        optimization: {
          splitChunks: false,
          minimize: !debug,
          // See https://developers.google.com/web/tools/workbox/guides/using-bundlers#webpack
          minimizer: debug
            ? []
            : await getMinimizers({
                currentBundler: props.currentBundler,
              }),
        },
        plugins: [
          new props.currentBundler.instance.EnvironmentPlugin({
            // Fallback value required with Webpack 5
            PWA_SW_CUSTOM: swCustom ?? '',
          }),
          new ProgressBarPlugin({
            name: 'Service Worker',
            color: 'red',
          }),
        ],
        module: {
          rules: [
            {
              test: swSourceFileTest,
              exclude: /node_modules/,
              use: getJSLoader({isServer: false}),
            },
          ],
        },
      };

      await compile({
        configs: [swWebpackConfig],
        currentBundler: props.currentBundler,
      });

      const swDest = path.resolve(props.outDir, 'sw.js');

      const inject = isMD5Available() ? injectManifest : injectManifestFIPS;

      await inject({
        ...injectManifestConfig,
        globPatterns: getGlobPatterns(injectManifestConfig),
        // Those attributes are not overrideable
        swDest,
        swSrc: swDest,
        globDirectory: props.outDir,
      });
    },
  };
}

function createThemePlugin(context: LoadContext): Plugin<void> {
  return {
    name: PluginName,

    getThemePath() {
      return '../lib/theme';
    },
    getTypeScriptThemePath() {
      return '../src/theme';
    },

    getDefaultCodeTranslationMessages() {
      return readDefaultCodeTranslationMessages({
        locale: context.i18n.currentLocale,
        name: 'plugin-pwa',
      });
    },
  };
}

export {validateOptions} from './options';
