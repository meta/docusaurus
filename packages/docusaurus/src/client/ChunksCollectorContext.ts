/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {createContext, useContext} from 'react';

type CollectChunk = (chunkName: string) => void;

const Context = createContext<CollectChunk>(() => {
  // No-op for client
});

export const ChunksCollectorProvider = Context;

export const useCollectChunk = (): CollectChunk => useContext(Context);
