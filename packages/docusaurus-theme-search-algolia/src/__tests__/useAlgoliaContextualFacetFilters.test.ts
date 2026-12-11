/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it, vi} from 'vitest';
import {renderHook} from '@testing-library/react';
import {useAlgoliaContextualFacetFilters} from '../client/useAlgoliaContextualFacetFilters';

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({i18n: {currentLocale: 'en'}}),
}));

vi.mock('@docusaurus/plugin-content-docs/client', () => ({
  // Like the real hook, returns a new array on each render
  useDocsContextualSearchTags: () => ['docs-default-current'],
}));

describe('useAlgoliaContextualFacetFilters', () => {
  it('returns the language and search tags filters', () => {
    const {result} = renderHook(() => useAlgoliaContextualFacetFilters());

    expect(result.current).toEqual([
      'language:en',
      ['docusaurus_tag:default', 'docusaurus_tag:docs-default-current'],
    ]);
  });

  it('returns the same filters on each render', () => {
    const {result, rerender} = renderHook(() =>
      useAlgoliaContextualFacetFilters(),
    );
    const firstRenderFilters = result.current;

    rerender();

    expect(result.current).toBe(firstRenderFilters);
  });
});
