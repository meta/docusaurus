/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useCallback} from 'react';
import {useSearchResultUrlProcessor} from './useSearchResultUrlProcessor';
import type {SearchBarProps} from './types';
import type {DocSearchHit, DocSearchModalProps} from '@docsearch/react';

type TransformItems = NonNullable<DocSearchModalProps['transformItems']>;

export function useDocSearchTransformItems({
  transformItems,
}: Pick<SearchBarProps, 'transformItems'>): TransformItems {
  const processSearchResultUrl = useSearchResultUrlProcessor();
  return useCallback(
    (items: DocSearchHit[]) =>
      transformItems
        ? // Custom transformItems
          transformItems(items)
        : // Default transformItems
          items.map((item) => ({
            ...item,
            url: processSearchResultUrl(item.url),
          })),
    [transformItems, processSearchResultUrl],
  );
}
