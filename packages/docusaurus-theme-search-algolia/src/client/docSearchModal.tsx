/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactNode} from 'react';
import type {
  DocSearchModal as DocSearchModalType,
  DocSearchAskAiModal as DocSearchAskAiModalType,
  DocSearchAskAiModalProps,
} from '@docsearch/react';
import type {ThemeConfigAlgolia} from '@docusaurus/theme-search-algolia';
import type {SearchBarProps} from './types';

type LoadedModules = {
  askai?: typeof DocSearchAskAiModalType;
  search?: typeof DocSearchModalType;
};

// SearchBar props can override the askAi config:
// 2 search bars of a site can need different modals
const loadedModules: LoadedModules = {};

export async function loadDocSearchModal({
  canHandleAskAi,
}: {
  canHandleAskAi: boolean;
}): Promise<void> {
  if (canHandleAskAi) {
    const {DocSearchAskAiModal} = await import('@docsearch/react/askaiModal');
    loadedModules.askai = DocSearchAskAiModal;
  } else {
    const {DocSearchModal: KeywordSearchModal} =
      await import('@docsearch/react/modal');
    loadedModules.search = KeywordSearchModal;
  }
}

type DocusaurusOptionName = Exclude<
  keyof ThemeConfigAlgolia | keyof SearchBarProps,
  keyof DocSearchAskAiModalProps
>;

type DocSearchModalProps = Omit<DocSearchAskAiModalProps, 'askAi'> & {
  askAi: DocSearchAskAiModalProps['askAi'] | undefined;
} & {
  // TypeScript accepts unknown props in a JSX spread: this rejects ours,
  // and shows the string in the error
  [
    optionName in DocusaurusOptionName
  ]?: 'Docusaurus option: do not pass it to DocSearch';
};

/**
 * Renders nothing until `loadDocSearchModal()` has loaded the modal
 */
export function DocSearchModal({
  askAi,
  isAskAiActive,
  onAskAiToggle,
  ...props
}: DocSearchModalProps): ReactNode {
  const {askai: AskAiModal, search: KeywordSearchModal} = loadedModules;

  if (askAi) {
    return (
      AskAiModal && (
        <AskAiModal
          {...props}
          askAi={askAi}
          isAskAiActive={isAskAiActive}
          onAskAiToggle={onAskAiToggle}
        />
      )
    );
  }

  return KeywordSearchModal && <KeywordSearchModal {...props} />;
}
