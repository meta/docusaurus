/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expectTypeOf, it} from 'vitest';
import useCoreThemeConfig from '@docusaurus/useThemeConfig';
import {useThemeConfig} from '../useThemeConfig';

// Type tests, checked by `pnpm typecheck:tests`
describe('useThemeConfig types', () => {
  it('has the fields declared by themes', () => {
    expectTypeOf(useThemeConfig).returns.toHaveProperty('navbar');
    expectTypeOf(useCoreThemeConfig).returns.toHaveProperty('navbar');
  });

  it('rejects undeclared fields', () => {
    expectTypeOf(useThemeConfig).returns.not.toHaveProperty('undeclaredField');
    expectTypeOf(useCoreThemeConfig).returns.not.toHaveProperty(
      'undeclaredField',
    );
  });
});
