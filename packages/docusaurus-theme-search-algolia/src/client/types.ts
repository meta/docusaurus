/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ThemeConfigAlgolia} from '@docusaurus/theme-search-algolia';
import type {
  DocSearchModalProps,
  DocSearchTranslations,
} from '@docsearch/react';

export type DocSearchProps = Omit<
  DocSearchModalProps,
  | 'onClose'
  | 'initialScrollY'
  | 'indices'
  | 'askAi'
  | 'translations'
  // TODO remove with the DocSearch v5 upgrade: it removes these props
  //  See https://github.com/meta/docusaurus/pull/13279
  | 'indexName'
  | 'searchParameters'
> & {
  indices: ThemeConfigAlgolia['indices'];
  contextualSearch?: boolean;
  externalUrlRegex?: string;
  searchPagePath: boolean | string;
  askAi?: ThemeConfigAlgolia['askAi'];
  translations?: DocSearchTranslations;
};
