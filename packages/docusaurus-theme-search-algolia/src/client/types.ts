/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {
  DocSearchAITranslations,
  DocSearchAskAi,
  DocSearchModalProps,
} from '@docsearch/react';

export type DocSearchProps = Omit<
  DocSearchModalProps,
  'onClose' | 'initialScrollY' | 'translations'
> & {
  // The DocSearchModalProps translations don't include the Ask AI ones
  translations?: DocSearchAITranslations;
  contextualSearch?: boolean;
  externalUrlRegex?: string;
  searchPagePath: boolean | string;
  askAi?: DocSearchAskAi;
};
