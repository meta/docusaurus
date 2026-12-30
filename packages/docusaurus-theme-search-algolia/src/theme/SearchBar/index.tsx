/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useCallback, useRef, useState, type ReactNode} from 'react';
import {useDocSearchKeyboardEvents} from '@docsearch/react/useDocSearchKeyboardEvents';
import {
  loadDocSearchModal,
  useAlgoliaAskAi,
  useSearchBarProps,
} from '@docusaurus/theme-search-algolia/client';
import SearchBarButton from '@theme/SearchBar/Button';
import SearchBarMetadata from '@theme/SearchBar/Metadata';
import SearchBarModal from '@theme/SearchBar/Modal';
import type {Props} from '@theme/SearchBar';

export default function SearchBar(ownProps: Props): ReactNode {
  const props = useSearchBarProps(ownProps);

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

  return (
    <>
      <SearchBarMetadata appId={props.appId} />
      <SearchBarButton
        ref={buttonRef}
        onPreload={loadModal}
        onClick={openModal}
        translations={props.translations}
        keyboardShortcuts={props.keyboardShortcuts}
      />
      {isOpen && (
        <SearchBarModal
          {...props}
          onClose={closeModal}
          askAi={askAi}
          isAskAiActive={isAskAiActive}
          onAskAiToggle={onAskAiToggle}
        />
      )}
    </>
  );
}
