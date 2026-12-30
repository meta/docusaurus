/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {
  DocSearchModal,
  useDocSearchNavigator,
  useDocSearchTransformItems,
  useDocSearchTransformSearchClient,
  useDocSearchTranslations,
  useNormalizeIndices,
  useSearchBar,
} from '@docusaurus/theme-search-algolia/client';
import SearchBarModalHit from '@theme/SearchBar/Modal/Hit';
import SearchBarModalResultsFooter from '@theme/SearchBar/Modal/ResultsFooter';

export default function SearchBarModal(): ReactNode {
  const {props, closeModal, askAi, isAskAiActive, onAskAiToggle} =
    useSearchBar();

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

  return createPortal(
    <DocSearchModal
      initialScrollY={window.scrollY}
      navigator={navigator}
      hitComponent={SearchBarModalHit}
      resultsFooterComponent={
        searchPagePath ? SearchBarModalResultsFooter : undefined
      }
      {...docSearchProps}
      onClose={closeModal}
      transformItems={transformItems}
      transformSearchClient={transformSearchClient}
      translations={translations.modal}
      indices={indices}
      askAi={askAi}
      isAskAiActive={isAskAiActive}
      onAskAiToggle={onAskAiToggle}
    />,
    document.body,
  );
}
