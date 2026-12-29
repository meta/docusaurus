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

type LoadedModules = {
  askai?: typeof DocSearchAskAiModalType;
  search?: typeof DocSearchModalType;
};

// SearchBar props can override the askAi config:
// 2 search bars of a site can need different modals
let loadedModules: LoadedModules = {};

export async function loadDocSearchModal({
  canHandleAskAi,
}: {
  canHandleAskAi: boolean;
}): Promise<void> {
  if (loadedModules[canHandleAskAi ? 'askai' : 'search']) {
    return;
  }

  const modalImport: Promise<LoadedModules> = canHandleAskAi
    ? import('@docsearch/react/askaiModal').then((m) => ({
        askai: m.DocSearchAskAiModal,
      }))
    : import('@docsearch/react/modal').then((m) => ({
        search: m.DocSearchModal,
      }));

  const [loadedModule] = await Promise.all([
    modalImport,
    import('@docsearch/react/style'),
  ]);

  loadedModules = {...loadedModules, ...loadedModule};
}

type DocSearchModalProps = Omit<DocSearchAskAiModalProps, 'askAi'> & {
  askAi: DocSearchAskAiModalProps['askAi'] | undefined;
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
