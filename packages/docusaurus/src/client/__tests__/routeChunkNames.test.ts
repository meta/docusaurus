/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {groupChunkNamesByRoutePath} from '../routeChunkNames';

describe('groupChunkNamesByRoutePath', () => {
  it('groups the chunk names of each route path', () => {
    const chunkNamesByRoutePath = groupChunkNamesByRoutePath({
      '/docs-abc': {component: 'docsRoot'},
      '/docs-def': {component: 'docsVersion', props: 'versionProps'},
      '/docs/intro-page-123': {
        component: 'docItem',
        content: 'introContent',
        sidebar: {items: {first: 'item1', second: 'item2'}},
      },
      '/-456': {component: 'home'},
    });

    expect(Object.fromEntries(chunkNamesByRoutePath)).toEqual({
      '/docs': ['docsRoot', 'docsVersion', 'versionProps'],
      '/docs/intro-page': ['docItem', 'introContent', 'item1', 'item2'],
      '/': ['home'],
    });
  });
});
