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
import type {ThemeConfigAlgolia} from '@docusaurus/theme-search-algolia';

export function useDocSearchTranslations({
  placeholder,
  translations,
}: Pick<
  ThemeConfigAlgolia,
  'placeholder' | 'translations'
>): SearchTranslations {
  return useMemo(() => {
    const defaults = applyPlaceholder(defaultTranslations, placeholder);
    return mergeTranslations(defaults, translations);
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

function mergeTranslations<T extends object>(
  defaults: T,
  translations: object | undefined,
): T {
  const result = {...defaults} as {[key: string]: unknown};
  Object.entries(translations ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }
    const defaultValue = result[key];
    result[key] =
      isPlainObject(defaultValue) && isPlainObject(value)
        ? mergeTranslations(defaultValue, value)
        : value;
  });
  return result as T;
}

function isPlainObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
