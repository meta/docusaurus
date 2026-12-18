/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useMemo} from 'react';
import defaultTranslations from '@theme/SearchTranslations';
import type {DocSearchProps} from './types';
import type {DocSearchTranslations} from '@docsearch/react';

export function useDocSearchTranslations({
  placeholder,
  translations,
}: Pick<
  DocSearchProps,
  'placeholder' | 'translations'
>): DocSearchTranslations {
  return useMemo(() => {
    const defaults = applyPlaceholder(defaultTranslations, placeholder);
    return mergeTranslations(defaults, translations);
  }, [placeholder, translations]);
}

// DocSearch ignores its placeholder prop when there is a placeholderText
function applyPlaceholder(
  translations: DocSearchTranslations,
  placeholder: string | undefined,
): DocSearchTranslations {
  if (!placeholder) {
    return translations;
  }
  return {
    ...translations,
    modal: {
      ...translations.modal,
      searchBox: {
        ...translations.modal?.searchBox,
        placeholderText: placeholder,
      },
    },
  };
}

// Site translations only replace the labels they define, at any depth
function mergeTranslations<T extends object>(
  defaults: T,
  translations: object | undefined,
): T {
  const result: {[key: string]: unknown} = {...defaults};
  Object.entries(translations ?? {}).forEach(([key, value]) => {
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
