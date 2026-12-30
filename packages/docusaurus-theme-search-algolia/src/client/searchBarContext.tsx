/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {useDocSearchKeyboardEvents} from '@docsearch/react/useDocSearchKeyboardEvents';
import {ReactContextError} from '@docusaurus/theme-common';
import {loadDocSearchModal} from './docSearchModal';
import {useAlgoliaAskAi} from './useAlgoliaAskAi';
import {useSearchBarProps} from './useSearchBarProps';
import type {ResolvedSearchBarProps, SearchBarProps} from './types';
import type {AskAiConfig} from '@docusaurus/theme-search-algolia';

type SearchBarContextValue = {
  /** The theme config, overridden by the `SearchBar` props */
  props: ResolvedSearchBarProps;
  buttonRef: RefObject<HTMLButtonElement | null>;
  isOpen: boolean;
  /** Preloads the modal without opening it */
  loadModal: () => void;
  openModal: () => void;
  closeModal: () => void;
  /** Unlike `props.askAi`, includes the contextual search filters */
  askAi: AskAiConfig | undefined;
  isAskAiActive: boolean;
  onAskAiToggle: (active: boolean) => void;
};

const Context = createContext<SearchBarContextValue | null>(null);

export function SearchBarProvider({
  props: ownProps,
  loadStyles,
  children,
}: {
  props: SearchBarProps;
  loadStyles: () => Promise<unknown>;
  children: ReactNode;
}): ReactNode {
  const value = useContextValue(ownProps, loadStyles);
  return <Context value={value}>{children}</Context>;
}

/**
 * Gives access to the props and the state of the `SearchBar`, from any
 * component rendered inside it
 */
export function useSearchBar(): SearchBarContextValue {
  const value = useContext(Context);
  if (value === null) {
    throw new ReactContextError('SearchBarProvider');
  }
  return value;
}

function useContextValue(
  ownProps: SearchBarProps,
  loadStyles: () => Promise<unknown>,
): SearchBarContextValue {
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
      loadStyles(),
    ]);
  }, [canHandleAskAi, loadStyles]);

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
