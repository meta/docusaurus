/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useMemo} from 'react';
import {useAlgoliaThemeConfig} from './useAlgoliaThemeConfig';
import type {ResolvedSearchBarProps, SearchBarProps} from './types';

/**
 * Overrides the theme config with the `SearchBar` props
 *
 * See https://github.com/meta/docusaurus/pull/11581
 */
export function useSearchBarProps(
  props: SearchBarProps,
): ResolvedSearchBarProps {
  throwIfRemovedProps(props);

  const {algolia} = useAlgoliaThemeConfig();

  return useMemo(() => ({...algolia, ...props}), [algolia, props]);
}

// TODO Docusaurus v5: remove these migration errors
const RemovedPropsErrors: {[propName: string]: string} = {
  indexName:
    'The SearchBar "indexName" prop is not supported anymore. Use the "indices" prop instead, for example: indices={[\'YOUR_INDEX_NAME\']}',
  searchParameters:
    'The SearchBar "searchParameters" prop is not supported anymore. Move it to the "searchParameters" of an index of the "indices" prop.',
};

function throwIfRemovedProps(props: {[propName: string]: unknown}): void {
  Object.entries(RemovedPropsErrors).forEach(([propName, errorMessage]) => {
    if (props[propName] !== undefined) {
      throw new Error(errorMessage);
    }
  });
}
