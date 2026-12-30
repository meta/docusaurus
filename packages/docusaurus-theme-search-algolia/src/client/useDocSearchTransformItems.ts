/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useState} from 'react';
import {useSearchResultUrlProcessor} from './useSearchResultUrlProcessor';
import type {SearchBarProps} from './types';
import type {DocSearchHit, DocSearchModalProps} from '@docsearch/react';

type TransformItems = NonNullable<DocSearchModalProps['transformItems']>;

export function useDocSearchTransformItems(
  props: Pick<SearchBarProps, 'transformItems'>,
): TransformItems {
  const processSearchResultUrl = useSearchResultUrlProcessor();
  const [transformItems] = useState<TransformItems>(() => {
    return (items: DocSearchHit[]) =>
      props.transformItems
        ? // Custom transformItems
          props.transformItems(items)
        : // Default transformItems
          items.map((item) => ({
            ...item,
            url: processSearchResultUrl(item.url),
          }));
  });
  return transformItems;
}
