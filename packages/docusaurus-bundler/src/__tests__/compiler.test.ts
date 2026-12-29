/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {formatStatsErrorMessage} from '../compiler';

function formatResolveError(modulePath: string) {
  return formatStatsErrorMessage({
    errors: [
      {message: `Module not found: Can't resolve '${modulePath}' in '/site'`},
    ],
    warnings: [],
  });
}

describe('formatStatsErrorMessage', () => {
  it.each(['~blog/default/tags.json', '~docs/default/version.json'])(
    'explains how to migrate from the removed alias of %s',
    (modulePath) => {
      const message = formatResolveError(modulePath);
      expect(message).toContain(`Can't resolve '${modulePath}'`);
      expect(message).toContain('aliases have been removed in Docusaurus v4');
    },
  );

  it('does not add the migration hint to other resolve errors', () => {
    const message = formatResolveError('~blog-assets/image.png');
    expect(message).toContain("Can't resolve '~blog-assets/image.png'");
    expect(message).not.toContain('removed');
  });
});
