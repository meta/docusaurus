/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useMemo} from 'react';
import defaultTranslations, {
  type SearchTranslations,
} from '@theme/SearchTranslations';
import type {DocSearchProps} from './types';

type Translations = NonNullable<DocSearchProps['translations']>;

export function useDocSearchTranslations({
  placeholder,
  translations,
}: Pick<DocSearchProps, 'placeholder' | 'translations'>): Translations {
  return useMemo(() => {
    const defaults = applyPlaceholder(defaultTranslations, placeholder);
    return {
      button: translations?.button ?? defaults.button,
      modal: translations?.modal ?? defaults.modal,
    };
  }, [placeholder, translations]);
}

// DocSearch ignores its placeholder prop when there is a placeholderText
function applyPlaceholder(
  translations: SearchTranslations,
  placeholder: string | undefined,
): SearchTranslations {
  if (!placeholder) {
    return translations;
  }
  return {
    ...translations,
    modal: {
      ...translations.modal,
      searchBox: {
        ...translations.modal.searchBox,
        placeholderText: placeholder,
      },
    },
  };
}
