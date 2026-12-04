/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import path from 'node:path';
import svgrLoader from '../loader';
import {createSVGRConfig} from '../svgrLoader';
import type {LoaderContext} from 'webpack';
import type {SVGRConfig} from '../options';

const siteDir = path.join(__dirname, 'site');

function createLoaderContext(filePath: string): LoaderContext<SVGRConfig> {
  return {
    getOptions: () => createSVGRConfig({siteDir, svgrConfig: {}}),
    resourcePath: path.join(siteDir, filePath),
  } as LoaderContext<SVGRConfig>;
}

describe('svgrLoader', () => {
  it('transforms an SVG file to a JSX React component', async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <title>Square</title>
  <rect class="my-rect" width="10" height="10" />
</svg>`;

    const code = await svgrLoader.call(
      createLoaderContext('src/square.svg'),
      svg,
    );

    expect(code).toMatchInlineSnapshot(`
      "import * as React from "react";
      const SvgSquare = ({
        title,
        titleId,
        ...props
      }) => <svg viewBox="0 0 10 10" aria-labelledby={titleId} {...props}>{title === undefined ? <title id={titleId}>{"Square"}</title> : title ? <title id={titleId}>{title}</title> : null}<path d="M0 0h10v10H0z" className="my-rect" /></svg>;
      export default SvgSquare;"
    `);
  });
});
