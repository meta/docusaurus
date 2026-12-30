/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactNode} from 'react';
import {DocSearchButton} from '@docsearch/react/button';
import {
  useDocSearchTranslations,
  useSearchBar,
} from '@docusaurus/theme-search-algolia/client';

export default function SearchBarButton(): ReactNode {
  const {props, buttonRef, loadModal, openModal} = useSearchBar();
  const translations = useDocSearchTranslations(props);

  return (
    <DocSearchButton
      onTouchStart={loadModal}
      onFocus={loadModal}
      onMouseOver={loadModal}
      onClick={openModal}
      ref={buttonRef}
      translations={translations.button}
      keyboardShortcuts={props.keyboardShortcuts}
    />
  );
}
