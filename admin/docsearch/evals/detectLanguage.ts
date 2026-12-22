/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {Locale} from './questions.ts';

// Very common words, or the characters of the languages with their own script
const LanguageMarkers: Record<Locale, RegExp> = {
  en: /\b(?:the|and|to|is|for|with|you|your)\b/gi,
  fr: /\b(?:le|les|des|une|pour|dans|est|avec|vous)\b/gi,
  'pt-BR': /\b(?:uma|os|das|para|com|em|seu|por)\b/gi,
  ko: /\p{Script=Hangul}/gu,
  'zh-CN': /\p{Script=Han}/gu,
};

export function detectLanguage(markdown: string): Locale {
  const prose = removeCodeAndUrls(markdown);
  const locales = Object.keys(LanguageMarkers) as Locale[];
  const countMarkers = (locale: Locale) =>
    prose.match(LanguageMarkers[locale])?.length ?? 0;
  return locales.toSorted((a, b) => countMarkers(b) - countMarkers(a))[0]!;
}

function removeCodeAndUrls(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/https?:\/\/[^\s)]+/g, '');
}
