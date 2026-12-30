/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactElement} from 'react';
import Link from '@docusaurus/Link';
import type {Props} from '@theme/SearchBar/Modal/Hit';

export default function SearchBarModalHit({
  hit,
  children,
}: Props): ReactElement {
  return <Link to={hit.url}>{children}</Link>;
}
