/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it, vi} from 'vitest';
import ComponentCreator from '../ComponentCreator';

vi.mock('@generated/routesChunkNames', () => ({
  default: {
    '/docs-abc': {__comp: 'docsRoot'},
    '/docs-def': {
      __comp: 'docItem',
      content: 'introContent',
      sidebar: {items: ['item1', 'item2']},
    },
  },
}));

describe('ComponentCreator', () => {
  it('exposes the chunk names of its own route only', () => {
    expect(ComponentCreator('/docs', 'abc').chunkNames).toEqual(['docsRoot']);
    expect(ComponentCreator('/docs', 'def').chunkNames).toEqual([
      'docItem',
      'introContent',
      'item1',
      'item2',
    ]);
  });
});
