/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {experimental_lazyChunk as lazyChunk} from '../lazyChunk';
import {ChunksCollectorProvider} from '../../ChunksCollectorContext';
import {renderToHtml} from '../../renderToHtml';

describe('experimental_lazyChunk', () => {
  const Hello = lazyChunk('hello-chunk', async () => ({
    default: ({name}: {name: string}) => <p>Hello {name}</p>,
  }));

  it('renders the component on the server', async () => {
    await expect(renderToHtml(<Hello name="Seb" />)).resolves.toBe(
      '<p>Hello <!-- -->Seb</p>',
    );
  });

  it('collects the chunk only when the component is rendered', async () => {
    const chunks = new Set<string>();
    const collect = (chunkName: string) => chunks.add(chunkName);

    await renderToHtml(
      <ChunksCollectorProvider value={collect}>
        <p>Other page</p>
      </ChunksCollectorProvider>,
    );
    expect([...chunks]).toEqual([]);

    await renderToHtml(
      <ChunksCollectorProvider value={collect}>
        <Hello name="Seb" />
      </ChunksCollectorProvider>,
    );
    expect([...chunks]).toEqual(['hello-chunk']);
  });
});
