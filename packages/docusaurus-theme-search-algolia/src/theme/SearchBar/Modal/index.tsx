/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useMemo, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import Link from '@docusaurus/Link';
import {
  DocSearchModal,
  useDocSearchNavigator,
  useDocSearchTransformItems,
  useDocSearchTransformSearchClient,
  useDocSearchTranslations,
  useNormalizeIndices,
} from '@docusaurus/theme-search-algolia/client';
import SearchBarResultsFooter from '@theme/SearchBar/ResultsFooter';
import type {Props} from '@theme/SearchBar/Modal';
import type {
  DocSearchModalProps,
  InternalDocSearchHit,
  StoredDocSearchHit,
} from '@docsearch/react';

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
      hitComponent={Hit}
      {...(searchPagePath && {
        resultsFooterComponent,
      })}
      {...docSearchProps}
      transformItems={transformItems}
      transformSearchClient={transformSearchClient}
      translations={translations.modal}
      indices={indices}
    />,
    document.body,
  );
}

function useResultsFooterComponent({
  onClose,
}: Pick<Props, 'onClose'>): DocSearchModalProps['resultsFooterComponent'] {
  return useMemo(
    () =>
      // eslint-disable-next-line react/display-name
      ({state}) => <SearchBarResultsFooter state={state} onClose={onClose} />,
    [onClose],
  );
}

function Hit({
  hit,
  children,
}: {
  hit: InternalDocSearchHit | StoredDocSearchHit;
  children: ReactNode;
}) {
  return <Link to={hit.url}>{children}</Link>;
}
