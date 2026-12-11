/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useAlgoliaContextualFacetFilters} from './useAlgoliaContextualFacetFilters';
import {mergeFacetFilters} from './utils';
import type {DocSearchProps} from './types';
import type {DocSearchIndex} from '@docsearch/react';
import type {FacetFilters} from 'algoliasearch/lite';

type IndicesProps = Pick<
  DocSearchProps,
  'contextualSearch' | 'indexName' | 'searchParameters' | 'indices'
>;

export function useNormalizeIndices(props: IndicesProps): DocSearchIndex[] {
  return normalizeIndices(props, useAlgoliaContextualFacetFilters());
}

// The indices to search, each with the contextual search filters
export function normalizeIndices(
  {contextualSearch, indexName, searchParameters, indices}: IndicesProps,
  contextualSearchFacetFilters: FacetFilters,
): DocSearchIndex[] {
  const configIndices = indices ?? [{name: indexName, searchParameters}];

  return configIndices.map((index) =>
    normalizeIndex({
      index: typeof index === 'string' ? {name: index} : index,
      contextualSearchFacetFilters: contextualSearch
        ? contextualSearchFacetFilters
        : undefined,
    }),
  );
}

function normalizeIndex({
  index: {name, searchParameters},
  contextualSearchFacetFilters,
}: {
  index: DocSearchIndex;
  contextualSearchFacetFilters: FacetFilters | undefined;
}): DocSearchIndex {
  const configFacetFilters: FacetFilters = searchParameters?.facetFilters ?? [];

  const facetFilters: FacetFilters = contextualSearchFacetFilters
    ? // Merge contextual search filters with config filters
      mergeFacetFilters(contextualSearchFacetFilters, configFacetFilters)
    : // ... or use config facetFilters
      configFacetFilters;

  // We let users override default searchParameters if they want to
  return {
    name,
    searchParameters: {...searchParameters, facetFilters},
  };
}
