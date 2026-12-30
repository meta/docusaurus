/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {beforeEach, describe, expect, it, vi} from 'vitest';
import docusaurus from '../docusaurus';
import prefetchHelper from '../prefetch';

vi.mock('../prefetch', () => ({default: vi.fn(() => Promise.resolve())}));

vi.mock('@generated/routes', () => ({
  default: [
    {
      path: '/docs',
      component: {chunkNames: ['docsRoot']},
      routes: [
        {
          path: '/docs',
          exact: true,
          component: {chunkNames: ['docItem', 'introContent']},
        },
        {
          path: '/docs/advanced',
          exact: true,
          component: {chunkNames: ['docItem', 'advancedContent']},
        },
      ],
    },
    {path: '*', component: {}},
  ],
}));

describe('prefetch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('__webpack_require__', {
      gca: (chunkName: string) => `/assets/js/${chunkName}.js`,
    });
  });

  async function getPrefetchedAssets(pathname: string) {
    await docusaurus.prefetch(pathname);
    return vi.mocked(prefetchHelper).mock.calls.map(([asset]) => asset);
  }

  it('ignores the index page sharing the path of a parent route', async () => {
    await expect(getPrefetchedAssets('/docs/advanced')).resolves.toEqual([
      '/assets/js/docsRoot.js',
      '/assets/js/docItem.js',
      '/assets/js/advancedContent.js',
    ]);
  });

  it('prefetches the parent route and its index page', async () => {
    await expect(getPrefetchedAssets('/docs')).resolves.toEqual([
      '/assets/js/docsRoot.js',
      '/assets/js/docItem.js',
      '/assets/js/introContent.js',
    ]);
  });

  it('prefetches nothing for the 404 route', async () => {
    await expect(getPrefetchedAssets('/unknown')).resolves.toEqual([]);
  });
});
