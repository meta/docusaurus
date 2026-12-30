/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import {useMemo} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useShallowMemoObject} from './reactUtils';

function useCalendar(): string {
  const {
    i18n: {currentLocale, localeConfigs},
  } = useDocusaurusContext();
  return localeConfigs[currentLocale]!.calendar;
}

export function useDateTimeFormat(
  options: Intl.DateTimeFormatOptions = {},
): Intl.DateTimeFormat {
  const {
    i18n: {currentLocale},
  } = useDocusaurusContext();
  const calendar = useCalendar();
  // Callers usually pass inline options objects
  const stableOptions = useShallowMemoObject(options);
  return useMemo(
    () =>
      new Intl.DateTimeFormat(currentLocale, {
        calendar,
        ...stableOptions,
      }),
    [currentLocale, calendar, stableOptions],
  );
}
