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
    expect(translations.modal.searchBox).toEqual({
      ...defaultTranslations.modal.searchBox,
      placeholderText: 'Custom placeholder',
    });
    expect(translations.button).toEqual(defaultTranslations.button);
  });

  it('keeps the translated Ask AI placeholder', () => {
    const translations = renderUseDocSearchTranslations({
      placeholder: 'Custom placeholder',
    });
    expect(translations.modal.searchBox.placeholderTextAskAi).toBe(
      defaultTranslations.modal.searchBox.placeholderTextAskAi,
    );
  });

  it('merges the site translations over the default translations', () => {
    const translations = renderUseDocSearchTranslations({
      translations: {
        button: {buttonText: 'Custom button'},
        modal: {footer: {selectText: 'Custom select'}},
      },
    });
    expect(translations).toEqual({
      button: {...defaultTranslations.button, buttonText: 'Custom button'},
      modal: {
        ...defaultTranslations.modal,
        footer: {
          ...defaultTranslations.modal.footer,
          selectText: 'Custom select',
        },
      },
    });
  });

  it('replaces default translation functions', () => {
    const aggregatedToolCallText = () => ({
      before: 'Custom before',
      separator: 'Custom separator',
      lastSeparator: 'Custom last separator',
      after: 'Custom after',
    });
    const translations = renderUseDocSearchTranslations({
      translations: {modal: {askAiScreen: {aggregatedToolCallText}}},
    });
    expect(translations.modal.askAiScreen).toEqual({
      ...defaultTranslations.modal.askAiScreen,
      aggregatedToolCallText,
    });
  });

  it('keeps the default translations of undefined site translations', () => {
    const translations = renderUseDocSearchTranslations({
      translations: {
        modal: {searchBox: undefined, footer: {selectText: undefined}},
      },
    });
    expect(translations).toEqual(defaultTranslations);
  });

  it('keeps the default translations of null site translations', () => {
    const translations = renderUseDocSearchTranslations({
      // @ts-expect-error: the theme config doesn't validate translations
      translations: {button: null, modal: {footer: {selectText: null}}},
    });
    expect(translations).toEqual(defaultTranslations);
  });

  it('prefers the site placeholder translation over the placeholder', () => {
    const translations = renderUseDocSearchTranslations({
      placeholder: 'Custom placeholder',
      translations: {
        modal: {searchBox: {placeholderText: 'Custom placeholder translation'}},
      },
    });
    expect(translations.modal.searchBox).toEqual({
      ...defaultTranslations.modal.searchBox,
      placeholderText: 'Custom placeholder translation',
    });
  });

  it('merges the site translations over the placeholder', () => {
    const translations = renderUseDocSearchTranslations({
      placeholder: 'Custom placeholder',
      translations: {modal: {searchBox: {closeButtonText: 'Custom close'}}},
    });
    expect(translations.modal.searchBox).toEqual({
      ...defaultTranslations.modal.searchBox,
      placeholderText: 'Custom placeholder',
      closeButtonText: 'Custom close',
    });
  });
});
