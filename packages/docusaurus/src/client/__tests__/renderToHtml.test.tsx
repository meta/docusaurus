/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {Suspense, use, type ReactNode} from 'react';
import {renderToHtml} from '../renderToHtml';

describe('renderToHtml', () => {
  it('inlines large suspended content where it belongs', async () => {
    const largeContent = 'x'.repeat(100_000);
    const promise = Promise.resolve(largeContent);

    function SuspendedContent(): ReactNode {
      return <p id="content">{use(promise)}</p>;
    }

    const html = await renderToHtml(
      <main>
        <Suspense fallback={null}>
          <SuspendedContent />
        </Suspense>
      </main>,
    );

    expect(html).toContain(`<main><!--$--><p id="content">${largeContent}</p>`);
    expect(html).not.toContain('<div hidden');
  });
});
