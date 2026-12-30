/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useCallback, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {
  DocSearchModal,
  useDocSearchNavigator,
  useDocSearchTransformItems,
  useDocSearchTransformSearchClient,
  useDocSearchTranslations,
  useNormalizeIndices,
} from '@docusaurus/theme-search-algolia/client';
import SearchBarModalHit from '@theme/SearchBar/Modal/Hit';
import SearchBarModalResultsFooter from '@theme/SearchBar/Modal/ResultsFooter';
import type {Props} from '@theme/SearchBar/Modal';
import type {ResultsFooterComponentProps} from '@docsearch/react';

export default function SearchBarModal(props: Props): ReactNode {
  const {
    // Docusaurus options, unknown to DocSearch
    contextualSearch,
    externalUrlRegex,
    replaceSearchResultPathname,
    searchPagePath,
    ...docSearchProps
  } = props;

  const navigator = useDocSearchNavigator(props);
  const indices = useNormalizeIndices(props);
  const transformItems = useDocSearchTransformItems(props);
  const transformSearchClient = useDocSearchTransformSearchClient(props);
  const translations = useDocSearchTranslations(props);
  const resultsFooterComponent = useResultsFooterComponent(props);

  return createPortal(
    <DocSearchModal
      initialScrollY={window.scrollY}
      navigator={navigator}
      hitComponent={SearchBarModalHit}
      resultsFooterComponent={
        searchPagePath ? resultsFooterComponent : undefined
      }
      {...docSearchProps}
      transformItems={transformItems}
      transformSearchClient={transformSearchClient}
      translations={translations.modal}
      indices={indices}
    />,
    document.body,
  );
}

function useResultsFooterComponent({onClose}: Pick<Props, 'onClose'>) {
  // DocSearch renders this function as a component: a new function on each
  // render would remount the footer
  return useCallback(
    ({state}: ResultsFooterComponentProps) => (
      <SearchBarModalResultsFooter state={state} onClose={onClose} />
    ),
    [onClose],
  );
}
