/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactNode} from 'react';
import {useSearchBar} from '@docusaurus/theme-search-algolia/client';
import SearchBarButton from '@theme/SearchBar/Button';
import SearchBarMetadata from '@theme/SearchBar/Metadata';
import SearchBarModal from '@theme/SearchBar/Modal';
import SearchBarProvider from '@theme/SearchBar/Provider';
import type {Props} from '@theme/SearchBar';

function SearchBarContent(): ReactNode {
  const {isOpen} = useSearchBar();
  return (
    <>
      <SearchBarMetadata />
      <SearchBarButton />
      {isOpen && <SearchBarModal />}
    </>
  );
}

export default function SearchBar(props: Props): ReactNode {
  return (
    <SearchBarProvider searchBarProps={props}>
      <SearchBarContent />
    </SearchBarProvider>
  );
}
