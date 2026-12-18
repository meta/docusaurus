/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useMemo} from 'react';
import {mergeFacetFilters} from '@docsearch/react/utils';
import {useAlgoliaContextualFacetFilters} from './useAlgoliaContextualFacetFilters';
import type {DocSearchProps} from './types';
import type {DocSearchIndex} from '@docsearch/react';
import type {FacetFilters} from 'algoliasearch/lite';

type IndexInput = string | DocSearchIndex;

type NormalizeOptions = {
  contextualFacetFilters: FacetFilters;
  contextualSearch?: boolean;
};

export function normalizeIndex(
  index: IndexInput,
  {contextualFacetFilters, contextualSearch}: NormalizeOptions,
): DocSearchIndex {
  const normalizedIndex =
    typeof index === 'string' ? {name: index, searchParameters: {}} : index;
  const configFacetFilters: FacetFilters =
    normalizedIndex.searchParameters?.facetFilters ?? [];

  const facetFilters: FacetFilters = contextualSearch
    ? // Merge contextual search filters with config filters
      (mergeFacetFilters(contextualFacetFilters, configFacetFilters) ?? [])
    : // ... or use config facetFilters
      configFacetFilters;

  return {
    name: normalizedIndex.name,
    searchParameters: {
      ...normalizedIndex.searchParameters,
      facetFilters,
    },
  };
}

export function normalizeIndices(
  indices: IndexInput[],
  options: NormalizeOptions,
): DocSearchIndex[] {
  return indices.map((index) => normalizeIndex(index, options));
}

export function useNormalizeIndices({
  indices,
  contextualSearch,
}: Pick<DocSearchProps, 'indices' | 'contextualSearch'>): DocSearchIndex[] {
  const contextualFacetFilters = useAlgoliaContextualFacetFilters();

  return useMemo(
    () => normalizeIndices(indices, {contextualFacetFilters, contextualSearch}),
    [indices, contextualFacetFilters, contextualSearch],
  );
}
