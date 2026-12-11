/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {normalizeIndices} from '../client/useNormalizeIndices';
import type {FacetFilters} from 'algoliasearch/lite';

const contextualFacetFilters: FacetFilters = [
  'language:en',
  ['docusaurus_tag:default', 'docusaurus_tag:docs-default-current'],
];

type Props = Parameters<typeof normalizeIndices>[0];

function testNormalizeIndices(props: Props) {
  return normalizeIndices(props, contextualFacetFilters);
}

describe('normalizeIndices', () => {
  describe('with indexName', () => {
    it('normalizes indexName to an index', () => {
      expect(testNormalizeIndices({indexName: 'index'})).toEqual([
        {name: 'index', searchParameters: {facetFilters: []}},
      ]);
    });

    it('moves searchParameters into the index', () => {
      expect(
        testNormalizeIndices({
          indexName: 'index',
          searchParameters: {facetFilters: ['type:content'], hitsPerPage: 5},
        }),
      ).toEqual([
        {
          name: 'index',
          searchParameters: {facetFilters: ['type:content'], hitsPerPage: 5},
        },
      ]);
    });

    it('merges the contextual and config facetFilters', () => {
      expect(
        testNormalizeIndices({
          contextualSearch: true,
          indexName: 'index',
          searchParameters: {facetFilters: ['type:content'], hitsPerPage: 5},
        }),
      ).toEqual([
        {
          name: 'index',
          searchParameters: {
            facetFilters: [
              'language:en',
              ['docusaurus_tag:default', 'docusaurus_tag:docs-default-current'],
              'type:content',
            ],
            hitsPerPage: 5,
          },
        },
      ]);
    });
  });

  describe('with indices', () => {
    const props: Props = {
      indexName: 'index-1',
      indices: [
        'index-1',
        {name: 'index-2'},
        {
          name: 'index-3',
          searchParameters: {facetFilters: ['type:content'], hitsPerPage: 5},
        },
      ],
    };

    it('normalizes the indices', () => {
      expect(testNormalizeIndices(props)).toEqual([
        {name: 'index-1', searchParameters: {facetFilters: []}},
        {name: 'index-2', searchParameters: {facetFilters: []}},
        {
          name: 'index-3',
          searchParameters: {facetFilters: ['type:content'], hitsPerPage: 5},
        },
      ]);
    });

    it('merges the contextual facetFilters into each index', () => {
      expect(testNormalizeIndices({...props, contextualSearch: true})).toEqual([
        {
          name: 'index-1',
          searchParameters: {facetFilters: contextualFacetFilters},
        },
        {
          name: 'index-2',
          searchParameters: {facetFilters: contextualFacetFilters},
        },
        {
          name: 'index-3',
          searchParameters: {
            facetFilters: [
              'language:en',
              ['docusaurus_tag:default', 'docusaurus_tag:docs-default-current'],
              'type:content',
            ],
            hitsPerPage: 5,
          },
        },
      ]);
    });

    it('ignores indexName and searchParameters', () => {
      expect(
        testNormalizeIndices({
          indexName: 'index-1',
          searchParameters: {facetFilters: ['type:content']},
          indices: ['index-1', 'index-2'],
        }),
      ).toEqual([
        {name: 'index-1', searchParameters: {facetFilters: []}},
        {name: 'index-2', searchParameters: {facetFilters: []}},
      ]);
    });
  });
});
