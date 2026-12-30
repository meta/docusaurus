/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {DocSearchAIProps, DocSearchAskAi} from '@docsearch/react';
import type {ThemeConfigAlgolia} from '@docusaurus/theme-search-algolia';

// SearchBar props override the theme config,
// and accept the other DocSearch props
export type SearchBarProps = Partial<
  // Only read from the theme config
  Omit<ThemeConfigAlgolia, 'replaceSearchResultPathname'> &
    Omit<DocSearchAIProps, keyof ThemeConfigAlgolia> & {
      // Unlike the theme config, a prop can hold the `tools` functions
      askAi?: DocSearchAskAi;
    }
>;

// The theme config, overridden by the SearchBar props
export type ResolvedSearchBarProps = ThemeConfigAlgolia & SearchBarProps;
