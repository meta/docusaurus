/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it} from 'vitest';
import {renderHook} from '@testing-library/react';
import {Context} from '@docusaurus/core/src/client/docusaurusContext';
import {useDateTimeFormat} from '../IntlUtils';
import type {DocusaurusContext} from '@docusaurus/types';

const context = {
  i18n: {
    currentLocale: 'en',
    localeConfigs: {en: {calendar: 'gregory'}},
  },
} as unknown as DocusaurusContext;

function renderUseDateTimeFormat(options: () => Intl.DateTimeFormatOptions) {
  return renderHook(() => useDateTimeFormat(options()), {
    wrapper: ({children}) => <Context value={context}>{children}</Context>,
  });
}

describe('useDateTimeFormat', () => {
  it('formats dates with the options', () => {
    const {result} = renderUseDateTimeFormat(() => ({
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }));
    expect(result.current.format(new Date('2026-12-17'))).toBe(
      'December 17, 2026',
    );
  });

  it('returns the same formatter across re-renders with inline options', () => {
    const {result, rerender} = renderUseDateTimeFormat(() => ({
      year: 'numeric',
    }));
    const formatter = result.current;
    rerender();
    expect(result.current).toBe(formatter);
  });

  it('returns a new formatter when the options change', () => {
    let year: Intl.DateTimeFormatOptions['year'] = 'numeric';
    const {result, rerender} = renderUseDateTimeFormat(() => ({year}));
    const formatter = result.current;
    year = '2-digit';
    rerender();
    expect(result.current).not.toBe(formatter);
  });
});
