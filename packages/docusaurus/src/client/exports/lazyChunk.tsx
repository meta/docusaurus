/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {lazy, type ComponentType, type ReactNode} from 'react';
import {useCollectChunk} from '../ChunksCollectorContext';

export function experimental_lazyChunk<Props extends object>(
  chunkName: string,
  load: () => Promise<{default: ComponentType<Props>}>,
): ComponentType<Props> {
  const LazyComponent = lazy(load);

  return function LazyChunk(props: Props): ReactNode {
    const collectChunk = useCollectChunk();
    collectChunk(chunkName);
    return <LazyComponent {...props} />;
  };
}
