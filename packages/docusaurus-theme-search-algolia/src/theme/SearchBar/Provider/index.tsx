/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useCallback, useMemo, useRef, useState, type ReactNode} from 'react';
import {useDocSearchKeyboardEvents} from '@docsearch/react/useDocSearchKeyboardEvents';
import {
  loadDocSearchModal,
  SearchBarContext,
  useAlgoliaAskAi,
  useSearchBarProps,
} from '@docusaurus/theme-search-algolia/client';
import type {Props} from '@theme/SearchBar/Provider';

export default function SearchBarProvider({
  searchBarProps,
  children,
}: Props): ReactNode {
  const value = useContextValue(searchBarProps);
  return <SearchBarContext value={value}>{children}</SearchBarContext>;
}

function useContextValue(searchBarProps: Props['searchBarProps']) {
  const props = useSearchBarProps(searchBarProps);

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const {askAi, isAskAiActive, onAskAiToggle, canHandleAskAi} =
    useAlgoliaAskAi(props);

  const loadModal = useCallback(() => {
    return Promise.all([
      loadDocSearchModal({canHandleAskAi}),
      // Without CSS cascade layers, order matters: ours override DocSearch
      import('@docsearch/react/style'),
      import('./styles.css'),
    ]);
  }, [canHandleAskAi]);

  const openModal = useCallback(() => {
    loadModal().then(() => setIsOpen(true));
  }, [loadModal]);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    buttonRef.current?.focus();
    onAskAiToggle(false);
  }, [onAskAiToggle]);

  useDocSearchKeyboardEvents({
    isOpen,
    onOpen: openModal,
    onClose: closeModal,
    isAskAiActive,
    onAskAiToggle,
    keyboardShortcuts: props.keyboardShortcuts,
  });

  return useMemo(
    () => ({
      props,
      buttonRef,
      isOpen,
      loadModal,
      openModal,
      closeModal,
      askAi,
      isAskAiActive,
      onAskAiToggle,
    }),
    [
      props,
      isOpen,
      loadModal,
      openModal,
      closeModal,
      askAi,
      isAskAiActive,
      onAskAiToggle,
    ],
  );
}
