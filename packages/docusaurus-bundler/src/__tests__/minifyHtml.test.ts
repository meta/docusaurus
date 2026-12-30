/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {getHtmlMinifier} from '../minifyHtml';

async function minifyBody(body: string): Promise<string> {
  const minifier = await getHtmlMinifier();
  const {code} = await minifier.minify(
    `<!DOCTYPE html><html><head><title>Title</title></head><body>${body}</body></html>`,
  );
  return code.match(/<body>(?<body>.*)<\/body>/s)!.groups!.body!;
}

describe('getHtmlMinifier', () => {
  // Browsers move <code> inside <p> when </p> is omitted
  it('keeps the end tag of a paragraph inside an inline element', async () => {
    const body = '<code><p>text</p></code><p>after</p>';
    await expect(minifyBody(body)).resolves.toBe(body);
  });
});
