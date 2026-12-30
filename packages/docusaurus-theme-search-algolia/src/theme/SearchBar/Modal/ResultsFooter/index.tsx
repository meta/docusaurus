/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactElement} from 'react';
import Link from '@docusaurus/Link';
import {
  useSearchBar,
  useSearchLinkCreator,
} from '@docusaurus/theme-search-algolia/client';
import Translate from '@docusaurus/Translate';
import type {Props} from '@theme/SearchBar/Modal/ResultsFooter';

export default function SearchBarModalResultsFooter({
  state,
}: Props): ReactElement {
  const {closeModal} = useSearchBar();
  const createSearchLink = useSearchLinkCreator();

  return (
    <Link to={createSearchLink(state.query)} onClick={closeModal}>
      <Translate
        id="theme.SearchBar.seeAll"
        values={{count: state.context.nbHits}}>
        {'See all {count} results'}
      </Translate>
    </Link>
  );
}
