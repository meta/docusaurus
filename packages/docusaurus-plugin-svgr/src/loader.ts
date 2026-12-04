/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from 'node:path';
import {transform} from '@svgr/core';
import svgo from '@svgr/plugin-svgo';
import jsx from '@svgr/plugin-jsx';
import type {LoaderContext} from 'webpack';
import type {SVGRConfig} from './options';

// The @svgr/webpack loader without its Babel step: it outputs JSX
// See https://github.com/meta/docusaurus/pull/PR_NUMBER
export default async function svgrLoader(
  this: LoaderContext<SVGRConfig>,
  svg: string,
): Promise<string> {
  return transform(svg, this.getOptions(), {
    caller: {name: '@docusaurus/plugin-svgr', defaultPlugins: [svgo, jsx]},
    filePath: path.normalize(this.resourcePath),
  });
}
