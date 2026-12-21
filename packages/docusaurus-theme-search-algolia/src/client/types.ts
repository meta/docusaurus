/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {DocSearchAIProps, DocSearchAskAi} from '@docsearch/react';

export type DocSearchProps = Omit<DocSearchAIProps, 'askAi'> & {
  contextualSearch?: boolean;
  externalUrlRegex?: string;
  searchPagePath: boolean | string;
  askAi?: DocSearchAskAi;
};
