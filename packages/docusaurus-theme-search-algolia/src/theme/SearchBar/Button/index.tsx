/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactNode} from 'react';
import {DocSearchButton} from '@docsearch/react/button';
import {useDocSearchTranslations} from '@docusaurus/theme-search-algolia/client';
import type {Props} from '@theme/SearchBar/Button';

export default function SearchBarButton({
  ref,
  onPreload,
  onClick,
  translations,
  keyboardShortcuts,
}: Props): ReactNode {
  const {button} = useDocSearchTranslations({translations});

  return (
    <DocSearchButton
      onTouchStart={onPreload}
      onFocus={onPreload}
      onMouseOver={onPreload}
      onClick={onClick}
      ref={ref}
      translations={button}
      keyboardShortcuts={keyboardShortcuts}
    />
  );
}
