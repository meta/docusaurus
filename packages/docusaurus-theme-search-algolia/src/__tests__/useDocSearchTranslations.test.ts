/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it} from 'vitest';
import {renderHook} from '@testing-library/react';
import defaultTranslations from '@theme/SearchTranslations';
import {useDocSearchTranslations} from '../client/useDocSearchTranslations';
import type {DocSearchProps} from '../client/types';

function renderUseDocSearchTranslations(
  props: Pick<DocSearchProps, 'placeholder' | 'translations'>,
) {
  return renderHook(() => useDocSearchTranslations(props)).result.current;
}

describe('useDocSearchTranslations', () => {
  it('returns the default translations', () => {
    expect(renderUseDocSearchTranslations({})).toEqual(defaultTranslations);
  });

  it('uses the placeholder as search box placeholder', () => {
    const translations = renderUseDocSearchTranslations({
      placeholder: 'Custom placeholder',
    });
    expect(translations.modal?.searchBox).toEqual({
      ...defaultTranslations.modal?.searchBox,
      placeholderText: 'Custom placeholder',
    });
    expect(translations.button).toEqual(defaultTranslations.button);
  });

  it('keeps the translated Ask AI placeholder', () => {
    const translations = renderUseDocSearchTranslations({
      placeholder: 'Custom placeholder',
    });
    expect(translations.modal?.searchBox?.placeholderTextAskAi).toBe(
      defaultTranslations.modal?.searchBox?.placeholderTextAskAi,
    );
  });

  it('uses the site translations', () => {
    const translations = renderUseDocSearchTranslations({
      translations: {
        button: {buttonText: 'Custom button'},
        modal: {footer: {selectText: 'Custom select'}},
      },
    });
    expect(translations).toEqual({
      button: {buttonText: 'Custom button'},
      modal: {footer: {selectText: 'Custom select'}},
    });
  });
});
