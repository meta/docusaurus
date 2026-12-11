/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import {describe, expect, it, vi} from 'vitest';
import {normalizeIndex} from '../client/useNormalizeIndices';
import type {FacetFilters} from 'algoliasearch/lite';

const contextualFacetFilters: FacetFilters = [
  'language:en',
  ['docusaurus_tag:default', 'docusaurus_tag:docs-default-current'],
];

vi.mock('../client/useAlgoliaContextualFacetFilters', () => ({
  useAlgoliaContextualFacetFilters: () => contextualFacetFilters,
}));

describe('normalizeIndex', () => {
  describe('without contextual search', () => {
    const normalize = normalizeIndex(contextualFacetFilters);

    it('normalizes an index name string', () => {
      expect(normalize('my-index')).toEqual({
        name: 'my-index',
        searchParameters: {facetFilters: []},
      });
    });

    it('normalizes an index object without search parameters', () => {
      expect(normalize({name: 'my-index'})).toEqual({
        name: 'my-index',
        searchParameters: {facetFilters: []},
      });
    });

    it('keeps the config facetFilters', () => {
      expect(
        normalize({
          name: 'my-index',
          searchParameters: {facetFilters: ['type:content']},
        }),
      ).toEqual({
        name: 'my-index',
        searchParameters: {facetFilters: ['type:content']},
      });
    });

    it('keeps the other config search parameters', () => {
      expect(
        normalize({
          name: 'my-index',
          searchParameters: {hitsPerPage: 5, filters: 'type:content'},
        }),
      ).toEqual({
        name: 'my-index',
        searchParameters: {
          hitsPerPage: 5,
          filters: 'type:content',
          facetFilters: [],
        },
      });
    });
  });

  describe('with contextual search', () => {
    const normalize = normalizeIndex(contextualFacetFilters, true);

    it('uses the contextual facetFilters for an index name string', () => {
      expect(normalize('my-index')).toEqual({
        name: 'my-index',
        searchParameters: {facetFilters: contextualFacetFilters},
      });
    });

    it('merges the contextual and config facetFilters', () => {
      expect(
        normalize({
          name: 'my-index',
          searchParameters: {facetFilters: ['type:content']},
        }),
      ).toEqual({
        name: 'my-index',
        searchParameters: {
          facetFilters: [...contextualFacetFilters, 'type:content'],
        },
      });
    });

    it('merges negated config facetFilters on the same facet with an AND', () => {
      expect(
        normalize({
          name: 'my-index',
          searchParameters: {facetFilters: ['language:-fr']},
        }),
      ).toEqual({
        name: 'my-index',
        searchParameters: {
          facetFilters: [...contextualFacetFilters, 'language:-fr'],
        },
      });
    });

    it('returns empty facetFilters when contextual and config ones are empty', () => {
      expect(normalizeIndex([], true)('my-index')).toEqual({
        name: 'my-index',
        searchParameters: {facetFilters: []},
      });
    });

    it('merges the contextual and config string facetFilters', () => {
      expect(
        normalize({
          name: 'my-index',
          searchParameters: {facetFilters: 'type:content'},
        }),
      ).toEqual({
        name: 'my-index',
        searchParameters: {
          facetFilters: [...contextualFacetFilters, 'type:content'],
        },
      });
    });

    it('keeps the other config search parameters', () => {
      expect(
        normalize({
          name: 'my-index',
          searchParameters: {hitsPerPage: 5},
        }),
      ).toEqual({
        name: 'my-index',
        searchParameters: {
          hitsPerPage: 5,
          facetFilters: contextualFacetFilters,
        },
      });
    });
  });

  it('ignores contextual facetFilters when contextual search is false', () => {
    const normalize = normalizeIndex(contextualFacetFilters, false);
    expect(normalize('my-index')).toEqual({
      name: 'my-index',
      searchParameters: {facetFilters: []},
    });
  });

  it('normalizes multiple indices', () => {
    const indices = ['index-1', {name: 'index-2'}];
    expect(indices.map(normalizeIndex(contextualFacetFilters, true))).toEqual([
      {
        name: 'index-1',
        searchParameters: {facetFilters: contextualFacetFilters},
      },
      {
        name: 'index-2',
        searchParameters: {facetFilters: contextualFacetFilters},
      },
    ]);
  });
});
