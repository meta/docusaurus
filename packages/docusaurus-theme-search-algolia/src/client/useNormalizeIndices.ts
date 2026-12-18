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
import type {FacetFilters} from 'algoliasearch/lite';

type Index = DocSearchProps['indices'][number];

type NormalizeOptions = {
  contextualFacetFilters: FacetFilters;
  contextualSearch?: boolean;
};

export function normalizeIndex(
  index: Index,
  {contextualFacetFilters, contextualSearch}: NormalizeOptions,
): Index {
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

// Normalizes `indices` with configured and merged search parameters
export function normalizeIndices(
  indices: Index[],
  options: NormalizeOptions,
): Index[] {
  return indices.map((index) => normalizeIndex(index, options));
}

export function useNormalizeIndices({
  indices,
  contextualSearch,
}: DocSearchProps): Index[] {
  const contextualFacetFilters = useAlgoliaContextualFacetFilters();

  return useMemo(
    () => normalizeIndices(indices, {contextualFacetFilters, contextualSearch}),
    [indices, contextualFacetFilters, contextualSearch],
  );
}
