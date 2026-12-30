/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useSyncExternalStore, type ReactNode} from 'react';
import {Helmet} from 'react-helmet-async';
import ExecutionEnvironment from './ExecutionEnvironment';
import type {Props} from '@docusaurus/Head';

const subscribe = () => () => {};

// TODO workaround: Helmet can apply the <head> of a partially hydrated page
// See https://github.com/meta/docusaurus/pull/PRNUMBER
function useCanRenderHelmet(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => !ExecutionEnvironment.canUseDOM,
  );
}

export default function Head(props: Props): ReactNode {
  const canRenderHelmet = useCanRenderHelmet();
  return canRenderHelmet ? <Helmet {...props} /> : null;
}
