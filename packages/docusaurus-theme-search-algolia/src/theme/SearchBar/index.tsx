/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useCallback, useMemo, useRef, useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {DocSearchButton} from '@docsearch/react/button';
import {useDocSearchKeyboardEvents} from '@docsearch/react/useDocSearchKeyboardEvents';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import {useHistory} from '@docusaurus/router';
import {isRegexpStringMatch} from '@docusaurus/theme-common';
import {
  useSearchResultUrlProcessor,
  useAlgoliaAskAi,
  useSearchLinkCreator,
  useNormalizeIndices,
  useDocSearchTranslations,
  useAlgoliaThemeConfig,
} from '@docusaurus/theme-search-algolia/client';
import Translate from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import type {Props} from '@theme/SearchBar';
import type {
  InternalDocSearchHit,
  DocSearchModal as DocSearchModalType,
  DocSearchAskAiModal as DocSearchAskAiModalType,
  DocSearchModalProps,
  DocSearchAskAiModalProps,
  StoredDocSearchHit,
  DocSearchTransformClient,
  DocSearchHit,
} from '@docsearch/react';
import type {SearchBarProps} from '@docusaurus/theme-search-algolia/client';
import type {ThemeConfigAlgolia} from '@docusaurus/theme-search-algolia';

import type {AutocompleteState} from '@algolia/autocomplete-core';

type LoadedModules = {
  askai?: typeof DocSearchAskAiModalType;
  search?: typeof DocSearchModalType;
};
type ModalKind = keyof LoadedModules;

// SearchBar props can override the askAi config:
// 2 search bars of a site can need different modals
let loadedModules: LoadedModules = {};

function importDocSearchModalIfNeeded(kind: ModalKind) {
  if (loadedModules[kind]) {
    return Promise.resolve();
  }

  const modalImport: Promise<LoadedModules> =
    kind === 'askai'
      ? import('@docsearch/react/askaiModal').then((m) => ({
          askai: m.DocSearchAskAiModal,
        }))
      : import('@docsearch/react/modal').then((m) => ({
          search: m.DocSearchModal,
        }));

  return Promise.all([
    modalImport,
    import('@docsearch/react/style'),
    import('./styles.css'),
  ]).then(([loadedModule]) => {
    loadedModules = {...loadedModules, ...loadedModule};
  });
}

function useNavigator({
  externalUrlRegex,
}: Pick<ThemeConfigAlgolia, 'externalUrlRegex'>) {
  const history = useHistory();
  const [navigator] = useState<DocSearchModalProps['navigator']>(() => {
    return {
      navigate(params) {
        // Algolia results could contain URL's from other domains which cannot
        // be served through history and should navigate with window.location
        if (isRegexpStringMatch(externalUrlRegex, params.itemUrl)) {
          window.location.href = params.itemUrl;
        } else {
          history.push(params.itemUrl);
        }
      },
    };
  });
  return navigator;
}

function useTransformSearchClient(): DocSearchModalProps['transformSearchClient'] {
  const {
    siteMetadata: {docusaurusVersion},
  } = useDocusaurusContext();
  return useCallback(
    (searchClient: DocSearchTransformClient) => {
      searchClient.addAlgoliaAgent('docusaurus', docusaurusVersion);
      return searchClient;
    },
    [docusaurusVersion],
  );
}

function useTransformItems(props: Pick<SearchBarProps, 'transformItems'>) {
  const processSearchResultUrl = useSearchResultUrlProcessor();
  const [transformItems] = useState<DocSearchModalProps['transformItems']>(
    () => {
      return (items: DocSearchHit[]) =>
        props.transformItems
          ? // Custom transformItems
            props.transformItems(items)
          : // Default transformItems
            items.map((item) => ({
              ...item,
              url: processSearchResultUrl(item.url),
            }));
    },
  );
  return transformItems;
}

function useResultsFooterComponent({
  closeModal,
}: {
  closeModal: () => void;
}): DocSearchModalProps['resultsFooterComponent'] {
  return useMemo(
    () =>
      // eslint-disable-next-line react/display-name
      ({state}) => <ResultsFooter state={state} onClose={closeModal} />,
    [closeModal],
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

type ResultsFooterProps = {
  state: AutocompleteState<InternalDocSearchHit>;
  onClose: () => void;
};

function ResultsFooter({state, onClose}: ResultsFooterProps) {
  const createSearchLink = useSearchLinkCreator();

  return (
    <Link to={createSearchLink(state.query)} onClick={onClose}>
      <Translate
        id="theme.SearchBar.seeAll"
        values={{count: state.context.nbHits}}>
        {'See all {count} results'}
      </Translate>
    </Link>
  );
}

type ModalProps = Omit<DocSearchAskAiModalProps, 'askAi'> & {
  askAi: DocSearchAskAiModalProps['askAi'] | undefined;
};

function Modal({askAi, isAskAiActive, onAskAiToggle, ...props}: ModalProps) {
  const {askai: DocSearchAskAiModal, search: DocSearchModal} = loadedModules;

  if (askAi) {
    return (
      DocSearchAskAiModal && (
        <DocSearchAskAiModal
          {...props}
          askAi={askAi}
          isAskAiActive={isAskAiActive}
          onAskAiToggle={onAskAiToggle}
        />
      )
    );
  }

  return DocSearchModal && <DocSearchModal {...props} />;
}

// Receives the theme config overridden by the SearchBar props
function DocSearch({
  externalUrlRegex,
  ...props
}: ThemeConfigAlgolia & SearchBarProps) {
  const navigator = useNavigator({externalUrlRegex});
  const indices = useNormalizeIndices(props);
  const transformItems = useTransformItems(props);
  const transformSearchClient = useTransformSearchClient();
  const translations = useDocSearchTranslations(props);

  const searchContainer = useRef<HTMLDivElement | null>(null);
  const searchButtonRef = useRef<HTMLButtonElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const {askAi, isAskAiActive, onAskAiToggle, canHandleAskAi} =
    useAlgoliaAskAi(props);

  const prepareSearchContainer = useCallback(() => {
    if (!searchContainer.current) {
      const divElement = document.createElement('div');
      searchContainer.current = divElement;
      document.body.insertBefore(divElement, document.body.firstChild);
    }
  }, []);

  const modalKind: ModalKind = canHandleAskAi ? 'askai' : 'search';

  const loadModal = useCallback(() => {
    return importDocSearchModalIfNeeded(modalKind);
  }, [modalKind]);

  const openModal = useCallback(() => {
    prepareSearchContainer();
    loadModal().then(() => setIsOpen(true));
  }, [prepareSearchContainer, loadModal]);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    searchButtonRef.current?.focus();
    onAskAiToggle(false);
  }, [onAskAiToggle]);

  const resultsFooterComponent = useResultsFooterComponent({closeModal});

  useDocSearchKeyboardEvents({
    isOpen,
    onOpen: openModal,
    onClose: closeModal,
    isAskAiActive: isAskAiActive ?? false,
    onAskAiToggle: onAskAiToggle ?? (() => {}),
    keyboardShortcuts: props.keyboardShortcuts,
  });

  return (
    <>
      <Head>
        {/* This hints the browser that the website will load data from Algolia,
        and allows it to preconnect to the DocSearch cluster. It makes the first
        query faster, especially on mobile. */}
        <link
          rel="preconnect"
          href={`https://${props.appId}-dsn.algolia.net`}
          crossOrigin="anonymous"
        />
      </Head>

      <DocSearchButton
        onTouchStart={loadModal}
        onFocus={loadModal}
        onMouseOver={loadModal}
        onClick={openModal}
        ref={searchButtonRef}
        translations={translations.button}
        keyboardShortcuts={props.keyboardShortcuts}
      />

      {isOpen &&
        // TODO fix this
        // eslint-disable-next-line react-hooks/refs
        searchContainer.current &&
        createPortal(
          <Modal
            onClose={closeModal}
            initialScrollY={window.scrollY}
            navigator={navigator}
            transformItems={transformItems}
            hitComponent={Hit}
            transformSearchClient={transformSearchClient}
            {...(props.searchPagePath && {
              resultsFooterComponent,
            })}
            {...props}
            translations={translations.modal}
            indices={indices}
            askAi={askAi}
            isAskAiActive={isAskAiActive}
            onAskAiToggle={onAskAiToggle}
          />,

          // TODO fix this
          // eslint-disable-next-line react-hooks/refs
          searchContainer.current,
        )}
    </>
  );
}

// TODO Docusaurus v5: remove these migration errors
const RemovedPropsErrors: {[propName: string]: string} = {
  indexName:
    'The SearchBar "indexName" prop is not supported anymore. Use the "indices" prop instead, for example: indices={[\'YOUR_INDEX_NAME\']}',
  searchParameters:
    'The SearchBar "searchParameters" prop is not supported anymore. Move it to the "searchParameters" of an index of the "indices" prop.',
};

function throwIfRemovedProps(props: {[propName: string]: unknown}): void {
  Object.entries(RemovedPropsErrors).forEach(([propName, errorMessage]) => {
    if (props[propName] !== undefined) {
      throw new Error(errorMessage);
    }
  });
}

export default function SearchBar(props: Props): ReactNode {
  throwIfRemovedProps(props);

  const {algolia} = useAlgoliaThemeConfig();

  return (
    <DocSearch
      {...algolia}
      // Let props override theme config
      // See https://github.com/meta/docusaurus/pull/11581
      {...props}
    />
  );
}
