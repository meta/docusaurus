/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {createContext, useContext, type RefObject} from 'react';
import {ReactContextError} from '@docusaurus/theme-common';
import type {ResolvedSearchBarProps} from './types';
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

export const SearchBarContext = createContext<SearchBarContextValue | null>(
  null,
);

/**
 * Gives access to the props and the state of the `SearchBar`, from any
 * component rendered inside it
 */
export function useSearchBar(): SearchBarContextValue {
  const value = useContext(SearchBarContext);
  if (value === null) {
    throw new ReactContextError('SearchBarContext');
  }
  return value;
}
